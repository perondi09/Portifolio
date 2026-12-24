import { describe, expect, it } from 'vitest';
import { layoutWorld } from '../../../../src/engine/world.ts';
import { profileFor } from '../../../../src/data/localize.ts';
import { Game } from '../../../../src/game/Game.ts';
import { WorldReactions } from '../../../../src/game/world/WorldReactions.ts';
import { buildInteractables } from '../../../../src/game/world/interactables.ts';
import { calloutBox } from '../../../../src/game/rendering/spacing.ts';
import { crow as crowSprite } from '../../../../src/art/sprites/index.ts';
import { fakeGame } from '../../../helpers/fakeGame.ts';
import { overlaps } from '../../../helpers/layout.ts';

const DT = 1 / 60;
const FAR = -1000;

function world() {
  const layout = layoutWorld(3);
  return { layout, reactions: new WorldReactions(layout) };
}

/** Deixa o tempo correr com o cavaleiro em `x`; `at(i)` permite movê-lo. */
function run(reactions, seconds, { x = FAR, vx = 0, step = false, calm = false, at } = {}) {
  for (let i = 0; i < Math.round(seconds / DT); i++)
    reactions.tick(DT, { x: at ? at(i) : x, vx, step, calm });
}

describe('corvo de enfeite', () => {
  it('fica no poleiro com o cavaleiro longe', () => {
    const { reactions } = world();
    run(reactions, 5);
    for (const c of reactions.crows)
      expect(c).toMatchObject({ flying: false, x: c.home.x, y: c.home.y });
  });

  it('levanta voo para longe do cavaleiro e some por cima da tela', () => {
    const { reactions } = world();
    const [c] = reactions.crows;
    const x = c.home.x - 20;
    run(reactions, 0.5, { x });
    expect(c.flying).toBe(true);
    expect(c.x).toBeGreaterThan(c.home.x);
    expect(c.y).toBeLessThan(c.home.y);
    run(reactions, 4, { x });
    expect(c.y).toBeLessThan(0);
    expect(c.gone).toBe(true);
  });

  it('só volta depois de um tempo com ele longe, e pousa no mesmo lugar', () => {
    const { reactions } = world();
    const [c] = reactions.crows;
    run(reactions, 4, { x: c.home.x });
    run(reactions, 30, { x: c.home.x + 60 }); // perto demais para voltar
    expect(c.gone).toBe(true);
    run(reactions, 1);
    expect(c.gone).toBe(true);
    run(reactions, 12);
    expect(c).toMatchObject({ flying: false, x: c.home.x, y: c.home.y });
  });

  it('desiste do pouso, sem saltar, se ele chega perto no meio da volta', () => {
    const { reactions } = world();
    const [c] = reactions.crows;
    run(reactions, 4, { x: c.home.x });
    while (c.gone) run(reactions, DT);
    run(reactions, 1);
    const before = { x: c.x, y: c.y };
    run(reactions, DT, { x: c.home.x });
    expect(Math.hypot(c.x - before.x, c.y - before.y)).toBeLessThan(6);
    run(reactions, 4, { x: c.home.x });
    expect(c.gone).toBe(true);
  });

  it('com movimento reduzido não voa: só vira a cabeça para ele', () => {
    const { reactions } = world();
    const [c] = reactions.crows;
    run(reactions, 3, { x: c.home.x - 10, calm: true });
    expect(c.flying).toBe(false);
    expect(c.facing).toBe(-1);
    run(reactions, 1, { x: c.home.x + 10, calm: true });
    expect(c.facing).toBe(1);
  });

  it('pousado, não encosta em objeto nem em texto, com 0 a 6 projetos e nos dois idiomas', () => {
    for (const lang of ['pt', 'en'])
      for (let n = 0; n <= 6; n++) {
        const layout = layoutWorld(n);
        const items = buildInteractables(layout, profileFor(lang), []);
        for (const { home } of new WorldReactions(layout).crows) {
          const half = crowSprite.width / 2;
          const box = {
            l: home.x - half,
            r: home.x + half,
            t: home.y - crowSprite.height,
            b: home.y,
          };
          for (const it of items) {
            expect(overlaps(box, it.box), it.id).toBe(false);
            for (const scale of [2, 3, 4])
              expect(overlaps(box, calloutBox(it, { scale })), it.id).toBe(false);
          }
        }
      }
  });
});

describe('grama', () => {
  it('dobra no sentido da caminhada e volta ao lugar', () => {
    const { reactions } = world();
    const [tuft, , far] = reactions.tufts;
    run(reactions, 0.25, { x: tuft.x, vx: 60 });
    expect(tuft.bend).toBeGreaterThan(0.4);
    expect(far.bend).toBe(0);
    run(reactions, 3);
    expect(tuft.bend).toBe(0);
    run(reactions, 0.25, { x: tuft.x, vx: -60 });
    expect(tuft.bend).toBeLessThan(-0.4);
  });

  it('balança para o outro lado antes de parar, sem nunca passar do limite', () => {
    const { reactions } = world();
    const [tuft] = reactions.tufts;
    run(reactions, 0.4, { x: tuft.x, vx: 60 });
    let min = 0;
    for (let i = 0; i < 120; i++) {
      run(reactions, DT);
      min = Math.min(min, tuft.bend);
    }
    expect(min).toBeLessThan(-0.05);
    for (let i = 0; i < 200; i++) {
      reactions.tick(0.05, { x: tuft.x, vx: i % 2 ? 60 : -60, step: false, calm: false });
      expect(Math.abs(tuft.bend)).toBeLessThanOrEqual(1);
    }
  });

  it('também dobra com movimento reduzido', () => {
    const { reactions } = world();
    const [tuft] = reactions.tufts;
    run(reactions, 0.25, { x: tuft.x, vx: 60, calm: true });
    expect(tuft.bend).toBeGreaterThan(0.4);
  });

  it('nasce só nos vãos entre os objetos', () => {
    const layout = layoutWorld(3);
    const items = buildInteractables(layout, profileFor('pt'), []);
    for (const { x } of new WorldReactions(layout).tufts)
      for (const it of items)
        expect(x + 3 <= it.box.l || x - 3 >= it.box.r, `${x} ${it.id}`).toBe(true);
  });
});

describe('poças', () => {
  const active = (reactions) => reactions.ripples.filter((r) => r.active);

  it('ondula quando ele pisa dentro e some em seguida', () => {
    const { reactions } = world();
    const [, puddle] = reactions.puddles;
    run(reactions, DT, { x: puddle.x + 4, step: true });
    expect(active(reactions)).toHaveLength(1);
    expect(active(reactions)[0]).toMatchObject({ x: puddle.x + 4, puddle, small: false });
    run(reactions, 2);
    expect(active(reactions)).toHaveLength(0);
  });

  it('não ondula sem passo nem fora da poça', () => {
    const { reactions } = world();
    const [, puddle] = reactions.puddles;
    run(reactions, 1, { x: puddle.x });
    run(reactions, 1, { x: puddle.x + puddle.half + 2, step: true });
    expect(active(reactions)).toHaveLength(0);
  });

  it('com movimento reduzido a onda é a pequena', () => {
    const { reactions } = world();
    run(reactions, DT, { x: reactions.puddles[1].x, step: true, calm: true });
    expect(active(reactions)[0].small).toBe(true);
  });

  it('reaproveita um número fixo de ondas', () => {
    const { reactions } = world();
    const { ripples } = reactions;
    const objects = [...ripples];
    run(reactions, 2, { x: reactions.puddles[1].x, step: true });
    expect(reactions.ripples).toBe(ripples);
    expect([...ripples]).toEqual(objects);
  });
});

describe('ligação com o jogo', () => {
  const update = (g, seconds) => {
    for (let i = 0; i < seconds * 60; i++) g.update(DT);
  };

  it('o corvo foge no modo completo e nada reage com tudo parado', () => {
    for (const [mode, flies] of [
      ['full', true],
      ['calm', false],
      ['still', false],
    ]) {
      const g = fakeGame(Game);
      g.motion = { mode, reduced: mode !== 'full' };
      const [c] = g.reactions.crows;
      g.knight.x = c.home.x - 15;
      update(g, 1);
      expect(c.flying, mode).toBe(flies);
    }
  });

  it('andando na grama ela dobra, menos com tudo parado', () => {
    for (const [mode, bends] of [
      ['full', true],
      ['calm', true],
      ['still', false],
    ]) {
      const g = fakeGame(Game);
      g.motion = { mode, reduced: mode !== 'full' };
      const [tuft] = g.reactions.tufts;
      g.knight.x = tuft.x - 12;
      g.input.dir = 1;
      let most = 0;
      for (let i = 0; i < 60; i++) {
        g.update(DT);
        most = Math.max(most, tuft.bend);
      }
      expect(most > 0.3, mode).toBe(bends);
    }
  });

  it('quando os projetos chegam, as reações acompanham o novo lugar da trilha', () => {
    const g = fakeGame(Game);
    g.setRepos([{ name: 'BeShuffle', url: 'https://github.com/a/b' }]);
    const torre = g.layout.zones[2];
    expect(g.reactions.puddles[0].x).toBeGreaterThan(torre.x);
    expect(g.reactions.puddles[0].x).toBeLessThan(torre.x + torre.width);
  });
});
