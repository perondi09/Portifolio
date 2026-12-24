import { clamp } from './math.ts';

/** Limita a câmera ao mundo. Mundo menor que a tela fica centralizado. */
export function clampCamera(camX: number, viewW: number, worldW: number) {
  if (worldW <= viewW) return (worldW - viewW) / 2;
  return clamp(camX, 0, worldW - viewW);
}

/** Meia-largura da janela central (px nativos) onde o cavaleiro anda sem mexer a câmera. */
export function deadZone(viewW: number) {
  return clamp(Math.round(viewW * 0.1), 12, 32);
}

/** Câmera com o foco exatamente no centro. */
export const centerOn = (focusX: number, viewW: number): number => focusX - viewW / 2;

/**
 * Alvo da câmera com zona morta: enquanto o foco fica na janela central (±`zone` em torno do centro
 * da tela) a câmera não se move, então virar de lado nunca a empurra. Fora dela, o alvo encosta o foco
 * na borda da janela.
 */
export function cameraTarget(
  camX: number,
  focusX: number,
  viewW: number,
  zone: number = deadZone(viewW),
) {
  const off = focusX - (camX + viewW / 2);
  if (off > zone) return camX + off - zone;
  if (off < -zone) return camX + off + zone;
  return camX;
}

/**
 * Segue o alvo com suavização exponencial (independente da taxa de quadros).
 * `rate` ~ 1/tempo de resposta em segundos; Infinity = sem suavização (movimento reduzido).
 * @param dt segundos
 */
export function followCamera(
  camX: number,
  targetX: number,
  dt: number,
  rate: number,
  viewW: number,
  worldW: number,
) {
  const alpha = Number.isFinite(rate) ? 1 - Math.exp(-rate * Math.max(0, dt)) : 1;
  return clampCamera(camX + (targetX - camX) * alpha, viewW, worldW);
}

/** Câmera na partida: o cavaleiro um pouco à esquerda do centro (dentro da zona morta), mostrando o que vem à frente. */
const START_LEAD = 18;
export const startCamera = (focusX: number, viewW: number): number =>
  centerOn(focusX + START_LEAD, viewW);
