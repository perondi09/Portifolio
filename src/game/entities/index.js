import {
  bannerSprite,
  crow,
  grimoire,
  gravestoneSprite,
  heroTomb,
  pedestalSprite,
  relics,
  runeGate,
  scrollSprite,
  soulWisp,
} from '../../art/sprites/index.js';
import { PALETTE } from '../../art/palette.js';
import { glowLayer } from '../../art/scenes/common.js';
import { animFrame } from '../../art/render.js';
import { maxLabelChars } from '../../engine/labels.js';
import {
  aboutContent,
  contactContent,
  moreContent,
  relicContent,
  repoContent,
} from '../../ui/panels.js';
import { blit, forkRune } from '../drawing.js';
import { FLOOR, Interactable } from './Interactable.js';

export { FLOOR, Interactable };

const PEDESTAL_H = pedestalSprite.height;
const PEDESTAL_OFFSET_X = 18; // x do pedestal em relação ao centro do objeto
const RELIC_H = 32;
const RELIC_GAP = 2; // folga entre o pedestal e a relíquia
const CONTACT_RADIUS = 22;
const GLOW_R = 25;
/** Luz de cada relíquia, na cor dela: [perto do centro, borda]. */
const RELIC_GLOW = {
  node: ['e', 'm'],
  typescript: ['i', 'b'],
  react: ['c', 'b'],
  csharp: ['q', 'p'],
  dotnet: ['q', 'p'],
  aws: ['o', 'r'],
};
const relicGlows = new Map();

/** Halo da relíquia (gerado uma vez): fraco em repouso, forte quando o cavaleiro está perto. */
function relicGlow(relic, near) {
  const key = `${relic}:${near}`;
  if (!relicGlows.has(key)) {
    const [hi, lo] = RELIC_GLOW[relic] ?? ['u', 'b'];
    relicGlows.set(key, glowLayer(GLOW_R, hi, lo, near ? 1.6 : 1));
  }
  return relicGlows.get(key);
}
const contactPanel = ({ contact }) => contactContent(contact);

export class Gravestone extends Interactable {
  static kind = 'gravestone';
  static sprite = gravestoneSprite;
  static panel = (payload, { profile }) => aboutContent(profile);
}

/** Objeto sobre um pedestal: a caixa é a do pedestal e o topo, o do sprite assentado nele. */
class PedestalObject extends Interactable {
  get width() {
    return pedestalSprite.width;
  }

  get top() {
    return FLOOR - PEDESTAL_H - this.sprite.height;
  }

  paint(ctx, near, t) {
    blit(ctx, pedestalSprite, 0, this.x - PEDESTAL_OFFSET_X, FLOOR - PEDESTAL_H);
    this.paintOnPedestal(ctx, near, t);
  }

  /** Desenha o que repousa no pedestal. */
  paintOnPedestal() {}
}

export class Relic extends PedestalObject {
  static kind = 'relic';
  static radius = 22;
  static panel = ({ stack }) => relicContent(stack);

  get sprite() {
    return relics[this.payload.stack.relic];
  }

  get top() {
    return FLOOR - PEDESTAL_H - RELIC_H - RELIC_GAP;
  }

  paintOnPedestal(ctx, near, t) {
    const bob = Math.round(Math.sin(t * 2.5 + this.x));
    const { relic } = this.payload.stack;
    relicGlow(relic, near).blit(ctx, this.x - GLOW_R, this.top + RELIC_H / 2 - GLOW_R);
    // a luz escorre pelo tampo do pedestal
    ctx.fillStyle = PALETTE[(RELIC_GLOW[relic] ?? ['u'])[0]];
    ctx.fillRect(this.x - 12, FLOOR - PEDESTAL_H + 1, 24, 1);
    const frame = near ? Math.floor(t * 4) % 2 : 0;
    blit(ctx, this.sprite, frame, this.x - 16, this.top + bob);
  }
}

export class Tomb extends Interactable {
  static kind = 'tomb';
  static sprite = heroTomb;
  static radius = 24;
  static panel = ({ repo }) => repoContent(repo);

  /** O túmulo inteiro é alto demais para a laje: vai só a lápide. */
  get emblem() {
    return gravestoneSprite;
  }

  /** Túmulos vizinhos dividem o espaço entre eles: o rótulo nunca invade o vizinho. */
  labelLimit(small, scale, gateStep) {
    return maxLabelChars(gateStep || 64, small, scale);
  }

  /** Velas acesas e um fogo-fátuo quando o projeto tem demo publicada; senão, velas apagadas. */
  paint(ctx, near, t) {
    const { x, top } = this;
    const { homepage, fork } = this.payload.repo ?? {};
    const lit = Boolean(homepage);
    const frame = lit ? 1 + (Math.floor(t * 5 + x) % 2) : 0;
    blit(ctx, heroTomb, frame, x - heroTomb.width / 2, top);
    if (lit) {
      const bob = Math.round(Math.sin(t * 1.6 + x) * 2);
      blit(ctx, soulWisp, Math.floor(t * 3 + x) % 2, x + 8, top - 14 + bob);
    }
    if (fork) forkRune(ctx, x - 9, top + 14);
  }
}

export class Grimoire extends Interactable {
  static kind = 'grimoire';
  static sprite = grimoire;
  static panel = (payload, { moreInfo }) => moreContent(moreInfo());

  paint(ctx, near, t) {
    blit(ctx, grimoire, Math.floor(t * 1.5) % 2, this.x - grimoire.width / 2, this.top);
  }
}

export class RuneGate extends Interactable {
  static kind = 'gate';
  static sprite = runeGate;
  static radius = CONTACT_RADIUS;
  static sparkles = false;
  static panel = contactPanel;

  paint(ctx, near) {
    blit(ctx, runeGate, near ? 1 : 0, this.x - runeGate.width / 2, this.top);
  }
}

export class Banner extends Interactable {
  static kind = 'banner';
  static sprite = bannerSprite;
  static radius = CONTACT_RADIUS;
  static panel = contactPanel;

  paint(ctx, near, t) {
    const frame = animFrame(bannerSprite, 'wave', t);
    blit(ctx, bannerSprite, frame, this.x - bannerSprite.width / 2, this.top);
  }
}

export class Scroll extends PedestalObject {
  static kind = 'scroll';
  static sprite = scrollSprite;
  static radius = CONTACT_RADIUS;
  static panel = contactPanel;

  paintOnPedestal(ctx, near, t) {
    const frame = near ? animFrame(scrollSprite, 'glow', t) : 0;
    blit(ctx, scrollSprite, frame, this.x - scrollSprite.width / 2, this.top);
  }
}

export class Crow extends PedestalObject {
  static kind = 'crow';
  static sprite = crow;
  static radius = CONTACT_RADIUS;
  static panel = contactPanel;

  paintOnPedestal(ctx, near, t) {
    blit(ctx, crow, animFrame(crow, 'idle', t), this.x - crow.width / 2, this.top);
  }
}

/** Contato de `kind` desconhecido: continua acionável, sem sprite. */
class PlainContact extends Interactable {
  static radius = CONTACT_RADIUS;
  static panel = contactPanel;
}

/** Classe de cada `kind` de contato do perfil (`profile.contacts[i].kind`). */
export const CONTACT_CLASSES = { scroll: Scroll, banner: Banner, crow: Crow, gate: RuneGate };
export const contactClass = (kind) => CONTACT_CLASSES[kind] ?? PlainContact;
