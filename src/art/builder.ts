import { paintRows } from './render.ts';
import type { Animation, PixelCtx, Sprite } from '../types.ts';

/** Fonte 3xN mínima para letras dos relicários. Base alinhada embaixo. */
const FONT: Record<string, string[]> = {
  T: ['###', '.#.', '.#.', '.#.', '.#.'],
  S: ['.##', '#..', '.#.', '..#', '##.'],
  C: ['.##', '#..', '#..', '#..', '.##'],
  '#': ['#.#', '###', '#.#', '###', '#.#'],
  N: ['#.#', '###', '###', '#.#', '#.#'],
  E: ['###', '#..', '##.', '#..', '###'],
  J: ['..#', '..#', '..#', '#.#', '.#.'],
  '.': ['#'],
  a: ['.##', '#.#', '.##'],
  w: ['#.#', '###', '###'],
  s: ['.##', '.#.', '##.'],
};

/** Grade de pixels (um caractere por pixel). Ferramenta de autoria de sprites e cenas. */
export class Grid {
  w: number;
  h: number;
  cells: string[][];

  constructor(w: number, h: number, fill = '.') {
    this.w = w;
    this.h = h;
    this.cells = Array.from({ length: h }, () => new Array(w).fill(fill));
  }

  inside(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }

  set(x: number, y: number, ch: string): this {
    x = Math.round(x);
    y = Math.round(y);
    if (this.inside(x, y)) this.cells[y][x] = ch;
    return this;
  }

  get(x: number, y: number): string {
    return this.inside(x, y) ? this.cells[y][x] : '.';
  }

  rect(x: number, y: number, w: number, h: number, ch: string): this {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, ch);
    return this;
  }

  line(x0: number, y0: number, x1: number, y1: number, ch: string): this {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.set(x0, y0, ch);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
    return this;
  }

  /** Linha grossa (quadrados de lado `wid` centrados na linha). */
  thick(x0: number, y0: number, x1: number, y1: number, wid: number, ch: string): this {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const off = wid >> 1;
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.rect(x0 - off, y0 - off, wid, wid, ch);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
    return this;
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, ch: string): this {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const nx = (x + 0.5 - cx) / rx;
        const ny = (y + 0.5 - cy) / ry;
        if (nx * nx + ny * ny <= 1) this.set(x, y, ch);
      }
    }
    return this;
  }

  /** Estampa linhas de caracteres; '.' e ' ' são transparentes. */
  stamp(rows: string[], x: number, y: number, flip = false): this {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const ch = flip ? row[row.length - 1 - i] : row[i];
        if (ch !== '.' && ch !== ' ') this.set(x + i, y + j, ch);
      }
    });
    return this;
  }

  /** Texto com a mini fonte, alinhado pela base. Retorna a largura usada. */
  text(str: string, x: number, y: number, ch: string, scale = 1, gap = 1): number {
    let cx = x;
    for (const c of str) {
      const glyph = FONT[c];
      if (!glyph) continue;
      const gh = glyph.length;
      const top = y + (5 - gh) * scale;
      glyph.forEach((row, j) => {
        for (let i = 0; i < row.length; i++) {
          if (row[i] === '#') this.rect(cx + i * scale, top + j * scale, scale, scale, ch);
        }
      });
      cx += glyph[0].length * scale + gap * scale;
    }
    return cx - x - gap * scale;
  }

  /** Contorno de 1px (vizinhança 4) em volta de tudo que não é transparente. */
  outline(ch = 'k') {
    const marks = [];
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (this.cells[y][x] !== '.') continue;
        if (
          (x > 0 && this.cells[y][x - 1] !== '.') ||
          (x < this.w - 1 && this.cells[y][x + 1] !== '.') ||
          (y > 0 && this.cells[y - 1][x] !== '.') ||
          (y < this.h - 1 && this.cells[y + 1][x] !== '.')
        ) marks.push([x, y]);
      }
    }
    for (const [x, y] of marks) this.cells[y][x] = ch;
    return this;
  }

  rows() {
    return this.cells.map((r) => r.join(''));
  }

  paint(ctx: PixelCtx, x = 0, y = 0, scale = 1, flip = false): void {
    paintRows(ctx, this.rows(), x, y, scale, flip);
  }
}

/** Monta um objeto de sprite (dados puros). `frames` = array de Grid ou de arrays de strings. */
export function defineSprite<A extends string>({
  name,
  width,
  height,
  frames,
  animations = {} as Record<A, Animation>,
  label = name,
}: {
  name: string;
  width: number;
  height: number;
  frames: (Grid | string[])[];
  animations?: Record<A, Animation>;
  label?: string;
}): Sprite<A> {
  return {
    name,
    label,
    width,
    height,
    frames: frames.map((f) => (f instanceof Grid ? f.rows() : f)),
    animations,
  };
}
