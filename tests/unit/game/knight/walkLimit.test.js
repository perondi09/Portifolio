import { describe, expect, it } from 'vitest';
import { computeViewport } from '../../../../src/engine/viewport.ts';
import { layoutWorld } from '../../../../src/engine/world.ts';
import { MAX_LEFT_LIMIT, padLimit } from '../../../../src/game/knight/walkLimit.js';
import { buildInteractables } from '../../../../src/game/world/interactables.js';
import { profile } from '../../../../src/data/profile.ts';

const pad = (cssH, size = 56) => ({ right: 138, top: cssH - 14 - size });

describe('começo do mundo com setas de toque', () => {
  it('celular deitado: o cavaleiro para à direita das setas, em qualquer densidade', () => {
    for (const [w, h, dpr] of [
      [740, 360, 1],
      [740, 360, 3],
      [844, 390, 1],
      [844, 390, 3],
    ]) {
      const vp = computeViewport(w, h, dpr);
      const x = padLimit(pad(h), vp);
      expect(((x - 16) * vp.scale) / dpr).toBeGreaterThanOrEqual(138);
      expect(x).toBeLessThanOrEqual(MAX_LEFT_LIMIT);
    }
  });

  it('celular em pé e computador: nada muda', () => {
    expect(padLimit(pad(700, 68), computeViewport(375, 700, 1))).toBe(0);
    expect(padLimit(null, computeViewport(1280, 720, 1))).toBe(0);
  });

  it('nenhum objeto, nem o lugar de sentar, fica fora de alcance', () => {
    expect(padLimit({ right: 400, top: 0 }, computeViewport(568, 320, 1))).toBe(MAX_LEFT_LIMIT);
    const xs = buildInteractables(layoutWorld(0), profile).map((it) => it.x);
    expect(Math.min(...xs) - 24).toBeGreaterThan(MAX_LEFT_LIMIT);
  });
});
