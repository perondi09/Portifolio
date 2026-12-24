import { knight as sprite } from '../../art/sprites/knight.ts';
import { clamp } from '../../engine/math.ts';
import { KNIGHT_PHYSICS, stepBody } from '../../engine/physics.ts';
import type { Axis, KnightAnim, Side } from '../../types.ts';

const WALK_THRESHOLD = 6; // px/s: abaixo disso o cavaleiro está parado
const JOG_THRESHOLD = KNIGHT_PHYSICS.maxSpeed + 4; // px/s: acima do passo normal ele já se inclina
const RUN_THRESHOLD = 110; // px/s: daqui em diante, passada de corrida

export const RUN_SPEED = 130; // px/s
const RUN_AFTER = 1; // s na mesma direção até começar a acelerar
const RUN_RAMP = 0.6; // s para ir do passo à corrida

/** Duração (s) do ciclo de cada andadura; em todas, um pé toca o chão a cada meio ciclo. */
const GAIT_CYCLE: Partial<Record<KnightAnim, number>> = Object.fromEntries(
  (['walk', 'jog', 'run'] as const).map((name) => {
    const { fps, frames } = sprite.animations[name];
    return [name, frames.length / fps];
  }),
);

/** Velocidade máxima (px/s) depois de `held` segundos na mesma direção. */
function paceAfter(held: number) {
  const ramp = clamp((held - RUN_AFTER) / RUN_RAMP, 0, 1);
  return KNIGHT_PHYSICS.maxSpeed + (RUN_SPEED - KNIGHT_PHYSICS.maxSpeed) * ramp;
}

const TURN_THRESHOLD = 1; // px/s: abaixo disso a inércia não vira o rosto

/** Estado do cavaleiro: posição, velocidade, direção do olhar e animação atual. */
export class Knight {
  x: number;
  vx: number;
  facing: Side;
  heading: Axis;
  held: number;
  anim: KnightAnim;
  animTime: number;

  constructor(x: number) {
    this.x = x;
    this.vx = 0;
    this.facing = 1;
    this.heading = 0; // direção pedida no último passo
    this.held = 0; // s seguidos nela: é o que leva à corrida
    this.anim = 'idle';
    this.animTime = 0;
  }

  /**
   * Um passo de física na direção `dir` (-1, 0, 1), preso a [minX, maxX]. Segurar a mesma direção leva à
   * corrida, a não ser com `canRun` falso (quando ele anda sozinho até um lugar).
   */
  move(dir: Axis, dt: number, minX: number, maxX: number, canRun = true) {
    this.held = canRun && dir !== 0 && dir === this.heading ? this.held + dt : 0;
    this.heading = dir;
    const params = { ...KNIGHT_PHYSICS, maxSpeed: paceAfter(this.held) };
    const next = stepBody(this, dir, dt, params, minX, maxX);
    this.x = next.x;
    this.vx = next.vx;
    if (next.blocked) this.held = 0;
    if (dir !== 0) this.facing = dir;
    else if (Math.abs(this.vx) > TURN_THRESHOLD) this.facing = Math.sign(this.vx) as Side;
  }

  stop() {
    this.vx = 0;
    this.held = 0;
  }

  clampX(minX: number, maxX: number) {
    this.x = clamp(this.x, minX, maxX);
  }

  /** Troca a animação do começo; entre andaduras, a passada continua de onde estava. */
  setAnim(name: KnightAnim) {
    if (this.anim === name) return;
    const [from, to] = [GAIT_CYCLE[this.anim], GAIT_CYCLE[name]];
    this.animTime = from && to ? ((this.animTime / from) % 1) * to : 0;
    this.anim = name;
  }

  /** Parado, andando, acelerando ou correndo, conforme a velocidade. */
  setLocomotionAnim() {
    const speed = Math.abs(this.vx);
    if (speed <= WALK_THRESHOLD) this.setAnim('idle');
    else if (speed <= JOG_THRESHOLD) this.setAnim('walk');
    else this.setAnim(speed < RUN_THRESHOLD ? 'jog' : 'run');
  }

  /** Tempo (s) entre dois passos na andadura atual; 0 = não está andando. */
  get stepTime() {
    return (GAIT_CYCLE[this.anim] ?? 0) / 2;
  }

  /** Avança a animação; `true` no instante em que um pé toca o chão. */
  tick(dt: number) {
    const step = this.stepTime;
    const before = this.animTime;
    this.animTime += dt;
    return step > 0 && Math.floor(this.animTime / step) > Math.floor(before / step);
  }
}
