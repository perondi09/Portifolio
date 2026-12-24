import { animFrame } from '../../art/render.ts';
import { bannerSprite, crow, runeGate, scrollSprite } from '../../art/sprites/index.ts';
import { contactContent } from '../../ui/panel/panelContent.ts';
import { blit } from '../rendering/drawing.ts';
import { Interactable } from './Interactable.ts';
import { PedestalObject } from './PedestalObject.ts';
import type { Contact, Ctx2D, PanelBuilder } from '../../types.ts';

/** O que todo contato tem em comum, seja no chão (`Interactable`) ou num pedestal (`PedestalObject`). */
// o TypeScript só aceita um mixin se o construtor receber `any[]`
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const contactOf = <B extends new (...args: any[]) => Interactable>(Base: B) =>
  class extends Base {
    static radius = 22;
    static panel: PanelBuilder<{ contact: Contact }> = ({ contact }) => contactContent(contact);
  };

export class RuneGate extends contactOf(Interactable) {
  static kind = 'gate';
  static sprite = runeGate;
  static sparkles = false;

  paint(ctx: Ctx2D, near: boolean): void {
    blit(ctx, runeGate, near ? 1 : 0, this.x - runeGate.width / 2, this.top);
  }
}

class Banner extends contactOf(Interactable) {
  static kind = 'banner';
  static sprite = bannerSprite;

  paint(ctx: Ctx2D, near: boolean, t: number): void {
    const frame = animFrame(bannerSprite, 'wave', t);
    blit(ctx, bannerSprite, frame, this.x - bannerSprite.width / 2, this.top);
  }
}

class Scroll extends contactOf(PedestalObject) {
  static kind = 'scroll';
  static sprite = scrollSprite;

  paintOnPedestal(ctx: Ctx2D, near: boolean, t: number): void {
    const frame = near ? animFrame(scrollSprite, 'glow', t) : 0;
    blit(ctx, scrollSprite, frame, this.x - scrollSprite.width / 2, this.top);
  }
}

class Crow extends contactOf(PedestalObject) {
  static kind = 'crow';
  static sprite = crow;

  paintOnPedestal(ctx: Ctx2D, near: boolean, t: number): void {
    blit(ctx, crow, animFrame(crow, 'idle', t), this.x - crow.width / 2, this.top);
  }
}

/** Contato de `kind` desconhecido: continua acionável, sem sprite. */
class PlainContact extends contactOf(Interactable) {}

/** Os membros estáticos de `Interactable` e um construtor sem o payload genérico. */
export type ContactClass = Pick<typeof Interactable, keyof typeof Interactable> &
  (new (...args: ConstructorParameters<typeof Interactable>) => Interactable);

const CONTACT_CLASSES: Record<string, ContactClass> = {
  scroll: Scroll,
  banner: Banner,
  crow: Crow,
  gate: RuneGate,
};

/** Classe de um `kind` de contato do perfil (`profile.contacts[i].kind`). */
export const contactClass = (kind: string): ContactClass => CONTACT_CLASSES[kind] ?? PlainContact;
