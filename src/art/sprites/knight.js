import { Grid, defineSprite } from '../builder.js';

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

function plume(g, ox, dy, sway) {
  PLUME.forEach((row, j) => {
    const off = -Math.round((sway * j) / PLUME.length);
    for (let i = 0; i < row.length; i++) {
      if (row[i] !== '.') g.set(ox + i + off, dy + j, row[i]);
    }
  });
}

function boot(g, ax, ay, back) {
  const main = back ? 'a' : 'h';
  const hi = back ? 'h' : 'g';
  g.rect(ax - 1, ay, 3, 1, 'a');
  g.rect(ax - 1, ay + 1, 5, 1, main);
  g.rect(ax - 1, ay + 2, 6, 1, main);
  g.rect(ax - 1, ay + 3, 6, 1, 'a');
  g.rect(ax + 3, ay + 2, 2, 1, hi);
}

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

const WALK_AT = idle.length;
const INTERACT_AT = WALK_AT + walk.length;
const indexes = (list, from = 0) => list.map((_, i) => from + i);

export const knight = defineSprite({
  name: 'knight',
  label: 'Cavaleiro',
  width: W,
  height: H,
  frames: [...idle, ...walk, ...interact],
  animations: {
    idle: { frames: indexes(idle), fps: 5 },
    walk: { frames: indexes(walk, WALK_AT), fps: 9 },
    interact: { frames: indexes(interact, INTERACT_AT), fps: 3 },
  },
});
