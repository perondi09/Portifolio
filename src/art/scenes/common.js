import { PALETTE } from '../palette.js';
import { Grid } from '../builder.js';
import { createLayerCache } from '../render.js';

/** @import { Color, LayerCache, LayerName, PaintLayer, PixelCtx, Rng, Scene } from '../../types.ts' */

/** Resolução nativa de cada tela do jogo. */
export const SCENE_W = 320;
export const SCENE_H = 180;

const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/**
 * Limiar de dithering ordenado (Bayer 4x4) em (0,1).
 * @type {(x: number, y: number) => number}
 */
export const bayer = (x, y) => (BAYER4[((y & 3) << 2) | (x & 3)] + 0.5) / 16;

/** @type {(ctx: PixelCtx, ch: Color) => void} */
export const fillStyle = (ctx, ch) => {
  ctx.fillStyle = PALETTE[ch];
};

/**
 * Retângulo com dithering (level 0..1 = densidade de pixels pintados).
 * @type {(g: Grid, x: number, y: number, w: number, h: number, ch: string, level: number) => void}
 */
export function ditherRect(g, x, y, w, h, ch, level) {
  for (let j = y; j < y + h; j++) {
    for (let i = x; i < x + w; i++) if (bayer(i, j) < level) g.set(i, j, ch);
  }
}

/**
 * Céu em faixas com transição dithered entre cores consecutivas.
 * @type {(g: Grid, y0: number, y1: number, chars: Color[], blend?: number) => void}
 */
export function skyBands(g, y0, y1, chars, blend = 8) {
  const bh = (y1 - y0) / chars.length;
  chars.forEach((ch, k) => {
    const a = Math.round(y0 + k * bh);
    const b = Math.round(y0 + (k + 1) * bh);
    g.rect(0, a, g.w, b - a, ch);
    const next = chars[k + 1];
    if (next) {
      for (let r = 0; r < blend; r++) {
        ditherRect(g, 0, b - blend + r, g.w, 1, next, (r + 1) / (blend + 1));
      }
    }
  });
}

/** @type {(g: Grid, cx: number, cy: number, r: number, ch: string) => void} */
export function fillDisc(g, cx, cy, r, ch) {
  g.ellipse(cx, cy, r, r, ch);
}

/**
 * Halo radial com dithering: perto do centro usa `hi`, depois `lo`.
 * @type {(g: Grid, cx: number, cy: number, R: number, hi: string, lo: string, max?: number) => void}
 */
export function ditherDisc(g, cx, cy, R, hi, lo, max = 1) {
  for (let y = Math.floor(cy - R); y <= cy + R; y++) {
    for (let x = Math.floor(cx - R); x <= cx + R; x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      if (d >= R) continue;
      const v = (1 - d / R) * max;
      if (bayer(x, y) < v) g.set(x, y, v > max * 0.5 ? hi : lo);
    }
  }
}

/**
 * Crista de montanha/colinas (soma de senos inteiros) preenchida até o fundo.
 * `amps`: [amplitude, frequência, fase] de cada seno; `bump`: um morro a mais.
 * @type {(g: Grid, base: number, amps: number[][], ch: string, bump?: { x: number, h: number, w: number }) => void}
 */
export function ridge(g, base, amps, ch, bump) {
  for (let x = 0; x < g.w; x++) {
    let y = base;
    for (const [a, f, p] of amps) y += a * Math.sin(x * f + p);
    if (bump) y -= bump.h * Math.exp(-(((x - bump.x) / bump.w) ** 2));
    g.rect(x, Math.round(y), 1, g.h - Math.round(y), ch);
  }
}

/**
 * Converte uma máscara ('#') em pedra sombreada: realce no topo/esquerda,
 * sombra embaixo/direita, juntas de tijolo e manchas.
 * @type {(dest: Grid, mask: Grid, pal: { base: Color, light: Color, dark: Color }, rng: Rng, brick?: boolean) => void}
 */
export function stoneShade(dest, mask, pal, rng, brick = true) {
  for (let y = 0; y < mask.h; y++) {
    for (let x = 0; x < mask.w; x++) {
      if (mask.get(x, y) !== '#') continue;
      const up = mask.get(x, y - 1) === '#';
      const left = mask.get(x - 1, y) === '#';
      const right = mask.get(x + 1, y) === '#';
      const down = mask.get(x, y + 1) === '#';
      let c = pal.base;
      if (!up || !left) c = pal.light;
      if ((!right || !down) && up && left) c = pal.dark;
      if (brick && c === pal.base) {
        if (y % 6 === 0) c = pal.dark;
        else if ((x + (Math.floor(y / 6) % 2) * 4) % 9 === 0) c = pal.dark;
      }
      if (c === pal.base) {
        const r = rng();
        if (r < 0.04) c = pal.dark;
        else if (r < 0.07) c = pal.light;
      }
      dest.set(x, y, c);
    }
  }
}

/**
 * Arco ogival (ponta) com pilares. Preenche `mask` com '#'.
 * @param {Grid} mask
 * @param {{ xl: number, xr: number, spring: number, base: number, t: number, breakAfter?: number, breakBefore?: number, lTop?: number, rTop?: number }} o vão de `xl` a `xr`, imposta em `spring`, chão em `base`, espessura `t`; os demais quebram o arco e os pilares
 */
export function gothicArch(mask, o) {
  const { xl, xr, spring, base, t } = o;
  const R = xr - xl;
  const mid = (xl + xr) / 2;
  /** @type {(x: number) => boolean} */
  const cut = (x) => (o.breakAfter !== undefined && x > o.breakAfter + ((x * 13) % 4)) ||
    (o.breakBefore !== undefined && x < o.breakBefore - ((x * 7) % 4));
  /** @type {(cxArc: number, from: number, to: number) => void} */
  const half = (cxArc, from, to) => {
    for (let x = from; x <= to; x++) {
      if (cut(x)) continue;
      const dx = Math.abs(x + 0.5 - cxArc);
      if (dx > R + t) continue;
      const ye = spring - Math.sqrt((R + t) ** 2 - dx * dx);
      const yi = dx <= R ? spring - Math.sqrt(R * R - dx * dx) : spring;
      for (let y = Math.ceil(ye); y <= Math.floor(yi); y++) mask.set(x, y, '#');
    }
  };
  half(xr, xl - t, Math.floor(mid));
  half(xl, Math.floor(mid) + 1, xr + t - 1);
  mask.rect(xl - t, o.lTop ?? spring, t, base - (o.lTop ?? spring), '#');
  mask.rect(xr, o.rTop ?? spring, t, base - (o.rTop ?? spring), '#');
  // capitel e plinto
  // pilar quebrado abaixo da imposta não tem capitel (senão ele flutua no céu)
  if ((o.lTop ?? spring) <= spring) mask.rect(xl - t - 1, spring - 1, t + 2, 3, '#');
  if ((o.rTop ?? spring) <= spring) mask.rect(xr - 1, spring - 1, t + 2, 3, '#');
  mask.rect(xl - t - 1, base - 4, t + 2, 4, '#');
  mask.rect(xr - 1, base - 4, t + 2, 4, '#');
}

/**
 * Arco de volta perfeita (catacumbas).
 * @type {(mask: Grid, cx: number, spring: number, r: number, t: number) => void}
 */
export function roundArch(mask, cx, spring, r, t) {
  for (let x = cx - r - t; x <= cx + r + t; x++) {
    const dx = Math.abs(x + 0.5 - cx);
    if (dx > r + t) continue;
    const ye = spring - Math.sqrt((r + t) ** 2 - dx * dx);
    const yi = dx <= r ? spring - Math.sqrt(r * r - dx * dx) : spring;
    for (let y = Math.ceil(ye); y <= Math.floor(yi); y++) mask.set(x, y, '#');
  }
}

/**
 * Muro em ruína com topo irregular.
 * @type {(mask: Grid, x: number, y: number, w: number, h: number, rng: Rng) => void}
 */
export function ruinWall(mask, x, y, w, h, rng) {
  let top = y;
  for (let i = 0; i < w; i++) {
    if (rng() < 0.35) top = Math.min(y + 14, Math.max(y, top + Math.round((rng() - 0.5) * 6)));
    mask.rect(x + i, top, 1, y + h - top, '#');
  }
}

/**
 * Árvore morta em silhueta.
 * @type {(g: Grid, x: number, baseY: number, height: number, rng: Rng, ch?: string) => void}
 */
export function deadTree(g, x, baseY, height, rng, ch = 'k') {
  /** @type {(bx: number, by: number, ang: number, len: number, wid: number, depth: number) => void} */
  const branch = (bx, by, ang, len, wid, depth) => {
    const ex = bx + Math.cos(ang) * len;
    const ey = by + Math.sin(ang) * len;
    g.thick(bx, by, ex, ey, Math.max(1, wid), ch);
    if (depth <= 0) return;
    const n = depth > 2 ? 2 : 2;
    for (let i = 0; i < n; i++) {
      const a = ang + (i === 0 ? -1 : 1) * (0.45 + rng() * 0.5);
      branch(ex, ey, a, len * (0.62 + rng() * 0.15), wid - 1, depth - 1);
    }
  };
  g.thick(x, baseY, x + 2, baseY - height * 0.55, 6, ch);
  g.thick(x + 2, baseY - height * 0.55, x + 1, baseY - height, 4, ch);
  branch(x + 2, baseY - height * 0.55, -Math.PI / 2 - 0.9, height * 0.35, 3, 3);
  branch(x + 1, baseY - height * 0.8, -Math.PI / 2 + 0.8, height * 0.3, 3, 3);
  branch(x + 1, baseY - height, -Math.PI / 2 - 0.2, height * 0.25, 2, 3);
  // raízes
  g.thick(x, baseY, x - 6, baseY + 2, 3, ch);
  g.thick(x + 2, baseY, x + 9, baseY + 2, 3, ch);
}

/**
 * Camada de névoa/nuvem tileável (período = SCENE_W).
 * @type {(h: number, color: Color, density: number, phase?: number, soft?: boolean) => LayerCache}
 */
export function fogLayer(h, color, density, phase = 0, soft = false) {
  return createLayerCache(SCENE_W, h, (ctx) => {
    fillStyle(ctx, color);
    for (let y = 0; y < h; y++) {
      // soft: bordas mais suaves (perfil elevado) e pouca textura fina, para bandas mais limpas
      const base = Math.sin((Math.PI * (y + 0.5)) / h);
      const prof = soft ? base ** 1.7 : base;
      for (let x = 0; x < SCENE_W; x++) {
        const v =
          0.5 +
          0.3 * Math.sin((2 * Math.PI * 2 * x) / SCENE_W + y * 0.21 + phase) +
          (soft ? 0.08 : 0.2) * Math.sin((2 * Math.PI * 5 * x) / SCENE_W - y * 0.13 + phase * 2.3);
        if (v * prof * density > bayer(x, y) * 0.9) ctx.fillRect(x, y, 1, 1);
      }
    }
  });
}

/**
 * Névoa em véus: riscos horizontais longos que se desfazem nas pontas, em vez de uma grade de pontos.
 * Tileável (período = SCENE_W). `core` = miolo do véu; `edge` = franja, mais escura.
 * @type {(h: number, core: Color, edge: Color, density: number, phase?: number) => LayerCache}
 */
export function mistLayer(h, core, edge, density, phase = 0) {
  /** @type {(x: number, cycles: number, ph: number) => number} */
  const wave = (x, cycles, ph) => Math.sin((2 * Math.PI * cycles * x) / SCENE_W + ph);
  return createLayerCache(SCENE_W, h, (ctx) => {
    for (let y = 0; y < h; y++) {
      const profile = Math.sin((Math.PI * (y + 0.5)) / h);
      const row = y * 2.4 + phase; // fase própria por linha: os riscos não se alinham em coluna
      for (let x = 0; x < SCENE_W; x++) {
        const bank = 0.5 + 0.5 * wave(x, 2, y * 0.12 + phase);
        const streak = 0.5 + 0.28 * wave(x, 5, row) + 0.22 * wave(x, 9, row * 1.7);
        const v = profile * (0.45 * bank + 0.55 * streak) * (0.6 + density);
        if (v < 0.6) continue;
        fillStyle(ctx, v > 0.76 ? core : edge);
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
}

/**
 * Desenha uma camada tileável rolando horizontalmente.
 * @type {(ctx: PixelCtx, layer: LayerCache, y: number, time: number, speed: number) => void}
 */
export function blitScroll(ctx, layer, y, time, speed) {
  const off = (time * speed) % SCENE_W;
  layer.blit(ctx, -off, y);
  layer.blit(ctx, SCENE_W - off, y);
}

/**
 * Halo de luz quente com dithering (centrado em 0,0 do cache de 2R+1).
 * @type {(R: number, hi?: Color, lo?: Color, max?: number) => LayerCache}
 */
export function glowLayer(R, hi = 'o', lo = 'r', max = 0.7) {
  return createLayerCache(2 * R + 1, 2 * R + 1, (ctx) => {
    for (let y = 0; y <= 2 * R; y++) {
      for (let x = 0; x <= 2 * R; x++) {
        const d = Math.hypot(x - R, y - R);
        if (d >= R) continue;
        const v = (1 - d / R) ** 1.4 * max;
        if (bayer(x, y) < v) {
          fillStyle(ctx, v > max * 0.45 ? hi : lo);
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  });
}

/**
 * Vinheta dithered nas bordas de uma área w x h (px nativos). Pinta só `ch`, em Bayer.
 * Nas cenas ela fica FORA da camada `front` (que repete em tiles no mundo): no jogo é desenhada uma
 * única vez em espaço de tela; na galeria/`paint()` entra por último sobre a cena de 320x180.
 * @type {(w: number, h: number, ch: Color, left: number, top: number, right: number, strength?: number) => LayerCache}
 */
export function vignetteLayer(w, h, ch, left, top, right, strength = 0.6) {
  return createLayerCache(w, h, (ctx) => {
    fillStyle(ctx, ch);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let v = 0;
        if (x < left) v = Math.max(v, 1 - x / left);
        if (x >= w - right) v = Math.max(v, 1 - (w - 1 - x) / right);
        if (y < top) v = Math.max(v, 1 - y / top);
        if (v > 0 && bayer(x, y) < v * strength) ctx.fillRect(x, y, 1, 1);
      }
    }
  });
}

/**
 * Vinheta única do jogo, em espaço de tela (viewW x SCENE_H), no mesmo estilo/paleta das cenas.
 * @type {(w: number, h?: number) => LayerCache}
 */
export function screenVignette(w, h = SCENE_H) {
  return vignetteLayer(w, h, 'k', 26, 10, 26, 0.5);
}

/**
 * Monta o objeto de cena (API pública usada pelo jogo e pela galeria).
 * `layers` são as quatro camadas pintadas de trás para frente, cada uma `(ctx, t) => void`:
 * far (céu/horizonte), mid (arquitetura distante), near (chão e adereços) e front (primeiro plano).
 * O motor pode desenhá-las separadamente (parallax); `paintBackground` = far+mid+near.
 * `vignette` (ctx,t) é a vinheta de 320x180, separada de `front`; `paintForeground` = front + vinheta.
 * `meta.anchor`: x local da zona em que o parallax fica alinhado ao mundo.
 * @template {object} M
 * @param {{ id: string, name: string, seed: number, meta?: M, layers: Record<LayerName, PaintLayer>, vignette: PaintLayer, foreground?: PaintLayer }} parts
 * @returns {Scene & M}
 */
export function defineScene({ id, name, seed, meta = /** @type {M} */ ({}), layers, vignette, foreground }) {
  const { far, mid, near, front } = layers;
  // primeiro plano completo (front + vinheta): usado pela galeria/paint(); o jogo usa `front` + vinheta de tela
  const fullFront =
    foreground ??
    /** @type {PaintLayer} */
    ((ctx, t) => {
      front(ctx, t);
      vignette(ctx, t);
    });
  /** @type {PaintLayer} */
  const background = (ctx, t) => {
    far(ctx, t);
    mid(ctx, t);
    near(ctx, t);
  };
  const scene = {
    id,
    name,
    seed,
    width: SCENE_W,
    height: SCENE_H,
    ...meta,
    layers: { far, mid, near, front },
    vignette,
    paintBackground: background,
    paintForeground: fullFront,
    /**
     * Pinta cena completa. (width,height) diferentes do nativo escalam; use inteiros.
     * @type {Scene['paint']}
     */
    paint(ctx, width = SCENE_W, height = SCENE_H, time = 0) {
      ctx.save();
      if (width !== SCENE_W || height !== SCENE_H) ctx.scale(width / SCENE_W, height / SCENE_H);
      background(ctx, time);
      fullFront(ctx, time);
      ctx.restore();
    },
  };
  return scene;
}

export { Grid };
