import { PALETTE } from '../../art/palette.js';
import { glowLayer } from '../../art/scenes/common.js';
import { relics } from '../../art/sprites/index.js';
import { relicContent } from '../../ui/panel/panelContent.js';
import { blit } from '../rendering/drawing.js';
import { PEDESTAL_TOP, PedestalObject } from './PedestalObject.js';

/** @import { Color, Ctx2D, LayerCache, PanelBuilder, RelicId, Stack } from '../../types.ts' */

/** @typedef {{ stack: Stack }} RelicPayload */

const RELIC_H = 32;
const RELIC_GAP = 2; // folga entre o pedestal e a relíquia
const TOP_LIGHT_W = 24; // largura da luz sobre o tampo do pedestal
const GLOW_R = 25;
const GLOW_REST = 1;
const GLOW_NEAR = 1.6;
/**
 * Luz de cada relíquia, na cor dela: [perto do centro, borda].
 * @type {Record<RelicId, [hi: Color, lo: Color]>}
 */
const GLOW_COLORS = {
  node: ['e', 'm'],
  typescript: ['i', 'b'],
  react: ['c', 'b'],
  csharp: ['q', 'p'],
  dotnet: ['q', 'p'],
  aws: ['o', 'r'],
};
/** @type {(relic: RelicId) => [hi: Color, lo: Color]} */
const glowColors = (relic) => GLOW_COLORS[relic] ?? ['u', 'b'];
/** @type {Map<string, LayerCache>} */
const glows = new Map();

/**
 * Halo da relíquia (gerado uma vez): fraco em repouso, forte quando o cavaleiro está perto.
 * @param {RelicId} relic
 * @param {boolean} near
 * @returns {LayerCache}
 */
function glowOf(relic, near) {
  const key = `${relic}:${near}`;
  if (!glows.has(key))
    glows.set(key, glowLayer(GLOW_R, ...glowColors(relic), near ? GLOW_NEAR : GLOW_REST));
  return /** @type {LayerCache} */ (glows.get(key));
}

/**
 * Relíquia de uma stack: flutua sobre o pedestal, com a luz da cor dela.
 * @extends {PedestalObject<RelicPayload>}
 */
export class Relic extends PedestalObject {
  static kind = 'relic';
  static radius = 22;
  /** @type {PanelBuilder<RelicPayload>} */
  static panel = ({ stack }, { stackRepos }) => relicContent(stack, stackRepos?.(stack.id));

  get sprite() {
    return relics[this.payload.stack.relic];
  }

  get top() {
    return PEDESTAL_TOP - RELIC_H - RELIC_GAP;
  }

  /** @type {(ctx: Ctx2D, near: boolean, t: number) => void} */
  paintOnPedestal(ctx, near, t) {
    const { relic } = this.payload.stack;
    const bob = Math.round(Math.sin(t * 2.5 + this.x));
    glowOf(relic, near).blit(ctx, this.x - GLOW_R, this.top + RELIC_H / 2 - GLOW_R);
    // a luz escorre pelo tampo do pedestal
    ctx.fillStyle = PALETTE[glowColors(relic)[0]];
    ctx.fillRect(this.x - TOP_LIGHT_W / 2, PEDESTAL_TOP + 1, TOP_LIGHT_W, 1);
    const frame = near ? Math.floor(t * 4) % 2 : 0;
    blit(ctx, this.sprite, frame, this.x - this.sprite.width / 2, this.top + bob);
  }
}
