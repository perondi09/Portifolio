import { PALETTE } from '../../src/art/palette.ts';
import type { Color, PixelCtx } from '../../src/types.ts';

const COLS = 5;
const ROWS = 7;

/** Fonte bitmap das imagens geradas: maiúsculas, uma linha de cinco colunas após a outra. */
const GLYPHS: Record<string, string> = {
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
const ACCENTS: Record<string, string> = { Ó: 'O', Á: 'A' };

/** Escreve `text` com o canto em (x, y); cada ponto da letra tem `scale` px. */
export function drawText(ctx: PixelCtx, text: string, x: number, y: number, scale: number, color: Color) {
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
