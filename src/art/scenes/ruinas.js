import { createLayerCache, mulberry32, renderSprite, animFrame } from '../render.js';
import { campfire } from '../sprites/props.js';
import {
  Grid, SCENE_W as W, SCENE_H as H, ditherRect, skyBands, fillDisc, ditherDisc, ridge,
  stoneShade, gothicArch, ruinWall, deadTree, mistLayer, blitScroll, glowLayer, vignetteLayer,
  fillStyle, defineScene,
} from './common.js';

/** @import { PaintLayer, Rng } from '../../types.js' */

/**
 * "Santuário das relíquias": arcos góticos em ruínas, castelo distante, névoa, lua e uma fogueira de descanso.
 *
 * Variantes: 'a' é a cena completa (lua, castelo, fogueira). 'b' é a segunda metade da zona: mesmo estilo
 * e paleta, mas sem lua, sem fogueira e com ruínas em outros lugares. As `EDGE` colunas de cada borda
 * são copiadas de 'a' para que a emenda espelhada entre as duas variantes fique contínua.
 */
export const RUINAS_FIRE = { x: 160, y: 168 };

const WINDOWS = [[167, 60], [167, 66], [156, 92], [176, 92], [133, 100], [201, 96], [201, 106], [152, 112]];
const WINDOWS_B = [[88, 94], [88, 101], [96, 108]];
const EDGE = 4;

/** @typedef {'a' | 'b'} Variant */

/**
 * Copia as colunas das bordas esquerda/direita de `src` para `dst` (emendas espelhadas contínuas).
 * @type {(dst: Grid, src: Grid) => Grid}
 */
function copyEdges(dst, src) {
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (x < EDGE || x >= W - EDGE) dst.set(x, y, src.get(x, y));
    }
  }
  return dst;
}

/** @type {(m: Grid, cx: number, baseY: number, halfW: number, h: number) => void} */
function cone(m, cx, baseY, halfW, h) {
  for (let r = 0; r < h; r++) {
    const half = halfW * (1 - r / h);
    m.rect(Math.round(cx - half), baseY - 1 - r, Math.round(half * 2) + 1, 1, '#');
  }
}

/** @type {(seed: number) => Grid} */
function buildFarB(seed) {
  const rng = mulberry32(seed + 31);
  const g = new Grid(W, H);
  skyBands(g, 0, 140, ['d', 'n', 's', 'b'], 12);
  for (let i = 0; i < 60; i++) {
    const x = Math.floor(rng() * W);
    const y = Math.floor(rng() * 80);
    g.set(x, y, rng() < 0.2 ? 'x' : rng() < 0.5 ? 'l' : 'u');
  }
  // sem lua: colinas com uma torre de vigia partida e um trecho de muralha
  ridge(g, 112, [[5, 0.03, 0.4], [3, 0.09, 1.3]], 'n', { x: 236, h: 9, w: 34 });
  const m = new Grid(W, H);
  m.rect(76, 82, 18, 50, '#');
  for (let x = 76; x < 94; x += 4) m.rect(x, 78 + (x % 8 === 0 ? 0 : 3), 2, 4, '#');
  m.rect(94, 98, 40, 34, '#');
  for (let x = 98; x < 134; x += 6) m.rect(x, 94 + Math.floor(rng() * 3), 3, 4, '#');
  m.rect(214, 92, 12, 40, '#');
  cone(m, 220, 92, 8, 14);
  m.rect(226, 108, 30, 24, '#');
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (m.get(x, y) !== '#') continue;
      g.set(x, y, m.get(x + 1, y) !== '#' || m.get(x, y - 1) !== '#' ? 'n' : 'd');
    }
  }
  ridge(g, 128, [[4, 0.05, 2.1], [2, 0.14, 0.2]], 'd');
  return copyEdges(g, buildFar(seed));
}

/** @type {(seed: number, variant?: Variant) => Grid} */
function buildFar(seed, variant = 'a') {
  if (variant === 'b') return buildFarB(seed);
  const rng = mulberry32(seed);
  const g = new Grid(W, H);
  skyBands(g, 0, 140, ['d', 'n', 's', 'b'], 12);
  for (let i = 0; i < 70; i++) {
    const x = Math.floor(rng() * W);
    const y = Math.floor(rng() * 80);
    g.set(x, y, rng() < 0.2 ? 'x' : rng() < 0.5 ? 'l' : 'u');
  }
  // lua com halo
  ditherDisc(g, 252, 38, 46, 'u', 's', 0.85);
  fillDisc(g, 252, 38, 15, 'x');
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const inMoon = Math.hypot(x + 0.5 - 252, y + 0.5 - 38) <= 15;
      if (inMoon && Math.hypot(x + 0.5 - 249, y + 0.5 - 35) > 13.2) g.set(x, y, 'w');
    }
  }
  g.ellipse(246, 33, 2.5, 2, 'w'); g.ellipse(256, 43, 3, 2, 'w'); g.ellipse(258, 31, 1.5, 1.5, 'w');
  // colinas distantes + castelo
  ridge(g, 112, [[5, 0.03, 0.4], [3, 0.09, 1.3]], 'n', { x: 172, h: 16, w: 60 });
  const m = new Grid(W, H);
  m.rect(150, 76, 34, 56, '#');
  for (let x = 150; x < 184; x += 4) m.rect(x, 72, 2, 4, '#');
  m.rect(161, 54, 12, 24, '#'); cone(m, 167, 54, 8, 16);
  m.rect(167, 34, 1, 5, '#');
  m.rect(127, 90, 14, 42, '#'); cone(m, 134, 90, 9, 17);
  m.rect(194, 82, 16, 50, '#');
  for (let x = 194; x < 210; x += 3) m.rect(x, 78 + Math.floor(rng() * 4), 2, 4, '#');
  m.rect(182, 66, 8, 14, '#'); cone(m, 186, 66, 6, 11);
  m.rect(140, 108, 56, 24, '#');
  for (let x = 140; x < 196; x += 5) m.rect(x, 105, 3, 3, '#');
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (m.get(x, y) !== '#') continue;
      g.set(x, y, m.get(x + 1, y) !== '#' || m.get(x, y - 1) !== '#' ? 'n' : 'd');
    }
  }
  ridge(g, 128, [[4, 0.05, 2.1], [2, 0.14, 0.2]], 'd');
  return g;
}

/** @type {(seed: number) => Grid} */
function buildMidB(seed) {
  const mask = new Grid(W, H);
  const scratch = new Grid(W, H);
  // mesma sequência de rng de 'a' nos muros das bordas: o contorno na emenda coincide
  const rngA = mulberry32(seed);
  ruinWall(mask, 282, 104, 38, 40, rngA);
  ruinWall(scratch, 196, 112, 12, 32, rngA);
  ruinWall(mask, 0, 118, 10, 26, rngA);
  for (let y = 116; y < 132; y++) {
    const w = y < 122 ? 1 + Math.floor((y - 116) / 2) : 3;
    mask.rect(298 - (w >> 1), y, w, 1, '.');
  }
  const rng = mulberry32(seed + 41);
  // arcos em outros lugares: um estreito e inteiro, um grande partido à esquerda, um pilar solitário
  gothicArch(mask, { xl: 40, xr: 74, spring: 98, base: 142, t: 8 });
  gothicArch(mask, { xl: 122, xr: 178, spring: 80, base: 142, t: 10, breakBefore: 136, lTop: 104 });
  ruinWall(mask, 208, 122, 14, 22, rng);
  ruinWall(mask, 236, 106, 9, 38, rng);
  for (let i = 0; i < 12; i++) {
    const x = 20 + Math.floor(rng() * (W - 40));
    mask.rect(x, 136 + Math.floor(rng() * 4), 3 + Math.floor(rng() * 4), 4, '#');
  }
  const g = new Grid(W, H);
  stoneShade(g, mask, { base: 'd', light: 'u', dark: 'k' }, rng);
  for (let x = 0; x < W; x++) {
    for (let y = 1; y < H - 1; y++) {
      if (mask.get(x, y) === '#' && mask.get(x, y - 1) !== '#' && rng() < 0.12) {
        const len = 2 + Math.floor(rng() * 5);
        for (let k = 0; k < len && mask.get(x, y + k) === '#'; k++) g.set(x, y + k, k % 3 === 0 ? 'e' : 'm');
      }
    }
  }
  return copyEdges(g, buildMid(seed));
}

/** @type {(seed: number, variant?: Variant) => Grid} */
function buildMid(seed, variant = 'a') {
  if (variant === 'b') return buildMidB(seed);
  const rng = mulberry32(seed);
  const mask = new Grid(W, H);
  gothicArch(mask, { xl: 18, xr: 62, spring: 84, base: 142, t: 9 });
  gothicArch(mask, { xl: 71, xr: 115, spring: 84, base: 142, t: 9, breakAfter: 96, rTop: 108 });
  gothicArch(mask, { xl: 238, xr: 276, spring: 92, base: 142, t: 6, breakBefore: 250, lTop: 112 });
  ruinWall(mask, 282, 104, 38, 40, rng);
  ruinWall(mask, 196, 112, 12, 32, rng);
  ruinWall(mask, 0, 118, 10, 26, rng);
  // janela lanceolada no muro da direita
  for (let y = 116; y < 132; y++) {
    const w = y < 122 ? 1 + Math.floor((y - 116) / 2) : 3;
    mask.rect(298 - (w >> 1), y, w, 1, '.');
  }
  // entulho
  for (let i = 0; i < 14; i++) {
    const x = Math.floor(rng() * W);
    mask.rect(x, 136 + Math.floor(rng() * 4), 3 + Math.floor(rng() * 4), 4, '#');
  }
  const g = new Grid(W, H);
  stoneShade(g, mask, { base: 'd', light: 'u', dark: 'k' }, rng);
  // hera pendendo das bordas superiores
  for (let x = 0; x < W; x++) {
    for (let y = 1; y < H - 1; y++) {
      if (mask.get(x, y) === '#' && mask.get(x, y - 1) !== '#' && rng() < 0.12) {
        const len = 2 + Math.floor(rng() * 5);
        for (let k = 0; k < len && mask.get(x, y + k) === '#'; k++) g.set(x, y + k, k % 3 === 0 ? 'e' : 'm');
      }
    }
  }
  return g;
}

/**
 * Pedrinhas e tufos de musgo espalhados pelo chão.
 * @type {(g: Grid, rng: Rng) => void}
 */
function scatterGround(g, rng) {
  for (let i = 0; i < 90; i++) {
    const x = Math.floor(rng() * W);
    const y = 144 + Math.floor(rng() * 34);
    if (rng() < 0.5) {
      g.rect(x, y, 2, 1, 'h');
      g.set(x, y - 1, 'g');
    } else {
      g.set(x, y, 'm'); g.set(x + 1, y - 1, 'e'); g.set(x + 2, y, 'm');
    }
  }
}

/** @type {(seed: number, variant?: Variant) => Grid} */
function buildNear(seed, variant = 'a') {
  const isB = variant === 'b';
  const rng = mulberry32(seed);
  const g = new Grid(W, H);
  for (let x = 0; x < W; x++) {
    const top = Math.round(140 + 2 * Math.sin(x * 0.05) + 1.5 * Math.sin(x * 0.17 + 1));
    g.rect(x, top, 1, H - top, 'd');
    g.set(x, top, 'e');
    g.set(x, top + 1, 'm');
  }
  ditherRect(g, 0, 152, W, 28, 'n', 0.18);
  // pedrinhas e tufos (em 'b' o rng de 'a' é consumido igual para a árvore sair idêntica)
  if (isB) {
    scatterGround(new Grid(W, H), rng);
    scatterGround(g, mulberry32(seed + 51));
  } else {
    scatterGround(g, rng);
    // mancha queimada sob a fogueira
    g.ellipse(RUINAS_FIRE.x, 167, 24, 4.5, 'k');
    g.ellipse(RUINAS_FIRE.x, 167, 18, 3, 'd');
  }
  // árvore morta (primeiro plano esquerdo)
  const tree = new Grid(W, H);
  deadTree(tree, 36, 166, 100, rng, 'k');
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (tree.get(x, y) !== 'k') continue;
      g.set(x, y, tree.get(x - 1, y) !== 'k' || tree.get(x, y - 1) !== 'k' ? 'a' : 'k');
    }
  }
  // lápides tortas à direita
  const stones = isB ? [[132, 8, 14], [160, 6, 10], [214, 9, 19], [296, 9, 26]] : [[258, 8, 22], [276, 7, 17], [296, 9, 26]];
  for (const [x, w, h] of stones) {
    const base = 166;
    g.rect(x, base - h, w, h, 'k');
    g.rect(x + 1, base - h - 1, w - 2, 1, 'k');
    g.rect(x + 1, base - h + 1, 1, h - 3, 'a');
    g.rect(x + (w >> 1), base - h + 5, 1, 3, 'a');
  }
  return isB ? copyEdges(g, buildNear(seed)) : g;
}

/** @param {number} seed */
function buildFg(seed) {
  const rng = mulberry32(seed);
  const g = new Grid(W, H);
  for (let x = 0; x < W; x += 1 + Math.floor(rng() * 3)) {
    const h = 3 + Math.floor(rng() * 8);
    const lean = Math.floor(rng() * 3) - 1;
    for (let k = 0; k < h; k++) g.set(x + Math.round((lean * k) / 4), H - 1 - k, 'k');
  }
  g.rect(0, H - 3, W, 3, 'k');
  return g;
}

/**
 * @param {number} seed
 * @param {{ variant?: Variant }} [opts] 'b' = metade sem lua nem fogueira (ver cabeçalho)
 */
export function createRuinasScene(seed = 1101, { variant = 'a' } = {}) {
  const isB = variant === 'b';
  const far = createLayerCache(W, H, (ctx) => buildFar(seed, variant).paint(ctx));
  const mid = createLayerCache(W, H, (ctx) => buildMid(seed + 1, variant).paint(ctx));
  const near = createLayerCache(W, H, (ctx) => buildNear(seed + 2, variant).paint(ctx));
  const fg = createLayerCache(W, H, (ctx) => buildFg(seed + 3).paint(ctx));
  const vig = vignetteLayer(W, H, 'k', 22, 8, 22, 0.3);
  const fogBack = mistLayer(44, 'b', 'n', 0.5, seed * 0.01);
  const fogFront = mistLayer(26, 'b', 'n', 0.26, seed * 0.013 + 2);
  const glows = [glowLayer(38), glowLayer(42), glowLayer(40)];
  const starRng = mulberry32(seed + 9 + (isB ? 10 : 0));
  const stars = Array.from({ length: isB ? 7 : 9 }, () => [Math.floor(starRng() * W), Math.floor(starRng() * 70), starRng() * 6]);
  const windows = isB ? WINDOWS_B : WINDOWS;

  /** @type {PaintLayer} */
  function paintFar(ctx, t) {
    far.blit(ctx);
    for (const [x, y, ph] of stars) {
      if (Math.sin(t * 2.2 + ph) > 0.2) {
        fillStyle(ctx, 'x');
        ctx.fillRect(x, y, 1, 1);
      }
    }
    windows.forEach(([x, y], i) => {
      if (Math.sin(t * 1.7 + i * 7.3) > -0.55) {
        fillStyle(ctx, i % 3 === 0 ? 'o' : 'y');
        ctx.fillRect(x, y, 1, 2);
      }
    });
  }

  /** @type {PaintLayer} */
  function paintMid(ctx, t) {
    mid.blit(ctx);
    blitScroll(ctx, fogBack, 108, t, 5);
  }

  /** @type {PaintLayer} */
  function paintNear(ctx, t) {
    near.blit(ctx);
    if (isB) return;
    // luz e fogo
    const flick = Math.floor(t * 9) % 3;
    glows[flick].blit(ctx, RUINAS_FIRE.x - 38 - flick * 2 + 2, RUINAS_FIRE.y - 40 - flick * 2);
    renderSprite(ctx, campfire, animFrame(campfire, 'burn', t), RUINAS_FIRE.x - 12, RUINAS_FIRE.y - 27, 1, false);
  }

  /** @type {PaintLayer} */
  function paintFront(ctx, t) {
    blitScroll(ctx, fogFront, 150, t, 11);
    fg.blit(ctx);
  }

  return defineScene({
    id: isB ? 'ruinas-b' : 'ruinas',
    name: 'Santuário das relíquias',
    seed,
    meta: { groundY: 168, campfire: isB ? null : RUINAS_FIRE, moonX: 252, variant, anchor: 194 },
    layers: { far: paintFar, mid: paintMid, near: paintNear, front: paintFront },
    vignette: (ctx) => vig.blit(ctx),
  });
}
