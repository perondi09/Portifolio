import { createLayerCache, mulberry32, renderSprite, animFrame } from '../render.js';
import { crow, crowFlying } from '../sprites/props.js';
import {
  Grid, SCENE_W as W, SCENE_H as H, bayer, ditherRect, skyBands, ridge, stoneShade, deadTree,
  fogLayer, blitScroll, vignetteLayer, fillStyle, defineScene,
} from './common.js';

/** @import { Bolt, Color, PaintLayer, PixelCtx, Rng } from '../../types.ts' */

/** "Torre do mensageiro": torre alta numa encosta rochosa com estrada de pedras irregulares, corvos e céu de tempestade. */
const TOWER_CX = 252;
const BASE_Y = 114; // topo do platô onde a torre se apoia
// janelas lanceoladas [x, y, largura, altura]
const WINDOWS = [
  [TOWER_CX - 9, 35, 4, 10], [TOWER_CX + 5, 35, 4, 10],
  [TOWER_CX - 2, 66, 4, 13],
  [TOWER_CX - 12, 88, 3, 8], [TOWER_CX + 9, 88, 3, 8],
];

// poças no chão da trilha [centro x, y, meia-largura]
export const PUDDLES = [[22, 172, 13], [76, 174, 17], [112, 171, 9], [148, 173, 14]];
const SPLASHES = 16;

const CLIFF_X0 = 160; // primeira coluna da encosta (começa escondida atrás do chão próximo)
const TOWER_HALF = 21; // meia-largura da base da torre + folga

/** @type {(ix: number, iy: number, s: number) => number} */
function hash2(ix, iy, s) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(s, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * Ruído de valor 2D suave (determinístico, sem estado).
 * @type {(x: number, y: number, s: number) => number}
 */
function vnoise(x, y, s) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const a = hash2(x0, y0, s) * (1 - u) + hash2(x0 + 1, y0, s) * u;
  const b = hash2(x0, y0 + 1, s) * (1 - u) + hash2(x0 + 1, y0 + 1, s) * u;
  return a * (1 - v) + b * v;
}

/** @type {(x: number, y: number, s: number) => number} */
const fbm = (x, y, s) => 0.6 * vnoise(x, y, s) + 0.3 * vnoise(x * 2, y * 2, s + 1) + 0.1 * vnoise(x * 4, y * 4, s + 2);

/**
 * Silhueta orgânica da encosta: y do topo de cada coluna (H onde não há encosta).
 * Rampa suave até o platô da torre + ruído em duas escalas: nada de degraus.
 */
export function cliffProfile(sceneSeed = 3303) {
  const s = (sceneSeed + 1) | 0;
  const top = new Array(W).fill(H);
  for (let x = CLIFF_X0; x < W; x++) {
    const t = Math.min(1, (x - CLIFF_X0) / (236 - CLIFF_X0));
    let y = 146 - 33 * (t * t * (3 - 2 * t));
    if (x > 236) y = 111 + Math.max(0, x - 271) * 0.18;
    y += (vnoise(x / 6, 1.5, s) - 0.5) * 5 + (vnoise(x / 2.3, 9.5, s + 3) - 0.5) * 2.4;
    y = Math.round(y);
    if (Math.abs(x - TOWER_CX) <= TOWER_HALF) y = Math.min(y, BASE_Y - 1);
    top[x] = y;
  }
  return top;
}

// pontos da estrada [x, y]: sobe em S suave da base à porta
const ROAD_PTS = [[168, 168], [186, 161], [204, 155], [222, 150], [236, 141], [227, 131], [239, 123], [250, 117], [252, 113]];

/** Amostra a trilha com Catmull-Rom: [x, y, progresso]. */
function roadCurve() {
  const P = [ROAD_PTS[0], ...ROAD_PTS, ROAD_PTS[ROAD_PTS.length - 1]];
  const out = [];
  for (let i = 1; i < P.length - 2; i++) {
    for (let k = 0; k < 30; k++) {
      const t = k / 30;
      /** @type {(a: number, b: number, c: number, d: number) => number} */
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
      out.push([f(P[i - 1][0], P[i][0], P[i + 1][0], P[i + 2][0]), f(P[i - 1][1], P[i][1], P[i + 1][1], P[i + 2][1]), 0]);
    }
  }
  out.forEach((p, i) => { p[2] = i / (out.length - 1); });
  return out;
}

/**
 * Máscara da estrada: faixa de largura variável com bordas gastas.
 * @type {(top: number[], rng: Rng) => Grid}
 */
function roadMask(top, rng) {
  const curve = roadCurve();
  const mask = new Grid(W, H);
  for (let y = 100; y < H; y++) {
    for (let x = CLIFF_X0; x < W; x++) {
      if (y <= top[x] + 1) continue;
      let best = 1e9;
      let prog = 0;
      for (const [cx, cy, p] of curve) {
        const d = Math.hypot(x - cx, (y - cy) * 1.15);
        if (d < best) { best = d; prog = p; }
      }
      const half = 6.3 - 1.4 * prog + (vnoise(x * 0.35, y * 0.35, 77) - 0.5) * 2.4;
      if (best <= half) mask.set(x, y, '#');
    }
  }
  // bordas gastas: pedras soltas/ausentes na margem
  const drop = [];
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      if (mask.get(x, y) !== '#') continue;
      const edge = mask.get(x - 1, y) !== '#' || mask.get(x + 1, y) !== '#' || mask.get(x, y - 1) !== '#' || mask.get(x, y + 1) !== '#';
      if (edge && rng() < 0.3) drop.push([x, y]);
    }
  }
  for (const [x, y] of drop) mask.set(x, y, '.');
  return mask;
}

/** @type {(g: Grid, cx: number, cy: number, r: number, rng: Rng, mossy: boolean) => void} */
function paintBoulder(g, cx, cy, r, rng, mossy) {
  const p1 = rng() * 6.28;
  const p2 = rng() * 6.28;
  /** @type {(x: number, y: number) => boolean} */
  const inside = (x, y) => {
    const dx = x + 0.5 - cx;
    const dy = (y + 0.5 - cy) / 0.8;
    const th = Math.atan2(dy, dx);
    return Math.hypot(dx, dy) <= r * (1 + 0.22 * Math.sin(3 * th + p1) + 0.12 * Math.sin(5 * th + p2));
  };
  const R = Math.ceil(r * 1.5);
  for (let y = Math.floor(cy - R); y <= cy + R; y++) {
    for (let x = Math.floor(cx - R); x <= cx + R; x++) {
      if (!inside(x, y)) continue;
      let c = 'a';
      if (!inside(x, y + 1) || !inside(x + 1, y)) c = 'd';
      else if (!inside(x, y - 1)) c = mossy && rng() < 0.6 ? (rng() < 0.5 ? 'm' : 'e') : 'g';
      else if (!inside(x - 1, y - 1) || !inside(x - 1, y)) c = 'h';
      else if (rng() < 0.08) c = rng() < 0.5 ? 'h' : 'd';
      g.set(x, y, c);
    }
  }
  for (let x = Math.floor(cx - R); x <= cx + R; x++) {
    for (let y = Math.floor(cy - R); y <= cy + R; y++) {
      if (inside(x, y) && !inside(x, y + 1) && g.get(x, y + 1) !== 'k') g.set(x, y + 1, 'k');
    }
  }
}

/**
 * Encosta rochosa orgânica com uma estrada de pedras irregulares que serpenteia até a porta.
 * Retorna { grid, top, road } (road = máscara '#').
 * @param {number} sceneSeed
 * @param {Rng} rng
 */
export function buildCliff(sceneSeed, rng) {
  const top = cliffProfile(sceneSeed);
  const g = new Grid(W, H);
  const hs = (sceneSeed + 1) | 0;

  // 1) face rochosa: relevo por ruído (luz vinda de cima-esquerda), borda clara do lado da tempestade
  for (let x = CLIFF_X0; x < W; x++) {
    const lit = (top[x - 1] ?? H) > top[x];
    for (let y = top[x]; y < H; y++) {
      const depth = y - top[x];
      const hgt = fbm(x * 0.13, y * 0.17, hs);
      const emb = hgt - fbm((x + 1) * 0.13, (y + 1) * 0.17, hs);
      let c = hgt > 0.6 ? 'n' : 'd';
      if (emb > 0.032) c = hgt > 0.52 ? 'a' : 'n';
      else if (emb < -0.034 && hgt < 0.5) c = 'k';
      else if (rng() < 0.02) c = 'a';
      if (depth === 0) c = lit ? 'g' : 'h';
      else if (depth === 1) c = lit ? 'h' : 'a';
      else if (y < (top[x - 1] ?? H)) c = 'h'; // face exposta à esquerda
      g.set(x, y, c);
    }
  }
  // 2) fissuras
  for (let i = 0; i < 9; i++) {
    let x = CLIFF_X0 + 20 + Math.floor(rng() * (W - CLIFF_X0 - 24));
    let y = top[x] + 8 + Math.floor(rng() * 24);
    const len = 6 + Math.floor(rng() * 9);
    for (let k = 0; k < len; k++) {
      g.set(x, y, 'k');
      if (rng() < 0.5) g.set(x + 1, y, 'a');
      y += 1;
      x += rng() < 0.4 ? (rng() < 0.5 ? -1 : 1) : 0;
    }
  }
  // 3) estrada (máscara primeiro, para os blocos soltos evitarem a trilha)
  const road = roadMask(top, rng);
  /** @type {(cx: number, cy: number, r: number) => boolean} */
  const nearRoad = (cx, cy, r) => {
    for (let y = Math.floor(cy - r - 3); y <= cy + r + 3; y++) for (let x = Math.floor(cx - r - 3); x <= cx + r + 3; x++) if (road.get(x, y) === '#') return true;
    return false;
  };
  // 4) blocos soltos
  for (let n = 0, placed = 0; n < 80 && placed < 9; n++) {
    const r = 2.5 + rng() * 3.5;
    const cx = CLIFF_X0 + 10 + Math.floor(rng() * (W - CLIFF_X0 - 14));
    const cy = top[cx] + 10 + Math.floor(rng() * 50);
    if (cy + r > H - 4 || nearRoad(cx, cy, r)) continue;
    paintBoulder(g, cx, cy, r, rng, rng() < 0.5);
    placed++;
  }
  // 5) pedras da estrada: diagrama de potência (células irregulares) + juntas finas
  const seeds = [];
  for (let y = 104; y < 178; y += 6) {
    for (let x = 164; x < 268; x += 6) {
      seeds.push({ x: x + (rng() - 0.5) * 5, y: y + (rng() - 0.5) * 5, r: 2.2 + rng() * 2.2, kind: rng() < 0.05 ? 1 : rng() < 0.1 ? 2 : 0, tone: rng() });
    }
  }
  const owner = new Array(W * H).fill(-1);
  /** @type {(x: number, y: number) => number} */
  const idx = (x, y) => y * W + x;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (road.get(x, y) !== '#') continue;
      let m1 = 1e9;
      let m2 = 1e9;
      let b = -1;
      for (let i = 0; i < seeds.length; i++) {
        const s = seeds[i];
        if (Math.abs(s.x - x) > 12 || Math.abs(s.y - y) > 12) continue;
        const m = Math.hypot(x - s.x, (y - s.y) * 1.1) - s.r + (hash2(x, y, 5) - 0.5) * 0.6;
        if (m < m1) { m2 = m1; m1 = m; b = i; } else if (m < m2) m2 = m;
      }
      owner[idx(x, y)] = m2 - m1 < 0.85 ? -2 : b; // -2 = junta
    }
  }
  /** @type {(x: number, y: number) => number} */
  const own = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? -1 : owner[idx(x, y)]);
  const TONES = [['h', 'g', 'a'], ['a', 'h', 'd'], ['g', 'w', 'h']];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const o = owner[idx(x, y)];
      if (o === -1) continue;
      if (o === -2) {
        const r = rng();
        g.set(x, y, r < 0.14 ? 'm' : r < 0.18 ? 'e' : r < 0.45 ? 'd' : 'k');
        continue;
      }
      const s = seeds[o];
      const [base, hi, lo] = TONES[s.tone < 0.62 ? 0 : s.tone < 0.88 ? 1 : 2];
      let c = base;
      if (own(x, y - 1) !== o) c = hi; // aresta de cima clara
      else if (own(x, y + 1) !== o) c = lo; // aresta de baixo escura
      else if (own(x - 1, y) !== o && own(x, y - 1) === o && rng() < 0.5) c = hi;
      else if (rng() < 0.07) c = lo;
      if (s.kind === 1) c = rng() < 0.18 ? 'n' : own(x, y - 1) !== o ? 'k' : 'd'; // pedra faltando
      else if (s.kind === 2 && x - s.x - (y - s.y) > 2.5) c = 'd'; // pedra quebrada
      g.set(x, y, c);
    }
  }
  // sombra sob a borda de baixo, borda de cima da faixa e tufos de grama
  for (let y = 1; y < H - 1; y++) {
    for (let x = CLIFF_X0; x < W; x++) {
      if (road.get(x, y) === '#' || y <= top[x]) continue;
      if (road.get(x, y - 1) === '#' && rng() < 0.9) g.set(x, y, 'k');
      else if (road.get(x, y + 1) === '#' && rng() < 0.45) g.set(x, y, 'a');
      if ((road.get(x, y + 1) === '#' || road.get(x, y - 1) === '#') && rng() < 0.12) {
        g.set(x, y, rng() < 0.5 ? 'm' : 'e');
        if (rng() < 0.5) g.set(x, y - 1, 'm');
      }
    }
  }
  // 6) tufos de musgo na crista e some no escuro
  for (let x = CLIFF_X0; x < W; x++) {
    if (rng() < 0.22) {
      g.set(x, top[x] - 1, 'm');
      if (rng() < 0.4) g.set(x, top[x] - 2, rng() < 0.5 ? 'e' : 'm');
      if (rng() < 0.3) g.set(x + 1, top[x] - 1, 'm');
    }
    for (let y = top[x] + 56; y < H; y++) {
      if (road.get(x, y) !== '#' && bayer(x, y) < (y - top[x] - 56) / 66) g.set(x, y, 'k');
    }
  }
  return { grid: g, top, road };
}

/** @param {number} seed */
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

/** @param {number} seed */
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
  g.stamp(buildCliff(seed - 1, rng).grid.rows(), 0, 0);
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

/** @param {number} seed */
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
  // poças: fundo escuro, céu refletido e um fio de luz na borda de cima
  for (const [x, y, half] of PUDDLES) {
    g.ellipse(x, y, half, 3, 'k');
    g.ellipse(x, y, half - 1, 2.2, 'n');
    g.ellipse(x + 1, y, half - 4, 1.2, 's');
    g.rect(x - half + 4, y - 3, half, 1, 'b');
  }
  // marcos de pedra ao longo da trilha
  for (const x of [96, 130]) {
    g.rect(x, 146, 5, 14, 'a'); g.rect(x, 146, 5, 1, 'h'); g.rect(x + 4, 147, 1, 13, 'd');
  }
  return g;
}

/** @param {number} seed */
function buildFg(seed) {
  const rng = mulberry32(seed);
  const g = new Grid(W, H);
  for (let x = 0; x < W; x++) {
    const h = 3 + Math.floor(rng() * 5);
    g.rect(x, H - h, 1, h, 'k');
  }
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

/**
 * Brilho que corre nas poças e respingos da chuva no chão da trilha (determinístico em t).
 * @type {(ctx: PixelCtx, t: number) => void}
 */
function paintWetGround(ctx, t) {
  fillStyle(ctx, 'u');
  for (const [x, y, half] of PUDDLES) {
    const drift = Math.round(Math.sin(t * 1.4 + x) * 2);
    ctx.fillRect(x - (half >> 1) + drift, y - 1, half >> 1, 1);
    ctx.fillRect(x + 2 - drift, y + 1, half >> 2, 1);
  }
  fillStyle(ctx, 'l');
  for (let i = 0; i < SPLASHES; i++) {
    const beat = t * 2.6 + i * 0.37;
    const age = beat - Math.floor(beat);
    if (age > 0.45) continue;
    const rng = mulberry32(Math.floor(beat) * 97 + i * 13);
    const x = Math.floor(rng() * 180);
    const y = 168 + Math.floor(rng() * 8);
    const spread = age < 0.2 ? 1 : 2;
    ctx.fillRect(x - spread, y - spread, 1, 1);
    ctx.fillRect(x + spread, y - spread, 1, 1);
    if (spread === 1) ctx.fillRect(x, y, 1, 1);
  }
}

/** @type {(t: number, seed?: number) => Bolt | null} */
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

/**
 * Raio ramificado (halo claro + núcleo osso), do céu até o horizonte.
 * @type {(ctx: PixelCtx, bolt: Bolt, seed: number) => void}
 */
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
  /** @type {(list: number[][], ch: Color, wid: number) => void} */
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
  const vig = vignetteLayer(W, H, 'k', 26, 12, 26, 0.6);
  const cloudA = fogLayer(64, 's', 1.0, seed * 0.011);
  const cloudB = fogLayer(54, 'b', 0.75, seed * 0.017 + 1);
  const cloudC = fogLayer(40, 'u', 0.3, seed * 0.023 + 2);

  /** @type {PaintLayer} */
  function paintFar(ctx, t) {
    const bolt = lightningAt(t, seed);
    far.blit(ctx);
    blitScroll(ctx, cloudA, -6, t, 7);
    blitScroll(ctx, cloudB, 26, t, 13);
    blitScroll(ctx, cloudC, 6, t, 22);
    if (bolt) paintBolt(ctx, bolt, seed);
  }

  /**
   * Torre, encosta e tudo o que se apoia nela (janelas, bandeira, corvos).
   * @type {PaintLayer}
   */
  function paintMid(ctx, t) {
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
    // corvos pousados nas pontas do balcão (longe das janelas)
    renderSprite(ctx, crow, animFrame(crow, 'idle', t), TOWER_CX - 31, 34, 1, false);
    renderSprite(ctx, crow, animFrame(crow, 'idle', t + 1.1), TOWER_CX + 13, 34, 1, true);
    // corvos em voo, circulando a torre (órbita larga, abaixo do telhado)
    for (let i = 0; i < 6; i++) {
      const a = t * (0.5 + (i % 3) * 0.12) * (i % 2 ? 1 : -1) + i * 1.1;
      const x = TOWER_CX + Math.cos(a) * (54 + i * 8) - 7;
      const y = 64 + Math.sin(a) * (20 + (i % 3) * 8) - 5;
      const vx = -Math.sin(a) * (i % 2 ? 1 : -1);
      renderSprite(ctx, crowFlying, animFrame(crowFlying, 'fly', t + i * 0.3), x, y, 1, vx < 0);
    }
  }

  /** @type {PaintLayer} */
  function paintNear(ctx, t) {
    near.blit(ctx);
    paintWetGround(ctx, t);
    // corvo na trilha
    renderSprite(ctx, crow, animFrame(crow, 'idle', t + 0.4), 96 - 6, 133, 1, false);
  }

  /** @type {(ctx: PixelCtx, t: number, withVignette?: boolean) => void} */
  function paintFront(ctx, t, withVignette = false) {
    // chuva
    fillStyle(ctx, 'l');
    for (const [x0, y0, v] of DROPS) {
      const y = (y0 + t * v) % H;
      const x = (x0 - t * v * 0.3 + W * 10) % W;
      ctx.fillRect(Math.floor(x), Math.floor(y), 1, 2);
      ctx.fillRect(Math.floor(x) - 1, Math.floor(y) + 2, 1, 1);
    }
    fg.blit(ctx);
    if (withVignette) vig.blit(ctx);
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
    name: 'Torre do mensageiro',
    seed,
    meta: { groundY: 168, tower: { x: TOWER_CX }, anchor: 158 },
    layers: { far: paintFar, mid: paintMid, near: paintNear, front: (ctx, t) => paintFront(ctx, t) },
    vignette: (ctx) => vig.blit(ctx),
    // preview: a vinheta entra antes do clarão do relâmpago (como no desenho original)
    foreground: (ctx, t) => paintFront(ctx, t, true),
  });
}
