import { GROUND_Y } from '../../engine/world.ts';
import { truncate } from '../../engine/interactions.ts';
import { t } from '../../i18n/index.ts';
import { blit, groundShadow, sparkles } from '../rendering/drawing.ts';
import type {
  Box,
  Ctx2D,
  PanelBuilder,
  PanelContent,
  PanelEnv,
  Sprite,
  ZoneId,
} from '../../types.ts';

/** Linha logo abaixo dos pés. */
export const FLOOR = GROUND_Y + 1;

/** Largura/altura do objeto sem sprite conhecido. */
const FALLBACK_SIZE = 30;
/** Máximo de caracteres de um rótulo, e sua largura nativa (4 px por caractere). */
const LABEL_MAX = 26;
const LABEL_NATIVE_W = LABEL_MAX * 4;

/**
 * Objeto do mundo com o qual o cavaleiro interage. A classe base cuida de posição, alcance, caixa
 * (topo/largura), brilho de destaque e texto do rótulo; cada subclasse sobrescreve só o que difere:
 * o sprite (`sprite`), como se desenha (`paint`) e o painel que abre (`panelContent`).
 */
export class Interactable<P = unknown> {
  id: string;
  zone: ZoneId;
  x: number;
  radius: number;
  label: string;
  payload: P;

  /** Nome do tipo, para testes e depuração: o que muda entre tipos se sobrescreve, não se compara. */
  static kind = 'interactable';
  /** Sprite principal; define altura e largura padrão. */
  static sprite: Sprite | null = null;
  /** Distância (px) em que o objeto pode ser acionado. */
  static radius = 26;
  /**
   * `(payload, env) => conteúdo do painel`: o que muda de um tipo para outro.
   * Tipada com `never` porque cada tipo recebe um payload diferente; quem define anota o seu.
   */
  static panel: PanelBuilder<never> | null = null;
  /** Se o objeto brilha quando o cavaleiro está perto. */
  static sparkles = true;
  /** O que o aviso convida a fazer ("E: abrir"): final da chave `verb.*` dos textos. */
  static verb: 'open' | 'rest' = 'open';
  /** Se o cavaleiro senta ao lado antes de a caixa abrir. */
  static restsKnight = false;

  constructor({
    id,
    zone,
    x,
    label,
    payload = {} as P,
  }: {
    id: string;
    zone: ZoneId;
    x: number;
    label: string;
    payload?: P;
  }) {
    this.id = id;
    this.zone = zone;
    this.x = x;
    this.radius = (this.constructor as typeof Interactable).radius;
    this.label = label;
    this.payload = payload;
  }

  get kind() {
    return (this.constructor as typeof Interactable).kind;
  }

  get restsKnight() {
    return (this.constructor as typeof Interactable).restsKnight;
  }

  get verb() {
    return t(`verb.${(this.constructor as typeof Interactable).verb}`);
  }

  get sprite(): Sprite | null {
    return (this.constructor as typeof Interactable).sprite;
  }

  /** Sprite que aparece sobre a laje do painel. */
  get emblem(): Sprite | null {
    return this.sprite;
  }

  get width() {
    return this.sprite?.width ?? FALLBACK_SIZE;
  }

  /** Topo visual (y) do objeto. */
  get top() {
    return FLOOR - (this.sprite?.height ?? FALLBACK_SIZE);
  }

  /** Caixa do sprite (com pedestal, quando houver). */
  get box(): Box {
    return { l: this.x - this.width / 2, r: this.x + this.width / 2, t: this.top, b: FLOOR };
  }

  /** Quantos caracteres do rótulo cabem (px de tela por caractere = `small / scale` nativos). */
  labelLimit(small: number, scale: number, gateStep?: number): number;
  labelLimit(small: number, scale: number) {
    return Math.min(LABEL_MAX, Math.floor(LABEL_NATIVE_W / (small / scale)));
  }

  /** Texto do rótulo como desenhado (truncado ao espaço disponível). */
  labelText(small: number, scale: number, gateStep?: number) {
    return truncate(this.label, this.labelLimit(small, scale, gateStep));
  }

  /** Desenha o objeto e, se estiver perto, o brilho de destaque. */
  draw(ctx: Ctx2D, near: boolean, t: number) {
    groundShadow(ctx, this.x, FLOOR, Math.round(this.width));
    this.paint(ctx, near, t);
    if (near && (this.constructor as typeof Interactable).sparkles)
      sparkles(ctx, this.x, this.top, t);
  }

  /** Desenha o sprite. Padrão: sprite parado, centrado no topo. */
  paint(ctx: Ctx2D, near: boolean, t: number): void;
  paint(ctx: Ctx2D) {
    if (this.sprite) blit(ctx, this.sprite, 0, this.x - this.sprite.width / 2, this.top);
  }

  /** Conteúdo do painel aberto ao interagir. `env` = `{ profile, moreInfo(), stackRepos(id) }`. */
  panelContent(env: PanelEnv): PanelContent | null {
    const { panel } = this.constructor as typeof Interactable;
    return panel?.(this.payload as never, env) ?? null;
  }
}
