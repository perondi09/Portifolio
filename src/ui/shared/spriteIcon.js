import { getSpriteCanvas } from '../../art/render.js';
import { el } from './dom.js';

/** @import { Ctx2D, Sprite } from '../../types.ts' */

/**
 * `<canvas>` decorativo com um quadro do sprite em tamanho nativo; o CSS o amplia.
 * @param {Sprite} sprite
 * @param {string} className
 * @param {number} [frame]
 */
export function spriteIcon(sprite, className, frame = 0) {
  const canvas = el('canvas', className);
  canvas.width = sprite.width;
  canvas.height = sprite.height;
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = /** @type {Ctx2D} */ (canvas.getContext('2d'));
  ctx.drawImage(getSpriteCanvas(sprite, frame, 1, false), 0, 0);
  return canvas;
}
