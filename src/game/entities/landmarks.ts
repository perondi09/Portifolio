import {
  campfire,
  gravestoneSprite,
  grimoire,
  heroTomb,
  soulWisp,
} from '../../art/sprites/index.ts';
import { projectDetails } from '../../data/localize.ts';
import { maxLabelChars } from '../../engine/labels.ts';
import {
  aboutContent,
  moreContent,
  repoContent,
  restContent,
} from '../../ui/panel/panelContent.js';
import { blit, forkRune, sparkles } from '../rendering/drawing.ts';
import { Interactable } from './Interactable.ts';
import type { Ctx2D, PanelBuilder, Repo } from '../../types.ts';

export type TombPayload = { repo: Repo };

/** Lápide com o nome: conta o que é este portfólio. */
export class Gravestone extends Interactable {
  static kind = 'gravestone';
  static sprite = gravestoneSprite;
  static panel: PanelBuilder<unknown> = () => aboutContent();
}

/** Fogueira do santuário: o fogo já está pintado na cena; aqui só o alcance, o brilho e o descanso. */
export class Bonfire extends Interactable {
  static kind = 'bonfire';
  static sprite = campfire;
  static panel: PanelBuilder<unknown> = (payload, { profile }) => restContent(profile);
  static verb = 'rest' as const;
  static restsKnight = true;

  draw(ctx: Ctx2D, near: boolean, t: number): void {
    if (near) sparkles(ctx, this.x, this.top, t);
  }
}

/** Túmulo de um projeto em destaque. */
export class Tomb extends Interactable<TombPayload> {
  static kind = 'tomb';
  static sprite = heroTomb;
  static radius = 24;
  static panel: PanelBuilder<TombPayload> = ({ repo }, { profile }) =>
    repoContent(repo, projectDetails(profile, repo.name));

  /** O túmulo inteiro é alto demais para a laje: vai só a lápide. */
  get emblem() {
    return gravestoneSprite;
  }

  /** Túmulos vizinhos dividem o espaço entre eles: o rótulo nunca invade o vizinho. */
  labelLimit(small: number, scale: number, gateStep?: number): number {
    return maxLabelChars(gateStep || 64, small, scale);
  }

  /** Velas acesas e um fogo-fátuo quando o projeto tem demo publicada; senão, velas apagadas. */
  paint(ctx: Ctx2D, near: boolean, t: number): void {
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
  static panel: PanelBuilder<unknown> = (payload, { moreInfo }) => moreContent(moreInfo());

  paint(ctx: Ctx2D, near: boolean, t: number): void {
    blit(ctx, grimoire, Math.floor(t * 1.5) % 2, this.x - grimoire.width / 2, this.top);
  }
}
