import { PALETTE, TRANSPARENT } from './palette.js';

/** PRNG determinístico (mulberry32). Retorna função que gera floats em [0,1). */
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
      const color = PALETTE[ch];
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
export function renderSprite(ctx, sprite, frame, x, y, scale = 1, flip = false) {
  const rows = sprite.frames[((frame % sprite.frames.length) + sprite.frames.length) % sprite.frames.length];
  paintRows(ctx, rows, x, y, scale, flip);
}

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

/** Converte um frame num canvas (para cache). Exige ambiente com canvas. */
export function spriteToCanvas(sprite, frame, scale = 1, flip = false) {
  const canvas = makeCanvas(sprite.width * scale, sprite.height * scale);
  if (!canvas) throw new Error('spriteToCanvas requer canvas/OffscreenCanvas');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  renderSprite(ctx, sprite, frame, 0, 0, scale, flip);
  return canvas;
}

const spriteCache = new Map();
/** Versão memoizada de spriteToCanvas. */
export function getSpriteCanvas(sprite, frame, scale = 1, flip = false) {
  const key = `${sprite.name}:${frame}:${scale}:${flip ? 1 : 0}`;
  let c = spriteCache.get(key);
  if (!c) {
    c = spriteToCanvas(sprite, frame, scale, flip);
    spriteCache.set(key, c);
  }
  return c;
}

/** Índice do frame de uma animação num dado instante (segundos). */
export function animFrame(sprite, animName, time) {
  const anim = sprite.animations[animName];
  const i = Math.floor(Math.max(0, time) * anim.fps) % anim.frames.length;
  return anim.frames[i];
}

/**
 * Cache de camada estática. Em navegador, `draw` roda uma vez num canvas
 * e `blit` usa drawImage; sem canvas (testes/node), `blit` redesenha direto.
 * `draw(ctx)` deve usar coordenadas 0..w / 0..h.
 */
export function createLayerCache(w, h, draw) {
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
          const c = canvas.getContext('2d');
          c.imageSmoothingEnabled = false;
          draw(c);
        }
      }
      if (canvas) {
        ctx.drawImage(canvas, Math.round(dx), Math.round(dy));
      } else {
        ctx.save();
        ctx.translate(Math.round(dx), Math.round(dy));
        draw(ctx);
        ctx.restore();
      }
    },
  };
}

/** Configura um canvas para pixel art perfeita (sem suavização, escala inteira via CSS). */
export function setupPixelCanvas(canvas, nativeW, nativeH, cssScale) {
  canvas.width = nativeW;
  canvas.height = nativeH;
  canvas.style.width = `${nativeW * cssScale}px`;
  canvas.style.height = `${nativeH * cssScale}px`;
  canvas.style.imageRendering = 'pixelated';
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return ctx;
}
