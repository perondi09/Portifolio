import { clamp } from './math.ts';
import type { Axis } from '../types.ts';

/** Parâmetros do cavaleiro em pixels nativos por segundo. */
export const KNIGHT_PHYSICS = Object.freeze({
  accel: 520, // px/s²
  friction: 760, // px/s² quando sem entrada
  maxSpeed: 70, // px/s
});

/**
 * Um passo de física 1D, independente da taxa de quadros.
 * @param dir direção desejada
 * @param dt segundos
 */
export function stepBody(
  body: { x: number; vx: number },
  dir: Axis,
  dt: number,
  params: { accel: number; friction: number; maxSpeed: number },
  minX: number,
  maxX: number,
): { x: number; vx: number; blocked: boolean } {
  const { accel, friction, maxSpeed } = params;
  let vx = body.vx;
  if (dir !== 0) {
    // virar de direção freia mais forte (atrito + aceleração)
    const turning = vx !== 0 && Math.sign(vx) !== dir;
    vx += dir * (turning ? accel + friction : accel) * dt;
    // acima do limite (deixou de correr) a sobra sai pelo atrito, sem tranco
    const limit = Math.max(maxSpeed, Math.abs(body.vx) - friction * dt);
    vx = clamp(vx, -limit, limit);
  } else {
    const drop = friction * dt;
    vx = Math.abs(vx) <= drop ? 0 : vx - Math.sign(vx) * drop;
  }
  let x = body.x + vx * dt;
  let blocked = false;
  if (x <= minX) {
    x = minX;
    blocked = vx < 0;
    if (vx < 0) vx = 0;
  } else if (x >= maxX) {
    x = maxX;
    blocked = vx > 0;
    if (vx > 0) vx = 0;
  }
  return { x, vx, blocked };
}
