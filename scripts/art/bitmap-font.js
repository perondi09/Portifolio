import { PALETTE } from '../../src/art/palette.js';

/** @import { Color, PixelCtx } from '../../src/types.ts' */

const COLS = 5;
const ROWS = 7;

/** Fonte bitmap das imagens geradas: maiúsculas, uma linha de cinco colunas após a outra. */
/** @type {Record<string, string>} */
const GLYPHS = {
  A: '.###.#...##...#######...##...##...#', B: '####.#...##...#####.#...##...#####.',
  C: '.#####....#....#....#....#.....####', D: '####.#...##...##...##...##...#####.',
  E: '######....#....####.#....#....#####', F: '######....#....####.#....#....#....',
  G: '.#####....#....#.####...##...#.###.', H: '#...##...##...#######...##...##...#',
  I: '#####..#....#....#....#....#..#####', J: '..###...#....#....#....#.#..#..##..',
  K: '#...##..#.#.#..##...#.#..#..#.#...#', L: '#....#....#....#....#....#....#####',
  M: '#...###.###.#.##.#.##...##...##...#', N: '#...###..##.#.##..###...##...##...#',
  O: '.###.#...##...##...##...##...#.###.', P: '####.#...##...#####.#....#....#....',
  Q: '.###.#...##...##...##.#.##..#..##.#', R: '####.#...##...#####.#.#..#..#.#...#',
  S: '.#####....#.....###.....#....#####.', T: '#####..#....#....#....#....#....#..',
  U: '#...##...##...##...##...##...#.###.', V: '#...##...##...##...##...#.#.#...#..',
  W: '#...##...##...##.#.##.#.###.###...#', X: '#...##...#.#.#...#...#.#.#...##...#',
  Y: '#...##...#.#.#...#....#....#....#..', Z: '#####....#...#...#...#...#....#####',
  ' ': '.'.repeat(35), '·': `${'.'.repeat(15)}..#..${'.'.repeat(15)}`,
};
/** @type {Record<string, string>} */
const ACCENTS = { Ó: 'O', Á: 'A' };

/**
 * Escreve `text` com o canto em (x, y); cada ponto da letra tem `scale` px.
 * @param {PixelCtx} ctx
 * @param {string} text
 * @param {number} x
 * @param {number} y
 * @param {number} scale
 * @param {Color} color
 */
export function drawText(ctx, text, x, y, scale, color) {
  ctx.fillStyle = PALETTE[color];
  let cx = x;
  for (const raw of text) {
    const accent = ACCENTS[raw];
    const glyph = GLYPHS[accent ?? raw];
    if (!glyph) throw new Error(`glifo ausente: ${raw}`);
    for (let i = 0; i < COLS * ROWS; i++) {
      if (glyph[i] === '#') ctx.fillRect(cx + (i % COLS) * scale, y + Math.floor(i / COLS) * scale, scale, scale);
    }
    if (accent) {
      ctx.fillRect(cx + 3 * scale, y - 2 * scale, scale, scale);
      ctx.fillRect(cx + 2 * scale, y - scale, scale, scale);
    }
    cx += (COLS + 1) * scale;
  }
}
