// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { profile } from '../../src/data/profile.js';
import {
  centeredSpan,
  labelSizes,
  maxLabelChars,
  wrapText,
  textWidthNative,
} from '../../src/engine/labels.js';
import { truncate } from '../../src/engine/interactions.js';
import { TILE_W, catacombTiles, layoutWorld } from '../../src/engine/world.js';
import { buildInteractables, normalizeRepos } from '../../src/game/interactables.js';
import { REPOS_LINK_LABEL, REPOS_URL } from '../../src/game/repoStatus.js';

const NAMES = [
  'Portifolio',
  'petfinder',
  'gestao-de-eventos',
  'BeShuffle',
  'SoundFy',
  'protekaji',
  'desafio-magalu',
  'encurtadorurl',
  'desafio-btgpactual',
  'transacao-api',
  'qrcode.generator',
  'minha-biblioteca',
  'Consultar-temperatura',
  'Pokedex',
  'ApiCatalogoJogos',
  'trilha-net-api-desafio',
  'trilha-net-banco-de-dados-desafio',
  'trilha-net-poo-desafio',
  'trilha-net-explorando-desafio',
];
// fixture só de teste (nada de dados fictícios no código de produção)
const REPOS = normalizeRepos(
  NAMES.map((name, i) => ({
    name,
    url: `https://github.com/perondi09/${name}`,
    fork: name.startsWith('trilha-'),
    pushedAt: new Date(Date.UTC(2026, 0, 30 - i)).toISOString(),
  })),
);

describe('catacumbas com 19 repositórios', () => {
  const layout = layoutWorld(REPOS.length);
  const cat = layout.zones[1];

  it('a zona cresce e o mundo inclui todas as zonas sem vãos', () => {
    expect(cat.tiles).toBe(catacombTiles(19));
    expect(cat.tiles).toBe(5);
    expect(layout.width).toBe((2 + 5 + 1) * TILE_W);
    expect(layout.zones[2].x).toBe(cat.x + cat.width);
    expect(layout.tiles.filter((t) => t.zone === 'catacumbas')).toHaveLength(5);
  });

  it('os portões ficam dentro da zona, em ordem e com espaçamento uniforme', () => {
    expect(layout.gateX).toHaveLength(19);
    layout.gateX.forEach((x, i) => {
      expect(x).toBeGreaterThan(cat.x);
      expect(x).toBeLessThan(cat.x + cat.width);
      if (i > 0) {
        const d = x - layout.gateX[i - 1];
        expect(Math.abs(d - layout.gateStep)).toBeLessThanOrEqual(1);
        expect(d).toBeGreaterThan(40); // o portal tem 30px de largura
      }
    });
  });

  it('interagíveis seguem a ordem recebida (pushedAt desc) e marcam forks', () => {
    const gates = buildInteractables(layout, profile, REPOS).filter(
      (i) => i.payload.type === 'repo',
    );
    expect(gates.map((g) => g.label)).toEqual(NAMES);
    expect(gates.filter((g) => g.payload.repo.fork)).toHaveLength(4);
    const dates = gates.map((g) => Date.parse(g.payload.repo.pushedAt));
    expect(dates).toEqual([...dates].sort((a, b) => b - a));
  });

  it('rótulos truncados de portões vizinhos nunca se sobrepõem, em qualquer escala', () => {
    for (let scale = 1; scale <= 8; scale++) {
      const { small } = labelSizes(scale);
      const limit = maxLabelChars(layout.gateStep, small, scale);
      const spans = layout.gateX.map((x, i) =>
        centeredSpan(truncate(NAMES[i], limit), x, 0, small, scale),
      );
      // o piso de 6 caracteres só vale quando o limite calculado é maior que ele
      for (let i = 1; i < spans.length; i++)
        if (limit > 6) expect(spans[i].left).toBeGreaterThanOrEqual(spans[i - 1].right);
    }
  });

  it('o corte usa reticências e o nome completo continua no painel', () => {
    const long = 'trilha-net-banco-de-dados-desafio';
    const cut = truncate(long, 12);
    expect(cut).toHaveLength(12);
    expect(cut.endsWith('…')).toBe(true);
    expect(textWidthNative(cut, 16, 4)).toBeLessThan(textWidthNative(long, 16, 4));
    expect(REPOS[16].name).toBe(long); // o painel (repoContent) usa o nome inteiro
  });
});

describe('wrapText', () => {
  it('quebra a mensagem de erro em linhas que cabem', () => {
    const msg = 'Limite da API do GitHub atingido. Tente novamente às 14:05';
    const lines = wrapText(msg, 30);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.every((l) => l.length <= 30)).toBe(true);
    expect(lines.join(' ')).toBe(msg);
    expect(wrapText('curto', 30)).toEqual(['curto']);
  });
});

describe('maxLabelChars', () => {
  it('limita ao espaço disponível, com piso e teto', () => {
    expect(maxLabelChars(77, 16, 4)).toBe(19);
    expect(maxLabelChars(1000, 16, 4)).toBe(26);
    expect(maxLabelChars(10, 16, 4)).toBe(6);
  });
});

describe('link de saída quando a API falha', () => {
  const link = { label: REPOS_LINK_LABEL, title: 't', url: REPOS_URL };

  it('cria um objeto nas catacumbas só com lista vazia e link', () => {
    const layout = layoutWorld(0);
    const items = buildInteractables(layout, profile, [], { fallbackLink: link });
    const it = items.find((i) => i.id === 'repos-fallback');
    expect(it.zone).toBe('catacumbas');
    expect(it.x).toBeGreaterThan(layout.zones[1].x);
    expect(it.x).toBeLessThan(layout.zones[2].x);
    expect(it.payload).toMatchObject({ type: 'link', url: REPOS_URL });
    expect(buildInteractables(layout, profile, [])).not.toContainEqual(
      expect.objectContaining({ id: 'repos-fallback' }),
    );
    expect(
      buildInteractables(layoutWorld(1), profile, REPOS.slice(0, 1), { fallbackLink: link }),
    ).not.toContainEqual(expect.objectContaining({ id: 'repos-fallback' }));
  });
});
