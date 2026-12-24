import { pedestalSprite } from '../../art/sprites/index.js';
import { blit } from '../rendering/drawing.js';
import { FLOOR, Interactable } from './Interactable.js';

/** @import { Ctx2D, Sprite } from '../../types.ts' */

const PEDESTAL_OFFSET_X = 18; // x do pedestal em relação ao centro do objeto

/** Topo (y) do pedestal, onde o objeto assenta. */
export const PEDESTAL_TOP = FLOOR - pedestalSprite.height;

/**
 * Objeto sobre um pedestal: a caixa é a do pedestal e o topo, o do sprite assentado nele.
 * @template [P=unknown]
 * @extends {Interactable<P>}
 */
export class PedestalObject extends Interactable {
  get width() {
    return pedestalSprite.width;
  }

  get top() {
    return PEDESTAL_TOP - /** @type {Sprite} */ (this.sprite).height;
  }

  /** @type {(ctx: Ctx2D, near: boolean, t: number) => void} */
  paint(ctx, near, t) {
    blit(ctx, pedestalSprite, 0, this.x - PEDESTAL_OFFSET_X, PEDESTAL_TOP);
    this.paintOnPedestal(ctx, near, t);
  }

  /**
   * Desenha o que repousa no pedestal.
   * @type {(ctx: Ctx2D, near: boolean, t: number) => void}
   */
  paintOnPedestal() {}
}
