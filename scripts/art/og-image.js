import { litSprite } from '../../src/art/light.js';
import { PALETTE } from '../../src/art/palette.js';
import { paintRows } from '../../src/art/render.js';
import { glowLayer } from '../../src/art/scenes/common.js';
import { SCENE_W, SCENE_H, RUINAS_FIRE, createRuinasScene } from '../../src/art/scenes/index.js';
import { knight } from '../../src/art/sprites/knight.js';
import { pedestalSprite } from '../../src/art/sprites/props.js';
import { relics } from '../../src/art/sprites/relics.js';
import { groundShadow } from '../../src/game/rendering/drawing.js';
import { drawText } from './bitmap-font.js';
import { createCtx } from './canvas-shim.js';
import { encodePNG, upscale } from './png.js';

/** @import { Color, LayerName, PixelCtx, RelicId } from '../../src/types.ts' */
/** @import { ShimCtx } from './canvas-shim.js' */

/**
 * Imagem de compartilhamento (og-image), 1200x630. Composta em pixels nativos e ampliada 4x: toda a arte e o texto caem na mesma grade.
 */
const OG_W = 1200;
const OG_H = 630;
const OG_SCALE = 4;
const OG_VIEW_W = OG_W / OG_SCALE;
const OG_VIEW_H = Math.ceil(OG_H / OG_SCALE); // 157,5: a última linha entra pela metade
const OG_LIFT = 22; // quanto a cena sobe para o chão ficar perto da base
const OG_FLOOR = 169 - OG_LIFT;
/**
 * Deslocamento de cada camada, como no parallax do jogo: abre espaço para o nome à esquerda.
 * @type {[layer: LayerName, dx: number, dy: number][]}
 */
const OG_LAYERS = [
  ['far', 20, -10],
  ['mid', -10, -OG_LIFT],
  ['near', -44, -OG_LIFT],
];
const OG_FIRE_X = RUINAS_FIRE.x - 44;
/** @type {[relic: RelicId, x: number, hi: Color, lo: Color][]} */
const OG_RELICS = [
  ['react', 184, 'c', 'b'],
  ['node', 226, 'e', 'm'],
  ['aws', 268, 'o', 'r'],
];

/**
 * Copia os pixels opacos de uma camada, espelhada ou não, para (dx, dy).
 * @param {ShimCtx} ctx
 * @param {Uint8Array} data
 * @param {number} dx
 * @param {number} dy
 * @param {boolean} mirror
 */
function stamp(ctx, data, dx, dy, mirror) {
  for (let y = 0; y < OG_VIEW_H; y++) {
    for (let x = Math.max(0, dx); x < Math.min(OG_VIEW_W, dx + SCENE_W); x++) {
      const sy = y - dy;
      if (sy < 0 || sy >= SCENE_H) continue;
      const sx = mirror ? SCENE_W - 1 - (x - dx) : x - dx;
      const s = (sy * SCENE_W + sx) * 4;
      if (data[s + 3]) ctx.data.set(data.subarray(s, s + 4), (y * OG_VIEW_W + x) * 4);
    }
  }
}

/**
 * Texto com contorno escuro: continua legível sobre os arcos e em miniatura.
 * @param {PixelCtx} ctx
 * @param {string} text
 * @param {number} x
 * @param {number} y
 * @param {number} scale
 * @param {Color} color
 */
function outlinedText(ctx, text, x, y, scale, color) {
  for (let oy = -1; oy <= 2; oy++) {
    for (let ox = -1; ox <= 1; ox++) drawText(ctx, text, x + ox, y + oy, scale, 'k');
  }
  drawText(ctx, text, x, y, scale, color);
}

/**
 * Relíquia acesa sobre o pedestal, como no jogo com o cavaleiro por perto.
 * @param {PixelCtx} ctx
 * @param {typeof OG_RELICS[number]} spec
 */
function paintRelic(ctx, [relic, x, hi, lo]) {
  const top = OG_FLOOR - pedestalSprite.height;
  groundShadow(ctx, x, OG_FLOOR, pedestalSprite.width);
  paintRows(ctx, pedestalSprite.frames[0], x - 18, top, 1, false);
  glowLayer(25, hi, lo, 1.6).blit(ctx, x - 25, top - 18 - 25);
  ctx.fillStyle = PALETTE[hi];
  ctx.fillRect(x - 12, top + 1, 24, 1);
  paintRows(ctx, relics[relic].frames[0], x - 16, top - 34, 1, false);
}

/** Santuário com o cavaleiro, três relíquias e o nome, já em PNG. */
export function ogImage() {
  const scene = createRuinasScene();
  const ctx = createCtx(OG_VIEW_W, OG_VIEW_H);
  for (const [name, dx, dy] of OG_LAYERS) {
    const layer = createCtx(SCENE_W, SCENE_H);
    scene.layers[name](layer, 0);
    // vizinhos espelhados cobrem as sobras laterais, como os tiles do jogo
    stamp(ctx, layer.data, dx - SCENE_W, dy, true);
    stamp(ctx, layer.data, dx + SCENE_W, dy, true);
    stamp(ctx, layer.data, dx, dy, false);
  }

  for (const relic of OG_RELICS) paintRelic(ctx, relic);
  const knightX = OG_FIRE_X - 40;
  groundShadow(ctx, knightX, OG_FLOOR, 24);
  const hero = litSprite(knight, 'fire', 1);
  paintRows(ctx, hero.frames[0], knightX - knight.width / 2, OG_FLOOR - knight.height, 1, false);

  outlinedText(ctx, 'GUILHERME', 15, 14, 3, 'x');
  outlinedText(ctx, 'PERONDI', 15, 41, 3, 'x');
  outlinedText(ctx, 'ENGENHEIRO DE SOFTWARE', 15, 71, 1, 'y');

  const big = upscale(OG_VIEW_W, OG_VIEW_H, ctx.data, OG_SCALE);
  return encodePNG(OG_W, OG_H, big.rgba.subarray(0, OG_W * OG_H * 4));
}
