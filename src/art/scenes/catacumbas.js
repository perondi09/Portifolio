import { createLayerCache, mulberry32, renderSprite, animFrame } from '../render.js';
import { torch, skull } from '../sprites/props.js';
import {
  Grid, SCENE_W as W, SCENE_H as H, ditherRect, stoneShade, roundArch, mistLayer, blitScroll,
  glowLayer, vignetteLayer, fillStyle, defineScene,
} from './common.js';

/** @import { PaintLayer, PixelCtx } from '../../types.ts' */

/** "Catacumbas dos projetos": cofres subterrâneos, pilares, nichos com caveiras e tochas. */
const PILLARS = [24, 104, 184, 264];
const TORCHES = PILLARS.map((cx) => [cx - 8, 61]);
// lustre de ferro no fim da corrente: centro do aro e velas (dx)
const CHANDELIER = { x: 151, y: 60 };
const CHANDELIER_CANDLES = [-10, -4, 3, 9];
// velas acesas em alguns nichos: [coluna de baia, coluna do nicho, linha]
const NICHE_CANDLES = [[0, 1, 0], [1, 2, 1], [2, 0, 1], [2, 2, 0]];
/** @type {(bay: number, col: number, row: number) => [x: number, y: number]} */
const nicheAt = (bay, col, row) => [PILLARS[bay] + 17 + col * 19, 72 + row * 30];

/**
 * Chama pequena de vela (1x3) que tremula; `i` defasa uma da outra.
 * @type {(ctx: PixelCtx, x: number, y: number, t: number, i: number) => void}
 */
function candleFlame(ctx, x, y, t, i) {
  const tall = Math.sin(t * 9 + i * 2.3) > -0.2;
  fillStyle(ctx, 'o');
  ctx.fillRect(x, y - 2, 1, 2);
  fillStyle(ctx, 'f');
  ctx.fillRect(x, y - 1, 1, 1);
  if (tall) {
    fillStyle(ctx, 'y');
    ctx.fillRect(x, y - 3, 1, 1);
  }
}

/** Urna funerária de barro (8x10) apoiada no fundo do nicho. */
const URN = ['..tttt..', '...rr...', '.trrrra.', 'trrrrrra', 'trtttrra', 'trrrrrra', '.rrrrra.', '..rrra..', '..aaaa..'];

/** @param {number} seed */
function buildFar(seed) {
  const rng = mulberry32(seed);
  const g = new Grid(W, H);
  g.rect(0, 0, W, H, 'd');
  // parede de fundo em tijolos
  for (let y = 0; y < 144; y += 8) {
    g.rect(0, y, W, 1, 'n');
    for (let x = ((y / 8) % 2) * 8; x < W; x += 16) g.rect(x, y + 1, 1, 7, 'n');
  }
  // passagens profundas em arco
  for (const cx of [64, 144, 224, 304]) {
    for (let x = cx - 24; x <= cx + 24; x++) {
      const dx = x + 0.5 - cx;
      const top = Math.round(70 - Math.sqrt(Math.max(0, 24 * 24 - dx * dx)));
      g.rect(x, top, 1, 144 - top, 'k');
    }
    for (let x = cx - 14; x <= cx + 14; x++) {
      const dx = x + 0.5 - cx;
      const top = Math.round(96 - Math.sqrt(Math.max(0, 14 * 14 - dx * dx)));
      g.rect(x, top, 1, 144 - top, 'd');
      if (Math.abs(dx) > 12.5) g.rect(x, top, 1, 144 - top, 'n');
    }
    ditherRect(g, cx - 24, 100, 48, 44, 's', 0.18);
  }
  // sombra no teto
  ditherRect(g, 0, 0, W, 30, 'k', 0.7);
  ditherRect(g, 0, 30, W, 18, 'k', 0.35);
  for (let i = 0; i < 40; i++) g.set(Math.floor(rng() * W), Math.floor(rng() * 140), 'b');
  return g;
}

/** @param {number} seed */
function buildMid(seed) {
  const rng = mulberry32(seed);
  const mask = new Grid(W, H);
  const g = new Grid(W, H);
  // nervuras de abóbada entre pilares
  for (const cx of PILLARS) roundArch(mask, cx + 40, 46, 30, 6);
  for (const cx of PILLARS) {
    mask.rect(cx - 10, 0, 20, 142, '#');
    mask.rect(cx - 13, 42, 26, 6, '#');
    mask.rect(cx - 13, 134, 26, 8, '#');
  }
  mask.rect(344 - 10 - W, 0, 20, 142, '#');
  stoneShade(g, mask, { base: 'b', light: 'u', dark: 'n' }, rng, false);
  // fustes cilíndricos: realce e sombra verticais
  for (const cx of [...PILLARS, 344 - W]) {
    for (let y = 48; y < 134; y++) {
      g.set(cx - 8, y, 'u'); g.set(cx - 7, y, 'u'); g.set(cx - 6, y, 'l');
      g.set(cx + 6, y, 'n'); g.set(cx + 7, y, 'n'); g.set(cx + 8, y, 'd'); g.set(cx + 9, y, 'd');
      if ((y + cx) % 11 === 0) for (let x = cx - 8; x <= cx + 9; x++) g.set(x, y, 'n');
    }
    g.rect(cx - 13, 47, 26, 1, 'n');
    g.rect(cx - 13, 134, 26, 1, 'l');
  }
  // nichos com caveiras e ossos nas baias
  for (const cx of PILLARS) {
    for (let col = 0; col < 3; col++) {
      for (let row = 0; row < 2; row++) {
        const [nx, ny] = nicheAt(PILLARS.indexOf(cx), col, row);
        if (nx + 14 > cx + 70) continue;
        g.rect(nx, ny, 14, 16, 'u');
        g.rect(nx + 1, ny + 1, 12, 15, 'k');
        g.rect(nx + 2, ny + 1, 10, 1, 'd');
        g.rect(nx, ny + 16, 14, 1, 'l');
        const kind = rng();
        const bay = PILLARS.indexOf(cx);
        if (NICHE_CANDLES.some(([b, c, r]) => b === bay && c === col && r === row)) {
          // três velas de alturas diferentes, com cera escorrida
          for (const [dx, h] of [[3, 4], [6, 7], [10, 3]]) {
            g.rect(nx + dx, ny + 16 - h, 2, h, 'w');
            g.set(nx + dx, ny + 16 - h, 'x');
          }
        } else if (kind < 0.2) {
          g.stamp(URN, nx + 3, ny + 7);
        } else if (kind < 0.3) {
          // teia no canto do nicho vazio
          g.line(nx + 1, ny + 7, nx + 7, ny + 1, 'b');
          g.line(nx + 1, ny + 4, nx + 4, ny + 1, 'b');
          g.line(nx + 1, ny + 1, nx + 5, ny + 5, 'b');
        } else if (kind < 0.65) {
          g.stamp(skull.frames[0], nx + 3, ny + 7);
          g.rect(nx + 1, ny + 15, 12, 1, 'a');
          if (rng() < 0.5) { g.rect(nx + 2, ny + 14, 3, 1, 'w'); g.set(nx + 2, ny + 13, 'x'); }
        } else if (kind < 0.85) {
          g.rect(nx + 2, ny + 14, 9, 1, 'w'); g.rect(nx + 4, ny + 13, 2, 1, 'x');
          g.rect(nx + 8, ny + 12, 2, 2, 'w');
        }
      }
    }
  }
  // teias de aranha nos cantos
  for (let k = 0; k < 6; k++) {
    g.line(0, 0, 40 - k * 2, k * 9, 'u');
    g.line(W - 1, 0, W - 41 + k * 2, k * 9, 'u');
  }
  for (let r = 10; r < 40; r += 9) {
    g.line(r, 0, 0, r, 'u');
    g.line(W - 1 - r, 0, W - 1, r, 'u');
  }
  // corrente
  for (let y = 0; y < 52; y += 4) {
    g.rect(150, y, 2, 3, y % 8 ? 'h' : 'g');
    g.rect(149, y + 2, 4, 1, 'a');
  }
  // lustre: tirantes, aro de ferro e velas
  const { x: lx, y: ly } = CHANDELIER;
  g.line(lx - 1, 51, lx - 11, ly, 'a');
  g.line(lx, 51, lx + 10, ly, 'a');
  g.rect(lx - 12, ly, 24, 1, 'h');
  g.rect(lx - 12, ly + 1, 24, 2, 'a');
  g.rect(lx - 9, ly + 3, 18, 1, 'k');
  g.rect(lx - 1, ly + 3, 2, 3, 'a');
  for (const dx of CHANDELIER_CANDLES) {
    g.rect(lx + dx, ly - 3, 1, 3, 'w');
    g.set(lx + dx, ly + 3, 'w'); // cera pingada
  }
  return g;
}

/** @param {number} seed */
function buildNear(seed) {
  const rng = mulberry32(seed);
  const g = new Grid(W, H);
  g.rect(0, 142, W, H - 142, 'd');
  ditherRect(g, 0, 142, W, 38, 'n', 0.3);
  for (const y of [142, 150, 161, 175]) g.rect(0, y, W, 1, 'k');
  for (let i = -9; i <= 9; i++) g.line(160 + i * 15, 142, 160 + i * 42, 180, 'k');
  g.rect(0, 143, W, 1, 'b');
  // ossos soltos
  for (let i = 0; i < 26; i++) {
    const x = Math.floor(rng() * W);
    const y = 148 + Math.floor(rng() * 30);
    g.rect(x, y, 3 + Math.floor(rng() * 3), 1, 'w');
    g.set(x, y - 1, 'x'); g.set(x + 3, y + 1, 'w');
  }
  g.stamp(skull.frames[0], 46, 160);
  g.stamp(skull.frames[0], 118, 170);
  g.stamp(skull.frames[0], 124, 168);
  // sarcófago em primeiro plano (direita)
  g.rect(258, 148, 62, 32, 'k');
  g.rect(256, 144, 64, 7, 'a');
  g.rect(256, 144, 64, 1, 'h');
  g.rect(260, 150, 60, 1, 'k');
  g.rect(262, 156, 54, 1, 'a');
  g.rect(286, 160, 2, 12, 'a'); g.rect(280, 164, 14, 2, 'a'); // cruz entalhada
  g.rect(256, 144, 1, 36, 'h');
  return g;
}

/** @param {number} seed */
function buildFg(seed) {
  const g = new Grid(W, H);
  ditherRect(g, 0, H - 6, W, 6, 'k', 0.8);
  void seed;
  return g;
}

export function createCatacumbasScene(seed = 2202) {
  const far = createLayerCache(W, H, (ctx) => buildFar(seed).paint(ctx));
  const mid = createLayerCache(W, H, (ctx) => buildMid(seed + 1).paint(ctx));
  const near = createLayerCache(W, H, (ctx) => buildNear(seed + 2).paint(ctx));
  const fg = createLayerCache(W, H, (ctx) => buildFg(seed + 3).paint(ctx));
  const vig = vignetteLayer(W, H, 'k', 28, 10, 28, 0.55);
  const fog = mistLayer(34, 'b', 'n', 0.26, seed * 0.007);
  const glows = [glowLayer(34), glowLayer(38), glowLayer(36)];
  const candleGlow = glowLayer(16, 'o', 'r', 0.5);
  const dustRng = mulberry32(seed + 8);
  const dust = Array.from({ length: 26 }, () => [dustRng() * W, 20 + dustRng() * 120, 0.4 + dustRng() * 0.8, dustRng() * 6]);

  /** @type {PaintLayer} */
  const paintFar = (ctx) => far.blit(ctx);

  /** @type {PaintLayer} */
  function paintMid(ctx, t) {
    mid.blit(ctx);
    // luz das tochas (atrás dos objetos, sobre as paredes)
    TORCHES.forEach(([x, y], i) => {
      const f = Math.floor(t * 8 + i * 2) % 3;
      glows[f].blit(ctx, x + 8 - 34 - f, y + 11 - 34 - f);
    });
    TORCHES.forEach(([x, y], i) => {
      renderSprite(ctx, torch, animFrame(torch, 'burn', t + i * 0.37), x, y, 1, false);
    });
    candleGlow.blit(ctx, CHANDELIER.x - 16, CHANDELIER.y - 22);
    CHANDELIER_CANDLES.forEach((dx, i) =>
      candleFlame(ctx, CHANDELIER.x + dx, CHANDELIER.y - 3, t, i),
    );
    NICHE_CANDLES.forEach(([bay, col, row], i) => {
      const [nx, ny] = nicheAt(bay, col, row);
      candleFlame(ctx, nx + 3, ny + 12, t, i);
      candleFlame(ctx, nx + 6, ny + 9, t, i + 5);
      candleFlame(ctx, nx + 10, ny + 13, t, i + 9);
    });
  }

  /** @type {PaintLayer} */
  function paintNear(ctx, t) {
    near.blit(ctx);
    fillStyle(ctx, 'l');
    for (const [x, y, v, ph] of dust) {
      const dx = Math.floor((x + t * v * 3 + Math.sin(t * 0.8 + ph) * 4) % W);
      const dy = Math.floor(y + Math.sin(t * 0.6 + ph) * 5);
      ctx.fillRect(dx, dy, 1, 1);
    }
  }

  /** @type {PaintLayer} */
  function paintFront(ctx, t) {
    blitScroll(ctx, fog, 144, t, 7);
    fg.blit(ctx);
  }

  return defineScene({
    id: 'catacumbas',
    name: 'Catacumbas dos projetos',
    seed,
    meta: { groundY: 168, torches: TORCHES, anchor: 160 },
    layers: { far: paintFar, mid: paintMid, near: paintNear, front: paintFront },
    vignette: (ctx) => vig.blit(ctx),
  });
}
