import { PALETTE } from '../../art/palette.ts';
import { getSpriteCanvas } from '../../art/render.ts';

/** @import { Ctx2D, PixelCtx, Sprite } from '../../types.ts' */

/**
 * Desenha um frame de sprite (em px nativos, arredondados) no contexto.
 * @param {Ctx2D} ctx
 * @param {Sprite} sprite
 * @param {number} frame
 * @param {number} x
 * @param {number} y
 * @param {boolean} [flip]
 */
export function blit(ctx, sprite, frame, x, y, flip = false) {
  ctx.drawImage(getSpriteCanvas(sprite, frame, 1, flip), Math.round(x), Math.round(y));
}

/**
 * Sombra de contato: elipse achatada de borda pontilhada sob os pés/base, centrada em `cx`.
 * `floor` = linha logo abaixo dos pés.
 * @param {PixelCtx} ctx
 * @param {number} cx
 * @param {number} floor
 * @param {number} width
 */
export function groundShadow(ctx, cx, floor, width) {
  ctx.fillStyle = PALETTE.k;
  const left = Math.round(cx - width / 2);
  [0, 2, 6].forEach((inset, row) => {
    const y = floor - 1 + row;
    const w = width - inset * 2;
    if (w <= 0) return;
    ctx.fillRect(left + inset, y, w, 1);
    // borda pontilhada: a sombra se dissolve no chão
    for (const d of [2, 4]) {
      ctx.fillRect(left + inset - d + (row & 1), y, 1, 1);
      ctx.fillRect(left + inset + w - 1 + d - (row & 1), y, 1, 1);
    }
  });
}

const SPARKLES = [
  [-12, 6, 0],
  [11, 14, 1.7],
  [-6, -4, 3.1],
  [8, 0, 4.4],
];

/**
 * Pontinhos de brilho para objetos sem frame de destaque.
 * @param {PixelCtx} ctx
 * @param {number} cx
 * @param {number} top
 * @param {number} t
 */
export function sparkles(ctx, cx, top, t) {
  ctx.fillStyle = PALETTE.f;
  for (const [dx, dy, ph] of SPARKLES) {
    if (Math.sin(t * 5 + ph) < 0.1) continue;
    const x = Math.round(cx + dx);
    const y = Math.round(top + dy);
    ctx.fillRect(x, y - 1, 1, 3);
    ctx.fillRect(x - 1, y, 3, 1);
  }
}

/** Runa de bifurcação (fork): pequeno "Y" ciano com contorno, sobre o portal, na paleta da arte. */
const FORK_RUNE = ['x.x', 'x.x', 'xxx', '.x.', '.x.'];

/**
 * @param {PixelCtx} ctx
 * @param {number} cx
 * @param {number} top
 */
export function forkRune(ctx, cx, top) {
  const x0 = Math.round(cx) - 1;
  const y0 = Math.round(top) - FORK_RUNE.length - 2;
  /** @type {(fn: (x: number, y: number) => void) => void} */
  const eachPixel = (fn) => {
    for (let j = 0; j < FORK_RUNE.length; j++)
      for (let i = 0; i < 3; i++) if (FORK_RUNE[j][i] !== '.') fn(x0 + i, y0 + j);
  };
  ctx.fillStyle = PALETTE.k;
  eachPixel((x, y) => {
    ctx.fillRect(x - 1, y, 3, 1);
    ctx.fillRect(x, y - 1, 1, 3);
  });
  ctx.fillStyle = PALETTE.c;
  eachPixel((x, y) => ctx.fillRect(x, y, 1, 1));
}
