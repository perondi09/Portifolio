import { Grid, defineSprite } from '../builder.js';

/** @import { Color } from '../../types.js' */

/**
 * Cavaleiro (protagonista). 32x40, olhando para a direita (use flip para a esquerda).
 * Armadura gasta e esguia, elmo com fenda de visor e penacho caindo para trás, capa esfarrapada
 * e espada na cintura. Montado por partes (capa -> espada -> perna de trás -> tronco ->
 * perna da frente -> braço -> cabeça -> penacho).
 */
const W = 32;
const H = 40;

// elmo em perfil: nuca arredondada à esquerda, sobrancelha e visor avançando à direita
const HELM = [
  '..gggh....',
  '.gghhhha..',
  '.ghhhhhhaa',
  '.ghhhhhhha',
  '.ghhhhhhhh',
  '.gaakkkokk',
  '.ghhhhhhhh',
  '.ghhhhaahh',
  '.ghhhhhhha',
  '..ghhhhha.',
  '...aaaaa..',
];

// penacho em franja: crista no topo do elmo (direita) e cauda caindo para trás (esquerda)
const PLUME = [
  '....ttt.',
  '..tttrrt',
  '.ttrrrr.',
  'ttrrrd..',
  'trrrd...',
  'trrt....',
  '.rrd....',
  '.rd.....',
  '..r.....',
];

/** @type {(g: Grid, ox: number, dy: number, sway: number) => void} */
function plume(g, ox, dy, sway) {
  PLUME.forEach((row, j) => {
    const off = -Math.round((sway * j) / PLUME.length);
    for (let i = 0; i < row.length; i++) {
      if (row[i] !== '.') g.set(ox + i + off, dy + j, row[i]);
    }
  });
}

/** @type {(g: Grid, ax: number, ay: number, back: boolean) => void} */
function boot(g, ax, ay, back) {
  const main = back ? 'a' : 'h';
  const hi = back ? 'h' : 'g';
  g.rect(ax - 1, ay, 3, 1, 'a');
  g.rect(ax - 1, ay + 1, 5, 1, main);
  g.rect(ax - 1, ay + 2, 6, 1, main);
  g.rect(ax - 1, ay + 3, 6, 1, 'a');
  g.rect(ax + 3, ay + 2, 2, 1, hi);
}

/** @type {(g: Grid, hipX: number, dx: number, lift: number, back: boolean) => void} */
function leg(g, hipX, dx, lift, back) {
  const ax = hipX + dx;
  const ay = 35 - lift;
  const kx = hipX + Math.round(dx / 2) + (lift > 0 ? 2 : 0);
  const ky = 31 - (lift > 0 ? 1 : 0);
  const dark = 'a';
  const light = back ? 'a' : 'h';
  g.thick(hipX, 27, kx, ky, 3, dark);
  g.thick(kx, ky, ax, ay, 3, dark);
  g.thick(hipX, 27, kx, ky, 2, light);
  g.thick(kx, ky, ax, ay, 2, light);
  g.rect(kx, ky - 1, 2, 1, back ? 'h' : 'g'); // joelheira
  boot(g, ax, ay + 1, back);
}

/** @type {(g: Grid, pose: string, dy: number) => void} */
function arm(g, pose, dy) {
  const sx = 19;
  const sy = 16 + dy;
  let ex, ey, hx, hy;
  switch (pose) {
    case 'swingF':
      ex = 22;
      ey = 20 + dy;
      hx = 24;
      hy = 24 + dy;
      break;
    case 'swingB':
      ex = 17;
      ey = 20 + dy;
      hx = 14;
      hy = 24 + dy;
      break;
    case 'reach1':
      ex = 22;
      ey = 18 + dy;
      hx = 25;
      hy = 17 + dy;
      break;
    case 'reach2':
      ex = 23;
      ey = 17 + dy;
      hx = 28;
      hy = 16 + dy;
      break;
    default:
      ex = 20;
      ey = 20 + dy;
      hx = 20;
      hy = 24 + dy;
  }
  g.thick(sx, sy, ex, ey, 3, 'a');
  g.thick(ex, ey, hx, hy, 3, 'a');
  g.thick(sx, sy, ex, ey, 2, 'h');
  g.thick(ex, ey, hx, hy, 2, 'h');
  g.rect(ex - 1, ey - 1, 3, 1, 'g'); // cotoveleira
  g.rect(hx - 1, hy - 1, 3, 3, 'a'); // manopla
  g.rect(hx - 1, hy - 1, 2, 2, 'g');
  if (pose.startsWith('reach')) {
    g.rect(hx + 1, hy - 1, 2, 1, 'g'); // dedos
    g.rect(hx + 1, hy + 1, 2, 1, 'a');
  }
}

/** @type {(g: Grid, dy: number, amp: number, phase: number) => void} */
function cape(g, dy, amp, phase) {
  const top = 13 + dy;
  const bottom = 36;
  for (let y = top; y <= bottom; y++) {
    const t = (y - top) / (bottom - top);
    const sway = Math.round(amp * t * 1.1 + Math.sin(phase + y * 0.45) * 0.9 * t);
    const xl = 12 - Math.round(t * 5) - sway; // abre em sino: capa cheia, silhueta legível
    const xr = 15;
    for (let x = xl; x <= xr; x++) {
      const hem = 34 + ((x * 7 + 3) % 4) - (x % 2);
      if (y > hem) continue;
      let c = 'r';
      if ((x + (y >> 2)) % 4 === 0) c = 'd';
      else if (x >= xr - 1) c = 'd';
      else if (x <= xl + 1 || (x * 3 + y) % 7 === 0) c = 't'; // barra clara na borda de fora
      g.set(x, y, c);
    }
  }
}

/** @param {{ dy?: number, capeAmp?: number, capePhase?: number, plumeSway?: number, front?: number[], back?: number[], armPose?: string, reach?: boolean }} pose `front` e `back`: [avanço do pé, altura do pé] de cada perna */
function drawKnight({
  dy = 0,
  capeAmp = 1,
  capePhase = 0,
  plumeSway = 0,
  front = [0, 0],
  back = [0, 0],
  armPose = 'rest',
  reach = false,
}) {
  const g = new Grid(W, H);

  cape(g, dy, capeAmp, capePhase);

  // espada embainhada na cintura (sobre a capa)
  g.thick(13, 25, 6, 36, 2, 'a');
  g.line(13, 24, 6, 35, 'h');
  g.rect(5, 36, 2, 2, 'g'); // ponteira
  g.rect(11, 21 + dy, 4, 1, 'y'); // guarda
  g.rect(12, 18 + dy, 2, 3, 'a'); // empunhadura
  g.rect(12, 17 + dy, 2, 1, 'y'); // pomo

  leg(g, 14, back[0], back[1], true);

  // tronco (perfil: esguio, peitoral avança à direita)
  g.rect(13, 13 + dy, 6, 11 - dy, 'h');
  g.rect(19, 15 + dy, 1, 6, 'h');
  g.rect(13, 13 + dy, 1, 11 - dy, 'a');
  g.rect(19, 15 + dy, 1, 3, 'g');
  g.rect(14, 13 + dy, 1, 8, 'g');
  g.rect(14, 18 + dy, 5, 1, 'a');
  g.rect(14, 21 + dy, 5, 1, 'a');
  g.set(16, 16 + dy, 't');
  g.set(17, 19 + dy, 't');
  g.set(15, 20 + dy, 't'); // ferrugem
  // ombreira de trás
  g.stamp(['.aaa', 'aaaa', '.aaa'], 11, 12 + dy);
  // cinto + fivela
  g.rect(13, 23, 7, 2, 'r');
  g.rect(13, 23, 7, 1, 't');
  g.rect(17, 23, 2, 2, 'y');
  // saiote de placas
  g.rect(13, 25, 7, 4, 'h');
  g.rect(13, 25, 1, 4, 'a');
  g.rect(19, 25, 1, 4, 'g');
  g.rect(16, 25, 1, 4, 'a');
  g.rect(13, 28, 7, 1, 'a');

  leg(g, 17, front[0], front[1], false);

  // ombreira da frente + braço
  g.stamp(['..ggh.', '.ghhha', 'ghhhha', '.hhhaa', '..aaa.'], 16, 12 + dy);
  arm(g, armPose, dy);

  // cabeça (avançada à frente do tronco)
  const hx = reach ? 13 : 12;
  g.stamp(HELM, hx, 2 + dy);
  // penacho esfarrapado, nascendo na crista e caindo para trás
  plume(g, hx - 3, dy, plumeSway);

  g.outline('k');
  return g;
}

// respiração em 6 quadros: a capa completa uma onda (fase 2π) e o penacho balança com atraso
const idle = [
  { dy: 0, capeAmp: 1, plumeSway: 0 },
  { dy: 0, capeAmp: 2, plumeSway: 1 },
  { dy: 1, capeAmp: 3, plumeSway: 2 },
  { dy: 1, capeAmp: 3, plumeSway: 2 },
  { dy: 1, capeAmp: 2, plumeSway: 1 },
  { dy: 0, capeAmp: 1, plumeSway: 0 },
].map((p, i, all) =>
  drawKnight({ ...p, capePhase: (i / all.length) * Math.PI * 2, front: [2, 0], back: [-3, 0] }),
);

// ciclo de 6 frames: perna A (frente) / perna B (trás) defasadas em 3 frames.
// Passada larga (+-5) e pé levantado alto no cruzamento; o corpo sobe 1px na passagem (dy 0)
// e desce 1px no contato (dy 1). A capa e o penacho ficam "atrasados" em relação ao corpo.
const A = [
  [5, 0],
  [0, 0],
  [-5, 0],
  [-5, 2],
  [0, 4],
  [5, 2],
];
const walkDy = [1, 0, 1, 1, 0, 1];
const walkArm = ['swingB', 'rest', 'swingF', 'swingF', 'rest', 'swingB'];
const capeLag = [4, 3, 2, 3, 5, 6]; // varre atrás do corpo, ganhando amplitude na subida
const plumeLag = [2, 1, -1, 0, 2, 3];
const walk = A.map((_, i) =>
  drawKnight({
    dy: walkDy[i],
    capeAmp: capeLag[i],
    capePhase: i * 1.05 + 0.8,
    plumeSway: plumeLag[i],
    front: A[i],
    back: A[(i + 3) % 6],
    armPose: walkArm[i],
  }),
);

// ---- corrida: ciclo próprio de 8 frames, com a perna de trás defasada em 4.
// 0 contato, 1 apoio, 2 impulso, 3 voo, 4 calcanhar alto, 5 passagem, 6 joelho alto, 7 voo (alcança o chão)
/** @typedef {{ knee: number[], ankle: number[], foot: keyof typeof RUN_BOOT }} RunStep articulações [x, y] a partir do quadril */

/** @type {RunStep[]} */
const RUN_LEG = [
  { knee: [4, 3], ankle: [6, 8], foot: 'heel' },
  { knee: [4, 4], ankle: [1, 8], foot: 'flat' },
  { knee: [1, 5], ankle: [-5, 7], foot: 'toe' },
  { knee: [-2, 4], ankle: [-8, 5], foot: 'back' },
  { knee: [-1, 5], ankle: [-8, 2], foot: 'back' },
  { knee: [3, 4], ankle: [-3, 4], foot: 'back' },
  { knee: [6, 1], ankle: [4, 5], foot: 'toe' },
  { knee: [6, 2], ankle: [9, 6], foot: 'heel' },
];
const RUN_DY = [2, 3, 2, 0, 2, 3, 2, 0]; // afunda no apoio e sobe no voo: o peso da armadura
const RUN_ARM = [-1, -0.7, 0, 0.7, 1, 0.7, 0, -0.7]; // braço da frente: -1 atrás, 1 à frente

// botas a partir do tornozelo; '1' = tom claro, '2' = brilho (mudam na perna de trás)
const RUN_BOOT = {
  heel: ['aa..1.', '111112', '11111a', 'aaa...'],
  flat: ['aaa...', '11111.', '111122', 'aaaaaa'],
  toe: ['aa....', '1111..', '.11122', '...aaa'],
  back: ['a11.', 'a111', 'a11.', 'a1..', 'aa..'],
};

const ANKLE_FLOOR = 35; // tornozelo com a bota no chão

/** @type {(g: Grid, hipX: number, hipY: number, step: RunStep, back: boolean) => void} */
function runLeg(g, hipX, hipY, { knee, ankle, foot }, back) {
  const kx = hipX + knee[0];
  const ky = hipY + knee[1];
  const ax = hipX + ankle[0];
  const ay = Math.min(ANKLE_FLOOR, hipY + ankle[1]);
  const light = back ? 'a' : 'h';
  for (const [wid, ch] of /** @type {[number, Color][]} */ ([[3, 'a'], [2, light]])) {
    g.thick(hipX, hipY, kx, ky, wid, ch);
    g.thick(kx, ky, ax, ay, wid, ch);
  }
  g.rect(kx, ky - 1, 2, 1, back ? 'h' : 'g'); // joelheira
  /** @type {Record<string, Color>} */
  const tones = back ? { 1: 'a', 2: 'h' } : { 1: 'h', 2: 'g' };
  const rows = RUN_BOOT[foot].map((r) => r.replace(/[12]/g, (c) => tones[c]));
  g.stamp(rows, foot === 'back' ? ax - 2 : ax - 1, ay + 1 - (foot === 'back' ? 1 : 0));
}

/**
 * Braço dobrado em ângulo reto, bombeando com a passada. `p`: -1 = cotovelo atrás, 1 = punho à frente.
 * @type {(g: Grid, sx: number, sy: number, p: number, back: boolean) => void}
 */
function runArm(g, sx, sy, p, back) {
  /** @type {(a: number, b: number, c: number) => number} */
  const mix = (a, b, c) => Math.round(p < 0 ? b + (a - b) * -p : b + (c - b) * p);
  const ex = sx + mix(-6, -3, 1);
  const ey = sy + mix(3, 5, 5);
  const hx = sx + mix(-3, 3, 7);
  const hy = sy + mix(8, 7, 1);
  const light = back ? 'a' : 'h';
  for (const [wid, ch] of /** @type {[number, Color][]} */ ([[3, 'a'], [2, light]])) {
    g.thick(sx, sy, ex, ey, wid, ch);
    g.thick(ex, ey, hx, hy, wid, ch);
  }
  if (!back) g.rect(ex - 1, ey - 1, 2, 1, 'g'); // cotoveleira
  g.rect(hx - 1, hy - 1, 3, 3, 'a'); // manopla
  g.rect(hx - 1, hy - 1, 2, 2, back ? 'h' : 'g');
}

const CAPE_TATTERS = [0, 1, 0, 3, 4, 2, 0, 1, 3, 5, 4, 2, 6]; // px que faltam em cada tira da barra

/**
 * Capa esticada para trás pelo vento, em tiras rasgadas; `lift` = o quanto ela sai do chão (0 a 1).
 * @type {(g: Grid, x0: number, y0: number, phase: number, lift: number) => void}
 */
function runCape(g, x0, y0, phase, lift) {
  const len = 14;
  for (let i = 0; i <= len; i++) {
    const t = i / len;
    const wave = Math.sin(phase - t * 4.5) * 1.9 * t;
    const top = Math.round(y0 + t * (14 - 8 * lift) + wave);
    const tall = Math.round(8 + Math.sin(t * Math.PI) * 3);
    for (let j = 0; j <= tall; j++) {
      const end = len - CAPE_TATTERS[j % CAPE_TATTERS.length];
      if (i > end) continue;
      const fold = (j + (i >> 2)) % 4 === 3 && i > 3;
      const hem = i === end || j === 0;
      g.set(x0 - i, top + j, hem ? 't' : fold || i < 2 ? 'd' : 'r');
    }
  }
}

// penacho deitado pelo vento
const RUN_PLUME = [
  '.......ttt.',
  '..ttttttrrt',
  'tttrrrrrrr.',
  '.trrrrrd...',
  '..rrdd.....',
];

/**
 * @param {number} i quadro do ciclo
 * @param {number} lean inclinação do tronco, de 0 a 1
 */
function drawRunning(i, lean) {
  const upper = new Grid(W, H);
  const g = new Grid(W, H);
  const dy = Math.round(RUN_DY[i] * (lean < 1 ? 0.7 : 1));
  const phase = (i / 8) * Math.PI * 2;
  /** @type {(y: number) => number} */
  const shift = (y) => Math.round(((27 - y) / 25) * 5 * lean);
  const hip = 26 + dy;
  const sy = 16 + dy;

  runArm(g, 16 + shift(16), sy, -RUN_ARM[i], true);
  runCape(g, 14 + shift(14), 13 + dy, phase * 2, lean);

  // espada: a bainha sobe com o passo
  const bounce = [0, 1, 0, -1][i % 4];
  g.thick(13, 24 + dy, 4, 31 + dy + bounce, 2, 'a');
  g.line(13, 23 + dy, 4, 30 + dy + bounce, 'h');
  g.rect(3, 31 + dy + bounce, 2, 2, 'g'); // ponteira

  runLeg(g, 14, hip, RUN_LEG[(i + 4) % 8], true);

  // tronco e cabeça em pé, depois inclinados linha a linha
  upper.rect(13, 13, 6, 11, 'h');
  upper.rect(19, 15, 1, 6, 'h');
  upper.rect(13, 13, 1, 11, 'a');
  upper.rect(19, 15, 1, 3, 'g');
  upper.rect(14, 13, 1, 8, 'g');
  upper.rect(14, 18, 5, 1, 'a');
  upper.rect(14, 21, 5, 1, 'a');
  upper.set(16, 16, 't').set(17, 19, 't').set(15, 20, 't'); // ferrugem
  upper.rect(11, 21, 3, 1, 'y'); // guarda da espada
  upper.rect(13, 23, 7, 2, 'r');
  upper.rect(13, 23, 7, 1, 't');
  upper.rect(17, 23, 2, 2, 'y'); // fivela
  upper.rect(13, 25, 7, 3, 'h'); // saiote
  upper.rect(13, 25, 1, 3, 'a');
  upper.rect(19, 25, 1, 3, 'g');
  upper.rect(16, 25, 1, 3, 'a');
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) if (upper.get(x, y) !== '.') g.set(x + shift(y), y + dy, upper.get(x, y));

  runLeg(g, 17, hip, RUN_LEG[i], false);

  const hx = 12 + shift(6);
  g.stamp(['..ggh.', '.ghhha', 'ghhhha', '.hhhaa', '..aaa.'], 15 + shift(14), 12 + dy);
  runArm(g, 18 + shift(16), sy, RUN_ARM[i], false);
  g.stamp(HELM, hx, 2 + dy);
  RUN_PLUME.forEach((row, j) => {
    const tail = Math.round(Math.sin(phase * 2 + 1));
    g.stamp([row.slice(5)], hx + 1, 1 + dy + j);
    g.stamp([row.slice(0, 5)], hx - 4, 1 + dy + j + tail);
  });

  g.outline('k');
  return g;
}

const RUN_FRAMES = [0, 1, 2, 3, 4, 5, 6, 7];
const jog = RUN_FRAMES.map((i) => drawRunning(i, 0.45)); // acelerando: tronco ainda quase em pé
const run = RUN_FRAMES.map((i) => drawRunning(i, 1));

const interact = [
  drawKnight({
    dy: 0,
    capeAmp: 1,
    capePhase: 0.5,
    front: [3, 0],
    back: [-3, 0],
    armPose: 'reach1',
    reach: true,
  }),
  drawKnight({
    dy: 1,
    capeAmp: 2,
    capePhase: 2.2,
    front: [4, 0],
    back: [-3, 0],
    armPose: 'reach2',
    reach: true,
  }),
];

/**
 * Sentado diante do fogo: joelho dobrado, braço apoiado nele e a espada fincada ao lado.
 * @param {{ dy?: number, plumeSway?: number }} pose
 */
function drawResting({ dy = 0, plumeSway = 0 }) {
  const g = new Grid(W, H);
  const D = 11 + dy; // o tronco desce até o chão

  // espada fincada no chão, atrás dele
  g.rect(4, 19, 2, 20, 'h');
  g.rect(4, 19, 1, 19, 'g');
  g.rect(2, 18, 6, 1, 'y'); // guarda
  g.rect(4, 14, 2, 4, 'a'); // empunhadura
  g.rect(4, 13, 2, 1, 'y'); // pomo

  // capa caída, espalhada no chão
  for (let y = 13 + D; y < 39; y++) {
    const spread = Math.round(((y - 13 - D) / 14) * 5);
    for (let x = 11 - spread; x <= 15; x++) {
      const edge = x <= 12 - spread;
      g.set(x, y, edge ? 't' : (x + (y >> 1)) % 4 === 0 ? 'd' : 'r');
    }
  }

  // perna de trás estendida
  g.thick(15, 36, 25, 37, 3, 'a');
  g.rect(26, 34, 3, 5, 'a');
  g.rect(26, 34, 2, 1, 'h');

  // tronco
  g.rect(13, 13 + D, 7, 14 - dy, 'h');
  g.rect(13, 13 + D, 1, 14 - dy, 'a');
  g.rect(14, 13 + D, 1, 8, 'g');
  g.rect(14, 18 + D, 5, 1, 'a');
  g.set(16, 16 + D, 't');
  g.rect(13, 35, 7, 1, 't'); // cinto
  g.rect(13, 36, 7, 3, 'a');

  // perna da frente com o joelho erguido
  g.thick(16, 36, 22, 31, 3, 'a');
  g.thick(16, 36, 22, 31, 2, 'h');
  g.thick(22, 31, 22, 36, 3, 'a');
  g.thick(22, 31, 22, 36, 2, 'h');
  g.rect(21, 29, 3, 1, 'g'); // joelheira
  g.rect(21, 37, 6, 1, 'h');
  g.rect(21, 38, 6, 1, 'a');

  // ombreira e braço apoiado no joelho
  g.stamp(['..ggh.', '.ghhha', 'ghhhha', '.hhhaa', '..aaa.'], 14, 12 + D);
  g.thick(18, 17 + D, 23, 28, 2, 'h');
  g.rect(22, 27, 3, 2, 'g');

  g.stamp(HELM, 12, 2 + D);
  plume(g, 9, D, plumeSway);
  g.outline('k');
  return g;
}

// respiração lenta: o peito desce 1px e o penacho acompanha com atraso
const rest = [
  { dy: 0, plumeSway: 0 },
  { dy: 0, plumeSway: 1 },
  { dy: 1, plumeSway: 1 },
  { dy: 1, plumeSway: 0 },
].map(drawResting);

const WALK_AT = idle.length;
const INTERACT_AT = WALK_AT + walk.length;
const REST_AT = INTERACT_AT + interact.length;
const JOG_AT = REST_AT + rest.length;
const RUN_AT = JOG_AT + jog.length;
/** @type {(list: Grid[], from?: number) => number[]} */
const indexes = (list, from = 0) => list.map((_, i) => from + i);

export const knight = defineSprite({
  name: 'knight',
  label: 'Cavaleiro',
  width: W,
  height: H,
  frames: [...idle, ...walk, ...interact, ...rest, ...jog, ...run],
  animations: {
    idle: { frames: indexes(idle), fps: 5 },
    walk: { frames: indexes(walk, WALK_AT), fps: 9 },
    interact: { frames: indexes(interact, INTERACT_AT), fps: 3 },
    rest: { frames: indexes(rest, REST_AT), fps: 2 },
    jog: { frames: indexes(jog, JOG_AT), fps: 14 },
    run: { frames: indexes(run, RUN_AT), fps: 16 },
  },
});
