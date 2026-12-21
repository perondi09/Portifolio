import { clamp } from './math.js';

/** Limita a câmera ao mundo. Mundo menor que a tela fica centralizado. */
export function clampCamera(camX, viewW, worldW) {
  if (worldW <= viewW) return (worldW - viewW) / 2;
  return clamp(camX, 0, worldW - viewW);
}

/** Posição-alvo da câmera: cavaleiro no centro, com leve antecipação na direção que olha. */
export function cameraTarget(focusX, facing, viewW, lookAhead = 18) {
  return focusX + facing * lookAhead - viewW / 2;
}

/**
 * Segue o alvo com suavização exponencial (independente da taxa de quadros).
 * `rate` ~ 1/tempo de resposta em segundos; Infinity = sem suavização (movimento reduzido).
 */
export function followCamera(camX, targetX, dt, rate, viewW, worldW) {
  const alpha = Number.isFinite(rate) ? 1 - Math.exp(-rate * Math.max(0, dt)) : 1;
  return clampCamera(camX + (targetX - camX) * alpha, viewW, worldW);
}
