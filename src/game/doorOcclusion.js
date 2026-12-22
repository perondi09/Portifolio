/**
 * Oclusão do cavaleiro pelos muros com porta (função pura, sem DOM). Não há transição: ele anda pelo muro
 * e, enquanto seu corpo sobrepõe o muro, a frente do muro (alvenaria e batentes, com o vão da porta
 * transparente) é desenhada por cima dele. Fora do muro nada é desenhado por cima.
 */
import { DOOR_HALF } from '../engine/world.js';

/** Meia-largura visível do corpo do cavaleiro (o sprite tem 32px, com margens vazias). */
export const KNIGHT_BODY_HALF = 10;

/** O corpo do cavaleiro em `knightX` sobrepõe o muro da porta em `doorX`? */
export function overlapsDoor(knightX, doorX, bodyHalf = KNIGHT_BODY_HALF) {
  return Math.abs(knightX - doorX) < DOOR_HALF + bodyHalf;
}

/** Índices das portas cuja frente deve ser desenhada sobre o cavaleiro. */
export function doorsOverKnight(knightX, doors, bodyHalf = KNIGHT_BODY_HALF) {
  const out = [];
  for (let i = 0; i < doors.length; i++)
    if (overlapsDoor(knightX, doors[i].x, bodyHalf)) out.push(i);
  return out;
}
