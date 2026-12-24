import { PALETTE } from '../../art/palette.ts';
import { glowLayer } from '../../art/scenes/common.ts';
import { relics } from '../../art/sprites/index.ts';
import { relicContent } from '../../ui/panel/panelContent.js';
import { blit } from '../rendering/drawing.ts';
import { PEDESTAL_TOP, PedestalObject } from './PedestalObject.ts';
import type { Color, Ctx2D, LayerCache, PanelBuilder, RelicId, Stack } from '../../types.ts';

export type RelicPayload = { stack: Stack };

const RELIC_H = 32;
const RELIC_GAP = 2; // folga entre o pedestal e a relíquia
const TOP_LIGHT_W = 24; // largura da luz sobre o tampo do pedestal
const GLOW_R = 25;
const GLOW_REST = 1;
const GLOW_NEAR = 1.6;
/** Luz de cada relíquia, na cor dela: [perto do centro, borda]. */
const GLOW_COLORS: Record<RelicId, [hi: Color, lo: Color]> = {
  node: ['e', 'm'],
  typescript: ['i', 'b'],
  react: ['c', 'b'],
  csharp: ['q', 'p'],
  dotnet: ['q', 'p'],
  aws: ['o', 'r'],
};
const glowColors = (relic: RelicId): [hi: Color, lo: Color] => GLOW_COLORS[relic] ?? ['u', 'b'];
const glows: Map<string, LayerCache> = new Map();

/** Halo da relíquia (gerado uma vez): fraco em repouso, forte quando o cavaleiro está perto. */
function glowOf(relic: RelicId, near: boolean): LayerCache {
  const key = `${relic}:${near}`;
  if (!glows.has(key))
    glows.set(key, glowLayer(GLOW_R, ...glowColors(relic), near ? GLOW_NEAR : GLOW_REST));
  return glows.get(key) as LayerCache;
}

/** Relíquia de uma stack: flutua sobre o pedestal, com a luz da cor dela. */
export class Relic extends PedestalObject<RelicPayload> {
  static kind = 'relic';
  static radius = 22;
  static panel: PanelBuilder<RelicPayload> = ({ stack }, { stackRepos }) =>
    relicContent(stack, stackRepos?.(stack.id));

  get sprite() {
    return relics[this.payload.stack.relic];
  }

  get top() {
    return PEDESTAL_TOP - RELIC_H - RELIC_GAP;
  }

  paintOnPedestal(ctx: Ctx2D, near: boolean, t: number): void {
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
