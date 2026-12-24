import { PALETTE } from '../../art/palette.js';
import { animFrame } from '../../art/render.js';
import { crow, crowTakeoff } from '../../art/sprites/index.js';
import { blit } from './drawing.js';
import { RIPPLE_LIFE } from '../world/WorldReactions.js';

/** @import { Ctx2D } from '../../types.js' */
/** @import { Puddle, Ripple, Tuft, WorldReactions } from '../world/WorldReactions.js' */

/** @typedef {(x: number, half: number) => boolean} IsVisible */
/** @typedef {Ripple & { puddle: Puddle }} ActiveRipple uma onda acesa tem sempre a sua poça */

const TAKE_OFF = 0.12; // s com a asa aberta no poleiro, antes de voar e ao pousar
const WING_POSE = 2; // quadro do corvo pousado com a asa erguida

/** Lâminas de cada tufo: `[dx, altura, inclinação natural]`. */
const TUFT_SHAPES = [
  [
    [-3, 4, -1],
    [-1, 7, 0],
    [1, 5, 1],
    [2, 8, 1],
  ],
  [
    [-2, 6, -1],
    [0, 8, 0],
    [1, 5, 0],
    [3, 4, 1],
  ],
  [
    [-3, 5, -1],
    [-1, 5, 0],
    [0, 7, 1],
    [2, 5, 1],
  ],
];
const BEND_REACH = 6; // px que a ponta anda com o tufo todo dobrado
const BEND_DROP = 0.35; // parte da altura que a lâmina perde deitada

const RIPPLE_R = 12; // px que a crista anda até sumir
const SMALL_RIPPLE_R = 6;
/** Linhas da onda na poça, vista quase de lado: `[dy, quanto a crista se abre, largura]`. */
const CRESTS = [
  [-2, 0.7, 3],
  [-1, 1, 2],
  [1, 0.8, 3],
];
/** Gotas que saltam do pé: `[velocidade para o lado, para cima]` em px/s. */
const DROPS = [
  [-22, 26],
  [-9, 38],
  [12, 34],
  [24, 24],
];
const GRAVITY = 150; // px/s²

/**
 * Corvos de enfeite, pousados ou em voo.
 * @param {Ctx2D} ctx
 * @param {WorldReactions['crows']} crows
 * @param {number} t
 * @param {IsVisible} isVisible
 */
export function paintCrows(ctx, crows, t, isVisible) {
  for (const c of crows) {
    if (c.gone || !isVisible(c.x, crow.width / 2)) continue;
    const flip = c.facing < 0;
    if (c.flight > TAKE_OFF) {
      const frame = animFrame(crowTakeoff, 'fly', c.flight);
      blit(
        ctx,
        crowTakeoff,
        frame,
        c.x - crowTakeoff.width / 2,
        c.y - crowTakeoff.height + 2,
        flip,
      );
      continue;
    }
    const frame = c.flying ? WING_POSE : animFrame(crow, 'idle', t + c.home.x);
    blit(ctx, crow, frame, c.home.x - crow.width / 2, c.home.y - crow.height + 1, flip);
  }
}

/**
 * Tufos de capim, cada lâmina curvada a partir da raiz.
 * @param {Ctx2D} ctx
 * @param {Tuft[]} tufts
 * @param {IsVisible} isVisible
 */
export function paintTufts(ctx, tufts, isVisible) {
  for (const tuft of tufts) {
    if (!isVisible(tuft.x, 10)) continue;
    for (const [dx, height, lean] of TUFT_SHAPES[tuft.shape % TUFT_SHAPES.length]) {
      const rows = Math.round(height * (1 - Math.abs(tuft.bend) * BEND_DROP));
      const tip = lean + tuft.bend * BEND_REACH * (height / 8);
      let from = tuft.x + dx;
      for (let r = 0; r < rows; r++) {
        const to = Math.round(tuft.x + dx + tip * (r / Math.max(1, rows - 1)) ** 1.6);
        const left = Math.min(from, to);
        ctx.fillStyle = r >= rows - 2 ? PALETTE.m : PALETTE.e;
        // a lâmina dobrada preenche o degrau entre uma linha e outra, sem se partir em pontos
        ctx.fillRect(left, tuft.y - r, Math.max(1, Math.abs(to - from)), 1);
        from = to;
      }
    }
  }
}

/**
 * Cristas que se afastam do pé para os dois lados, cortadas na borda da poça.
 * @type {(ctx: Ctx2D, ripple: ActiveRipple, radius: number, color: string) => void}
 */
function paintCrests(ctx, { x, puddle }, radius, color) {
  ctx.fillStyle = color;
  for (const [dy, spread, width] of CRESTS) {
    const edge = puddle.half * Math.sqrt(1 - (dy / 3) ** 2);
    for (const side of [-1, 1])
      for (let i = 0; i < width; i++) {
        const px = Math.round(x + side * (radius * spread + i));
        if (Math.abs(px - puddle.x) < edge) ctx.fillRect(px, puddle.y + dy, 1, 1);
      }
  }
}

/** @type {(ctx: Ctx2D, ripple: ActiveRipple) => void} */
function paintDrops(ctx, { x, age, puddle }) {
  ctx.fillStyle = PALETTE.l;
  for (const [vx, vy] of DROPS) {
    const up = vy * age - (GRAVITY / 2) * age * age;
    if (up > 0) ctx.fillRect(Math.round(x + vx * age), Math.round(puddle.y - 3 - up), 1, 1);
  }
}

/**
 * Passos nas poças: uma onda curta no movimento reduzido; duas, com gotas, no completo.
 * @param {Ctx2D} ctx
 * @param {Ripple[]} ripples
 * @param {IsVisible} isVisible
 */
export function paintRipples(ctx, ripples, isVisible) {
  for (const ripple of ripples) {
    if (!ripple.active || !isVisible(ripple.x, RIPPLE_R)) continue;
    const k = ripple.age / RIPPLE_LIFE;
    const radius = 2 + (ripple.small ? SMALL_RIPPLE_R : RIPPLE_R) * k;
    paintCrests(ctx, /** @type {ActiveRipple} */ (ripple), radius, k < 0.6 ? PALETTE.l : PALETTE.b);
    if (ripple.small) continue;
    if (k > 0.3) paintCrests(ctx, /** @type {ActiveRipple} */ (ripple), radius * 0.45, PALETTE.b);
    paintDrops(ctx, /** @type {ActiveRipple} */ (ripple));
  }
}
