/**
 * Caixas (px nativos do mundo) de cada interagível: sprite e "callout" (rótulo + aviso). Usadas pelo
 * renderizador para posicionar o texto e pelos testes para garantir que nada se sobrepõe. A geometria
 * de cada tipo vive na própria classe (ver `entities/`); aqui só ficam as medidas do callout.
 */
import { DOOR_KEEPOUT } from '../engine/world.js';
import { labelSizes } from '../engine/labels.js';
import { promptText } from '../engine/interactions.js';
import { FLOOR } from './entities/Interactable.js';

/** @import { Box, Layout } from '../types.js' */
/** @import { Interactable } from './entities/Interactable.js' */

/** Placa atrás do texto do mundo e piscar do aviso: texto sempre legível (contraste ≥ 4,5:1). */
export const PLATE_ALPHA = 0.94;
export const PROMPT_BLINK_MIN = 0.75;
const BLINK_HALF = (1 - PROMPT_BLINK_MIN) / 2;
/** @type {(t: number) => number} */
export const promptAlpha = (t) => 1 - BLINK_HALF + BLINK_HALF * Math.sin(t * 6);

/** Distância (px nativos) do topo do objeto à linha-base do rótulo e à do aviso. */
export const LABEL_DY = 14;
export const PROMPT_DY = 5;

/** Folga (px nativos) entre o texto e a borda da placa; menor na horizontal, para não invadir as portas. */
export const PLATE_PAD_X = 2;
export const PLATE_PAD_Y = 3;

/**
 * Caixa do rótulo + aviso, incluindo a placa atrás do texto.
 * @param {Interactable} it
 * @param {{ scale: number, dpr?: number, touch?: boolean, gateStep?: number }} view
 * @returns {Box}
 */
export function calloutBox(it, { scale, dpr = 1, touch = false, gateStep = 64 }) {
  const { small } = labelSizes(scale, dpr);
  const cw = small / scale;
  const chars = Math.max(
    it.labelText(small, scale, gateStep).length,
    promptText(touch, it.verb).length,
  );
  const half = (chars * cw) / 2 + PLATE_PAD_X;
  return {
    l: it.x - half,
    r: it.x + half,
    t: it.top - LABEL_DY - cw - PLATE_PAD_Y,
    b: it.top - PROMPT_DY + PLATE_PAD_Y,
  };
}

/** @type {(a: Box, b: Box) => boolean} */
export const overlaps = (a, b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;

/**
 * Faixas vazias de interagíveis em volta de cada emenda (as portas ficam dentro delas).
 * @param {Pick<Layout, 'seams'>} layout
 * @returns {Box[]}
 */
export function keepoutBoxes(layout) {
  return layout.seams.map((s) => ({ l: s - DOOR_KEEPOUT, r: s + DOOR_KEEPOUT, t: 0, b: FLOOR }));
}
