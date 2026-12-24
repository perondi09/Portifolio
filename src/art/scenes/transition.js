import { Grid } from '../builder.js';
import { createLayerCache, mulberry32 } from '../render.js';
import { SCENE_H as H, stoneShade } from './common.js';

/** @import { PixelCtx } from '../../types.js' */

/**
 * Passagem Catacumbas -> Torre: pedras e capim do descampado depois da porta de saída. É uma peça de mundo
 * opcional, desenhada pelo jogo sobre a fronteira entre as duas zonas (a porta em si é o sprite `exitDoor`);
 * as cenas isoladas (e o preview de pixel art) não a usam. Nada é desenhado sobre as portas (±44 da emenda).
 *
 * Coordenadas locais: a fronteira entre as zonas fica em `x = TRANSITION_SEAM_X`.
 */
export const TRANSITION_W = 160;
export const TRANSITION_SEAM_X = 80;
const GROUND = 168; // última linha de chão (GROUND_Y do mundo)

/** @param {number} seed */
function buildGround(seed) {
  const base = new Grid(TRANSITION_W, H);
  const rng = mulberry32(seed + 1);
  const mask = new Grid(TRANSITION_W, H);
  const rocks = [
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

  // capim: ralo perto da porta, mais denso rumo ao descampado
  for (let x = 122; x < TRANSITION_W; x++) {
    const density = 0.25 + ((x - 122) / (TRANSITION_W - 122)) * 0.35;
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
    const x = 122 + Math.floor(rng() * 34);
    base.set(x, GROUND, 'h');
    base.set(x + 1, GROUND, 'a');
  }
  return base;
}

/**
 * Pedras e capim do descampado, por cima do cenário e do cavaleiro.
 * `seamX` = posição da fronteira entre as zonas na tela (px nativos, câmera já aplicada).
 */
export function createExitTransition(seed = 4404) {
  const ground = createLayerCache(TRANSITION_W, H, (ctx) => buildGround(seed).paint(ctx));
  return {
    width: TRANSITION_W,
    seamX: TRANSITION_SEAM_X,
    /** @type {(ctx: PixelCtx, seamX: number) => void} */
    paintGround(ctx, seamX) {
      ground.blit(ctx, seamX - TRANSITION_SEAM_X, 0);
    },
  };
}
