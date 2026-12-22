/**
 * Caixas (px nativos do mundo) de cada interagível: sprite e "callout" (rótulo + aviso). Usadas pelo
 * renderizador para posicionar o texto e pelos testes para garantir que nada se sobrepõe.
 */
import {
  gravestoneSprite,
  pedestalSprite,
  runeGate,
  heroTomb,
  grimoire,
  bannerSprite,
  scrollSprite,
  crow,
} from '../art/sprites/index.js';
import { GROUND_Y, DOOR_KEEPOUT } from '../engine/world.js';
import { labelSizes, maxLabelChars } from '../engine/labels.js';
import { promptText, truncate } from '../engine/interactions.js';

/** Placa atrás do texto do mundo e piscar do aviso: texto sempre legível (contraste ≥ 4,5:1). */
export const PLATE_ALPHA = 0.94;
export const PROMPT_BLINK_MIN = 0.75;
export const promptAlpha = (t) => 0.875 + 0.125 * Math.sin(t * 6);

export const FLOOR = GROUND_Y + 1; // linha logo abaixo dos pés
const PEDESTAL_H = pedestalSprite.height;
const LABEL_MAX = 26;
const LABEL_NATIVE_W = LABEL_MAX * 4; // largura nativa máxima do rótulo (26 caracteres a 4 px)

/** Topo visual (y) de cada tipo de objeto. */
export function topOf(it) {
  switch (it.kind) {
    case 'gravestone':
      return FLOOR - gravestoneSprite.height;
    case 'relic':
      return FLOOR - PEDESTAL_H - 32 - 2;
    case 'gate':
      return FLOOR - runeGate.height;
    case 'tomb':
      return FLOOR - heroTomb.height;
    case 'grimoire':
      return FLOOR - grimoire.height;
    case 'banner':
      return FLOOR - bannerSprite.height;
    case 'scroll':
      return FLOOR - PEDESTAL_H - scrollSprite.height;
    case 'crow':
      return FLOOR - PEDESTAL_H - crow.height;
    default:
      return FLOOR - 30;
  }
}

const WIDTH = {
  gravestone: gravestoneSprite.width,
  relic: pedestalSprite.width,
  gate: runeGate.width,
  tomb: heroTomb.width,
  grimoire: grimoire.width,
  banner: bannerSprite.width,
  scroll: pedestalSprite.width,
  crow: pedestalSprite.width,
};

/** Caixa do sprite (com pedestal, quando houver). */
export function spriteBox(it) {
  const w = WIDTH[it.kind] ?? 30;
  return { l: it.x - w / 2, r: it.x + w / 2, t: topOf(it), b: FLOOR };
}

/** Texto do rótulo como desenhado (túmulos truncam ao espaço entre vizinhos). */
export function labelText(it, small, scale, gateStep) {
  const limit =
    it.kind === 'tomb'
      ? maxLabelChars(gateStep || 64, small, scale)
      : Math.min(LABEL_MAX, Math.floor(LABEL_NATIVE_W / (small / scale)));
  return truncate(it.label, limit);
}

/** Caixa do rótulo + aviso, incluindo a placa escura atrás do texto (1px). */
export function calloutBox(it, { scale, dpr = 1, touch = false, gateStep = 64 }) {
  const { small } = labelSizes(scale, dpr);
  const cw = small / scale;
  const chars = Math.max(labelText(it, small, scale, gateStep).length, promptText(touch).length);
  const top = topOf(it);
  const half = (chars * cw) / 2 + 1;
  return { l: it.x - half, r: it.x + half, t: top - 14 - cw - 1, b: top - 5 + 1 };
}

export const overlaps = (a, b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;

/** Faixas vazias de interagíveis em volta de cada emenda (as portas ficam dentro delas). */
export function keepoutBoxes(layout) {
  return layout.seams.map((s) => ({ l: s - DOOR_KEEPOUT, r: s + DOOR_KEEPOUT, t: 0, b: FLOOR }));
}
