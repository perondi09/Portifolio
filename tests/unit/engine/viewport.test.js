import { describe, it, expect } from 'vitest';
import { computeViewport, detectTouch, MIN_VIEW_W, WORLD_H } from '../../../src/engine/viewport.ts';
import { labelSizes, TEXT_MARGIN } from '../../../src/engine/labels.ts';
import { centeredSpan } from '../../helpers/layout.js';

describe('computeViewport: escala e largura nativa por aparelho', () => {
  const cases = [
    // [descrição, cssW, cssH, dpr, scale, viewW]
    ['celular em pé 375x812', 375, 812, 1, 2, 188],
    ['celular em pé 375x812 @2x', 375, 812, 2, 4, 188],
    ['celular em pé 375x812 @3x', 375, 812, 3, 7, 161],
    ['celular deitado 812x375', 812, 375, 1, 2, 406],
    ['celular deitado 812x375 @3x', 812, 375, 3, 6, 406],
    ['desktop 1024x768', 1024, 768, 1, 4, 256],
    ['desktop 1280x800', 1280, 800, 1, 4, 320],
    ['desktop 1920x1080', 1920, 1080, 1, 6, 320],
  ];
  for (const [name, w, h, dpr, scale, viewW] of cases) {
    it(`${name}: escala ${scale}, largura nativa ${viewW}`, () => {
      const v = computeViewport(w, h, dpr);
      expect(v.scale).toBe(scale);
      expect(v.viewW).toBe(viewW);
      expect(v.viewW).toBeGreaterThanOrEqual(MIN_VIEW_W);
      expect(v.offsetY).toBeGreaterThanOrEqual(0);
      expect(v.offsetY * 2 + WORLD_H * v.scale).toBeLessThanOrEqual(v.pxH);
    });
  }

  it('em pé o celular fica sempre em 2x ou mais (CSS) a partir de 320 px de largura', () => {
    for (let w = 320; w <= 480; w += 10) {
      for (const dpr of [1, 2, 3]) {
        const v = computeViewport(w, 700, dpr);
        expect(v.scale / dpr, `${w}@${dpr}`).toBeGreaterThanOrEqual(2 - 1e-9);
      }
    }
  });

  it('desktop não muda: a escala vem só da altura', () => {
    expect(computeViewport(1024, 768).scale).toBe(Math.floor(768 / WORLD_H));
    expect(computeViewport(1280, 800).scale).toBe(Math.floor(800 / WORLD_H));
  });

  it('nome e cargo cabem na tela no celular em pé', () => {
    for (const dpr of [1, 2, 3]) {
      const v = computeViewport(375, 812, dpr);
      const { big, small } = labelSizes(v.scale, v.dpr);
      for (const [str, size] of [
        ['Guilherme Perondi', big],
        ['Engenheiro de Software', small],
      ]) {
        const { left, right } = centeredSpan(str, v.viewW / 2, 0, size, v.scale);
        expect(left, `${str}@${dpr}`).toBeGreaterThanOrEqual(TEXT_MARGIN);
        expect(right, `${str}@${dpr}`).toBeLessThanOrEqual(v.viewW - TEXT_MARGIN);
      }
    }
  });
});

describe('labelSizes: legibilidade em telas pequenas', () => {
  it('celular @3x tem texto de mundo de pelo menos 9 px CSS; desktop não muda', () => {
    expect(labelSizes(7, 3).small / 3).toBeGreaterThanOrEqual(9);
    expect(labelSizes(4, 1)).toEqual({ big: 24, small: 16 });
    expect(labelSizes(6, 1)).toEqual({ big: 32, small: 16 });
  });
});

describe('detectTouch', () => {
  it('ponteiro grosso liga o toque em qualquer orientação ou largura', () => {
    expect(detectTouch({ coarse: true })).toBe(true);
  });
  it('sem hover e com pontos de toque também liga (celular deitado)', () => {
    expect(detectTouch({ hoverNone: true, maxTouchPoints: 5 })).toBe(true);
  });
  it('?touch força', () => {
    expect(detectTouch({ forced: true })).toBe(true);
  });
  it('desktop com mouse não liga, mesmo com tela sensível ao toque', () => {
    expect(detectTouch({})).toBe(false);
    expect(detectTouch({ maxTouchPoints: 10 })).toBe(false);
  });
});
