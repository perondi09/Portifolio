import { RUINAS_FIRE } from '../../art/scenes/index.js';

/** @import { Layout, Light, Side, ZoneId } from '../../types.ts' */

/** Alcance (px nativos) em que uma chama vence a luz ambiente. */
export const FIRE_REACH = 46;

/** @type {(from: number, to: number) => Side} */
const towards = (from, to) => (to >= from ? 1 : -1);

/**
 * Luz que incide sobre o cavaleiro (função pura; tudo em px nativos de tela).
 * A chama mais próxima vence; sem chama por perto, vale a luz da zona: lua no santuário,
 * céu de tempestade na torre e, enquanto dura, o relâmpago.
 * @param {number} x posição do cavaleiro
 * @param {{ zoneId: ZoneId | '', fires?: number[], moonX?: number, boltX?: number | null }} env
 * @returns {Light}
 */
export function lightOn(x, { zoneId, fires = [], moonX = 0, boltX = null }) {
  if (zoneId === 'torre' && boltX !== null) return { light: 'bolt', dir: towards(x, boltX) };
  /** @type {number | null} */
  let nearest = null;
  for (const f of fires)
    if (nearest === null || Math.abs(f - x) < Math.abs(nearest - x)) nearest = f;
  if (nearest !== null && Math.abs(nearest - x) <= FIRE_REACH)
    return { light: 'fire', dir: towards(x, nearest) };
  if (zoneId === 'ruinas') return { light: 'moon', dir: towards(x, moonX) };
  return { light: 'storm', dir: -1 };
}

/**
 * x de mundo da fogueira (o chão rola junto com o mundo).
 * @type {(layout: Pick<Layout, 'zones'>) => number}
 */
export const campfireX = (layout) => layout.zones[0].x + RUINAS_FIRE.x;
