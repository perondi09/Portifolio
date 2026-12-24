import type { Interactable } from '../entities/Interactable.ts';

/** Intervalo (s) da animação de interação antes de abrir o painel. */
const INTERACT_TIME = 0.35;

/** Acionamento em duas fases: o cavaleiro anima primeiro; ao fim do intervalo, o objeto é entregue. */
export class InteractionTimer {
  duration: number;
  remaining: number;
  target: Interactable | null;

  constructor(duration: number = INTERACT_TIME) {
    this.duration = duration;
    this.remaining = 0;
    this.target = null;
  }

  get active() {
    return this.remaining > 0;
  }

  start(target: Interactable) {
    this.target = target;
    this.remaining = this.duration;
  }

  /** Avança o relógio; devolve o objeto quando o intervalo termina, senão `null`. */
  tick(dt: number) {
    if (!this.active) return null;
    this.remaining -= dt;
    if (this.remaining > 0) return null;
    const done = this.target;
    this.remaining = 0;
    this.target = null;
    return done;
  }
}
