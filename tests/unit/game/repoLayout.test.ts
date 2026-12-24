// @vitest-environment node
import { afterAll, beforeAll, describe, it, expect } from 'vitest';
import { profileFor } from '../../../src/data/localize.ts';
import { profile } from '../../../src/data/profile.ts';
import { labelSizes, maxLabelChars, wrapText } from '../../../src/engine/labels.ts';
import { truncate } from '../../../src/engine/interactions.ts';
import { setLang } from '../../../src/i18n/index.ts';
import { TILE_W, catacombTiles, layoutWorld } from '../../../src/engine/world.ts';
import { normalizeRepos } from '../../../src/data/normalizeRepos.ts';
import { buildInteractables } from '../../../src/game/world/interactables.ts';
import {
  orderWithFeatured,
  remainingCount,
  remainingLabel,
  selectFeatured,
} from '../../../src/game/projects/featured.ts';
import { REPOS_URL } from '../../../src/game/projects/repoStatus.ts';
import { calloutBox } from '../../../src/game/rendering/spacing.ts';
import { centeredSpan, DOOR_HALF, keepoutBoxes, overlaps } from '../../helpers/layout.ts';

const NAMES = [
  'Portifolio',
  'petfinder',
  'gestao-de-eventos',
  'beshuffle', // a API pode devolver outra caixa: a seleção não diferencia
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

describe('projetos em destaque', () => {
  it('seleciona só os configurados, na ordem do perfil, sem diferenciar maiúsculas', () => {
    expect(profile.featuredRepos).toEqual(['BeShuffle', 'Portifolio']);
    const featured = selectFeatured(REPOS, profile.featuredRepos);
    expect(featured.map((r) => r.name)).toEqual(['beshuffle', 'Portifolio']);
    expect(selectFeatured(REPOS, ['PORTIFOLIO', 'petfinder']).map((r) => r.name)).toEqual([
      'Portifolio',
      'petfinder',
    ]);
  });

  it('ignora destaques que a API não devolveu e nomes repetidos', () => {
    expect(selectFeatured(REPOS, ['inexistente', 'Pokedex', 'POKEDEX']).map((r) => r.name)).toEqual(
      ['Pokedex'],
    );
    expect(selectFeatured(REPOS, [])).toEqual([]);
    expect(selectFeatured([], profile.featuredRepos)).toEqual([]);
  });

  it('usa os dados da API (descrição, linguagem, estrelas...) do repositório escolhido', () => {
    const api = normalizeRepos([
      {
        name: 'BeShuffle',
        description: 'd',
        language: 'TypeScript',
        stars: 3,
        url: 'u',
        topics: ['x'],
      },
    ]);
    expect(selectFeatured(api, ['beshuffle'])[0]).toMatchObject({
      description: 'd',
      language: 'TypeScript',
      stars: 3,
      topics: ['x'],
    });
  });

  it('conta quantos ficam de fora: 19 repositórios, 2 em destaque = +17 projetos', () => {
    const featured = selectFeatured(REPOS, profile.featuredRepos);
    expect(remainingCount(REPOS.length, featured.length)).toBe(17);
    expect(remainingLabel(17)).toBe('+17 projetos');
    expect(remainingLabel(1)).toBe('+1 projeto');
    expect(remainingCount(1, 2)).toBe(0);
  });

  it('o modo lista mostra todos, destaques primeiro (na ordem do perfil) e marcados', () => {
    const list = orderWithFeatured(REPOS, profile.featuredRepos);
    expect(list).toHaveLength(REPOS.length);
    expect(list.slice(0, 2).map((r) => [r.name, r.featured])).toEqual([
      ['beshuffle', true],
      ['Portifolio', true],
    ]);
    expect(list.slice(2).every((r) => r.featured === false)).toBe(true);
    // os demais mantêm a ordem original (pushedAt desc)
    const rest = list.slice(2).map((r) => r.name);
    expect(rest).toEqual(NAMES.filter((n) => n !== 'beshuffle' && n !== 'Portifolio'));
  });
});

describe('catacumbas com 2 destaques + grimório', () => {
  const featured = selectFeatured(REPOS, profile.featuredRepos);
  const layout = layoutWorld(featured.length);
  const cat = layout.zones[1];

  it('a zona volta a ter 1 tile (320 px)', () => {
    expect(cat.tiles).toBe(1);
    expect(cat.width).toBe(TILE_W);
    expect(catacombTiles(2)).toBe(1);
    expect(layout.width).toBe(4 * TILE_W);
    expect(layout.zones[2].x).toBe(cat.x + cat.width);
  });

  it('túmulos em ordem, o grimório depois deles e tudo dentro da zona', () => {
    expect(layout.gateX).toHaveLength(2);
    expect(layout.gateX[0]).toBeLessThan(layout.gateX[1]);
    expect(layout.cryptX).toBeGreaterThan(layout.gateX[1]);
    expect(layout.cryptX).toBeLessThan(cat.x + cat.width);
    const gates = buildInteractables(layout, profile, featured);
    expect(gates.filter((i) => i.kind === 'tomb').map((g) => g.label)).toEqual([
      'beshuffle',
      'Portifolio',
    ]);
    const more = gates.find((i) => i.id === 'more');
    expect(more).toMatchObject({ kind: 'grimoire', label: 'Mais projetos', zone: 'catacumbas' });
    expect(more.x).toBe(layout.cryptX);
  });

  it('a grimório existe mesmo sem destaques (erro da API / carregando)', () => {
    const l0 = layoutWorld(0);
    const items = buildInteractables(l0, profile, []);
    expect(items.filter((i) => i.zone === 'catacumbas').map((i) => i.id)).toEqual(['more']);
    expect(l0.zones[1].tiles).toBe(1);
    expect(REPOS_URL).toBe('https://github.com/perondi09?tab=repositories');
  });

  it('mais destaques ampliam a zona sem sair dela', () => {
    for (const n of [3, 4, 6]) {
      const l = layoutWorld(n);
      expect(l.zones[1].tiles).toBeGreaterThan(1);
      expect(l.cryptX).toBeLessThan(l.zones[2].x);
    }
  });
});

describe('espaçamento: nada de sprite, rótulo ou aviso sobre as portas ou sobre outro objeto', () => {
  const scenarios = {
    '2 destaques + grimório': selectFeatured(REPOS, profile.featuredRepos),
    '1 destaque': selectFeatured(REPOS, ['Pokedex']),
    'sem destaques (erro/vazio)': [],
  };

  const cases = Object.entries(scenarios).flatMap(([name, featured]) =>
    ['pt', 'en'].map((lang) => [name, featured, lang]),
  );
  for (const [name, featured, lang] of cases) {
    describe(`${name} (${lang})`, () => {
      const layout = layoutWorld(featured.length);
      let items;
      beforeAll(() => {
        setLang(lang);
        items = buildInteractables(layout, profileFor(lang), featured);
      });
      afterAll(() => setLang('pt'));
      const keepouts = keepoutBoxes(layout);

      for (const touch of [false, true]) {
        for (let scale = 2; scale <= 8; scale++) {
          it(`escala ${scale}${touch ? ' (toque)' : ''}`, () => {
            const opts = { scale, touch, gateStep: layout.gateStep };
            const boxes = items.map((it) => ({
              it,
              sprite: it.box,
              callout: calloutBox(it, opts),
            }));
            for (const { it, sprite, callout } of boxes) {
              for (const k of keepouts) {
                expect(overlaps(sprite, k), `${it.id} sprite x porta`).toBe(false);
                expect(overlaps(callout, k), `${it.id} rótulo x porta`).toBe(false);
              }
            }
            for (let i = 0; i < boxes.length; i++) {
              for (let j = i + 1; j < boxes.length; j++) {
                const a = boxes[i];
                const b = boxes[j];
                const pair = `${a.it.id} x ${b.it.id}`;
                expect(overlaps(a.sprite, b.sprite), `sprite ${pair}`).toBe(false);
                expect(overlaps(a.callout, b.callout), `rótulo ${pair}`).toBe(false);
                expect(overlaps(a.callout, b.sprite), `rótulo de ${pair}`).toBe(false);
                expect(overlaps(b.callout, a.sprite), `rótulo de ${b.it.id} x ${a.it.id}`).toBe(
                  false,
                );
              }
            }
          });
        }
      }
    });
  }

  it('a última relíquia (AWS) fica a ≥ 40 px do muro da porta, com pedestal, rótulo e aviso', () => {
    const layout = layoutWorld(2);
    const items = buildInteractables(layout, profile, []);
    const aws = items.find((i) => i.id === 'relic-aws');
    const doorLeft = layout.doors[0].x - DOOR_HALF;
    for (let scale = 2; scale <= 8; scale++) {
      for (const touch of [false, true]) {
        expect(doorLeft - aws.box.r).toBeGreaterThanOrEqual(40);
        expect(doorLeft - calloutBox(aws, { scale, touch }).r).toBeGreaterThanOrEqual(40);
      }
    }
  });

  it('as portas ficam fora de qualquer interagível', () => {
    const layout = layoutWorld(2);
    const items = buildInteractables(layout, profile, []);
    for (const d of layout.doors) {
      const door = { l: d.x - DOOR_HALF, r: d.x + DOOR_HALF, t: 0, b: 999 };
      for (const it of items) expect(overlaps(it.box, door), it.id).toBe(false);
    }
  });
});

describe('rótulos dos portões', () => {
  it('truncados, vizinhos nunca se sobrepõem, em qualquer escala', () => {
    const layout = layoutWorld(6);
    for (let scale = 1; scale <= 8; scale++) {
      const { small } = labelSizes(scale);
      const limit = maxLabelChars(layout.gateStep, small, scale);
      const spans = layout.gateX.map((x, i) =>
        centeredSpan(truncate(NAMES[i + 10], limit), x, 0, small, scale),
      );
      for (let i = 1; i < spans.length; i++)
        if (limit > 6) expect(spans[i].left).toBeGreaterThanOrEqual(spans[i - 1].right);
    }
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
