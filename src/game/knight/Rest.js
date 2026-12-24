/** @import { Axis, Side } from '../../types.ts' */
/** @import { Knight } from './Knight.js' */
/** @import { Interactable } from '../entities/Interactable.js' */

/** Distância (px) entre o cavaleiro sentado e o centro da fogueira; menor que o alcance dela. */
export const REST_DISTANCE = 24;
const ARRIVE = 1.5; // px: perto o bastante para sentar
const SIT_TIME = 0.6; // s sentado antes de a caixa abrir

/** Descanso na fogueira: anda até o lado do fogo, vira para ele, senta e fica até a pessoa andar. */
export class Rest {
  constructor() {
    /** @type {Interactable | null} */
    this.target = null;
    this.side = 0; // lado do fogo em que senta: 1 = direita, -1 = esquerda
    this.spot = 0; // x do lugar
    /** @type {Axis} */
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

  /**
   * @param {Interactable} bonfire
   * @param {Knight} knight
   */
  start(bonfire, knight) {
    this.target = bonfire;
    this.side = knight.x >= bonfire.x ? 1 : -1;
    this.spot = bonfire.x + this.side * REST_DISTANCE;
    this.dir = /** @type {Axis} */ (Math.sign(this.spot - knight.x));
    this.seated = false;
    this.wait = SIT_TIME;
  }

  /**
   * Direção em que o cavaleiro anda sozinho até o lugar.
   * @returns {Axis}
   */
  axis() {
    return this.active && !this.seated ? this.dir : 0;
  }

  /**
   * Avança o descanso; `true` só no instante em que a caixa deve abrir.
   * @param {number} dt
   * @param {Knight} knight
   */
  tick(dt, knight) {
    if (!this.active) return false;
    if (!this.seated) {
      if ((this.spot - knight.x) * this.dir > ARRIVE) return false;
      knight.x = this.spot;
      knight.stop();
      knight.facing = /** @type {Side} */ (-this.side);
      knight.setAnim('rest');
      this.seated = true;
      return false;
    }
    if (this.wait <= 0) return false;
    this.wait -= dt;
    return this.wait <= 0;
  }

  /**
   * Levanta quando a pessoa anda; `true` se levantou agora.
   * @param {Axis} axis
   */
  wake(axis) {
    if (!this.seated || axis === 0) return false;
    this.target = null;
    this.seated = false;
    return true;
  }
}
