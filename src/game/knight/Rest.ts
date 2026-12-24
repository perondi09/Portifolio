import type { Axis, Side } from '../../types.ts';
import type { Knight } from './Knight.ts';
import type { Interactable } from '../entities/Interactable.ts';

/** Distância (px) entre o cavaleiro sentado e o centro da fogueira; menor que o alcance dela. */
export const REST_DISTANCE = 24;
const ARRIVE = 1.5; // px: perto o bastante para sentar
const SIT_TIME = 0.6; // s sentado antes de a caixa abrir

/** Descanso na fogueira: anda até o lado do fogo, vira para ele, senta e fica até a pessoa andar. */
export class Rest {
  target: Interactable | null;
  side: number;
  spot: number;
  dir: Axis;
  seated: boolean;
  wait: number;

  constructor() {
    this.target = null;
    this.side = 0; // lado do fogo em que senta: 1 = direita, -1 = esquerda
    this.spot = 0; // x do lugar
    this.dir = 0; // direção da caminhada até ele
    this.seated = false;
    this.wait = 0;
  }

  get active() {
    return this.target !== null;
  }

  /** Sentado há tempo bastante: interagir de novo já vale. */
  get settled() {
    return this.seated && this.wait <= 0;
  }

  start(bonfire: Interactable, knight: Knight) {
    this.target = bonfire;
    this.side = knight.x >= bonfire.x ? 1 : -1;
    this.spot = bonfire.x + this.side * REST_DISTANCE;
    this.dir = Math.sign(this.spot - knight.x) as Axis;
    this.seated = false;
    this.wait = SIT_TIME;
  }

  /** Direção em que o cavaleiro anda sozinho até o lugar. */
  axis(): Axis {
    return this.active && !this.seated ? this.dir : 0;
  }

  /** Avança o descanso; `true` só no instante em que a caixa deve abrir. */
  tick(dt: number, knight: Knight) {
    if (!this.active) return false;
    if (!this.seated) {
      if ((this.spot - knight.x) * this.dir > ARRIVE) return false;
      knight.x = this.spot;
      knight.stop();
      knight.facing = -this.side as Side;
      knight.setAnim('rest');
      this.seated = true;
      return false;
    }
    if (this.wait <= 0) return false;
    this.wait -= dt;
    return this.wait <= 0;
  }

  /** Levanta quando a pessoa anda; `true` se levantou agora. */
  wake(axis: Axis) {
    if (!this.seated || axis === 0) return false;
    this.target = null;
    this.seated = false;
    return true;
  }
}
