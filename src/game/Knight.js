import { clamp } from '../engine/math.js';
import { KNIGHT_PHYSICS, stepBody } from '../engine/physics.js';

const WALK_THRESHOLD = 6; // px/s: abaixo disso o cavaleiro está parado
const TURN_THRESHOLD = 1; // px/s: abaixo disso a inércia não vira o rosto

/** Estado do cavaleiro: posição, velocidade, direção do olhar e animação atual. */
export class Knight {
  constructor(x) {
    this.x = x;
    this.vx = 0;
    this.facing = 1;
    this.anim = 'idle';
    this.animTime = 0;
  }

  /** Um passo de física na direção `dir` (-1, 0, 1), preso a [minX, maxX]. */
  move(dir, dt, minX, maxX) {
    const next = stepBody(this, dir, dt, KNIGHT_PHYSICS, minX, maxX);
    this.x = next.x;
    this.vx = next.vx;
    if (dir !== 0) this.facing = dir;
    else if (Math.abs(this.vx) > TURN_THRESHOLD) this.facing = Math.sign(this.vx);
  }

  stop() {
    this.vx = 0;
  }

  clampX(minX, maxX) {
    this.x = clamp(this.x, minX, maxX);
  }

  setAnim(name) {
    if (this.anim === name) return;
    this.anim = name;
    this.animTime = 0;
  }

  /** Anda ou fica parado, conforme a velocidade. */
  setLocomotionAnim() {
    this.setAnim(Math.abs(this.vx) > WALK_THRESHOLD ? 'walk' : 'idle');
  }

  tick(dt) {
    this.animTime += dt;
  }
}
