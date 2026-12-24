import { beforeAll, describe, expect, it, vi } from 'vitest';
import { profile } from '../../../../src/data/profile.ts';
import { layoutWorld } from '../../../../src/engine/world.ts';
import { buildInteractables } from '../../../../src/game/world/interactables.ts';
import {
  FLOOR,
  Interactable,
  Relic,
  RuneGate,
  Tomb,
  contactClass,
} from '../../../../src/game/entities/index.ts';

const repo = { name: 'Alpha', homepage: '', fork: false };
const env = {
  profile,
  moreInfo: () => ({ status: 'ready', remaining: 2, total: 4, url: 'https://x' }),
};
const world = (n = 1) =>
  buildInteractables(
    layoutWorld(n),
    profile,
    Array.from({ length: n }, () => repo),
  );

// o ambiente de teste não tem canvas: um OffscreenCanvas falso basta para o cache de sprites
beforeAll(() => {
  vi.stubGlobal(
    'OffscreenCanvas',
    class {
      getContext() {
        return { fillRect() {}, set fillStyle(v) {}, set imageSmoothingEnabled(v) {} };
      }
    },
  );
});

const fakeCtx = () => ({
  drawImage: vi.fn(),
  fillRect: vi.fn(),
  set fillStyle(v) {},
});

describe('Interactable (base)', () => {
  it('usa tamanho padrão sem sprite e abre painel nenhum', () => {
    const it = new Interactable({ id: 'x', zone: 'ruinas', x: 10, label: 'X' });
    expect(it.width).toBe(30);
    expect(it.top).toBe(FLOOR - 30);
    expect(it.box).toEqual({ l: -5, r: 25, t: FLOOR - 30, b: FLOOR });
    expect(it.panelContent(env)).toBeNull();
    expect(it.radius).toBe(26);
  });

  it('trunca o rótulo ao espaço disponível', () => {
    const it = new Interactable({ id: 'x', zone: 'a', x: 0, label: 'a'.repeat(60) });
    expect(it.labelText(8, 2).length).toBeLessThanOrEqual(26);
  });
});

describe('tipos de interagível', () => {
  const list = world();
  const by = (kind) => list.filter((i) => i.kind === kind);

  it('cada tipo expõe kind, caixa coerente e painel próprio', () => {
    const kinds = new Set(list.map((i) => i.kind));
    expect(kinds).toEqual(
      new Set([
        'gravestone',
        'bonfire',
        'relic',
        'tomb',
        'grimoire',
        'scroll',
        'banner',
        'crow',
        'gate',
      ]),
    );
    for (const it of list) {
      expect(it.box.b).toBe(FLOOR);
      expect(it.box.t).toBeLessThan(FLOOR);
      expect(it.panelContent(env)?.kind, it.id).toBeTruthy();
    }
    expect(by('gravestone')[0].panelContent(env).kind).toBe('about');
    expect(by('bonfire')[0].panelContent(env).kind).toBe('rest');
    expect(by('relic')[0].panelContent(env).kind).toBe('relic');
    expect(by('tomb')[0].panelContent(env).kind).toBe('repo');
    expect(by('grimoire')[0].panelContent(env).kind).toBe('more');
    expect(by('crow')[0].panelContent(env).kind).toBe('contact');
  });

  it('relíquias e contatos em pedestal usam a caixa do pedestal; o portão, a do próprio sprite', () => {
    const relic = by('relic')[0];
    const scroll = by('scroll')[0];
    expect(relic).toBeInstanceOf(Relic);
    expect(relic.width).toBe(scroll.width);
    expect(by('gate')[0]).toBeInstanceOf(RuneGate);
    expect(by('gate')[0].width).not.toBe(scroll.width);
  });

  it('túmulos limitam o rótulo ao espaço entre vizinhos; os demais usam o limite geral', () => {
    const tomb = by('tomb')[0];
    expect(tomb).toBeInstanceOf(Tomb);
    expect(tomb.labelLimit(8, 2, 64)).toBeLessThan(by('gravestone')[0].labelLimit(8, 2, 64) + 1);
  });

  it('só o portão de runas não brilha perto do cavaleiro', () => {
    const t = 0.2; // seno positivo o bastante para algum ponto aparecer
    const sparklesFor = (it) => {
      const ctx = fakeCtx();
      it.draw(ctx, true, t);
      const near = ctx.fillRect.mock.calls.length;
      const far = fakeCtx();
      it.draw(far, false, t);
      return near - far.fillRect.mock.calls.length;
    };
    expect(sparklesFor(by('gate')[0])).toBe(0);
    expect(sparklesFor(by('banner')[0])).toBeGreaterThan(0);
  });

  it('kind de contato desconhecido continua acionável', () => {
    const Kind = contactClass('inexistente');
    const it = new Kind({
      id: 'c',
      zone: 'torre',
      x: 0,
      label: 'C',
      payload: { contact: profile.contacts[0] },
    });
    expect(it.radius).toBe(22);
    expect(it.panelContent(env).kind).toBe('contact');
    expect(() => it.draw(fakeCtx(), true, 0)).not.toThrow();
  });
});

describe('objeto sobre a laje do painel', () => {
  it('é o sprite do próprio objeto; o túmulo usa a lápide, que cabe na tela', () => {
    const init = { id: 'x', zone: 'z', x: 0, label: 'x' };
    const Crow = contactClass('crow');
    expect(new Crow(init).emblem).toBe(new Crow(init).sprite);
    const tomb = new Tomb(init);
    expect(tomb.emblem.height).toBeLessThan(tomb.sprite.height);
  });
});
