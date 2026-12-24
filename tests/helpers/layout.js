/** Medidas usadas só para conferir que nada fica cortado nem se sobrepõe na tela. */
import { doorWall } from '../../src/art/sprites/index.js';
import { DOOR_KEEPOUT } from '../../src/engine/world.js';
import { FLOOR } from '../../src/game/entities/Interactable.js';

/** Meia-largura do muro das portas, em px nativos. */
export const DOOR_HALF = doorWall.width / 2;

/** Intervalo [left, right] do texto centrado em worldX, em px nativos da tela (a fonte avança 1em por caractere). */
export function centeredSpan(str, worldX, camX, size, scale) {
  const half = (str.length * size) / scale / 2;
  return { left: worldX - camX - half, right: worldX - camX + half };
}

export const overlaps = (a, b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;

/** Faixas vazias de interagíveis em volta de cada emenda (as portas ficam dentro delas). */
export function keepoutBoxes(layout) {
  return layout.seams.map((s) => ({ l: s - DOOR_KEEPOUT, r: s + DOOR_KEEPOUT, t: 0, b: FLOOR }));
}
