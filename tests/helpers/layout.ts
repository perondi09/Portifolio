/** Medidas usadas só para conferir que nada fica cortado nem se sobrepõe na tela. */
import { doorWall } from '../../src/art/sprites/index.ts';
import { DOOR_KEEPOUT } from '../../src/engine/world.ts';
import { FLOOR } from '../../src/game/entities/Interactable.ts';
import type { Layout } from '../../src/types.ts';

/** Meia-largura do muro das portas, em px nativos. */
export const DOOR_HALF = doorWall.width / 2;

/** Intervalo [left, right] do texto centrado em worldX, em px nativos da tela (a fonte avança 1em por caractere). */
export function centeredSpan(
  str: string,
  worldX: number,
  camX: number,
  size: number,
  scale: number,
) {
  const half = (str.length * size) / scale / 2;
  return { left: worldX - camX - half, right: worldX - camX + half };
}

type Box = { l: number; r: number; t: number; b: number };

export const overlaps = (a: Box, b: Box) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;

/** Faixas vazias de interagíveis em volta de cada emenda (as portas ficam dentro delas). */
export function keepoutBoxes(layout: Layout): Box[] {
  return layout.seams.map((s) => ({ l: s - DOOR_KEEPOUT, r: s + DOOR_KEEPOUT, t: 0, b: FLOOR }));
}
