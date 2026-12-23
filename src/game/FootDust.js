const LIFE = 0.45; // s
const STEP = 0.33; // s entre passos (meio ciclo da caminhada)
const PUFF = [
  [-3, 10, 9],
  [0, 5, 14],
  [2, 14, 6],
]; // [dx inicial, velocidade para trás, velocidade para cima] em px/s

/** Poeira (ou respingo, na chuva) levantada pelos passos do cavaleiro. */
export class FootDust {
  constructor() {
    this.puffs = [];
    this.sinceStep = STEP;
  }

  /** @param {{x:number, facing:number, walking:boolean}} knight */
  tick(dt, { x, facing, walking }) {
    for (const p of this.puffs) p.age += dt;
    this.puffs = this.puffs.filter((p) => p.age < LIFE);
    if (!walking) {
      this.sinceStep = STEP;
      return;
    }
    this.sinceStep += dt;
    if (this.sinceStep < STEP) return;
    this.sinceStep = 0;
    this.puffs.push({ x: x - facing * 6, dir: -facing, age: 0 });
  }

  /** Pontos visíveis agora: `{ x, up, size }` (px nativos; `up` = altura sobre o chão). */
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
