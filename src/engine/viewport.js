/** @import { Viewport } from '../types.js' */

export const WORLD_H = 180;
/** Largura nativa mínima visível (celular em pé); abaixo disso a escala diminui. */
export const MIN_VIEW_W = 160;

/**
 * Escala inteira do mundo (180px de altura) para o canvas, com letterbox vertical.
 * A altura nativa é fixa; quem se adapta é a largura visível (`viewW`): a escala é a maior que
 * cabe na altura sem deixar a largura nativa abaixo de `minViewW`. Em celular em pé isso dá
 * escala 2x ou mais com uma janela estreita (a câmera segue o cavaleiro).
 * @param {number} cssW
 * @param {number} cssH
 * @param {number} [dpr]
 * @param {number} [worldH]
 * @param {number} [minViewW]
 * @returns {Viewport}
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
    dpr,
    scale,
    viewW: Math.ceil(pxW / scale),
    offsetY: Math.floor((pxH - worldH * scale) / 2),
  };
}

/**
 * Dispositivo de toque: ponteiro principal grosso (celular em qualquer orientação) ou `?touch`.
 * @param {{ coarse?: boolean, hoverNone?: boolean, maxTouchPoints?: number, forced?: boolean }} [device]
 */
export function detectTouch({
  coarse = false,
  hoverNone = false,
  maxTouchPoints = 0,
  forced = false,
} = {}) {
  return forced || coarse || (hoverNone && maxTouchPoints > 0);
}
