/**
 * Oclusão do cavaleiro pelos muros com porta (funções puras, sem DOM).
 *
 * Cada muro tem duas metades: a esquerda (alvenaria + viga esquerda) e a direita (viga direita + alvenaria).
 * Em TODAS as portas a "2ª viga" é a direita: só a metade direita é desenhada por cima do cavaleiro e a
 * esquerda fica sempre atrás dele. Não há estado nem sentido de marcha: é só geometria.
 *
 * Indo para a direita ele passa na frente da viga esquerda, entra no vão e some atrás da viga direita até
 * reaparecer depois do muro. Voltando, a mesma metade direita ainda o cobre enquanto ele está atrás dela;
 * ao chegar ao vão ele emerge e passa na frente da viga/alvenaria esquerda.
 */
import { DOOR_HALF } from '../engine/world.js';

/** Meia-largura visível do corpo do cavaleiro (o sprite tem 32px, com margens vazias). */
export const KNIGHT_BODY_HALF = 10;

/** O corpo do cavaleiro em `knightX` sobrepõe o muro da porta em `doorX`? */
export function overlapsDoor(knightX, doorX, bodyHalf = KNIGHT_BODY_HALF) {
  return Math.abs(knightX - doorX) < DOOR_HALF + bodyHalf;
}

/**
 * Índices das portas cuja metade DIREITA deve ser desenhada sobre o cavaleiro: ele sobrepõe o muro e já
 * passou do centro do vão (o vão tem a largura do corpo, então a partir daí o corpo encosta na viga direita).
 */
export function doorsOverKnight(knightX, doors, bodyHalf = KNIGHT_BODY_HALF) {
  const out = [];
  for (let i = 0; i < doors.length; i++) {
    if (overlapsDoor(knightX, doors[i].x, bodyHalf) && knightX > doors[i].x) out.push(i);
  }
  return out;
}
