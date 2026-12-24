import {
  campfire,
  gravestoneSprite,
  grimoire,
  heroTomb,
  soulWisp,
} from '../../art/sprites/index.js';
import { projectDetails } from '../../data/localize.js';
import { maxLabelChars } from '../../engine/labels.js';
import { aboutContent, moreContent, repoContent, restContent } from '../../ui/panel/panelContent.js';
import { blit, forkRune, sparkles } from '../rendering/drawing.js';
import { Interactable } from './Interactable.js';

/** @import { Ctx2D, PanelBuilder, Repo } from '../../types.js' */

/** @typedef {{ repo: Repo }} TombPayload */

/** Lápide com o nome: conta o que é este portfólio. */
export class Gravestone extends Interactable {
  static kind = 'gravestone';
  static sprite = gravestoneSprite;
  /** @type {PanelBuilder<unknown>} */
  static panel = () => aboutContent();
}

/** Fogueira do santuário: o fogo já está pintado na cena; aqui só o alcance, o brilho e o descanso. */
export class Bonfire extends Interactable {
  static kind = 'bonfire';
  static sprite = campfire;
  /** @type {PanelBuilder<unknown>} */
  static panel = (payload, { profile }) => restContent(profile);
  /** @type {'rest'} */
  static verb = 'rest';
  static restsKnight = true;

  /** @type {(ctx: Ctx2D, near: boolean, t: number) => void} */
  draw(ctx, near, t) {
    if (near) sparkles(ctx, this.x, this.top, t);
  }
}

/**
 * Túmulo de um projeto em destaque.
 * @extends {Interactable<TombPayload>}
 */
export class Tomb extends Interactable {
  static kind = 'tomb';
  static sprite = heroTomb;
  static radius = 24;
  /** @type {PanelBuilder<TombPayload>} */
  static panel = ({ repo }, { profile }) => repoContent(repo, projectDetails(profile, repo.name));

  /** O túmulo inteiro é alto demais para a laje: vai só a lápide. */
  get emblem() {
    return gravestoneSprite;
  }

  /**
   * Túmulos vizinhos dividem o espaço entre eles: o rótulo nunca invade o vizinho.
   * @type {(small: number, scale: number, gateStep?: number) => number}
   */
  labelLimit(small, scale, gateStep) {
    return maxLabelChars(gateStep || 64, small, scale);
  }

  /**
   * Velas acesas e um fogo-fátuo quando o projeto tem demo publicada; senão, velas apagadas.
   * @type {(ctx: Ctx2D, near: boolean, t: number) => void}
   */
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

/** Grimório: leva aos projetos que ficaram fora dos túmulos. */
export class Grimoire extends Interactable {
  static kind = 'grimoire';
  static sprite = grimoire;
  /** @type {PanelBuilder<unknown>} */
  static panel = (payload, { moreInfo }) => moreContent(moreInfo());

  /** @type {(ctx: Ctx2D, near: boolean, t: number) => void} */
  paint(ctx, near, t) {
    blit(ctx, grimoire, Math.floor(t * 1.5) % 2, this.x - grimoire.width / 2, this.top);
  }
}
