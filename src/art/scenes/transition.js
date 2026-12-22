import { Grid } from '../builder.js';
import { createLayerCache, mulberry32 } from '../render.js';
import { SCENE_H as H, stoneShade, ditherRect } from './common.js';

/**
 * Passagem Catacumbas -> Torre: um arco de saída quebrado (a abóbada termina em ruína) e, depois dele,
 * pedras e capim do descampado. É uma peça de mundo opcional, desenhada pelo jogo sobre a fronteira
 * entre as duas zonas; as cenas isoladas (e o preview de pixel art) não a usam.
 *
 * Coordenadas locais: a fronteira entre as zonas fica em `x = TRANSITION_SEAM_X`.
 */
export const TRANSITION_W = 160;
export const TRANSITION_SEAM_X = 80;
const GROUND = 168; // última linha de chão (GROUND_Y do mundo)

function buildArch(seed) {
  const rng = mulberry32(seed);
  const g = new Grid(TRANSITION_W, H);
  const mask = new Grid(TRANSITION_W, H);

  // nervura da abóbada que desce até o batente; termina quebrada, em dentes, à esquerda
  const cx = -22;
  const cy = 92;
  const rOut = 70;
  const rIn = 62;
  for (let x = 4; x <= 52; x++) {
    const dx = x + 0.5 - cx;
    if (dx > rOut) continue;
    const top = Math.ceil(cy - Math.sqrt(rOut * rOut - dx * dx));
    const bottom = dx <= rIn ? Math.floor(cy - Math.sqrt(rIn * rIn - dx * dx)) : cy;
    if (x < 14 && (x * 7) % 5 < 2) continue; // quebra irregular
    for (let y = top; y <= bottom; y++) mask.set(x, y, '#');
  }
  // batente (ombreira) com capitel e plinto
  mask.rect(36, 86, 16, GROUND + 1 - 86, '#');
  mask.rect(33, 82, 22, 5, '#');
  mask.rect(33, GROUND - 6, 22, 7, '#');
  // topo do batente rachado
  mask.rect(48, 80, 6, 2, '#');
  stoneShade(g, mask, { base: 'h', light: 'g', dark: 'a' }, rng, true);

  // sombra do vão escuro sob o arco (lado das catacumbas)
  const dark = new Grid(TRANSITION_W, H);
  ditherRect(dark, 0, 92, 36, GROUND - 92, 'k', 0.35);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < TRANSITION_W; x++)
      if (dark.get(x, y) === 'k' && g.get(x, y) === '.') g.set(x, y, 'k');

  // contorno e musgo
  const out = g.outline('k');
  for (let i = 0; i < 26; i++) {
    const x = 34 + Math.floor(rng() * 20);
    const y = 84 + Math.floor(rng() * 80);
    if (out.get(x, y) !== '.' && out.get(x, y) !== 'k') out.set(x, y, rng() < 0.5 ? 'm' : 'e');
  }
  for (let x = 33; x < 55; x++) if (rng() < 0.6) out.set(x, 81, rng() < 0.5 ? 'm' : 'e');
  // hera pendurada no batente
  for (const x of [38, 41, 47]) {
    const len = 8 + Math.floor(rng() * 14);
    for (let y = 86; y < 86 + len; y++) out.set(x, y, y % 3 === 0 ? 'e' : 'm');
  }
  return out;
}

function buildGround(seed) {
  const base = new Grid(TRANSITION_W, H);
  const rng = mulberry32(seed + 1);
  const mask = new Grid(TRANSITION_W, H);
  const rocks = [
    [60, GROUND - 3, 6, 4],
    [71, GROUND - 1, 3, 2],
    [84, GROUND - 4, 8, 5],
    [96, GROUND - 1, 4, 2],
    [128, GROUND - 4, 7, 5],
    [140, GROUND - 1, 3, 2],
    [153, GROUND - 2, 4, 3],
  ];
  for (const [x, y, rx, ry] of rocks) mask.ellipse(x, y, rx, ry, '#');
  stoneShade(base, mask, { base: 'a', light: 'h', dark: 'd' }, rng, false);
  // musgo no topo das pedras
  for (let y = 0; y < H - 1; y++)
    for (let x = 0; x < TRANSITION_W; x++)
      if (mask.get(x, y) === '#' && mask.get(x, y - 1) !== '#' && rng() < 0.55)
        base.set(x, y, rng() < 0.5 ? 'm' : 'e');

  // capim: ralo perto do arco, mais denso rumo ao descampado
  for (let x = 58; x < TRANSITION_W; x++) {
    const density = 0.12 + ((x - 58) / (TRANSITION_W - 58)) * 0.3;
    if (rng() > density) continue;
    const h = 2 + Math.floor(rng() * 4);
    const lean = rng() < 0.5 ? -1 : 1;
    for (let k = 0; k < h; k++) {
      const gx = x + (k > 2 ? lean : 0);
      if (mask.get(gx, GROUND - k) === '#') continue;
      base.set(gx, GROUND - k, k === h - 1 ? 'e' : rng() < 0.5 ? 'm' : 'e');
    }
  }
  // pedrinhas soltas entre o capim
  for (let i = 0; i < 9; i++) {
    const x = 60 + Math.floor(rng() * 96);
    base.set(x, GROUND, 'h');
    base.set(x + 1, GROUND, 'a');
  }
  return base;
}

/**
 * Peça de transição entre as catacumbas e a torre, em duas camadas:
 * - `paintArch(ctx, seamX)`: o arco quebrado (atrás do cavaleiro e sob a névoa da emenda);
 * - `paintGround(ctx, seamX)`: pedras e capim (por cima da névoa, que cobre o centro da emenda).
 * `seamX` = posição da fronteira entre as zonas na tela (px nativos, câmera já aplicada).
 */
export function createExitTransition(seed = 4404) {
  const arch = createLayerCache(TRANSITION_W, H, (ctx) => buildArch(seed).paint(ctx));
  const ground = createLayerCache(TRANSITION_W, H, (ctx) => buildGround(seed).paint(ctx));
  return {
    width: TRANSITION_W,
    seamX: TRANSITION_SEAM_X,
    paintArch(ctx, seamX) {
      arch.blit(ctx, seamX - TRANSITION_SEAM_X, 0);
    },
    paintGround(ctx, seamX) {
      ground.blit(ctx, seamX - TRANSITION_SEAM_X, 0);
    },
  };
}
