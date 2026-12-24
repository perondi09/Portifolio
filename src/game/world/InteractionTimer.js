/** @import { Interactable } from '../entities/Interactable.js' */

/** Intervalo (s) da animação de interação antes de abrir o painel. */
const INTERACT_TIME = 0.35;

/** Acionamento em duas fases: o cavaleiro anima primeiro; ao fim do intervalo, o objeto é entregue. */
export class InteractionTimer {
  /** @param {number} [duration] */
  constructor(duration = INTERACT_TIME) {
    this.duration = duration;
    this.remaining = 0;
    /** @type {Interactable | null} */
    this.target = null;
  }

  get active() {
    return this.remaining > 0;
  }

  /** @param {Interactable} target */
  start(target) {
    this.target = target;
    this.remaining = this.duration;
  }

  /**
   * Avança o relógio; devolve o objeto quando o intervalo termina, senão `null`.
   * @param {number} dt
   */
  tick(dt) {
    if (!this.active) return null;
    this.remaining -= dt;
    if (this.remaining > 0) return null;
    const done = this.target;
    this.remaining = 0;
    this.target = null;
    return done;
  }
}
