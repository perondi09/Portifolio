// @vitest-environment node
import { describe, it, expect } from 'vitest';
import {
  createExitTransition,
  SCENE_H,
  TRANSITION_SEAM_X,
  TRANSITION_W,
} from '../../src/art/scenes/index.js';
import { fbPixel, framebuffer } from '../helpers/framebuffer.js';

function columns(fb) {
  const cols = new Set();
  for (let y = 0; y < SCENE_H; y++)
    for (let x = 0; x < fb.w; x++) if (fbPixel(fb, x, y) !== null) cols.add(x);
  return cols;
}

describe('transição catacumbas -> torre', () => {
  it('o arco fica do lado das catacumbas e o capim/pedras perto e além da emenda', () => {
    const exit = createExitTransition();
    const a = framebuffer(TRANSITION_W, SCENE_H);
    exit.paintArch(a.ctx, TRANSITION_SEAM_X);
    const g = framebuffer(TRANSITION_W, SCENE_H);
    exit.paintGround(g.ctx, TRANSITION_SEAM_X);
    const arch = columns(a);
    const ground = columns(g);
    expect(arch.size).toBeGreaterThan(40);
    expect(ground.size).toBeGreaterThan(30);
    expect(Math.max(...arch)).toBeLessThan(TRANSITION_SEAM_X);
    expect(Math.min(...ground)).toBeGreaterThanOrEqual(TRANSITION_SEAM_X - 30);
  });

  it('é determinística', () => {
    const a = framebuffer(TRANSITION_W, SCENE_H);
    const b = framebuffer(TRANSITION_W, SCENE_H);
    createExitTransition().paintArch(a.ctx, TRANSITION_SEAM_X);
    createExitTransition().paintArch(b.ctx, TRANSITION_SEAM_X);
    expect(Buffer.from(a.px).equals(Buffer.from(b.px))).toBe(true);
  });
});
