import { PALETTE, TRANSPARENT } from './palette.js';

/** @import { Color, Ctx2D, LayerCache, PixelCtx, Rng, Sprite } from '../types.ts' */

/**
 * PRNG determinístico (mulberry32). Retorna função que gera floats em [0,1).
 * @param {number} seed
 * @returns {Rng}
 */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Pinta linhas de caracteres (uma por pixel) agrupando corridas da mesma cor,
 * o que reduz drasticamente o número de fillRect.
 * @param {PixelCtx} ctx
 * @param {string[]} rows
 * @param {number} x
 * @param {number} y
 * @param {number} [scale]
 * @param {boolean} [flip]
 */
export function paintRows(ctx, rows, x, y, scale = 1, flip = false) {
  const ox = Math.round(x);
  const oy = Math.round(y);
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    const w = row.length;
    let c = 0;
    while (c < w) {
      const ch = row[c];
      if (ch === TRANSPARENT || ch === ' ') {
        c++;
        continue;
      }
      let end = c + 1;
      while (end < w && row[end] === ch) end++;
      const color = PALETTE[/** @type {Color} */ (ch)];
      if (color) {
        ctx.fillStyle = color;
        const px = flip ? ox + (w - end) * scale : ox + c * scale;
        ctx.fillRect(px, oy + r * scale, (end - c) * scale, scale);
      }
      c = end;
    }
  }
}

/**
 * Desenha um frame de sprite. `flip` espelha horizontalmente (olhar para a esquerda).
 * @param {PixelCtx} ctx
 * @param {Sprite} sprite
 * @param {number} frame
 * @param {number} x
 * @param {number} y
 * @param {number} [scale]
 * @param {boolean} [flip]
 */
export function renderSprite(ctx, sprite, frame, x, y, scale = 1, flip = false) {
  const rows = sprite.frames[((frame % sprite.frames.length) + sprite.frames.length) % sprite.frames.length];
  paintRows(ctx, rows, x, y, scale, flip);
}

/**
 * @param {number} w
 * @param {number} h
 */
function makeCanvas(w, h) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  return null;
}

/**
 * Converte um frame num canvas (para cache). Exige ambiente com canvas.
 * @param {Sprite} sprite
 * @param {number} frame
 * @param {number} [scale]
 * @param {boolean} [flip]
 */
function spriteToCanvas(sprite, frame, scale = 1, flip = false) {
  const canvas = makeCanvas(sprite.width * scale, sprite.height * scale);
  if (!canvas) throw new Error('spriteToCanvas requer canvas/OffscreenCanvas');
  const ctx = /** @type {Ctx2D} */ (canvas.getContext('2d'));
  ctx.imageSmoothingEnabled = false;
  renderSprite(ctx, sprite, frame, 0, 0, scale, flip);
  return canvas;
}

/** @type {Map<string, OffscreenCanvas | HTMLCanvasElement>} */
const spriteCache = new Map();
/**
 * Versão memoizada de spriteToCanvas.
 * @param {Sprite} sprite
 * @param {number} frame
 * @param {number} [scale]
 * @param {boolean} [flip]
 */
export function getSpriteCanvas(sprite, frame, scale = 1, flip = false) {
  const key = `${sprite.name}:${frame}:${scale}:${flip ? 1 : 0}`;
  let c = spriteCache.get(key);
  if (!c) {
    c = spriteToCanvas(sprite, frame, scale, flip);
    spriteCache.set(key, c);
  }
  return c;
}

/**
 * Índice do frame de uma animação num dado instante (segundos).
 * @template {string} A
 * @param {Sprite<A>} sprite
 * @param {NoInfer<A>} animName
 * @param {number} time
 */
export function animFrame(sprite, animName, time) {
  const anim = sprite.animations[animName];
  const i = Math.floor(Math.max(0, time) * anim.fps) % anim.frames.length;
  return anim.frames[i];
}

/**
 * Cache de camada estática. Em navegador, `draw` roda uma vez num canvas
 * e `blit` usa drawImage; sem canvas (testes/node), `blit` redesenha direto.
 * `draw(ctx)` deve usar coordenadas 0..w / 0..h.
 * @param {number} w
 * @param {number} h
 * @param {(ctx: PixelCtx) => void} draw
 * @returns {LayerCache}
 */
export function createLayerCache(w, h, draw) {
  /** @type {OffscreenCanvas | HTMLCanvasElement | null | undefined} */
  let canvas;
  let tried = false;
  return {
    width: w,
    height: h,
    blit(ctx, dx = 0, dy = 0) {
      if (!tried) {
        tried = true;
        canvas = makeCanvas(w, h);
        if (canvas) {
          const c = /** @type {Ctx2D} */ (canvas.getContext('2d'));
          c.imageSmoothingEnabled = false;
          draw(c);
        }
      }
      if (canvas) {
        /** @type {Ctx2D} */ (ctx).drawImage(canvas, Math.round(dx), Math.round(dy));
      } else {
        ctx.save();
        ctx.translate(Math.round(dx), Math.round(dy));
        draw(ctx);
        ctx.restore();
      }
    },
  };
}
