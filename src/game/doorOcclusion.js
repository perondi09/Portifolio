/**
 * Oclusão do cavaleiro pelos muros com porta (funções puras, sem DOM).
 *
 * O muro tem duas "vigas" (batentes): a 1ª é a que o cavaleiro alcança primeiro, a 2ª é a do lado oposto.
 * Ao entrar no vão ele fica NA FRENTE da 1ª viga e da alvenaria do seu lado de entrada (vê-se dentro do vão
 * escuro). Só a metade distante do muro (2ª viga + alvenaria além dela, na direção em que ele anda) é desenhada
 * por cima dele; assim ele some aos poucos atrás dela ao seguir em frente e reaparece depois da borda do muro.
 *
 * O lado "distante" é travado pelo lado de ENTRADA: enquanto o corpo está fora do muro, o lado distante é o
 * oposto ao que ele está; dentro do muro o valor é mantido. Assim, parar ou dar meia-volta no vão não faz o
 * muro "pular" para o outro lado (decidir só pelo `facing` trocaria a metade desenhada a cada virada); ele
 * apenas volta pela mesma saída por onde entrou. Se nascer dentro do muro (sem entrada observada), vale o `facing`.
 */
import { DOOR_HALF } from '../engine/world.js';

/** Meia-largura visível do corpo do cavaleiro (o sprite tem 32px, com margens vazias). */
export const KNIGHT_BODY_HALF = 10;

/** O corpo do cavaleiro em `knightX` sobrepõe o muro da porta em `doorX`? */
export function overlapsDoor(knightX, doorX, bodyHalf = KNIGHT_BODY_HALF) {
  return Math.abs(knightX - doorX) < DOOR_HALF + bodyHalf;
}

/**
 * Lado distante (+1 = direita, -1 = esquerda) de cada porta, dado o estado anterior (`prev`, array ou vazio).
 * Fora do muro: oposto ao lado em que o cavaleiro está. Dentro: mantém o anterior, ou usa `facing`.
 */
export function nextFarSides(prev, knightX, facing, doors, bodyHalf = KNIGHT_BODY_HALF) {
  return doors.map((d, i) => {
    if (!overlapsDoor(knightX, d.x, bodyHalf)) return knightX < d.x ? 1 : -1;
    return prev[i] || (facing < 0 ? -1 : 1);
  });
}

/** Portas cuja metade distante deve ser desenhada sobre o cavaleiro: `{ index, side }` (side = lado distante). */
export function doorsOverKnight(knightX, doors, farSides, bodyHalf = KNIGHT_BODY_HALF) {
  const out = [];
  for (let i = 0; i < doors.length; i++) {
    if (!overlapsDoor(knightX, doors[i].x, bodyHalf)) continue;
    const side = farSides[i] || 1;
    // o vão tem a largura do corpo: com o centro do cavaleiro além do centro do vão, o corpo já encosta na
    // 2ª viga (a 1ª e a alvenaria da entrada nunca o cobrem)
    const past = side > 0 ? knightX > doors[i].x : knightX < doors[i].x;
    if (past) out.push({ index: i, side });
  }
  return out;
}
