import { getSpriteCanvas } from '../../art/render.ts';
import { el } from './dom.ts';
import type { Ctx2D, Sprite } from '../../types.ts';

/** `<canvas>` decorativo com um quadro do sprite em tamanho nativo; o CSS o amplia. */
export function spriteIcon(sprite: Sprite, className: string, frame = 0) {
  const canvas = el('canvas', className);
  canvas.width = sprite.width;
  canvas.height = sprite.height;
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d') as Ctx2D;
  ctx.drawImage(getSpriteCanvas(sprite, frame, 1, false), 0, 0);
  return canvas;
}
