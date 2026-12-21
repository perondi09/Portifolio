export const WORLD_H = 180;
export const MIN_VIEW_W = 256;

/**
 * Escala inteira do mundo (180px de altura) para o canvas, com letterbox vertical.
 * `scale` nunca deixa a largura visível abaixo de MIN_VIEW_W pixels nativos (telas estreitas).
 */
export function computeViewport(cssW, cssH, dpr = 1, worldH = WORLD_H, minViewW = MIN_VIEW_W) {
  const pxW = Math.max(1, Math.round(cssW * dpr));
  const pxH = Math.max(1, Math.round(cssH * dpr));
  const byHeight = Math.floor(pxH / worldH);
  const byWidth = Math.floor(pxW / minViewW);
  const scale = Math.max(1, Math.min(byHeight, byWidth));
  return {
    pxW,
    pxH,
    scale,
    viewW: Math.ceil(pxW / scale),
    offsetY: Math.floor((pxH - worldH * scale) / 2),
  };
}
