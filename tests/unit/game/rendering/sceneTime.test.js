import { describe, expect, it } from 'vitest';
import { createTorreScene } from '../../../../src/art/scenes/index.ts';
import { lightningAt } from '../../../../src/art/scenes/torre.ts';
import { layerTime, worldDt } from '../../../../src/game/rendering/sceneTime.ts';
import { fbHash, framebuffer } from '../../../helpers/framebuffer.js';

const paint = (scene, layer, t) => {
  const fb = framebuffer();
  scene.layers[layer](fb.ctx, t);
  return fbHash(fb);
};

describe('tempo das camadas da torre', () => {
  const scene = createTorreScene();
  const at = (mode, layer, t) => layerTime(mode, 'torre', layer, t, 3);

  it('com menos movimento, corvos e trilha seguem; nuvens, raio e chuva param', () => {
    for (const layer of ['mid', 'near'])
      expect(paint(scene, layer, at('calm', layer, 1))).not.toBe(
        paint(scene, layer, at('calm', layer, 2)),
      );
    for (const layer of ['far', 'front'])
      expect(paint(scene, layer, at('calm', layer, 1))).toBe(
        paint(scene, layer, at('calm', layer, 2)),
      );
  });

  it('o relâmpago só aparece com as animações ligadas', () => {
    const bolts = (mode) => {
      let n = 0;
      for (let t = 0; t < 120; t += 0.05) if (lightningAt(at(mode, 'far', t))) n++;
      return n;
    };
    expect(bolts('full')).toBeGreaterThan(0);
    expect(bolts('calm')).toBe(0);
    expect(bolts('still')).toBe(0);
  });
});

describe('relógio do mundo', () => {
  it('só congela no modo parado', () => {
    expect(worldDt('full', 0.016)).toBe(0.016);
    expect(worldDt('calm', 0.016)).toBe(0.016);
    expect(worldDt('still', 0.016)).toBe(0);
  });
});
