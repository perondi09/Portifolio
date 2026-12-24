/**
 * Contexto 2D falso que rasteriza fillRect num framebuffer RGB (sem canvas).
 * Permite comparar a imagem final de uma cena independentemente da ordem de chamadas.
 */
export function framebuffer(w = 320, h = 180) {
  const px = new Uint8Array(w * h * 4); // r,g,b,coberto
  const stack: [tx: number, ty: number, alpha: number][] = [];
  let tx = 0;
  let ty = 0;
  const ctx = {
    fillStyle: '#000000',
    globalAlpha: 1,
    imageSmoothingEnabled: false,
    save() {
      stack.push([tx, ty, ctx.globalAlpha]);
    },
    restore() {
      [tx, ty, ctx.globalAlpha] = stack.pop() as (typeof stack)[number];
    },
    translate(x: number, y: number) {
      tx += x;
      ty += y;
    },
    scale() {},
    clearRect() {},
    drawImage() {
      throw new Error('drawImage inesperado sem canvas');
    },
    fillRect(x: number, y: number, rw: number, rh: number) {
      const c = Number.parseInt(String(ctx.fillStyle).slice(1), 16);
      const rgb = [(c >> 16) & 255, (c >> 8) & 255, c & 255];
      const a = ctx.globalAlpha;
      const x0 = Math.max(0, x + tx);
      const y0 = Math.max(0, y + ty);
      const x1 = Math.min(w, x + tx + rw);
      const y1 = Math.min(h, y + ty + rh);
      for (let j = y0; j < y1; j++) {
        for (let i = x0; i < x1; i++) {
          const o = (j * w + i) * 4;
          for (let k = 0; k < 3; k++) px[o + k] = a >= 1 ? rgb[k] : Math.round(px[o + k] * (1 - a) + rgb[k] * a);
          px[o + 3] = 1;
        }
      }
    },
  };
  return { ctx, px, w, h };
}
export type Framebuffer = ReturnType<typeof framebuffer>;

/** Hash FNV-1a do conteúdo do framebuffer. */
export function fbHash(fb: Framebuffer) {
  let h = 2166136261;
  for (const v of fb.px) h = Math.imul(h ^ v, 16777619) >>> 0;
  return h;
}

/** Cor ('r,g,b') do pixel, ou null se nunca foi pintado. */
export function fbPixel(fb: Framebuffer, x: number, y: number) {
  const o = (y * fb.w + x) * 4;
  return fb.px[o + 3] ? `${fb.px[o]},${fb.px[o + 1]},${fb.px[o + 2]}` : null;
}
