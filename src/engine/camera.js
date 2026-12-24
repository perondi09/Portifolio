import { clamp } from './math.js';

/**
 * Limita a câmera ao mundo. Mundo menor que a tela fica centralizado.
 * @param {number} camX
 * @param {number} viewW
 * @param {number} worldW
 */
export function clampCamera(camX, viewW, worldW) {
  if (worldW <= viewW) return (worldW - viewW) / 2;
  return clamp(camX, 0, worldW - viewW);
}

/**
 * Meia-largura da janela central (px nativos) onde o cavaleiro anda sem mexer a câmera.
 * @param {number} viewW
 */
export function deadZone(viewW) {
  return clamp(Math.round(viewW * 0.1), 12, 32);
}

/**
 * Câmera com o foco exatamente no centro.
 * @type {(focusX: number, viewW: number) => number}
 */
export const centerOn = (focusX, viewW) => focusX - viewW / 2;

/**
 * Alvo da câmera com zona morta: enquanto o foco fica na janela central (±`zone` em torno do centro
 * da tela) a câmera não se move, então virar de lado nunca a empurra. Fora dela, o alvo encosta o foco
 * na borda da janela.
 * @param {number} camX
 * @param {number} focusX
 * @param {number} viewW
 * @param {number} [zone]
 */
export function cameraTarget(camX, focusX, viewW, zone = deadZone(viewW)) {
  const off = focusX - (camX + viewW / 2);
  if (off > zone) return camX + off - zone;
  if (off < -zone) return camX + off + zone;
  return camX;
}

/**
 * Segue o alvo com suavização exponencial (independente da taxa de quadros).
 * `rate` ~ 1/tempo de resposta em segundos; Infinity = sem suavização (movimento reduzido).
 * @param {number} camX
 * @param {number} targetX
 * @param {number} dt segundos
 * @param {number} rate
 * @param {number} viewW
 * @param {number} worldW
 */
export function followCamera(camX, targetX, dt, rate, viewW, worldW) {
  const alpha = Number.isFinite(rate) ? 1 - Math.exp(-rate * Math.max(0, dt)) : 1;
  return clampCamera(camX + (targetX - camX) * alpha, viewW, worldW);
}

/** Câmera na partida: o cavaleiro um pouco à esquerda do centro (dentro da zona morta), mostrando o que vem à frente. */
const START_LEAD = 18;
/** @type {(focusX: number, viewW: number) => number} */
export const startCamera = (focusX, viewW) => centerOn(focusX + START_LEAD, viewW);
