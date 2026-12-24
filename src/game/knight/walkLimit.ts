import { CAMPFIRE_X, GROUND_Y } from '../../engine/world.ts';
import { REST_DISTANCE } from './Rest.ts';

const KNIGHT_HALF = 16; // px nativos: meia-largura do cavaleiro com a capa
/** Nunca além daqui: o lugar de sentar, à esquerda da fogueira, tem de continuar alcançável. */
export const MAX_LEFT_LIMIT = CAMPFIRE_X - REST_DISTANCE - KNIGHT_HALF;

/**
 * Celular deitado: as setas de toque cobrem o chão, e o cavaleiro sumiria atrás delas no começo do mundo.
 * Devolve até onde (x do mundo) ele pode ir à esquerda; 0 = as setas não atrapalham.
 * @param pad borda das setas em px CSS; `null` = sem toque
 */
export function padLimit(
  pad: { right: number; top: number } | null,
  { scale, dpr, offsetY }: { scale: number; dpr: number; offsetY: number },
) {
  if (!pad) return 0;
  const toNative = dpr / scale;
  const feet = offsetY / dpr + GROUND_Y / toNative;
  if (pad.top >= feet) return 0;
  return Math.min(Math.ceil(pad.right * toNative) + KNIGHT_HALF, MAX_LEFT_LIMIT);
}
