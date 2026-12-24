import { defineSprite } from '../builder.js';

/**
 * Retrato frontal do cavaleiro (avatar). Busto de frente: grande elmo com fenda de visor e olhos de
 * brasa por dentro dela, crista alta, penacho cor de brasa caindo para a direita por cima da moldura
 * de pedra, ombreiras com brilho e rebite, gola da capa e um toque de cota de malha.
 * Luz vinda do alto à esquerda: o lado direito é sombreado depois de espelhar a metade esquerda.
 * Duas versões desenhadas à mão: 32x32 (retrato) e 16x16 (favicon: só silhueta, visor e penacho).
 */

/** Metade esquerda do busto 32x32 (16 colunas; a última fica junto do eixo central). */
const HALF_32 = [
  '................', // 0
  '................', // 1
  '................', // 2
  '..............kk', // 3 crista
  '............kkgg', // 4
  '..........kkgggh', // 5
  '.........kgghhhh', // 6
  '........kgghhhhh', // 7
  '........kghhhhhh', // 8
  '........kghhhhhh', // 9
  '........kghhhhhh', // 10
  '........kgggggah', // 11 sobrancelha
  '........kgkkkkkh', // 12 fenda do visor
  '........kgkkkoyh', // 13 olho de brasa dentro da fenda
  '........kgaaaaah', // 14 borda inferior da fenda
  '........kghhhhhg', // 15 crista do nariz no centro
  '........kghhhhhg', // 16
  '........kghhhhhg', // 17
  '.........kghhhhg', // 18
  '.........kghhhhg', // 19
  '..........kghhhg', // 20
  '...........kaaaa', // 21 base do elmo
  '.......kkahahaha', // 22 cota de malha
  '...kkkkkkkrrtrrt', // 23 ombreira + gola da capa
  '..kgggggghkrrtrr', // 24
  '.kgghhhhhhhkrrtt', // 25
  '.kgxhhhhhhhhkrrr', // 26 rebite
  'kgghhhhhhhhhkrrr', // 27
  'kghhhhhhhhhhhkrr', // 28
  'kghhhhhhhhhhhhww', // 29 tabardo
  'kghhhhhhhhhhhhww', // 30
  'kghhhhhhhhhhhhww', // 31
];

/** Penacho (sobrescreve moldura e elmo), x0=15, y0=0. */
const PLUME_32 = [
  '....yyyyyy.......', // 0
  '..yyooooooyy.....', // 1
  '.yooottttttoyy...', // 2
  '.otttrrrrrrttoy..', // 3
  '..trr......rtto..', // 4
  '........rrrttoy..', // 5
  '........rrtttoy..', // 6
  '.........rrttoy..', // 7
  '.........rrttoy..', // 8
  '.........rrttoy..', // 9
  '..........rrtoy..', // 10
  '..........rrtoy..', // 11
  '...........rtoy..', // 12
  '...........rtoy..', // 13
  '............roy..', // 14
  '............ry...', // 15
];

/** Metade esquerda do busto 16x16 (8 colunas). */
const HALF_16 = [
  '........',
  '......kk',
  '....kkgg',
  '...kghhh',
  '...kghhh',
  '...kghhh',
  '...kgkkk',
  '...kgkoh',
  '...kghhh',
  '...kghhh',
  '....kghh',
  '..kkkkaa',
  '.kgghkrr',
  'kghhhhkr',
  'kghhhhhk',
  'kghhhhhh',
];

const PLUME_16 = [
  '..yyy...',
  '.yootty.',
  '.....oty',
  '.....rty',
  '.....rty',
  '.....rty',
  '.....rty',
  '......ry',
  '......ry',
];

/** @type {(half: string[], shade: number) => string[]} */
function mirror(half, shade) {
  const w = half[0].length * 2;
  return half.map((row) => {
    const r = [...row, ...[...row].reverse()];
    return r
      .map((ch, x) => {
        if (x < w / 2 + 1) return ch;
        // luz do alto à esquerda: lado direito um tom abaixo
        if (x >= shade && ch === 'g') return 'h';
        if (x >= shade && ch === 'h') return 'a';
        return ch;
      })
      .join('');
  });
}

/**
 * @returns {string[][]}
 * @param {number} size
 */
function grid(size) {
  return Array.from({ length: size }, () => Array(size).fill('.'));
}

/** @type {(g: string[][], rows: string[], x0: number, y0: number, overwrite: boolean) => void} */
function stamp(g, rows, x0, y0, overwrite) {
  rows.forEach((row, j) => {
    [...row].forEach((ch, i) => {
      if (ch === '.' || !g[y0 + j] || g[y0 + j][x0 + i] === undefined) return;
      if (overwrite || g[y0 + j][x0 + i] === '.') g[y0 + j][x0 + i] = ch;
    });
  });
}

const BAYER = [
  [0.125, 0.625],
  [0.875, 0.375],
];

/**
 * Fundo circular: degradê vertical por dithering (n -> d), anel de pedra com brilho no alto.
 * @type {(size: number, half: string[], plume: string[], plumeAt: number[], shade: number, extra?: (bust: string[][]) => void) => string[]}
 */
function compose(size, half, plume, plumeAt, shade, extra = () => {}) {
  const bust = grid(size);
  stamp(bust, mirror(half, shade), 0, 0, false);
  extra(bust);
  const c = (size - 1) / 2;
  const r = size / 2;
  const out = grid(size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - c, y - c);
      if (d > r - 0.2) continue;
      if (d > r - 1.2) {
        out[y][x] = x + y < size - 1 ? 'u' : 'b';
      } else if (bust[y][x] !== '.') {
        out[y][x] = bust[y][x];
      } else {
        const lift = 1 - y / (size - 1); // 1 no topo, 0 embaixo
        out[y][x] = lift * 0.9 + 0.05 > BAYER[y % 2][x % 2] ? 'n' : 'd';
      }
    }
  }
  stamp(out, plume, plumeAt[0], plumeAt[1], true);
  return out.map((row) => row.join(''));
}

/**
 * Respiradouros no lado sombreado da máscara (assimétricos de propósito).
 * @type {(bust: string[][]) => void}
 */
function breathHoles(bust) {
  for (const [x, y] of [[20, 16], [22, 16], [21, 18], [23, 18], [22, 20]]) bust[y][x] = 'k';
}

export const portrait = defineSprite({
  name: 'portrait',
  label: 'Retrato do cavaleiro',
  width: 32,
  height: 32,
  frames: [compose(32, HALF_32, PLUME_32, [15, 0], 19, breathHoles)],
});

export const portraitSmall = defineSprite({
  name: 'portrait_small',
  label: 'Retrato do cavaleiro (favicon)',
  width: 16,
  height: 16,
  frames: [compose(16, HALF_16, PLUME_16, [8, 0], 10)],
});
