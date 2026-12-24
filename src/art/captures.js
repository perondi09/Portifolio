import { Grid, defineSprite } from './builder.js';
import { ditherDisc, fillDisc, gothicArch, ridge, skyBands, stoneShade } from './scenes/common.js';
import { mulberry32 } from './render.js';
import { knight } from './sprites/knight.js';
import { campfire, pedestalSprite } from './sprites/props.js';
import { relics } from './sprites/relics.js';

/** @import { Sprite } from '../types.ts' */

/** Capturas de tela em pixel art dos projetos em destaque (página de detalhes do túmulo). */
const W = 96;
const H = 60;

/**
 * Retângulo de cantos cortados com contorno escuro e sombra dura, como os cartões do BeShuffle.
 * @type {(g: Grid, x: number, y: number, w: number, h: number, fill: string, shadow?: number) => void}
 */
function card(g, x, y, w, h, fill, shadow = 1) {
  /** @type {(px: number, py: number, ch: string) => void} */
  const plate = (px, py, ch) => {
    g.rect(px + 1, py, w - 2, h, ch);
    g.rect(px, py + 1, w, h - 2, ch);
  };
  plate(x + shadow, y + shadow, 'k');
  plate(x, y, 'k');
  g.rect(x + 1, y + 1, w - 2, h - 2, fill);
}

/**
 * Linha de "texto" ilegível: palavras como traços de 1 px de altura.
 * @type {(g: Grid, x: number, y: number, lengths: number[], ch: string) => void}
 */
function words(g, x, y, lengths, ch) {
  let cx = x;
  for (const n of lengths) {
    g.rect(cx, y, n, 1, ch);
    cx += n + 1;
  }
}

/** @type {(g: Grid, cx: number, cy: number, r: number, label: string) => void} */
function vinyl(g, cx, cy, r, label) {
  fillDisc(g, cx, cy, r, 'k');
  if (r > 5) {
    fillDisc(g, cx, cy, r - 2, 'a');
    fillDisc(g, cx, cy, r - 3, 'k');
    fillDisc(g, cx, cy, r - 5, 'a');
    fillDisc(g, cx, cy, r - 6, 'k');
  }
  fillDisc(g, cx, cy, Math.max(1, r * 0.35), label);
}

// letreiro "BeShuffle", 5 px de altura
const LOGO = [
  'kk.......kk.k........kk..kk.k....',
  'k.k..k..k...k........k...k..k..k.',
  'kk..k.k..k..kk..k.k.kkk.kkk.k.k.k',
  'k.k.kk....k.k.k.k.k..k...k..k.kk.',
  'kk...kk.kk..k.k..kk..k...k..k..kk',
];

function beshuffle() {
  const g = new Grid(W, H, 'q');
  for (let y = 2; y < H; y += 5) for (let x = 2; x < W; x += 5) g.set(x, y, 'p');

  // topo: vinil, letreiro, ficha do dia e botão de entrar
  g.rect(10, 3, 34, 7, 'q');
  vinyl(g, 6, 6, 3.5, 'o');
  g.stamp(LOGO, 11, 4);
  card(g, 57, 2, 17, 8, 'x');
  fillDisc(g, 61, 6, 2, 'y');
  words(g, 65, 6, [2, 4], 'k');
  card(g, 78, 2, 14, 8, 'o');
  words(g, 82, 6, [6], 'k');

  // cartão principal
  card(g, 3, 13, 88, 44, 'x', 2);
  // abas: "Álbum do dia" acesa e "Sorteio"
  card(g, 7, 16, 35, 8, 'w', 0);
  card(g, 8, 17, 18, 6, 'y', 0);
  words(g, 11, 20, [5, 2, 3], 'k');
  words(g, 30, 20, [7], 'k');

  // capa inventada (sol sobre colinas) com o disco saindo dela
  vinyl(g, 37, 41, 12, 'o');
  card(g, 8, 27, 28, 28, 'i');
  g.rect(9, 28, 26, 11, 'p');
  g.rect(9, 36, 26, 5, 'q');
  fillDisc(g, 22, 40, 7, 'y');
  for (let x = 9; x < 35; x++) {
    const top = Math.round(44 + 2 * Math.sin(x * 0.45));
    g.rect(x, top, 1, 54 - top, 'i');
    const low = Math.round(49 + 2 * Math.sin(x * 0.3 + 2));
    g.rect(x, low, 1, 54 - low, 'n');
  }

  // "Hoje na jukebox", título, artista e botão de ouvir
  card(g, 54, 18, 31, 8, 'v');
  words(g, 58, 22, [5, 3, 11], 'k');
  g.rect(54, 30, 24, 3, 'k');
  g.rect(65, 30, 1, 3, 'x');
  words(g, 54, 36, [9, 6], 'h');
  words(g, 54, 39, [5, 11, 4], 'g');
  card(g, 54, 44, 29, 9, 'y');
  g.rect(59, 46, 1, 5, 'k');
  g.rect(60, 47, 1, 3, 'k');
  g.set(61, 48, 'k');
  words(g, 65, 48, [6, 7], 'k');
  return g;
}

function portifolio() {
  const rng = mulberry32(96);
  const g = new Grid(W, H);
  const ground = 55;
  skyBands(g, 0, 52, ['d', 'n', 's', 'b'], 6);
  for (let i = 0; i < 22; i++) g.set(rng() * W, rng() * 26, rng() < 0.4 ? 'x' : 'l');
  ditherDisc(g, 50, 11, 16, 'u', 's', 0.8);
  fillDisc(g, 50, 11, 6, 'x');
  g.set(48, 9, 'w').set(52, 13, 'w').set(49, 13, 'w');
  ridge(g, 44, [[3, 0.09, 0.4]], 'n');
  const ruins = new Grid(W, H);
  gothicArch(ruins, { xl: 6, xr: 24, spring: 24, base: ground, t: 4, breakAfter: 17, rTop: 34 });
  stoneShade(g, ruins, { base: 'd', light: 'u', dark: 'k' }, rng);
  g.rect(0, ground - 1, W, H - ground + 1, 'd');
  g.rect(0, ground - 2, W, 1, 'e');
  g.rect(0, ground - 1, W, 1, 'm');
  for (let i = 0; i < 14; i++) g.set(rng() * W, ground + 1 + rng() * 4, rng() < 0.5 ? 'h' : 'm');

  const floor = ground + 2;
  ditherDisc(g, 14, floor - 10, 17, 'o', 'r', 0.55);
  g.stamp(campfire.frames[1], 2, floor - campfire.height);
  g.stamp(knight.frames[knight.animations.idle.frames[0]], 27, floor - knight.height);
  g.stamp(pedestalSprite.frames[0], 59, floor - pedestalSprite.height);
  g.stamp(relics.react.frames[0], 61, floor - pedestalSprite.height - relics.react.height);
  return g;
}

/** @type {(name: string, label: string, grid: Grid) => Sprite} */
const capture = (name, label, grid) =>
  defineSprite({ name: `capture_${name}`, label, width: W, height: H, frames: [grid] });

/** Uma captura por repositório em destaque; a chave é o nome em minúsculas. */
export const captures = Object.freeze({
  beshuffle: capture('beshuffle', 'Captura: BeShuffle', beshuffle()),
  portifolio: capture('portifolio', 'Captura: Portifolio', portifolio()),
});

/**
 * Captura do repositório `name`, ou `null` se não houver.
 * @param {string | undefined} name
 */
export function captureFor(name) {
  const key = String(name ?? '').toLowerCase();
  return Object.hasOwn(captures, key) ? captures[/** @type {keyof typeof captures} */ (key)] : null;
}
