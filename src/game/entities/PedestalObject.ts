import { pedestalSprite } from '../../art/sprites/index.ts';
import { blit } from '../rendering/drawing.ts';
import { FLOOR, Interactable } from './Interactable.ts';
import type { Ctx2D, Sprite } from '../../types.ts';

const PEDESTAL_OFFSET_X = 18; // x do pedestal em relação ao centro do objeto

/** Topo (y) do pedestal, onde o objeto assenta. */
export const PEDESTAL_TOP = FLOOR - pedestalSprite.height;

/** Objeto sobre um pedestal: a caixa é a do pedestal e o topo, o do sprite assentado nele. */
export class PedestalObject<P = unknown> extends Interactable<P> {
  get width() {
    return pedestalSprite.width;
  }

  get top() {
    return PEDESTAL_TOP - (this.sprite as Sprite).height;
  }

  paint(ctx: Ctx2D, near: boolean, t: number): void {
    blit(ctx, pedestalSprite, 0, this.x - PEDESTAL_OFFSET_X, PEDESTAL_TOP);
    this.paintOnPedestal(ctx, near, t);
  }

  /** Desenha o que repousa no pedestal. */
  paintOnPedestal(ctx: Ctx2D, near: boolean, t: number): void;
  paintOnPedestal() {}
}
