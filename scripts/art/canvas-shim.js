import { hexToRgb } from './png.js';

/** @import { PixelCtx } from '../../src/types.js' */
/** @typedef {PixelCtx & { data: Uint8Array, fillStyle: string }} ShimCtx `data`: os pixels, em RGBA */

/**
 * Contexto 2D mínimo sobre buffer RGBA: fillStyle/fillRect/globalAlpha/save/restore/translate/scale.
 * @param {number} width
 * @param {number} height
 * @returns {ShimCtx}
 */
export function createCtx(width, height) {
  const data = new Uint8Array(width * height * 4);
  /** @type {[tx: number, ty: number, sx: number, sy: number, alpha: number][]} */
  const stack = [];
  let tx = 0, ty = 0, sx = 1, sy = 1;
  /** @type {ShimCtx} */
  const ctx = {
    data,
    fillStyle: '#000000',
    globalAlpha: 1,
    save() { stack.push([tx, ty, sx, sy, ctx.globalAlpha]); },
    restore() { [tx, ty, sx, sy, ctx.globalAlpha] = /** @type {typeof stack[number]} */ (stack.pop()); },
    translate(x, y) { tx += x * sx; ty += y * sy; },
    scale(x, y) { sx *= x; sy *= y; },
    fillRect(x, y, w, h) {
      const [r, g, b] = hexToRgb(ctx.fillStyle);
      const a = ctx.globalAlpha;
      const x0 = Math.max(0, Math.round(tx + x * sx));
      const y0 = Math.max(0, Math.round(ty + y * sy));
      const x1 = Math.min(width, Math.round(tx + (x + w) * sx));
      const y1 = Math.min(height, Math.round(ty + (y + h) * sy));
      for (let j = y0; j < y1; j++) {
        for (let i = x0; i < x1; i++) {
          const o = (j * width + i) * 4;
          if (a >= 1) {
            data[o] = r; data[o + 1] = g; data[o + 2] = b; data[o + 3] = 255;
          } else {
            data[o] = Math.round(data[o] * (1 - a) + r * a);
            data[o + 1] = Math.round(data[o + 1] * (1 - a) + g * a);
            data[o + 2] = Math.round(data[o + 2] * (1 - a) + b * a);
            data[o + 3] = 255;
          }
        }
      }
    },
  };
  return ctx;
}
