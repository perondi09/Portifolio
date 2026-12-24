import { describe, expect, it } from 'vitest';
import { profile } from '../../../../src/data/profile.ts';
import { nearestInteractable } from '../../../../src/engine/interactions.ts';
import { CAMPFIRE_X, layoutWorld } from '../../../../src/engine/world.ts';
import { Knight } from '../../../../src/game/knight/Knight.js';
import { REST_DISTANCE, Rest } from '../../../../src/game/knight/Rest.js';
import { buildInteractables } from '../../../../src/game/world/interactables.js';

const layout = layoutWorld(0);
const items = buildInteractables(layout, profile, []);
const bonfire = items.find((it) => it.kind === 'bonfire');

/** Roda o descanso até o fim; devolve o cavaleiro e quantas vezes o descanso se completou. */
function sitDown(x) {
  const k = new Knight(x);
  const rest = new Rest();
  rest.start(bonfire, k);
  let rested = 0;
  for (let i = 0; i < 300; i++) {
    k.move(rest.axis(k), 1 / 60, layout.minX, layout.maxX);
    if (rest.tick(1 / 60, k)) rested++;
  }
  return { k, rest, rested };
}

describe('descansar na fogueira', () => {
  it('a fogueira tem alcance próprio e não pega o cavaleiro onde ele nasce', () => {
    expect(bonfire.x).toBe(CAMPFIRE_X);
    expect(nearestInteractable(CAMPFIRE_X + REST_DISTANCE, items)).toBe(bonfire);
    expect(nearestInteractable(layout.spawnX, items)).not.toBe(bonfire);
  });

  it.each([
    ['direita', CAMPFIRE_X + 10, 1],
    ['esquerda', CAMPFIRE_X - 3, -1],
  ])('vai até o lado do fogo (%s), vira para ele, senta e descansa uma vez', (_, x, side) => {
    const { k, rest, rested } = sitDown(x);
    expect(k.x).toBe(CAMPFIRE_X + side * REST_DISTANCE);
    expect(k.facing).toBe(-side);
    expect(k.anim).toBe('rest');
    expect(rest.active).toBe(true);
    expect(rested).toBe(1);
  });

  it('só levanta depois de sentado, quando a pessoa anda', () => {
    const rest = new Rest();
    const k = new Knight(CAMPFIRE_X + 5);
    rest.start(bonfire, k);
    expect(rest.wake(1)).toBe(false);
    const done = sitDown(CAMPFIRE_X + 5).rest;
    expect(done.wake(0)).toBe(false);
    expect(done.wake(1)).toBe(true);
    expect(done.active).toBe(false);
  });
});
