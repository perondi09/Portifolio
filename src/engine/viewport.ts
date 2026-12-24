import type { Viewport } from '../types.ts';

export const WORLD_H = 180;
/** Largura nativa mínima visível (celular em pé); abaixo disso a escala diminui. */
export const MIN_VIEW_W = 160;

/**
 * Escala inteira do mundo (180px de altura) para o canvas, com letterbox vertical.
 * A altura nativa é fixa; quem se adapta é a largura visível (`viewW`): a escala é a maior que
 * cabe na altura sem deixar a largura nativa abaixo de `minViewW`. Em celular em pé isso dá
 * escala 2x ou mais com uma janela estreita (a câmera segue o cavaleiro).
 */
export function computeViewport(
  cssW: number,
  cssH: number,
  dpr = 1,
  worldH: number = WORLD_H,
  minViewW: number = MIN_VIEW_W,
): Viewport {
  const pxW = Math.max(1, Math.round(cssW * dpr));
  const pxH = Math.max(1, Math.round(cssH * dpr));
  const byHeight = Math.floor(pxH / worldH);
  const byWidth = Math.floor(pxW / minViewW);
  const scale = Math.max(1, Math.min(byHeight, byWidth));
  return {
    pxW,
    pxH,
    dpr,
    scale,
    viewW: Math.ceil(pxW / scale),
    offsetY: Math.floor((pxH - worldH * scale) / 2),
  };
}

/** Dispositivo de toque: ponteiro principal grosso (celular em qualquer orientação) ou `?touch`. */
export function detectTouch({
  coarse = false,
  hoverNone = false,
  maxTouchPoints = 0,
  forced = false,
}: { coarse?: boolean; hoverNone?: boolean; maxTouchPoints?: number; forced?: boolean } = {}) {
  return forced || coarse || (hoverNone && maxTouchPoints > 0);
}
