import { Grid, defineSprite } from '../builder.js';

/** Chama procedural: base larga que afina até a ponta, com miolo mais quente. */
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
function campfireFrame(i) {
  const g = new Grid(24, 28);
  const stones = [];
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * Math.PI * 2;
    stones.push({ x: 12 + Math.cos(a) * 9.5, y: 24 + Math.sin(a) * 2.6, back: Math.sin(a) < 0 });
  }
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
function crowIdle(i) {
  const g = new Grid(16, 14);
  g.ellipse(7.5, 8, 6.5, 3.6, 'n');
  g.ellipse(7.5, 6.8, 5.5, 2.2, 's');
  g.ellipse(12, 5 + i, 2.6, 2.6, 'n'); // cabeça
  g.set(11, 4 + i, 's');
  g.thick(2, 9, 0, 11 + i, 2, 'n'); // rabo
  g.line(2, 9, 8, 8, 'b'); // asa
  g.rect(14, 5 + i, 3, 2, 'w'); // bico
  g.set(14, 6 + i, 'g');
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
  frames: [0, 1].map((i) => {
    const out = new Grid(18, 15);
    out.stamp(crowIdle(i).rows(), 1, 0);
    return out.outline('k');
  }),
  animations: { idle: { frames: [0, 0, 0, 1], fps: 2 } },
});

// Corvo em voo (silhueta pequena para cenas). 14x10, 2 frames.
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

/* -------------------------------- pergaminho --------------------------- */
// Carta lacrada. 16x12, 2 frames (brilho do lacre).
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

// Estandarte esfarrapado em mastro, com campo em branco para o nome. 22x38, 2 frames.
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
  // campo do nome
  const o = i ? 1 : 0;
  g.rect(8 + o, 10, 9, 8, 'n');
  g.rect(8 + o, 10, 9, 1, 't');
  g.rect(8 + o, 17, 9, 1, 't');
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
