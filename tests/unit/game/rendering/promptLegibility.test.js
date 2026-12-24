// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { PALETTE } from '../../../../src/art/palette.ts';
import { PLATE_ALPHA, PROMPT_BLINK_MIN, promptAlpha } from '../../../../src/game/rendering/spacing.js';

describe('legibilidade do aviso sobre o cenário', () => {
  const lum = (hex) => {
    const c = [1, 3, 5].map((i) => {
      const v = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const mix = (a, b, t) => {
    const n = (h) => [1, 3, 5].map((i) => Number.parseInt(h.slice(i, i + 2), 16));
    const [ra, rb] = [n(a), n(b)];
    return `#${ra
      .map((v, i) =>
        Math.round(v * t + rb[i] * (1 - t))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')}`;
  };
  const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);

  it('o aviso mais apagado do piscar continua ≥ 4,5:1 sobre a placa, mesmo sobre o fundo mais claro', () => {
    expect(promptAlpha(0)).toBeGreaterThanOrEqual(PROMPT_BLINK_MIN);
    for (let t = 0; t < 4; t += 0.05)
      expect(promptAlpha(t)).toBeGreaterThanOrEqual(PROMPT_BLINK_MIN - 1e-9);
    for (const bg of [PALETTE.x, PALETTE.l, PALETTE.f]) {
      const plate = mix(PALETTE.k, bg, PLATE_ALPHA);
      for (const [text, a] of [
        [PALETTE.y, PROMPT_BLINK_MIN],
        [PALETTE.x, 1],
      ]) {
        expect(ratio(mix(text, plate, a), plate)).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});
