import { Grid, defineSprite } from '../builder.js';

/**
 * Chama procedural: base larga que afina até a ponta, com miolo mais quente.
 * @type {(g: Grid, cx: number, baseY: number, hgt: number, wid: number, sway: number, ph: number) => void}
 */
function flame(g, cx, baseY, hgt, wid, sway, ph) {
  for (let r = 0; r < hgt; r++) {
    const t = r / hgt;
    const half = Math.max(0.5, wid * Math.pow(1 - t, 0.8));
    const c = cx + Math.sin(t * 2.4 + ph) * sway * t;
    const y = baseY - r;
    for (let x = Math.floor(c - half); x <= Math.ceil(c + half); x++) {
      const d = Math.abs(x + 0.5 - c);
      if (d > half) continue;
      let ch = 'o';
      if (d <= half * 0.66 && t < 0.88) ch = 'y';
      if (d <= half * 0.34 && t < 0.55) ch = 'f';
      g.set(x, y, ch);
    }
  }
}

/* ------------------------------ fogueira ------------------------------ */
// Ponto de descanso: anel de pedras + braseiro de ferro com toras. 24x28, 4 frames.
/** @param {number} i */
function campfireFrame(i) {
  const g = new Grid(24, 28);
  const stones = [];
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * Math.PI * 2;
    stones.push({ x: 12 + Math.cos(a) * 9.5, y: 24 + Math.sin(a) * 2.6, back: Math.sin(a) < 0 });
  }
  /** @type {(s: { x: number, y: number }) => void} */
  const drawStone = (s) => {
    const x = Math.round(s.x) - 1;
    const y = Math.round(s.y) - 1;
    g.rect(x, y, 4, 3, 'h');
    g.rect(x, y, 4, 1, 'g');
    g.rect(x, y + 2, 4, 1, 'a');
    g.set(x, y + 1, 'a');
  };
  stones.filter((s) => s.back).forEach(drawStone);
  // braseiro de ferro (bacia sobre três pés)
  g.rect(8, 22, 1, 3, 'a');
  g.rect(15, 22, 1, 3, 'a');
  g.rect(11, 22, 2, 3, 'a');
  g.rect(6, 18, 12, 1, 'g');
  g.rect(6, 19, 12, 1, 'h');
  g.rect(7, 20, 10, 1, 'a');
  g.rect(8, 21, 8, 1, 'a');
  g.rect(10, 22, 4, 1, 'a');
  g.set(7, 19, 'a');
  // toras
  g.thick(7, 18, 16, 16, 2, 'r');
  g.thick(8, 16, 15, 18, 2, 't');
  g.rect(9, 17, 6, 1, 'r');
  // chamas
  const H = [11, 13, 10, 12][i];
  const sway = [1.2, 1.8, -1.2, -1.8][i];
  flame(g, 12, 17, H, 4.6, sway, i * 1.7);
  flame(g, 8, 17, Math.round(H * 0.5), 2.2, -sway, i * 2.3 + 1);
  flame(g, 16, 17, Math.round(H * 0.45), 2, sway, i * 1.1 + 2);
  // faíscas
  const sparks = [[[11, 3], [15, 6]], [[13, 2], [9, 5]], [[10, 4], [16, 3]], [[14, 4], [8, 2]]][i];
  sparks.forEach(([x, y]) => g.set(x, y, i % 2 ? 'y' : 'o'));
  stones.filter((s) => !s.back).forEach(drawStone);
  return g.outline('k');
}

export const campfire = defineSprite({
  name: 'campfire',
  label: 'Ponto de descanso',
  width: 24,
  height: 28,
  frames: [0, 1, 2, 3].map(campfireFrame),
  animations: { burn: { frames: [0, 1, 2, 3], fps: 7 } },
});

/* ------------------------------- tocha -------------------------------- */
// Tocha de parede: placa de ferro rebitada na parede + braço com escoras + copo que segura a tocha.
// 16x34, 3 frames. A chama nasce em (7.5, 9).
/** @param {number} i */
function torchFrame(i) {
  const g = new Grid(16, 34);
  // placa de ferro fixada na parede (rebitada)
  g.rect(4, 22, 8, 12, 'a');
  g.rect(4, 22, 8, 1, 'h');
  g.rect(4, 22, 1, 12, 'h');
  g.rect(11, 23, 1, 11, 'd');
  g.rect(5, 33, 7, 1, 'd');
  for (const [x, y] of [[5, 24], [10, 24], [5, 31], [10, 31]]) { g.set(x, y, 'g'); }
  // escoras em A + braço vertical que projeta o copo
  g.line(5, 29, 7, 21, 'a'); g.line(10, 29, 8, 21, 'a');
  g.line(4, 29, 6, 22, 'h');
  g.rect(7, 15, 2, 8, 'a');
  g.rect(7, 15, 1, 8, 'h');
  // copo de ferro
  g.rect(4, 13, 8, 1, 'g');
  g.rect(4, 14, 8, 1, 'h');
  g.rect(5, 15, 6, 1, 'a');
  g.rect(6, 16, 4, 1, 'a');
  // garras laterais
  g.rect(3, 9, 1, 5, 'a'); g.rect(12, 9, 1, 5, 'a');
  g.set(3, 9, 'h'); g.set(12, 9, 'h');
  // trapo embebido
  g.rect(4, 9, 8, 4, 'r');
  g.rect(4, 9, 8, 1, 't');
  g.set(5, 11, 't'); g.set(9, 12, 't'); g.set(7, 10, 'd');
  const H = [8, 10, 7][i];
  flame(g, 7.5, 9, H, 3.2, [0.8, -1, 0.4][i], i * 2.1);
  if (i === 1) g.set(11, 0, 'y');
  return g.outline('k');
}

export const torch = defineSprite({
  name: 'torch',
  label: 'Tocha de parede',
  width: 16,
  height: 34,
  frames: [0, 1, 2].map(torchFrame),
  animations: { burn: { frames: [0, 1, 2, 1], fps: 8 } },
});

/* ---------------------- portal rúnico (altar de repo) ------------------ */
// Cada repositório vira um destes. 28x36, 2 estados: 0 = dormente, 1 = ativo (brilha).
const RUNES = [
  ['#.#', '###', '.#.'],
  ['###', '.#.', '###'],
  ['#..', '###', '..#'],
  ['.#.', '#.#', '.#.'],
];

/** @param {boolean} active */
function gateFrame(active) {
  const g = new Grid(28, 36);
  const rowsX = [
    [10, 17], [7, 20], [5, 22], [3, 24], [2, 25], [1, 26],
  ];
  // silhueta de pedra
  rowsX.forEach(([a, b], y) => g.rect(a, y, b - a + 1, 1, 'h'));
  g.rect(0, 6, 28, 30, 'h');
  // vão em arco ogival
  const open = [[11, 16], [9, 18], [8, 19], [7, 20]];
  open.forEach(([a, b], k) => g.rect(a, 9 + k, b - a + 1, 1, 'd'));
  g.rect(6, 13, 16, 21, 'd');
  // soleira
  g.rect(0, 34, 28, 2, 'a');
  g.rect(0, 34, 28, 1, 'h');
  // sombreado de pedra e juntas
  for (let y = 6; y < 34; y++) {
    for (let x = 0; x < 28; x++) {
      if (g.get(x, y) !== 'h') continue;
      if (x <= 1) g.set(x, y, 'g');
      else if (x >= 26 || (x >= 20 && x <= 21 && y > 12)) g.set(x, y, 'a');
      if ((y + 2) % 5 === 0) g.set(x, y, 'a');
      if (y % 5 === 3 && (x + (y >> 2) * 3) % 6 === 0) g.set(x, y, 'a');
    }
  }
  // arco: realce
  rowsX.forEach(([a], y) => g.set(a, y, 'g'));
  g.set(13, 0, 'g'); g.set(14, 0, 'g');
  // runas nos pilares
  const rc = active ? 'y' : 'b';
  RUNES.slice(0, 3).forEach((r, k) => {
    g.stamp(r, 1, 15 + k * 6);
    g.stamp(r, 24, 15 + k * 6);
  });
  // pinta runas: a estampa usa '#', trocado pela cor da runa
  for (let y = 14; y < 33; y++) {
    for (let x = 0; x < 28; x++) {
      if (g.get(x, y) === '#') g.set(x, y, rc);
    }
  }
  // runa-chave no topo
  g.stamp(RUNES[3].map((r) => r.replaceAll('#', active ? 'y' : 'b')), 12, 2);
  // interior: vazio escuro, ou luz âmbar tremeluzindo quando ativo
  if (active) {
    for (let y = 10; y < 34; y++) {
      for (let x = 7; x < 21; x++) {
        if (g.get(x, y) !== 'd') continue;
        const k = (x + y) & 1;
        const depth = (y - 10) / 24;
        const cx = Math.abs(x - 13.5) / 7;
        const v = depth * 0.9 - cx * 0.5;
        if (v > 0.55 && k === 0) g.set(x, y, 'o');
        else if (v > 0.3 && k === 0) g.set(x, y, 'r');
        else if (v > 0.1 && k === 0) g.set(x, y, 's');
        else if (v > 0.35 && k === 1) g.set(x, y, 'y');
      }
    }
    g.rect(11, 30, 6, 3, 'f');
    g.rect(10, 31, 8, 2, 'y');
  } else {
    for (let y = 22; y < 34; y++) {
      for (let x = 7; x < 21; x++) if (g.get(x, y) === 'd' && (x + y) % 4 === 0) g.set(x, y, 'n');
    }
  }
  return g;
}

export const runeGate = defineSprite({
  name: 'rune_gate',
  label: 'Portal rúnico',
  width: 30,
  height: 38,
  frames: [gateFrame(false), gateFrame(true)].map((g) => {
    // moldura 30x38 (cabe o contorno)
    const out = new Grid(30, 38);
    out.stamp(g.rows(), 1, 1);
    return out.outline('k');
  }),
  animations: { dormant: { frames: [0], fps: 1 }, active: { frames: [1], fps: 1 } },
});

/* ------------------------------ pedestal ------------------------------- */
// Base de pedra para as relíquias de 32x32. 36x14.
function pedestal() {
  const g = new Grid(36, 14);
  g.rect(1, 0, 34, 3, 'h');
  g.rect(1, 0, 34, 1, 'g');
  g.rect(1, 2, 34, 1, 'a');
  g.rect(3, 3, 30, 7, 'h');
  g.rect(3, 3, 1, 7, 'g');
  g.rect(31, 3, 2, 7, 'a');
  g.rect(3, 9, 30, 1, 'a');
  g.rect(0, 10, 36, 4, 'a');
  g.rect(0, 10, 36, 1, 'h');
  // juntas e rachaduras
  g.rect(17, 3, 1, 3, 'a');
  g.rect(10, 6, 1, 3, 'a');
  g.rect(25, 5, 1, 4, 'a');
  g.line(20, 4, 22, 8, 'k');
  g.rect(5, 12, 4, 1, 'h');
  g.rect(27, 12, 4, 1, 'h');
  g.set(28, 5, 'e'); g.set(29, 5, 'm'); g.set(29, 6, 'e'); // musgo
  g.set(4, 9, 'e'); g.set(5, 9, 'm');
  return g.outline('k');
}

export const pedestalSprite = defineSprite({
  name: 'pedestal',
  label: 'Pedestal',
  width: 36,
  height: 14,
  frames: [pedestal()],
  animations: { still: { frames: [0], fps: 1 } },
});

/* -------------------------------- corvo -------------------------------- */
// Corvo parado, olhando para a direita. 16x14, 2 frames (cabeça/rabo).
/** Poses do corvo pousado: parado, cabeça baixa, asa aberta e grasnando. */
const CROW_POSES = [{}, { bow: 1 }, { wing: true }, { caw: true }];

/** @param {{ bow?: number, wing?: boolean, caw?: boolean }} pose */
function crowIdle({ bow = 0, wing = false, caw = false }) {
  const i = bow;
  const g = new Grid(16, 14);
  g.ellipse(7.5, 8, 6.5, 3.6, 'n');
  g.ellipse(7.5, 6.8, 5.5, 2.2, 's');
  g.ellipse(12, 5 + i, 2.6, 2.6, 'n'); // cabeça
  g.set(11, 4 + i, 's');
  g.thick(2, 9, 0, 11 + i, 2, 'n'); // rabo
  if (wing) {
    // asa erguida para trás, com as pontas das penas separadas
    g.thick(8, 7, 4, 2, 3, 'n');
    g.line(7, 5, 2, 1, 's');
    g.line(6, 6, 1, 4, 'n');
    g.line(5, 5, 1, 2, 'b');
  } else g.line(2, 9, 8, 8, 'b'); // asa
  if (caw) {
    g.rect(14, 3, 2, 1, 'w'); // bico aberto
    g.rect(14, 6, 2, 1, 'g');
    g.set(14, 5, 'r');
  } else {
    g.rect(14, 5 + i, 3, 2, 'w'); // bico
    g.set(14, 6 + i, 'g');
  }
  g.set(12, 4 + i, 'f'); // olho
  g.set(6, 12, 'a'); g.set(9, 12, 'a'); // patas
  g.set(6, 13, 'a'); g.set(9, 13, 'a');
  g.set(5, 13, 'a'); g.set(8, 13, 'a');
  return g;
}

export const crow = defineSprite({
  name: 'crow',
  label: 'Corvo',
  width: 18,
  height: 15,
  frames: CROW_POSES.map((pose) => {
    const out = new Grid(18, 15);
    out.stamp(crowIdle(pose).rows(), 1, 0);
    return out.outline('k');
  }),
  animations: {
    idle: { frames: [0, 0, 1, 0, 0, 0, 2, 0, 2, 0, 0, 1, 1, 0, 0, 3, 0, 3, 0, 0], fps: 4 },
  },
});

// Corvo em voo (silhueta pequena para cenas). 14x10, 2 frames.
/** @param {number} i */
function crowFly(i) {
  const g = new Grid(14, 10);
  g.ellipse(7, 5, 3, 1.6, 'n');
  g.set(10, 4, 'n'); g.rect(10, 4, 2, 1, 'n'); g.set(12, 5, 'w');
  if (i === 0) {
    g.line(6, 4, 2, 0, 'n'); g.line(7, 4, 4, 0, 'n');
    g.line(8, 4, 11, 1, 'n');
  } else {
    g.line(6, 6, 2, 9, 'n'); g.line(7, 6, 4, 9, 'n');
    g.line(8, 6, 11, 8, 'n');
  }
  g.line(4, 5, 1, 6, 'd');
  return g.outline('k');
}

export const crowFlying = defineSprite({
  name: 'crow_fly',
  label: 'Corvo em voo',
  width: 14,
  height: 10,
  frames: [crowFly(0), crowFly(1)],
  animations: { fly: { frames: [0, 1], fps: 5 } },
});

// Corvo do primeiro plano em voo, do tamanho do pousado. 22x18, 3 quadros (asa no alto, aberta, embaixo).
const WING_TIPS = [[[4, 1], [7, 0], [10, 2]], [[1, 6], [3, 4], [6, 4]], [[5, 16], [8, 16], [11, 14]]];

/** @param {number} i */
function crowWings(i) {
  const g = new Grid(22, 18);
  g.thick(5, 9, 1, 10, 2, 'n'); // rabo
  g.ellipse(10, 9, 5, 2.4, 'n');
  g.ellipse(10, 8.4, 3.6, 1.2, 's');
  g.ellipse(15, 7.5, 2.6, 2.4, 'n'); // cabeça
  g.rect(13, 6, 3, 1, 's'); g.rect(14, 5, 2, 1, 'b');
  g.set(16, 7, 'f'); // olho
  g.rect(18, 7, 2, 1, 'w'); g.set(18, 8, 'g'); // bico
  for (const [x, y] of WING_TIPS[i]) g.thick(11, 9, x, y, 2, i === 2 ? 'n' : 's');
  const [[x0, y0], , [x1, y1]] = WING_TIPS[i];
  g.line(11, 8, x1, y1, 'b'); // fio de luz na frente da asa
  g.set(x0, y0, 'b');
  return g.outline('k');
}

export const crowTakeoff = defineSprite({
  name: 'crow_takeoff',
  label: 'Corvo levantando voo',
  width: 22,
  height: 18,
  frames: [crowWings(0), crowWings(1), crowWings(2)],
  animations: { fly: { frames: [0, 1, 2, 1], fps: 11 } },
});

/* -------------------------------- pergaminho --------------------------- */
// Carta lacrada. 16x12, 2 frames (brilho do lacre).
/** @param {number} i */
function scroll(i) {
  const g = new Grid(16, 12);
  g.rect(2, 2, 12, 7, 'w');
  g.rect(2, 2, 12, 1, 'x');
  g.rect(2, 8, 12, 1, 't');
  g.ellipse(2.5, 5.5, 2.5, 3.5, 'x'); // rolo esquerdo
  g.ellipse(13.5, 5.5, 2.5, 3.5, 'w');
  g.set(2, 5, 'r'); g.set(13, 5, 'r');
  g.rect(3, 4, 4, 1, 'h'); g.rect(3, 6, 3, 1, 'h'); // linhas de texto
  g.rect(9, 3, 3, 1, 'h');
  g.rect(7, 5, 3, 3, 'r'); // lacre de cera
  g.rect(7, 5, 3, 1, i ? 'o' : 't');
  g.set(8, 6, i ? 'y' : 'o');
  g.rect(7, 9, 1, 2, 'r'); // fita
  g.rect(9, 9, 1, 2, 'r');
  const o = g.outline('k');
  if (i) { o.set(14, 0, 'f'); o.set(15, 1, 'y'); o.set(13, 1, 'y'); o.set(14, 2, 'y'); }
  return o;
}

export const scrollSprite = defineSprite({
  name: 'scroll',
  label: 'Carta',
  width: 16,
  height: 12,
  frames: [scroll(0), scroll(1)],
  animations: { glow: { frames: [0, 1], fps: 2 } },
});

/* ------------------- lápide e estandarte (nome do jogador) ------------- */
// Lápide com placa em branco (o nome é escrito por cima pelo jogo). 24x30.
function gravestone() {
  const g = new Grid(24, 30);
  const top = [[8, 15], [6, 17], [4, 19], [3, 20], [2, 21]];
  top.forEach(([a, b], y) => g.rect(a, 1 + y, b - a + 1, 1, 'h'));
  g.rect(2, 6, 20, 19, 'h');
  g.rect(0, 25, 24, 4, 'a'); // base
  g.rect(0, 25, 24, 1, 'h');
  g.rect(2, 6, 2, 19, 'g');
  g.rect(20, 6, 2, 19, 'a');
  top.forEach(([a], y) => g.set(a, 1 + y, 'g'));
  g.rect(6, 9, 12, 11, 'a'); // placa recuada
  g.rect(6, 9, 12, 1, 'k');
  g.rect(7, 10, 10, 9, 'n');
  g.rect(6, 19, 12, 1, 'h');
  g.set(11, 3, 'a'); g.rect(11, 3, 2, 4, 'a'); g.rect(10, 4, 4, 1, 'a'); // cruz
  g.line(4, 7, 6, 12, 'k'); g.line(18, 21, 20, 24, 'k'); // rachaduras
  g.rect(2, 22, 5, 3, 'm'); g.set(3, 22, 'e'); g.set(5, 23, 'e'); // musgo
  g.rect(17, 23, 4, 2, 'm'); g.set(18, 23, 'e');
  return g.outline('k');
}

export const gravestoneSprite = defineSprite({
  name: 'gravestone',
  label: 'Lápide',
  width: 24,
  height: 30,
  frames: [gravestone()],
  animations: { still: { frames: [0], fps: 1 } },
});

const LINKEDIN_MARK = [
  'xx......',
  'xx......',
  '........',
  'xx.xxxx.',
  'xx.xxxxx',
  'xx.xx.xx',
  'xx.xx.xx',
  'xx.xx.xx',
];

// Estandarte esfarrapado em mastro, com o brasão do LinkedIn. 22x38, 2 frames.
/** @param {number} i */
function banner(i) {
  const g = new Grid(22, 38);
  g.rect(1, 0, 2, 37, 'a'); // mastro
  g.rect(1, 0, 1, 37, 'h');
  g.rect(0, 0, 4, 2, 'y'); // ponteira
  g.rect(3, 3, 17, 2, 'a'); // travessa
  g.rect(18, 2, 3, 4, 'y');
  const wave = i ? 1 : 0;
  for (let y = 5; y < 34; y++) {
    const t = (y - 5) / 29;
    const off = Math.round(Math.sin(t * 3 + i * 1.8) * 1.2 * t) + wave * (t > 0.5 ? 1 : 0);
    const hem = 24 + 0;
    let x0 = 5 + off;
    let x1 = 18 + off;
    if (y > hem) { // cauda em V esfarrapada
      const k = y - hem;
      x0 += Math.floor(k * 0.7);
      x1 -= Math.floor(k * 0.7) + ((y % 3 === 0) ? 1 : 0);
    }
    if (x1 < x0) continue;
    g.rect(x0, y, x1 - x0 + 1, 1, 's');
    g.set(x0, y, 'n'); g.set(x1, y, 'n');
    if (y > 5 && y < hem) { g.set(x0 + 1, y, 't'); g.set(x1 - 1, y, 't'); }
  }
  // brasão azul com o "in" bordado em osso
  const o = i ? 1 : 0;
  g.rect(6 + o, 9, 12, 12, 't');
  g.rect(7 + o, 10, 10, 10, 'i');
  g.stamp(LINKEDIN_MARK, 8 + o, 11);
  return g.outline('k');
}

export const bannerSprite = defineSprite({
  name: 'banner',
  label: 'Estandarte',
  width: 22,
  height: 38,
  frames: [banner(0), banner(1)],
  animations: { wave: { frames: [0, 1], fps: 2 } },
});

/* --------------------------------- caveira ----------------------------- */
// Pequena caveira para nichos das catacumbas. 8x8.
export const skull = defineSprite({
  name: 'skull',
  label: 'Caveira',
  width: 8,
  height: 8,
  frames: [[
    '..xxxx..',
    '.xxxxxx.',
    'xxxxxxxx',
    'xkkxxkkx',
    'xkkxxkkx',
    '.xxkkxx.',
    '..wxxw..',
    '..wkwk..',
  ]],
  animations: { still: { frames: [0], fps: 1 } },
});

/* ------------------------- parede-porta entre as zonas ------------------------ */
// Muro de contraforte que cobre a emenda entre as zonas, do chão ao topo da tela, com UMA porta aberta
// no meio: uma sala escura com luz quente no chão, a folha da porta encostada na parede. 72x180, 1 quadro.
const WALL_W = 72;
const WALL_H = 180;
const DOOR_X = 19; // onde o batente (34x56) se encaixa na parede
const DOOR_Y = 113;
const DOOR_TOP = [[9, 22], [6, 25], [4, 27], [3, 28], [2, 29], [1, 30]];
const DOOR_OPEN_TOP = [[10, 21], [8, 23], [7, 24], [6, 25]];

function doorFrame() {
  const g = new Grid(32, 54);
  DOOR_TOP.forEach(([a, b], y) => g.rect(a, y, b - a + 1, 1, 'h'));
  g.rect(0, 6, 32, 48, 'h');
  /** @type {(x: number, y: number) => boolean} */
  const inOpening = (x, y) => {
    if (x < 6 || x > 25 || y < 8 || y > 51) return false;
    if (y > 11) return true;
    const [a, b] = DOOR_OPEN_TOP[y - 8];
    return x >= a && x <= b;
  };
  // sala adentro: fundo escuro, degraus e luz de brasa no chão
  for (let y = 8; y <= 51; y++) {
    for (let x = 6; x <= 25; x++) {
      if (!inOpening(x, y)) continue;
      let c = y < 30 ? 'k' : 'd';
      if (y > 36 && (x + y) % 3 === 0) c = 'n';
      if (y >= 46) c = (x + y) % 2 ? 'r' : 'k';
      if (y >= 49) c = (x + y) % 2 ? 'o' : 'r';
      g.set(x, y, c);
    }
  }
  g.rect(12, 20, 1, 12, 'a'); // tocha apagada ao fundo
  g.set(12, 19, 'y');
  g.set(12, 18, 'o');
  // sombreado e juntas do batente
  for (let y = 0; y < 54; y++) {
    for (let x = 0; x < 32; x++) {
      if (g.get(x, y) !== 'h') continue;
      if (x <= 1) g.set(x, y, 'g');
      else if (x >= 30) g.set(x, y, 'a');
      if (y > 5 && y % 7 === 6) g.set(x, y, 'a');
      else if (y > 5 && (x + (y >> 3) * 5) % 9 === 0 && y % 7 !== 0) g.set(x, y, 'a');
    }
  }
  g.rect(14, 0, 4, 3, 'g'); // pedra-chave
  g.rect(14, 2, 4, 1, 'a');
  g.rect(0, 52, 32, 2, 'a');
  g.rect(0, 52, 32, 1, 'g');
  // folha da porta aberta, de lado, encostada na ombreira esquerda
  for (let y = 8; y <= 51; y++) {
    for (let x = 6; x <= 9; x++) {
      if (!inOpening(x, y)) continue;
      g.set(x, y, x === 9 ? 'd' : x === 7 ? 't' : x === 6 ? 'k' : 'r');
    }
  }
  for (const by of [16, 30, 44]) {
    g.rect(6, by, 4, 1, 'h');
    g.rect(6, by + 1, 4, 1, 'a');
  }
  g.set(7, 14, 'g'); // rebites
  g.set(8, 29, 'g');
  g.set(7, 43, 'g');
  const out = new Grid(34, 56);
  out.stamp(g.rows(), 1, 1);
  return out.outline('k');
}

function doorWallFrame() {
  const g = new Grid(WALL_W, WALL_H);
  g.rect(0, 0, WALL_W, WALL_H, 'a');
  // fiadas de tijolos (8px) com juntas desencontradas e variação de tom
  for (let y = 0; y < WALL_H; y += 8) {
    g.rect(0, y, WALL_W, 1, 'k');
    const off = ((y / 8) % 2) * 9;
    for (let x = off; x < WALL_W; x += 18) g.rect(x, y + 1, 1, 7, 'k');
    for (let x = off + 1; x < WALL_W; x += 18) {
      const w = Math.min(17, WALL_W - x);
      const shade = ((x * 7 + y * 3) % 5);
      if (shade === 0) g.rect(x, y + 1, w, 2, 'h');
      else if (shade === 1) g.rect(x, y + 1, w, 1, 'h');
    }
  }
  // contrafortes nas bordas e cornija no topo
  g.rect(0, 0, 8, WALL_H, 'h');
  g.rect(WALL_W - 8, 0, 8, WALL_H, 'h');
  for (let y = 0; y < WALL_H; y += 12) {
    g.rect(0, y, 8, 1, 'a');
    g.rect(WALL_W - 8, y, 8, 1, 'a');
  }
  g.rect(0, 0, 2, WALL_H, 'g');
  g.rect(WALL_W - 2, 0, 2, WALL_H, 'a');
  g.rect(8, 0, 1, WALL_H, 'k');
  g.rect(WALL_W - 9, 0, 1, WALL_H, 'k');
  g.rect(0, 0, WALL_W, 5, 'h');
  g.rect(0, 0, WALL_W, 1, 'g');
  g.rect(0, 4, WALL_W, 1, 'k');
  // arco de aduelas em volta do batente
  for (let x = DOOR_X - 5; x < DOOR_X + 39; x++) {
    const dx = x + 0.5 - (DOOR_X + 17);
    const r = 24;
    if (Math.abs(dx) > r) continue;
    const top = Math.round(DOOR_Y + 6 - Math.sqrt(Math.max(0, r * r - dx * dx)));
    g.rect(x, top, 1, 3, x % 4 === 0 ? 'k' : 'g');
  }
  g.rect(DOOR_X - 5, DOOR_Y + 6, 5, WALL_H - DOOR_Y - 6, 'h');
  g.rect(DOOR_X + 34, DOOR_Y + 6, 5, WALL_H - DOOR_Y - 6, 'h');
  g.rect(DOOR_X - 6, DOOR_Y + 6, 1, WALL_H - DOOR_Y - 6, 'k');
  g.rect(DOOR_X + 39, DOOR_Y + 6, 1, WALL_H - DOOR_Y - 6, 'k');
  g.stamp(doorFrame().rows(), DOOR_X, DOOR_Y);
  // base e degrau
  g.rect(0, 169, WALL_W, 11, 'a');
  g.rect(0, 169, WALL_W, 1, 'h');
  g.rect(0, 175, WALL_W, 1, 'k');
  // musgo, hera e rachaduras
  const moss = [[10, 40], [11, 41], [58, 70], [59, 71], [14, 96], [60, 120], [12, 150], [61, 160], [30, 20], [31, 21], [44, 92]];
  moss.forEach(([x, y], i) => g.set(x, y, i % 2 ? 'e' : 'm'));
  for (const x of [22, 25, 41, 47]) {
    for (let y = DOOR_Y - 18; y < DOOR_Y - 18 + 8 + ((x * 3) % 9); y++) g.set(x, y, y % 3 === 0 ? 'e' : 'm');
  }
  g.line(52, 30, 55, 48, 'k');
  g.line(14, 60, 17, 76, 'k');
  g.rect(0, 0, 1, WALL_H, 'k');
  g.rect(WALL_W - 1, 0, 1, WALL_H, 'k');
  return g;
}

// Vão da porta no muro (coordenadas do sprite): o cavaleiro só aparece aqui; a alvenaria o cobre.
export const DOOR_OPENING = Object.freeze({ x: 26, y: 122, w: 20, h: 46 });

export const doorWall = defineSprite({
  name: 'door_wall',
  label: 'Porta na parede',
  width: WALL_W,
  height: WALL_H,
  frames: [doorWallFrame()],
  animations: { open: { frames: [0], fps: 1 } },
});

// Frente do muro, em duas metades (vigas): o mesmo muro com o vão da porta transparente, dividido ao meio.
// `doorWallFrontLeft` = alvenaria + viga esquerda; `doorWallFrontRight` = viga direita + alvenaria. Só a direita
// é desenhada depois do cavaleiro, nos dois sentidos; a esquerda fica atrás dele.
// As duas metades têm o tamanho do muro (a outra metade é transparente), então o blit usa a mesma posição.
const wallRows = doorWallFrame().rows();
const { x: OX, y: OY, w: OW, h: OH } = DOOR_OPENING;
const HALF_X = WALL_W / 2;
const withOpening = wallRows.map((row, y) =>
  y >= OY && y < OY + OH ? row.slice(0, OX) + '.'.repeat(OW) + row.slice(OX + OW) : row,
);
/** @type {(left: boolean) => string[]} */
const halfFrame = (left) =>
  withOpening.map((row) =>
    left ? row.slice(0, HALF_X) + '.'.repeat(WALL_W - HALF_X) : '.'.repeat(HALF_X) + row.slice(HALF_X),
  );
export const doorWallFrontLeft = defineSprite({
  name: 'door_wall_front_left',
  label: 'Porta na parede (frente, metade esquerda)',
  width: WALL_W,
  height: WALL_H,
  frames: [halfFrame(true)],
  animations: { open: { frames: [0], fps: 1 } },
});
export const doorWallFrontRight = defineSprite({
  name: 'door_wall_front_right',
  label: 'Porta na parede (frente, metade direita)',
  width: WALL_W,
  height: WALL_H,
  frames: [halfFrame(false)],
  animations: { open: { frames: [0], fps: 1 } },
});

/* ----------------------------- túmulo de herói ---------------------------- */
// Cada projeto em destaque: sarcófago de pedra sobre um plinto num nicho em arco da parede (arcosolium), com
// epitáfio gravado e um grupo de velas. 44x52, 3 quadros: 0 velas apagadas, 1 e 2 acesas (chama tremulando).
/** @param {number} step */
function tombFrame(step) {
  const g = new Grid(42, 50);
  [[12, 29], [8, 33], [5, 36], [3, 38], [2, 39], [1, 40]].forEach(([a, b], y) => g.rect(a, y, b - a + 1, 1, 'h'));
  g.rect(0, 6, 42, 44, 'h');
  for (let y = 6; y < 50; y++) {
    g.set(0, y, 'g');
    g.set(1, y, 'g');
    g.set(40, y, 'a');
    g.set(41, y, 'a');
    if (y % 7 === 3) g.rect(2, y, 38, 1, 'a');
  }
  g.rect(19, 0, 4, 2, 'g'); // pedra-chave
  // recesso do nicho
  const top = [[13, 28], [10, 31], [8, 33], [7, 34]];
  top.forEach(([a, b], k) => g.rect(a, 8 + k, b - a + 1, 1, 'k'));
  g.rect(6, 12, 30, 31, 'k');
  for (let y = 12; y < 42; y++) for (let x = 6; x < 36; x++) if ((x * 3 + y * 5) % 11 === 0) g.set(x, y, 'd');
  if (step > 0) {
    // brilho das velas na parede do fundo
    for (let y = 18; y < 40; y++)
      for (let x = 24; x < 36; x++) if ((x + y) % 2 === 0 && (x - 24) * 2 + (40 - y) < 22) g.set(x, y, 'r');
  }
  // plinto
  g.rect(3, 41, 36, 9, 'a');
  g.rect(3, 41, 36, 1, 'h');
  g.rect(3, 48, 36, 2, 'k');
  // sarcófago: tampa e caixa
  g.rect(7, 25, 22, 4, 'g');
  g.rect(7, 25, 22, 1, 'x');
  g.rect(7, 28, 22, 1, 'h');
  g.rect(8, 29, 20, 12, 'h');
  g.rect(8, 29, 1, 12, 'g');
  g.rect(26, 29, 2, 12, 'a');
  g.rect(8, 40, 20, 1, 'a');
  g.line(11, 26, 25, 26, 'h'); // vinco da tampa
  // placa do epitáfio com linhas gravadas
  g.rect(11, 31, 14, 8, 'k');
  g.rect(12, 32, 12, 6, 'n');
  g.rect(14, 33, 8, 1, 'w');
  g.rect(13, 35, 3, 1, 'w');
  g.rect(17, 35, 6, 1, 'w');
  g.rect(15, 37, 6, 1, 'w');
  g.set(11, 31, 'a');
  g.set(24, 38, 'a');
  // velas (grupo à direita)
  const candles = [[31, 5], [34, 8], [37, 4]];
  for (const [cx, h] of candles) {
    g.rect(cx, 40 - h, 2, h, 'x');
    g.rect(cx + 1, 40 - h, 1, h, 'w');
    g.set(cx, 40 - h - 1, 'k');
    if (step > 0) {
      const f = step === 1 ? 0 : 1;
      g.set(cx, 40 - h - 2 - f, 'y');
      g.set(cx, 40 - h - 3 - f, 'o');
      g.set(cx + 1, 40 - h - 2, 'f');
    }
  }
  g.rect(30, 40, 9, 1, 'a'); // pires
  g.set(5, 39, 'e'); // musgo
  g.set(6, 40, 'm');
  g.set(38, 30, 'm');
  const out = new Grid(44, 52);
  out.stamp(g.rows(), 1, 1);
  return out.outline('k');
}

export const heroTomb = defineSprite({
  name: 'hero_tomb',
  label: 'Túmulo de herói',
  width: 44,
  height: 52,
  frames: [tombFrame(0), tombFrame(1), tombFrame(2)],
  animations: { unlit: { frames: [0], fps: 1 }, lit: { frames: [1, 2], fps: 5 } },
});

// Fogo-fátuo que paira sobre túmulos com projeto no ar. 7x12, 2 quadros.
/** @param {number} i */
function wispFrame(i) {
  const g = new Grid(7, 12);
  g.ellipse(3.5, 4.5, 2.4, 3.2, 'l');
  g.ellipse(3.5, 4.5, 1.4, 2.2, i ? 'x' : 'f');
  g.set(3, 3, 'c');
  for (let k = 0; k < 4; k++) g.set(3 + (k % 2 ? (i ? 1 : -1) : 0), 8 + k, k < 2 ? 'c' : 'u'); // rabo ondulante
  g.set(3, 4, 'k');
  return g;
}

export const soulWisp = defineSprite({
  name: 'soul_wisp',
  label: 'Fogo-fátuo',
  width: 7,
  height: 12,
  frames: [wispFrame(0), wispFrame(1)],
  animations: { drift: { frames: [0, 1], fps: 3 } },
});

/* --------------------------------- grimório ------------------------------- */
// "Mais projetos": livro aberto com runas que pulsam, num atril de pedra. 34x44, 2 quadros (brilho das páginas).
/** @param {boolean} glow */
function grimoireFrame(glow) {
  const g = new Grid(34, 44);
  // atril
  g.rect(14, 31, 6, 7, 'h');
  g.rect(14, 31, 1, 7, 'g');
  g.rect(19, 31, 1, 7, 'a');
  g.rect(8, 38, 18, 4, 'a');
  g.rect(8, 38, 18, 1, 'h');
  g.rect(5, 28, 24, 3, 'a'); // tampo inclinado
  g.rect(5, 28, 24, 1, 'h');
  // capa e páginas
  g.rect(3, 24, 28, 4, 'r');
  g.rect(3, 24, 28, 1, 't');
  g.rect(4, 15, 13, 10, 'w');
  g.rect(17, 15, 13, 10, 'w');
  g.rect(4, 15, 13, 1, 'x');
  g.rect(17, 15, 13, 1, 'x');
  g.rect(4, 24, 13, 1, 't');
  g.rect(17, 24, 13, 1, 't');
  g.rect(16, 14, 2, 11, 'r'); // lombada
  g.set(4, 16, 'w');
  g.set(29, 16, 'w');
  g.rect(5, 14, 11, 1, 'x'); // curvatura das páginas
  g.rect(18, 14, 11, 1, 'x');
  // runas
  const rc = glow ? 'o' : 'h';
  const RS = [['.#.', '###', '#.#'], ['#.#', '.#.', '###'], ['##.', '.##', '#..'], ['###', '#.#', '.#.']];
  /** @type {(rows: string[], x: number, y: number, ch: string) => void} */
  const put = (rows, x, y, ch) => rows.forEach((r, j) => { for (let i = 0; i < 3; i++) if (r[i] === '#') g.set(x + i, y + j, ch); });
  put(RS[0], 6, 17, rc);
  put(RS[1], 11, 20, rc);
  put(RS[2], 20, 17, rc);
  put(RS[3], 25, 20, rc);
  g.rect(6, 22, 8, 1, 'h');
  g.rect(20, 22, 7, 1, 'h');
  g.rect(15, 28, 4, 3, 'y'); // fecho dourado
  if (glow) {
    for (const [x, y] of [[8, 11], [14, 8], [20, 10], [26, 7], [11, 5], [23, 4], [17, 12]]) {
      g.set(x, y, 'y');
      if ((x + y) % 2) g.set(x, y - 1, 'f');
    }
    for (let x = 4; x < 30; x += 2) g.set(x, 13, 'y');
  }
  return g.outline('k');
}

export const grimoire = defineSprite({
  name: 'grimoire',
  label: 'Grimório',
  width: 34,
  height: 44,
  frames: [grimoireFrame(false), grimoireFrame(true)],
  animations: { glow: { frames: [0, 1], fps: 2 } },
});
