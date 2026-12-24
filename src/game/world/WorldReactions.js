import { PUDDLES } from '../../art/scenes/torre.js';
import { GROUND_Y } from '../../engine/world.js';

/** @import { Layout, Side, ZoneId } from '../../types.js' */

/**
 * O que o cenário faz quando o cavaleiro passa: o corvo de enfeite levanta voo, a grama dobra e a poça
 * ondula. Só guarda e avança o estado (o desenho fica em `reactionArt.js`); não muda objeto nenhum de lugar.
 * O corvo do GitHub é um contato: não está aqui e nunca sai do pedestal.
 */

/** @typedef {{ x: number, y: number, away?: Side }} Perch */
/** @typedef {{ x: number, y: number, shape: number, bend: number, speed: number }} Tuft */
/** @typedef {{ x: number, y: number, half: number }} Puddle */
/** @typedef {{ active: boolean, age: number, x: number, puddle: Puddle | null, small: boolean }} Ripple */

/**
 * Poleiros: `x` a partir do começo da zona, `y` = linha em que as patas encostam. `away` fixa o lado da fuga.
 * @type {({ zone: ZoneId } & Perch)[]}
 */
const PERCHES = [
  { zone: 'ruinas', x: 281, y: 148 },
  { zone: 'torre', x: 73, y: 60, away: 1 },
];
/** Tufos nos vãos entre os objetos. */
const TUFTS = {
  ruinas: [78, 92, 113, 194, 205, 257, 292, 344, 388, 432, 476, 520, 566, 577],
  torre: [79, 109],
};

const SCARE = 38; // px: distância em que o corvo se assusta
const NOTICE = 90; // px: distância em que ele vira a cabeça para o cavaleiro
const SAFE = 130; // px: distância a partir da qual ele pensa em voltar
const WAIT = 5; // s com o cavaleiro longe antes de voltar
const FLIGHT = 2.6; // s do poleiro até sumir por cima da tela
const RETURN_RATE = 0.75; // a volta é mais lenta que a fuga

const REACH = 9; // px em volta do tufo em que a perna o empurra
const STIFFNESS = 130; // 1/s²
const DAMPING = 7; // 1/s
const REST = 0.01; // abaixo disso o tufo está parado

const RIPPLES = 6;
export const RIPPLE_LIFE = 0.9; // s

class DecorativeCrow {
  /** @param {Perch} home */
  constructor(home) {
    this.home = home;
    /** @type {Side} */
    this.facing = 1;
    this.settle();
  }

  settle() {
    /** @type {number} */
    this.flight = 0; // s de voo desde o poleiro; a volta percorre o mesmo caminho ao contrário
    this.leaving = false;
    /** @type {number} */
    this.waited = 0;
    /** @type {Side} */
    this.dir = 1;
  }

  get flying() {
    return this.flight > 0;
  }

  get gone() {
    return this.flight >= FLIGHT;
  }

  get x() {
    return this.home.x + this.dir * (14 * this.flight + 24 * this.flight ** 2);
  }

  get y() {
    return this.home.y - (34 * this.flight + 12 * this.flight ** 2);
  }

  /**
   * @param {number} dt
   * @param {number} knightX
   * @param {boolean} calm
   */
  tick(dt, knightX, calm) {
    const dx = knightX - this.home.x;
    const dist = Math.abs(dx);
    if (calm) this.settle();
    else this.decide(dt, dx, dist);
    if (this.leaving) this.flight = Math.min(FLIGHT, this.flight + dt);
    else this.flight = Math.max(0, this.flight - dt * RETURN_RATE);
    if (this.flying) this.facing = /** @type {Side} */ (this.leaving ? this.dir : -this.dir);
    else if (dist < NOTICE && dist > 2) this.facing = /** @type {Side} */ (Math.sign(dx));
  }

  /**
   * @param {number} dt
   * @param {number} dx
   * @param {number} dist
   */
  decide(dt, dx, dist) {
    if (dist < SCARE) {
      if (!this.flying) this.dir = this.home.away ?? (dx > 0 ? -1 : 1);
      this.leaving = true;
      this.waited = 0;
    } else if (this.leaving && dist > SAFE) {
      this.waited += dt;
      if (this.waited > WAIT) this.leaving = false;
    }
  }
}

/**
 * Mola amortecida: a perna empurra o tufo e, solto, ele balança até parar. `bend` vai de -1 a 1.
 * @param {Tuft} tuft
 * @param {number} dt
 * @param {{ x: number, vx: number }} knight
 */
function tickTuft(tuft, dt, { x, vx }) {
  const gap = tuft.x - x;
  const push = Math.max(0, 1 - Math.abs(gap) / REACH);
  if (push === 0 && tuft.bend === 0 && tuft.speed === 0) return;
  const side = Math.sign(Math.abs(vx) > 1 ? vx : gap) || 1;
  const target = side * Math.min(1, push * 1.6);
  tuft.speed += ((target - tuft.bend) * STIFFNESS - tuft.speed * DAMPING) * dt;
  tuft.bend += tuft.speed * dt;
  if (Math.abs(tuft.bend) > 1) {
    tuft.bend = Math.sign(tuft.bend);
    tuft.speed = 0;
  }
  if (push === 0 && Math.abs(tuft.bend) < REST && Math.abs(tuft.speed) < REST * 10) {
    tuft.bend = 0;
    tuft.speed = 0;
  }
}

export class WorldReactions {
  /** @param {Pick<Layout, 'zones'>} layout */
  constructor(layout) {
    const start = Object.fromEntries(layout.zones.map(({ id, x }) => [id, x]));
    this.crows = PERCHES.map(
      ({ zone, x, y, away }) => new DecorativeCrow({ x: start[zone] + x, y, away }),
    );
    /** @type {Tuft[]} */
    this.tufts = Object.entries(TUFTS).flatMap(([zone, xs]) =>
      xs.map((x, i) => ({ x: start[zone] + x, y: GROUND_Y + 2, shape: i, bend: 0, speed: 0 })),
    );
    /** @type {Puddle[]} */
    this.puddles = PUDDLES.map(([x, y, half]) => ({ x: start.torre + x, y, half }));
    // número fixo de ondas: a mais antiga dá lugar à nova
    /** @type {Ripple[]} */
    this.ripples = Array.from({ length: RIPPLES }, () => ({
      active: false,
      age: 0,
      x: 0,
      puddle: null,
      small: false,
    }));
    this.nextRipple = 0;
  }

  /**
   * @param {number} dt segundos do mundo; 0 (tudo parado) não muda nada
   * @param {{x:number, vx:number, step:boolean, calm:boolean}} knight `step`: um pé tocou o chão agora;
   *   `calm`: movimento reduzido, só com a grama e a onda pequena
   */
  tick(dt, knight) {
    if (dt <= 0) return;
    for (const crow of this.crows) crow.tick(dt, knight.x, knight.calm);
    for (const tuft of this.tufts) tickTuft(tuft, dt, knight);
    for (const ripple of this.ripples) {
      ripple.age += dt;
      if (ripple.age >= RIPPLE_LIFE) ripple.active = false;
    }
    if (knight.step) this.splash(knight);
  }

  /** @param {{ x: number, calm: boolean }} knight */
  splash({ x, calm }) {
    const puddle = this.puddles.find((p) => Math.abs(x - p.x) < p.half - 1);
    if (!puddle) return;
    const ripple = this.ripples[this.nextRipple];
    this.nextRipple = (this.nextRipple + 1) % RIPPLES;
    Object.assign(ripple, { active: true, age: 0, x, puddle, small: calm });
  }
}
