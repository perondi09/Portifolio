import { paintRows } from './render.js';

/** @import { Animation, PixelCtx, Sprite } from '../types.ts' */

/**
 * Fonte 3xN mínima para letras dos relicários. Base alinhada embaixo.
 * @type {Record<string, string[]>}
 */
const FONT = {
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
  /**
   * @param {number} w
   * @param {number} h
   * @param {string} [fill]
   */
  constructor(w, h, fill = '.') {
    this.w = w;
    this.h = h;
    /** @type {string[][]} */
    this.cells = Array.from({ length: h }, () => new Array(w).fill(fill));
  }

  /** @type {(x: number, y: number) => boolean} */
  inside(x, y) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }

  /** @type {(x: number, y: number, ch: string) => this} */
  set(x, y, ch) {
    x = Math.round(x);
    y = Math.round(y);
    if (this.inside(x, y)) this.cells[y][x] = ch;
    return this;
  }

  /** @type {(x: number, y: number) => string} */
  get(x, y) {
    return this.inside(x, y) ? this.cells[y][x] : '.';
  }

  /** @type {(x: number, y: number, w: number, h: number, ch: string) => this} */
  rect(x, y, w, h, ch) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, ch);
    return this;
  }

  /** @type {(x0: number, y0: number, x1: number, y1: number, ch: string) => this} */
  line(x0, y0, x1, y1, ch) {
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

  /**
   * Linha grossa (quadrados de lado `wid` centrados na linha).
   * @type {(x0: number, y0: number, x1: number, y1: number, wid: number, ch: string) => this}
   */
  thick(x0, y0, x1, y1, wid, ch) {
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

  /** @type {(cx: number, cy: number, rx: number, ry: number, ch: string) => this} */
  ellipse(cx, cy, rx, ry, ch) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const nx = (x + 0.5 - cx) / rx;
        const ny = (y + 0.5 - cy) / ry;
        if (nx * nx + ny * ny <= 1) this.set(x, y, ch);
      }
    }
    return this;
  }

  /**
   * Estampa linhas de caracteres; '.' e ' ' são transparentes.
   * @type {(rows: string[], x: number, y: number, flip?: boolean) => this}
   */
  stamp(rows, x, y, flip = false) {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const ch = flip ? row[row.length - 1 - i] : row[i];
        if (ch !== '.' && ch !== ' ') this.set(x + i, y + j, ch);
      }
    });
    return this;
  }

  /**
   * Texto com a mini fonte, alinhado pela base. Retorna a largura usada.
   * @type {(str: string, x: number, y: number, ch: string, scale?: number, gap?: number) => number}
   */
  text(str, x, y, ch, scale = 1, gap = 1) {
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

  /**
   * Contorno de 1px (vizinhança 4) em volta de tudo que não é transparente.
   * @param {string} [ch]
   */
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

  /** @type {(ctx: PixelCtx, x?: number, y?: number, scale?: number, flip?: boolean) => void} */
  paint(ctx, x = 0, y = 0, scale = 1, flip = false) {
    paintRows(ctx, this.rows(), x, y, scale, flip);
  }
}

/**
 * Monta um objeto de sprite (dados puros). `frames` = array de Grid ou de arrays de strings.
 * @template {string} [A=never]
 * @param {{ name: string, width: number, height: number, frames: (Grid | string[])[], animations?: Record<A, Animation>, label?: string }} drawing
 * @returns {Sprite<A>}
 */
export function defineSprite({ name, width, height, frames, animations = /** @type {Record<A, Animation>} */ ({}), label = name }) {
  return {
    name,
    label,
    width,
    height,
    frames: frames.map((f) => (f instanceof Grid ? f.rows() : f)),
    animations,
  };
}
