import type { LightName, Rim, Side, Sprite } from '../types.ts';

/**
 * Luz de borda: a partir de um sprite, gera versões com o contorno iluminado de um lado,
 * só com cores da paleta. O desenho original não muda; os quadros são recalculados uma vez.
 */

/** Cores de cada luz: `side` = borda voltada para a fonte; `top` = borda de cima. */
export const LIGHTS: Readonly<Record<LightName, Rim>> = Object.freeze({
  moon: { side: 'l', top: 'u' },
  fire: { side: 'o', top: 't' },
  storm: { side: 'l', top: 'u' },
  bolt: { side: 'x', top: 'l' },
});

const EMPTY: Set<string | undefined> = new Set(['.', ' ', undefined]);
/** Contorno e olhos/fivela não recebem luz: mantêm a leitura do personagem. */
const UNLIT = new Set(['k', 'y', 'o']);

/** Ilumina as bordas externas de um quadro. `dir` = 1 (fonte à direita) ou -1 (à esquerda). */
export function rimRows(rows: string[], dir: Side, { side, top }: Rim) {
  const at = (x: number, y: number): string | undefined => rows[y]?.[x];
  const isEdge = (x: number, y: number, dx: number, dy: number): boolean =>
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

const cache: Map<string, Sprite> = new Map();

/** Sprite iluminado por `light` (chave de LIGHTS) vindo de `dir`, com os mesmos quadros e animações. */
export function litSprite<A extends string>(
  sprite: Sprite<A>,
  light: LightName,
  dir: Side,
): Sprite<A> {
  const name = `${sprite.name}_${light}_${dir > 0 ? 'r' : 'l'}`;
  if (!cache.has(name)) {
    const frames = sprite.frames.map((rows) => rimRows(rows, dir, LIGHTS[light]));
    cache.set(name, { ...sprite, name, frames });
  }
  return cache.get(name) as Sprite<A>;
}
