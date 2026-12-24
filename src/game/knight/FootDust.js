/** @import { DustPoint, Side } from '../../types.js' */

const LIFE = 0.45; // s
const PUFF = [
  [-3, 10, 9],
  [0, 5, 14],
  [2, 14, 6],
]; // [dx inicial, velocidade para trás, velocidade para cima] em px/s

/** Poeira (ou respingo, na chuva) levantada pelos passos do cavaleiro. */
export class FootDust {
  constructor() {
    /** @type {{ x: number, dir: number, age: number }[]} */
    this.puffs = [];
    this.sinceStep = Infinity; // o primeiro passo já levanta poeira
  }

  /**
   * @param {number} dt
   * @param {{ x: number, facing: Side, stepTime: number }} knight `stepTime` = s entre passos; 0 = parado
   */
  tick(dt, { x, facing, stepTime }) {
    for (const p of this.puffs) p.age += dt;
    this.puffs = this.puffs.filter((p) => p.age < LIFE);
    if (stepTime === 0) {
      this.sinceStep = Infinity;
      return;
    }
    this.sinceStep += dt;
    if (this.sinceStep < stepTime) return;
    this.sinceStep = 0;
    this.puffs.push({ x: x - facing * 6, dir: -facing, age: 0 });
  }

  /**
   * Pontos visíveis agora: `{ x, up, size }` (px nativos; `up` = altura sobre o chão).
   * @returns {DustPoint[]}
   */
  points() {
    return this.puffs.flatMap(({ x, dir, age }) =>
      PUFF.map(([dx, back, rise]) => ({
        x: x + dir * (dx + back * age),
        up: rise * age * (1 - age / LIFE) * 2,
        size: age < LIFE * 0.5 ? 2 : 1,
      })),
    );
  }
}
