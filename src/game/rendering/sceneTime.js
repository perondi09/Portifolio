/** @import { LayerName, MotionMode, ZoneId } from '../../types.ts' */

/** Instante sem raio nem clarão, usado pelas camadas de tempestade quando elas ficam paradas. */
const CALM_STORM_T = 0.5;
/** @type {LayerName[]} */
const STORM_LAYERS = ['far', 'front']; // nuvens e raio; chuva e clarão
const TILE_PHASE = 1.3; // s de defasagem entre tiles vizinhos

/**
 * Tempo de uma camada de cena. Fora do modo `full`, a tempestade da torre para; o resto segue `t`.
 * @param {MotionMode} mode
 * @param {ZoneId} zoneId
 * @param {LayerName} layer
 * @param {number} t
 * @param {number} tileIndex
 */
export function layerTime(mode, zoneId, layer, t, tileIndex) {
  if (mode !== 'full' && zoneId === 'torre' && STORM_LAYERS.includes(layer)) return CALM_STORM_T;
  return t + tileIndex * TILE_PHASE;
}

/**
 * Avanço do relógio do mundo: no modo `still` ele congela (o cavaleiro tem relógio próprio).
 * @type {(mode: MotionMode, dt: number) => number}
 */
export const worldDt = (mode, dt) => (mode === 'still' ? 0 : dt);
