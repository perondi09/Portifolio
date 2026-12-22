/**
 * Oclusão do cavaleiro pelos muros com porta (funções puras, sem DOM).
 *
 * O muro tem duas "vigas" (batentes): a 1ª é a que o cavaleiro alcança primeiro, a 2ª é a do lado oposto.
 * Ao entrar no vão ele fica NA FRENTE da 1ª viga e da alvenaria do seu lado de entrada (vê-se dentro do vão
 * escuro). Só a metade distante do muro (2ª viga + alvenaria além dela, na direção em que ele anda) é desenhada
 * por cima dele; assim ele some aos poucos atrás dela ao seguir em frente e reaparece depois da borda do muro.
 *
 * A regra é a mesma nos dois sentidos (ida e volta). O lado "distante" é travado pelo lado de ENTRADA: fora do
 * muro vale o oposto ao lado em que o cavaleiro está; dentro, o valor é mantido, para que parar ou recuar antes
 * do centro do vão não faça o muro "pular" de lado. Mas se ele JÁ PASSOU do centro e dá meia-volta, a antiga
 * 2ª viga vira a 1ª (ele está entrando pelo outro lado): a metade que o cobria deixa de cobri-lo e só a oposta
 * passa a cobri-lo depois que ele cruzar o centro de novo. Sem isso, na volta ele seguiria escondido atrás da
 * alvenaria por onde acabou de passar. Se nascer dentro do muro (sem entrada observada), vale o sentido dele.
 */
import { DOOR_HALF } from '../engine/world.js';

/** Meia-largura visível do corpo do cavaleiro (o sprite tem 32px, com margens vazias). */
export const KNIGHT_BODY_HALF = 10;

/** O corpo do cavaleiro em `knightX` sobrepõe o muro da porta em `doorX`? */
export function overlapsDoor(knightX, doorX, bodyHalf = KNIGHT_BODY_HALF) {
  return Math.abs(knightX - doorX) < DOOR_HALF + bodyHalf;
}

/** Sentido (-1 | +1) em que o cavaleiro está de fato indo: a velocidade manda; parado, vale o `facing`. */
export function knightHeading(knight) {
  if (Math.abs(knight.vx ?? 0) > 1) return knight.vx < 0 ? -1 : 1;
  return knight.facing < 0 ? -1 : 1;
}

/**
 * Lado distante (+1 = direita, -1 = esquerda) de cada porta, dado o estado anterior (`prev`, array ou vazio).
 * Fora do muro: oposto ao lado em que o cavaleiro está. Dentro: mantém o anterior (ou usa o sentido, se não
 * houver), exceto quando já passou do centro e está voltando: aí o lado distante passa a ser o sentido da volta.
 * `heading` é o sentido do movimento (veja `knightHeading`).
 */
export function nextFarSides(prev, knightX, heading, doors, bodyHalf = KNIGHT_BODY_HALF) {
  const dir = heading < 0 ? -1 : 1;
  return doors.map((d, i) => {
    if (!overlapsDoor(knightX, d.x, bodyHalf)) return knightX < d.x ? 1 : -1;
    const far = prev[i] || dir;
    const pastCenter = (knightX - d.x) * far > 0;
    return pastCenter && dir !== far ? dir : far;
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
