/** @import { LightName, Rim, Side, Sprite } from '../types.ts' */

/**
 * Luz de borda: a partir de um sprite, gera versões com o contorno iluminado de um lado,
 * só com cores da paleta. O desenho original não muda; os quadros são recalculados uma vez.
 */

/**
 * Cores de cada luz: `side` = borda voltada para a fonte; `top` = borda de cima.
 * @type {Readonly<Record<LightName, Rim>>}
 */
export const LIGHTS = Object.freeze({
  moon: { side: 'l', top: 'u' },
  fire: { side: 'o', top: 't' },
  storm: { side: 'l', top: 'u' },
  bolt: { side: 'x', top: 'l' },
});

/** @type {Set<string | undefined>} */
const EMPTY = new Set(['.', ' ', undefined]);
/** Contorno e olhos/fivela não recebem luz: mantêm a leitura do personagem. */
const UNLIT = new Set(['k', 'y', 'o']);

/**
 * Ilumina as bordas externas de um quadro. `dir` = 1 (fonte à direita) ou -1 (à esquerda).
 * @param {string[]} rows
 * @param {Side} dir
 * @param {Rim} rim
 */
export function rimRows(rows, dir, { side, top }) {
  /** @type {(x: number, y: number) => string | undefined} */
  const at = (x, y) => rows[y]?.[x];
  /** @type {(x: number, y: number, dx: number, dy: number) => boolean} */
  const isEdge = (x, y, dx, dy) =>
    at(x + dx, y + dy) === 'k' && EMPTY.has(at(x + dx * 2, y + dy * 2));
  return rows.map((row, y) =>
    [...row]
      .map((ch, x) => {
        if (EMPTY.has(ch) || UNLIT.has(ch)) return ch;
        if (isEdge(x, y, dir, 0)) return side;
        if (isEdge(x, y, 0, -1)) return top;
        return ch;
      })
      .join(''),
  );
}

/** @type {Map<string, Sprite>} */
const cache = new Map();

/**
 * Sprite iluminado por `light` (chave de LIGHTS) vindo de `dir`, com os mesmos quadros e animações.
 * @template {string} A
 * @param {Sprite<A>} sprite
 * @param {LightName} light
 * @param {Side} dir
 * @returns {Sprite<A>}
 */
export function litSprite(sprite, light, dir) {
  const name = `${sprite.name}_${light}_${dir > 0 ? 'r' : 'l'}`;
  if (!cache.has(name)) {
    const frames = sprite.frames.map((rows) => rimRows(rows, dir, LIGHTS[light]));
    cache.set(name, { ...sprite, name, frames });
  }
  return /** @type {Sprite<A>} */ (cache.get(name));
}
