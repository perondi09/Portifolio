// @vitest-environment node
import { describe, it, expect } from 'vitest';
import {
  createExitTransition,
  SCENE_H,
  TRANSITION_SEAM_X,
  TRANSITION_W,
} from '../../../src/art/scenes/index.js';
import { DOOR_KEEPOUT } from '../../../src/engine/world.js';
import { fbPixel, framebuffer } from '../../helpers/framebuffer.js';

function columns(fb) {
  const cols = new Set();
  for (let y = 0; y < SCENE_H; y++)
    for (let x = 0; x < fb.w; x++) if (fbPixel(fb, x, y) !== null) cols.add(x);
  return cols;
}

describe('descampado depois da porta de saída (catacumbas -> torre)', () => {
  it('pedras e capim ficam além da faixa das portas, nunca sobre elas', () => {
    const g = framebuffer(TRANSITION_W, SCENE_H);
    createExitTransition().paintGround(g.ctx, TRANSITION_SEAM_X);
    const ground = columns(g);
    expect(ground.size).toBeGreaterThan(25);
    expect(Math.min(...ground)).toBeGreaterThanOrEqual(TRANSITION_SEAM_X + DOOR_KEEPOUT);
  });

  it('é determinística', () => {
    const a = framebuffer(TRANSITION_W, SCENE_H);
    const b = framebuffer(TRANSITION_W, SCENE_H);
    createExitTransition().paintGround(a.ctx, TRANSITION_SEAM_X);
    createExitTransition().paintGround(b.ctx, TRANSITION_SEAM_X);
    expect(Buffer.from(a.px).equals(Buffer.from(b.px))).toBe(true);
  });
});
