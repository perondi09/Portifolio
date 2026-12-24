import { animFrame } from '../../art/render.ts';
import { bannerSprite, crow, runeGate, scrollSprite } from '../../art/sprites/index.ts';
import { contactContent } from '../../ui/panel/panelContent.js';
import { blit } from '../rendering/drawing.js';
import { Interactable } from './Interactable.js';
import { PedestalObject } from './PedestalObject.js';

/** @import { Contact, Ctx2D, PanelBuilder } from '../../types.ts' */

/**
 * O que todo contato tem em comum, seja no chão (`Interactable`) ou num pedestal (`PedestalObject`).
 * @template {new (...args: any[]) => Interactable} B
 * @param {B} Base
 */
const contactOf = (Base) =>
  class extends Base {
    static radius = 22;
    /** @type {PanelBuilder<{ contact: Contact }>} */
    static panel = ({ contact }) => contactContent(contact);
  };

export class RuneGate extends contactOf(Interactable) {
  static kind = 'gate';
  static sprite = runeGate;
  static sparkles = false;

  /** @type {(ctx: Ctx2D, near: boolean) => void} */
  paint(ctx, near) {
    blit(ctx, runeGate, near ? 1 : 0, this.x - runeGate.width / 2, this.top);
  }
}

class Banner extends contactOf(Interactable) {
  static kind = 'banner';
  static sprite = bannerSprite;

  /** @type {(ctx: Ctx2D, near: boolean, t: number) => void} */
  paint(ctx, near, t) {
    const frame = animFrame(bannerSprite, 'wave', t);
    blit(ctx, bannerSprite, frame, this.x - bannerSprite.width / 2, this.top);
  }
}

class Scroll extends contactOf(PedestalObject) {
  static kind = 'scroll';
  static sprite = scrollSprite;

  /** @type {(ctx: Ctx2D, near: boolean, t: number) => void} */
  paintOnPedestal(ctx, near, t) {
    const frame = near ? animFrame(scrollSprite, 'glow', t) : 0;
    blit(ctx, scrollSprite, frame, this.x - scrollSprite.width / 2, this.top);
  }
}

class Crow extends contactOf(PedestalObject) {
  static kind = 'crow';
  static sprite = crow;

  /** @type {(ctx: Ctx2D, near: boolean, t: number) => void} */
  paintOnPedestal(ctx, near, t) {
    blit(ctx, crow, animFrame(crow, 'idle', t), this.x - crow.width / 2, this.top);
  }
}

/** Contato de `kind` desconhecido: continua acionável, sem sprite. */
class PlainContact extends contactOf(Interactable) {}

/** @type {Record<string, typeof Interactable>} */
const CONTACT_CLASSES = { scroll: Scroll, banner: Banner, crow: Crow, gate: RuneGate };

/**
 * Classe de um `kind` de contato do perfil (`profile.contacts[i].kind`).
 * @type {(kind: string) => typeof Interactable}
 */
export const contactClass = (kind) => CONTACT_CLASSES[kind] ?? PlainContact;
