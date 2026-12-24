import { Grid, defineSprite } from '../builder.js';

/** @import { RelicId, Sprite } from '../../types.js' */

/**
 * Relíquias da stack: 32x32, 2 frames (0 = normal, 1 = brilho com faíscas).
 * Reinterpretações em pixel art, reconhecíveis por cor e forma. As letras usam glifos
 * próprios (bitmaps à mão), com sombra de 1px para manter o contraste.
 */
const S = 32;
const C = 16; // centro

/* ----------------------------- glifos à mão ---------------------------- */
/** @typedef {[glyph: keyof typeof GLYPHS, dy?: number]} Letter */
/** @typedef {(glow: boolean) => Grid} DrawRelic */

const GLYPHS = {
  a: ['.##.', '...#', '.###', '#..#', '.###'],
  w: ['#...#', '#...#', '#.#.#', '#.#.#', '.#.#.'],
  s: ['.###', '#...', '.##.', '...#', '###.'],
  T: [
    '#######',
    '#######',
    '..###..',
    '..###..',
    '..###..',
    '..###..',
    '..###..',
    '..###..',
    '..###..',
    '..###..',
    '..###..',
  ],
  S: [
    '.#####.',
    '###.###',
    '##...##',
    '##.....',
    '###....',
    '.#####.',
    '....###',
    '.....##',
    '##...##',
    '###.###',
    '.#####.',
  ],
  N: ['#...#', '##..#', '##..#', '#.#.#', '#..##', '#..##', '#...#'],
  E: ['####', '#...', '#...', '###.', '#...', '#...', '####'],
  Tn: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  dot: ['##', '##'],
};

/**
 * Estampa um glifo com sombra deslocada (1,1). Retorna a largura.
 * @type {(g: Grid, rows: string[], x: number, y: number, ch: string, shadow?: string) => number}
 */
function glyph(g, rows, x, y, ch, shadow) {
  if (shadow) {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) if (row[i] === '#') g.set(x + i + 1, y + j + 1, shadow);
    });
  }
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) if (row[i] === '#') g.set(x + i, y + j, ch);
  });
  return rows[0].length;
}

/**
 * Sequência de glifos com `gap` px entre eles, alinhados pela base (y = base).
 * @type {(g: Grid, items: Letter[], x: number, base: number, ch: string, shadow?: string, gap?: number) => number}
 */
function word(g, items, x, base, ch, shadow, gap = 1) {
  let cx = x;
  for (const [key, dyOff = 0] of items) {
    const rows = GLYPHS[key];
    cx += glyph(g, rows, cx, base - rows.length + dyOff, ch, shadow) + gap;
  }
  return cx - gap - x;
}

/** @type {(items: Letter[], gap?: number) => number} */
function wordWidth(items, gap = 1) {
  return items.reduce((s, [k]) => s + GLYPHS[k][0].length + gap, -gap);
}

/**
 * "#" itálico: duas hastes inclinadas (2px) e duas barras horizontais (2px). 11x11.
 * @type {(g: Grid, x: number, y: number, ch: string, shadow?: string) => number}
 */
function hash(g, x, y, ch, shadow) {
  /** @type {(ox: number, oy: number, c: string) => void} */
  const draw = (ox, oy, c) => {
    for (let j = 0; j < 11; j++) {
      const off = Math.floor((10 - j) / 3);
      g.rect(ox + 2 + off, oy + j, 2, 1, c);
      g.rect(ox + 6 + off, oy + j, 2, 1, c);
    }
    for (const by of [3, 7]) {
      const off = Math.floor((10 - by - 0.5) / 3);
      g.rect(ox + off, oy + by, 10, 2, c);
    }
  };
  if (shadow) draw(x + 1, y + 1, shadow);
  draw(x, y, ch);
  return 11;
}

/**
 * "C" grosso (7x11): anel elíptico com abertura à direita.
 * @type {(g: Grid, x: number, y: number, ch: string, shadow?: string) => number}
 */
function bigC(g, x, y, ch, shadow) {
  /** @type {(ox: number, oy: number, c: string) => void} */
  const draw = (ox, oy, c) => {
    for (let j = 0; j < 11; j++) {
      for (let i = 0; i < 7; i++) {
        const nx = (i + 0.5 - 3.5) / 3.5;
        const ny = (j + 0.5 - 5.5) / 5.5;
        const outer = nx * nx + ny * ny;
        const ix = (i + 0.5 - 3.5) / 1.7;
        const iy = (j + 0.5 - 5.5) / 3.7;
        const inner = ix * ix + iy * iy;
        if (outer <= 1 && inner > 1 && !(i + 0.5 > 4 && Math.abs(j - 5) <= 2))
          g.set(ox + i, oy + j, c);
      }
    }
  };
  if (shadow) draw(x + 1, y + 1, shadow);
  draw(x, y, ch);
  return 7;
}

/* ------------------------------- formas -------------------------------- */
// hexágono de ponta para cima
/** @type {(x: number, y: number, cx: number, cy: number, R: number) => boolean} */
function hexInside(x, y, cx, cy, R) {
  const dx = Math.abs(x + 0.5 - cx);
  const dy = Math.abs(y + 0.5 - cy);
  return dx <= R * 0.866 && dy <= R - dx * 0.5774;
}

/** @type {(g: Grid, cx: number, cy: number, R: number, rim: string, fill: string, hi: string) => void} */
function hexagon(g, cx, cy, R, rim, fill, hi) {
  for (let y = 0; y < g.h; y++) {
    for (let x = 0; x < g.w; x++) {
      if (!hexInside(x, y, cx, cy, R)) continue;
      if (!hexInside(x, y, cx, cy, R - 1.8)) g.set(x, y, rim);
      else if (x + y < cx + cy - 8) g.set(x, y, hi);
      else g.set(x, y, fill);
    }
  }
}

/**
 * Placa quadrada com bisel (claro em cima/esquerda, escuro embaixo/direita).
 * @type {(g: Grid, fill: string, light: string, dark: string) => void}
 */
function plate(g, fill, light, dark) {
  g.rect(2, 2, 28, 28, fill);
  g.rect(2, 2, 28, 1, light);
  g.rect(2, 2, 1, 28, light);
  g.rect(3, 3, 26, 1, light);
  g.rect(3, 3, 1, 26, light);
  g.rect(2, 29, 28, 1, dark);
  g.rect(29, 2, 1, 28, dark);
  g.rect(3, 28, 26, 1, dark);
  g.rect(28, 3, 1, 26, dark);
}

/** @type {(g: Grid, x: number, y: number) => void} */
function sparkle(g, x, y) {
  g.set(x, y, 'f');
  g.set(x - 1, y, 'y');
  g.set(x + 1, y, 'y');
  g.set(x, y - 1, 'y');
  g.set(x, y + 1, 'y');
}

/** @type {(base: Grid, glow: boolean) => Grid} */
function withGlow(base, glow) {
  const out = new Grid(S, S);
  out.stamp(base.rows(), 0, 0);
  if (glow) {
    sparkle(out, 3, 4);
    sparkle(out, 28, 9);
    out.set(27, 27, 'f');
    out.set(4, 25, 'y');
  }
  return out;
}

/* ------------------------------- relíquias ------------------------------ */
/** @type {DrawRelic} */
function node(glow) {
  const g = new Grid(S, S);
  hexagon(g, C, C, 15, 'm', 'e', 'v');
  g.text('JS', 9, 12, 'm', 2, 1);
  g.text('JS', 9, 11, 'x', 2, 1);
  return withGlow(g.outline('k'), glow);
}

/** @type {DrawRelic} */
function typescript(glow) {
  const g = new Grid(S, S);
  plate(g, 'i', 'l', 'b');
  /** @type {Letter[]} */
  const items = [['T'], ['S']];
  const w = wordWidth(items, 2);
  word(g, items, Math.round((S - w) / 2), 22, 'x', 'b', 2);
  return withGlow(g.outline('k'), glow);
}

/** @type {DrawRelic} */
function react(glow) {
  const g = new Grid(S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const px = x + 0.5 - C;
      const py = y + 0.5 - C;
      for (const ang of [0, Math.PI / 3, (2 * Math.PI) / 3]) {
        const c = Math.cos(ang);
        const s = Math.sin(ang);
        const u = px * c + py * s;
        const v = -px * s + py * c;
        const d = (u / 15) ** 2 + (v / 5.6) ** 2;
        if (d > 0.62 && d < 1.12) g.set(x, y, d < 0.8 ? 'l' : 'c');
      }
    }
  }
  g.ellipse(C, C, 3, 3, 'c');
  g.ellipse(C - 0.6, C - 0.6, 1.6, 1.6, 'x');
  return withGlow(g.outline('k'), glow);
}

/** @type {DrawRelic} */
function csharp(glow) {
  const g = new Grid(S, S);
  hexagon(g, C, C, 15, 'q', 'p', 'p');
  // C grosso + "#" inclinado, centralizados no hexágono
  const total = 7 + 2 + 11;
  const x0 = Math.round((S - total) / 2);
  bigC(g, x0, 11, 'x', 'n');
  hash(g, x0 + 9, 11, 'x', 'n');
  return withGlow(g.outline('k'), glow);
}

/** @type {DrawRelic} */
function dotnet(glow) {
  const g = new Grid(S, S);
  plate(g, 'p', 'q', 'n');
  /** @type {Letter[]} */
  const items = [['dot'], ['N'], ['E'], ['Tn']];
  const w = wordWidth(items, 1);
  word(g, items, Math.round((S - w) / 2), 20, 'x', 'n', 1);
  g.rect(6, 23, 20, 1, 'q');
  g.rect(6, 24, 20, 1, 'n');
  return withGlow(g.outline('k'), glow);
}

/** @type {DrawRelic} */
function aws(glow) {
  const g = new Grid(S, S);
  plate(g, 'd', 'h', 'a');
  g.rect(5, 5, 22, 1, 'a'); g.rect(5, 26, 22, 1, 'a');
  g.rect(5, 5, 1, 22, 'a'); g.rect(26, 5, 1, 22, 'a');
  // "aws" minúsculo, 5px de altura, claro sobre o escuro
  /** @type {Letter[]} */
  const items = [['a'], ['w'], ['s']];
  const w = wordWidth(items, 1);
  word(g, items, Math.round((S - w) / 2), 14, 'x', 'k', 1);
  // sorriso-seta laranja
  for (let x = 7; x <= 22; x++) {
    const t = (x - 15.5) / 8.7;
    const y = Math.round(19 + 4 * (1 - t * t));
    g.set(x, y, 'o');
    g.set(x, y + 1, 'o');
    g.set(x, y - 1, 'y');
  }
  g.stamp(['..yo', '.yoo', 'yooo', '.ooo'], 22, 17); // ponta da seta
  return withGlow(g.outline('k'), glow);
}

/** @type {[RelicId, label: string, DrawRelic][]} */
const defs = [
  ['node', 'Node.js', node],
  ['typescript', 'TypeScript', typescript],
  ['react', 'React', react],
  ['csharp', 'C#', csharp],
  ['dotnet', '.NET', dotnet],
  ['aws', 'AWS', aws],
];

export const relics = /** @type {Record<RelicId, Sprite<'glow'>>} */ (Object.fromEntries(
  defs.map(([id, label, draw]) => [
    id,
    defineSprite({
      name: `relic_${id}`,
      label,
      width: S,
      height: S,
      frames: [draw(false), draw(true)],
      animations: { glow: { frames: [0, 1], fps: 2 } },
    }),
  ]),
));

export const relicList = defs.map(([id]) => relics[id]);
