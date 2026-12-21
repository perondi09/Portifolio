import { createLayerCache, mulberry32, renderSprite, animFrame } from '../render.js';
import { crow, crowFlying } from '../sprites/props.js';
import {
  Grid, SCENE_W as W, SCENE_H as H, bayer, ditherRect, skyBands, ridge, stoneShade, deadTree,
  fogLayer, blitScroll, vignette, fillStyle, defineScene,
} from './common.js';

/** "Torre do Mensageiro": torre alta num penhasco em degraus, corvos e céu de tempestade. */
const TOWER_CX = 252;
const BASE_Y = 114; // topo do platô onde a torre se apoia
const LEDGES = [[176, 150], [189, 139], [201, 129], [213, 121], [224, BASE_Y]]; // [x inicial, y do topo]
// janelas lanceoladas [x, y, largura, altura]
const WINDOWS = [
  [TOWER_CX - 9, 35, 4, 10], [TOWER_CX + 5, 35, 4, 10],
  [TOWER_CX - 2, 66, 4, 13],
  [TOWER_CX - 12, 88, 3, 8], [TOWER_CX + 9, 88, 3, 8],
];

function cliffTop(x) {
  let y = LEDGES[0][1];
  for (const [lx, ly] of LEDGES) if (x >= lx) y = ly;
  return y;
}

/** Penhasco em degraus: topos claros, faces em blocos lascados, borda de luz no lado esquerdo. */
function paintCliff(g, rng) {
  const x0 = LEDGES[0][0];
  const left = new Array(H).fill(W); // primeira coluna sólida de cada linha
  for (let x = x0; x < W; x++) for (let y = cliffTop(x); y < H; y++) left[y] = Math.min(left[y], x);
  // fiadas de blocos de rocha (altura 14) com juntas deslocadas
  const BAND = 14;
  const bands = Array.from({ length: 8 }, (_, i) => ({ off: Math.floor(rng() * 30), w: 15 + ((i * 7) % 5) * 5 }));
  for (let x = x0; x < W; x++) {
    const top = cliffTop(x);
    for (let y = top; y < H; y++) {
      const depth = y - top;
      const dx = x - left[y];
      const band = bands[Math.floor((y - 90) / BAND + 8) % 8];
      const by = (y - 90 + BAND * 8) % BAND;
      const bx = (x + band.off + (by >> 2)) % band.w; // juntas ligeiramente inclinadas
      let c = 'd';
      if (depth === 0) c = 'g';
      else if (depth === 1) c = 'h';
      else if (dx === 0) c = 'h';
      else if (dx === 1) c = 'a';
      else if (by === 0) c = 'k'; // junta horizontal
      else if (bx === 0) c = 'k'; // junta vertical
      else if (by === 1) c = 'a'; // quina iluminada em cima
      else if (bx === 1) c = by < 6 ? 'h' : 'a'; // quina iluminada à esquerda
      else if (bx === band.w - 1 || by === BAND - 1) c = 'k'; // sombra embaixo/à direita
      else if (rng() < 0.05) c = 'a';
      else if (rng() < 0.03) c = 'n';
      if (c === 'd' && depth > 52 && bayer(x, y) < (depth - 52) / 70) c = 'k'; // some no escuro
      g.set(x, y, c);
    }
    if (rng() < 0.2) g.set(x, top - 1, 'm'); // tufos de musgo nos degraus
  }
}

function buildFar(seed) {
  const rng = mulberry32(seed);
  const g = new Grid(W, H);
  skyBands(g, 0, 140, ['k', 'd', 'n', 's'], 14);
  ridge(g, 118, [[7, 0.025, 1], [4, 0.08, 0.4]], 'n');
  ridge(g, 130, [[5, 0.04, 2.5], [3, 0.11, 1.1]], 'd');
  ditherRect(g, 0, 112, W, 20, 'b', 0.18);
  for (let i = 0; i < 30; i++) g.set(Math.floor(rng() * W), Math.floor(rng() * 40), 'u');
  return g;
}

function buildMid(seed) {
  const rng = mulberry32(seed);
  const mask = new Grid(W, H);
  const T = TOWER_CX;
  // corpo da torre (alarga para a base)
  for (let y = 58; y < BASE_Y; y++) {
    const half = 15 + Math.round(((y - 58) / (BASE_Y - 58)) * 4);
    mask.rect(T - half, y, half * 2, 1, '#');
  }
  mask.rect(T - 25, 52, 50, 6, '#'); // balcão
  for (let x = T - 25; x < T + 24; x += 6) mask.rect(x, 47, 3, 5, '#');
  mask.rect(T - 18, 30, 36, 22, '#'); // sala superior
  for (let x = T - 18; x < T + 17; x += 6) mask.rect(x, 26, 3, 4, '#');
  // telhado cônico, com um pedaço faltando
  for (let r = 0; r < 18; r++) {
    const half = 21 * (1 - r / 18);
    for (let x = Math.round(T - half); x <= Math.round(T + half); x++) {
      if (x > T + 4 && r > 9) continue;
      mask.set(x, 25 - r, '#');
    }
  }
  mask.rect(T - 1, 1, 2, 8, '#');
  const g = new Grid(W, H);
  paintCliff(g, rng);
  stoneShade(g, mask, { base: 'a', light: 'g', dark: 'd' }, rng);
  // faixa de luz na face esquerda da torre
  for (let y = 26; y < BASE_Y; y++) {
    for (let x = 0; x < W; x++) {
      if (mask.get(x, y) === '#') {
        if (g.get(x + 1, y) !== 'g') g.set(x + 1, y, 'h');
        break;
      }
    }
  }
  // janelas lanceoladas (vão escuro) e porta
  for (const [x, y, w, h] of WINDOWS) {
    g.rect(x - 1, y - 1, w + 2, h + 2, 'k');
    g.rect(x, y - 2, w, 1, 'k');
    g.rect(x + 1, y - 3, Math.max(1, w - 2), 1, 'k');
    g.rect(x - 1, y + h + 1, w + 2, 1, 'h'); // peitoril
  }
  g.rect(T - 5, 100, 10, 14, 'k');
  g.rect(T - 4, 97, 8, 3, 'k');
  g.rect(T - 3, 95, 6, 2, 'k');
  g.rect(T - 6, 99, 1, 15, 'h');
  for (let i = 0; i < 40; i++) g.set(T - 20 + Math.floor(rng() * 40), BASE_Y - 8 + Math.floor(rng() * 10), rng() < 0.5 ? 'm' : 'e');
  return g;
}

function buildNear(seed) {
  const rng = mulberry32(seed);
  const g = new Grid(W, H);
  for (let x = 0; x < 200; x++) {
    const top = Math.round(142 + 3 * Math.sin(x * 0.04) + 2 * Math.sin(x * 0.15 + 2) + Math.max(0, x - 168) * 0.8);
    g.rect(x, top, 1, H - top, 'd');
    g.set(x, top, 'h'); g.set(x, top + 1, 'a');
  }
  ditherRect(g, 0, 152, 190, 28, 'n', 0.3);
  for (let i = 0; i < 70; i++) {
    const x = Math.floor(rng() * 190);
    const y = 146 + Math.floor(rng() * 32);
    g.rect(x, y, 2 + Math.floor(rng() * 3), 2, rng() < 0.5 ? 'a' : 'h');
    g.set(x, y, 'g');
  }
  // árvore morta torta
  const tree = new Grid(W, H);
  deadTree(tree, 34, 160, 96, rng, 'k');
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (tree.get(x, y) !== 'k') continue;
      g.set(x, y, tree.get(x - 1, y) !== 'k' || tree.get(x, y - 1) !== 'k' ? 'a' : 'k');
    }
  }
  // marcos de pedra ao longo da trilha
  for (const x of [96, 130]) {
    g.rect(x, 146, 5, 14, 'a'); g.rect(x, 146, 5, 1, 'h'); g.rect(x + 4, 147, 1, 13, 'd');
  }
  return g;
}

function buildFg(seed) {
  const rng = mulberry32(seed);
  const g = new Grid(W, H);
  for (let x = 0; x < W; x++) {
    const h = 3 + Math.floor(rng() * 5);
    g.rect(x, H - h, 1, h, 'k');
  }
  vignette(g, 'k', 26, 12, 26, 0.6);
  return g;
}

const DROPS = (() => {
  const rng = mulberry32(777);
  return Array.from({ length: 70 }, () => [rng() * W, rng() * H, 90 + rng() * 60]);
})();

/**
 * Relâmpagos determinísticos: a cada ciclo de 7s pode haver (ou não) uma tempestade de 1 a 2 raios.
 * Retorna { x, age, k } do raio ativo em t (age em segundos desde a descarga) ou null.
 */
const CYCLE = 7;
export function lightningAt(t, seed = 3303) {
  if (t < 0) return null;
  const k = Math.floor(t / CYCLE);
  const rng = mulberry32(seed + k * 131);
  if (rng() < 0.2) return null; // ciclo sem raio
  const start = 1 + rng() * 3.5;
  const x = 60 + Math.floor(rng() * 200);
  const local = t - k * CYCLE;
  const double = rng() < 0.5;
  for (const [off, dur] of double ? [[0, 0.22], [0.34, 0.3]] : [[0, 0.3]]) {
    const age = local - start - off;
    if (age >= 0 && age < dur) return { x, age, dur, k, strong: off === 0 };
  }
  return null;
}

/** Raio ramificado (halo claro + núcleo osso), do céu até o horizonte. */
function paintBolt(ctx, bolt, seed) {
  const rng = mulberry32(seed + bolt.k * 31 + Math.round(bolt.x));
  const fade = 1 - bolt.age / bolt.dur;
  const branches = [];
  let x = bolt.x;
  let y = 0;
  const pts = [];
  while (y < 138) {
    const nx = x + Math.floor((rng() - 0.5) * 14);
    const ny = y + 7 + Math.floor(rng() * 9);
    pts.push([x, y, nx, ny]);
    if (rng() < 0.35) branches.push([nx, ny, nx + (rng() < 0.5 ? -1 : 1) * (10 + Math.floor(rng() * 14)), ny + 12 + Math.floor(rng() * 12)]);
    x = nx; y = ny;
  }
  const strokes = (list, ch, wid) => {
    fillStyle(ctx, ch);
    for (const [x0, y0, x1, y1] of list) {
      const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
      for (let s = 0; s <= steps; s++) {
        const px = Math.round(x0 + ((x1 - x0) * s) / steps);
        const py = Math.round(y0 + ((y1 - y0) * s) / steps);
        ctx.fillRect(px - (wid >> 1), py, wid, 1);
      }
    }
  };
  if (fade > 0.35) strokes([...pts, ...branches], 'l', 5); // halo
  strokes(pts, 'x', 2);
  strokes(branches, 'x', 1);
}

export function createTorreScene(seed = 3303) {
  const far = createLayerCache(W, H, (ctx) => buildFar(seed).paint(ctx));
  const mid = createLayerCache(W, H, (ctx) => buildMid(seed + 1).paint(ctx));
  const near = createLayerCache(W, H, (ctx) => buildNear(seed + 2).paint(ctx));
  const fg = createLayerCache(W, H, (ctx) => buildFg(seed + 3).paint(ctx));
  const cloudA = fogLayer(64, 's', 1.0, seed * 0.011);
  const cloudB = fogLayer(54, 'b', 0.75, seed * 0.017 + 1);
  const cloudC = fogLayer(40, 'u', 0.3, seed * 0.023 + 2);

  function background(ctx, t) {
    const bolt = lightningAt(t, seed);
    far.blit(ctx);
    blitScroll(ctx, cloudA, -6, t, 7);
    blitScroll(ctx, cloudB, 26, t, 13);
    blitScroll(ctx, cloudC, 6, t, 22);
    if (bolt) paintBolt(ctx, bolt, seed);
    mid.blit(ctx);
    // janelas acesas (tremeluzem; apagam por instantes)
    WINDOWS.forEach(([x, y, w, h], i) => {
      if (Math.sin(t * 1.3 + i * 4.1) > -0.8) {
        fillStyle(ctx, 'o');
        ctx.fillRect(x, y, w, h);
        fillStyle(ctx, 'y');
        ctx.fillRect(x, y, w, h - 2);
        ctx.fillRect(x + 1, y - 1, Math.max(1, w - 2), 1);
        fillStyle(ctx, 'f');
        ctx.fillRect(x + (w >> 1), y + 1, 1, 2);
        fillStyle(ctx, 'k'); // travessa em cruz
        ctx.fillRect(x + (w >> 1), y + 4, 1, h - 4);
        ctx.fillRect(x, y + 5, w, 1);
      }
    });
    // bandeira rasgada ao vento
    fillStyle(ctx, 'r');
    for (let i = 0; i < 14; i++) ctx.fillRect(TOWER_CX + 1 + i, 2 + Math.round(Math.sin(t * 6 + i * 0.7) * 1.2), 1, 4 - (i > 9 ? 1 : 0));
    near.blit(ctx);
    // corvos pousados nas pontas do balcão (longe das janelas) e na trilha
    renderSprite(ctx, crow, animFrame(crow, 'idle', t), TOWER_CX - 31, 34, 1, false);
    renderSprite(ctx, crow, animFrame(crow, 'idle', t + 1.1), TOWER_CX + 13, 34, 1, true);
    renderSprite(ctx, crow, animFrame(crow, 'idle', t + 0.4), 96 - 6, 133, 1, false);
    // corvos em voo, circulando a torre (órbita larga, abaixo do telhado)
    for (let i = 0; i < 6; i++) {
      const a = t * (0.5 + (i % 3) * 0.12) * (i % 2 ? 1 : -1) + i * 1.1;
      const x = TOWER_CX + Math.cos(a) * (54 + i * 8) - 7;
      const y = 64 + Math.sin(a) * (20 + (i % 3) * 8) - 5;
      const vx = -Math.sin(a) * (i % 2 ? 1 : -1);
      renderSprite(ctx, crowFlying, animFrame(crowFlying, 'fly', t + i * 0.3), x, y, 1, vx < 0);
    }
  }

  function foreground(ctx, t) {
    // chuva
    fillStyle(ctx, 'l');
    for (const [x0, y0, v] of DROPS) {
      const y = (y0 + t * v) % H;
      const x = (x0 - t * v * 0.3 + W * 10) % W;
      ctx.fillRect(Math.floor(x), Math.floor(y), 1, 2);
      ctx.fillRect(Math.floor(x) - 1, Math.floor(y) + 2, 1, 1);
    }
    fg.blit(ctx);
    // clarão do relâmpago: brilho forte nos primeiros 100ms, depois esmaece
    const bolt = lightningAt(t, seed);
    if (bolt && bolt.age < 0.16) {
      ctx.save();
      ctx.globalAlpha = (bolt.strong ? 0.3 : 0.18) * (1 - bolt.age / 0.16);
      fillStyle(ctx, 'l');
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  return defineScene({
    id: 'torre',
    name: 'Torre do Mensageiro',
    seed,
    meta: { groundY: 168, tower: { x: TOWER_CX } },
    background,
    foreground,
  });
}
