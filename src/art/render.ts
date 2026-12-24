import { PALETTE, TRANSPARENT } from './palette.ts';
import type { Color, Ctx2D, LayerCache, PixelCtx, Rng, Sprite } from '../types.ts';

/** PRNG determinístico (mulberry32). Retorna função que gera floats em [0,1). */
export function mulberry32(seed: number): Rng {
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
 */
export function paintRows(ctx: PixelCtx, rows: string[], x: number, y: number, scale = 1, flip = false) {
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
      const color = PALETTE[ch as Color];
      if (color) {
        ctx.fillStyle = color;
        const px = flip ? ox + (w - end) * scale : ox + c * scale;
        ctx.fillRect(px, oy + r * scale, (end - c) * scale, scale);
      }
      c = end;
    }
  }
}

/** Desenha um frame de sprite. `flip` espelha horizontalmente (olhar para a esquerda). */
export function renderSprite(
  ctx: PixelCtx,
  sprite: Sprite,
  frame: number,
  x: number,
  y: number,
  scale = 1,
  flip = false,
) {
  const rows = sprite.frames[((frame % sprite.frames.length) + sprite.frames.length) % sprite.frames.length];
  paintRows(ctx, rows, x, y, scale, flip);
}

function makeCanvas(w: number, h: number) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  return null;
}

/** Converte um frame num canvas (para cache). Exige ambiente com canvas. */
function spriteToCanvas(sprite: Sprite, frame: number, scale = 1, flip = false) {
  const canvas = makeCanvas(sprite.width * scale, sprite.height * scale);
  if (!canvas) throw new Error('spriteToCanvas requer canvas/OffscreenCanvas');
  const ctx = canvas.getContext('2d') as Ctx2D;
  ctx.imageSmoothingEnabled = false;
  renderSprite(ctx, sprite, frame, 0, 0, scale, flip);
  return canvas;
}

const spriteCache: Map<string, OffscreenCanvas | HTMLCanvasElement> = new Map();
/** Versão memoizada de spriteToCanvas. */
export function getSpriteCanvas(sprite: Sprite, frame: number, scale = 1, flip = false) {
  const key = `${sprite.name}:${frame}:${scale}:${flip ? 1 : 0}`;
  let c = spriteCache.get(key);
  if (!c) {
    c = spriteToCanvas(sprite, frame, scale, flip);
    spriteCache.set(key, c);
  }
  return c;
}

/** Índice do frame de uma animação num dado instante (segundos). */
export function animFrame<A extends string>(sprite: Sprite<A>, animName: NoInfer<A>, time: number) {
  const anim = sprite.animations[animName];
  const i = Math.floor(Math.max(0, time) * anim.fps) % anim.frames.length;
  return anim.frames[i];
}

/**
 * Cache de camada estática. Em navegador, `draw` roda uma vez num canvas
 * e `blit` usa drawImage; sem canvas (testes/node), `blit` redesenha direto.
 * `draw(ctx)` deve usar coordenadas 0..w / 0..h.
 */
export function createLayerCache(w: number, h: number, draw: (ctx: PixelCtx) => void): LayerCache {
  let canvas: OffscreenCanvas | HTMLCanvasElement | null | undefined;
  let tried = false;
  return {
    width: w,
    height: h,
    blit(ctx, dx = 0, dy = 0) {
      if (!tried) {
        tried = true;
        canvas = makeCanvas(w, h);
        if (canvas) {
          const c = canvas.getContext('2d') as Ctx2D;
          c.imageSmoothingEnabled = false;
          draw(c);
        }
      }
      if (canvas) {
        (ctx as Ctx2D).drawImage(canvas, Math.round(dx), Math.round(dy));
      } else {
        ctx.save();
        ctx.translate(Math.round(dx), Math.round(dy));
        draw(ctx);
        ctx.restore();
      }
    },
  };
}
