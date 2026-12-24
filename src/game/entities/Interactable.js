import { GROUND_Y } from '../../engine/world.ts';
import { truncate } from '../../engine/interactions.ts';
import { t } from '../../i18n/index.ts';
import { blit, groundShadow, sparkles } from '../rendering/drawing.js';

/** @import { Box, Ctx2D, PanelBuilder, PanelContent, PanelEnv, Sprite, ZoneId } from '../../types.ts' */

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
 * @template [P=unknown] dados do objeto (`payload`)
 */
export class Interactable {
  /** Nome do tipo, para testes e depuração: o que muda entre tipos se sobrescreve, não se compara. */
  static kind = 'interactable';
  /**
   * Sprite principal; define altura e largura padrão.
   * @type {Sprite | null}
   */
  static sprite = null;
  /** Distância (px) em que o objeto pode ser acionado. */
  static radius = 26;
  /**
   * `(payload, env) => conteúdo do painel`: o que muda de um tipo para outro.
   * Tipada com `never` porque cada tipo recebe um payload diferente; quem define anota o seu.
   * @type {PanelBuilder<never> | null}
   */
  static panel = null;
  /** Se o objeto brilha quando o cavaleiro está perto. */
  static sparkles = true;
  /**
   * O que o aviso convida a fazer ("E: abrir"): final da chave `verb.*` dos textos.
   * @type {'open' | 'rest'}
   */
  static verb = 'open';
  /** Se o cavaleiro senta ao lado antes de a caixa abrir. */
  static restsKnight = false;

  /**
   * @param {{ id: string, zone: ZoneId, x: number, label: string, payload?: P }} init
   */
  constructor({ id, zone, x, label, payload = /** @type {P} */ ({}) }) {
    this.id = id;
    this.zone = zone;
    this.x = x;
    this.radius = /** @type {typeof Interactable} */ (this.constructor).radius;
    this.label = label;
    this.payload = payload;
  }

  get kind() {
    return /** @type {typeof Interactable} */ (this.constructor).kind;
  }

  get restsKnight() {
    return /** @type {typeof Interactable} */ (this.constructor).restsKnight;
  }

  get verb() {
    return t(`verb.${/** @type {typeof Interactable} */ (this.constructor).verb}`);
  }

  /** @returns {Sprite | null} */
  get sprite() {
    return /** @type {typeof Interactable} */ (this.constructor).sprite;
  }

  /**
   * Sprite que aparece sobre a laje do painel.
   * @returns {Sprite | null}
   */
  get emblem() {
    return this.sprite;
  }

  get width() {
    return this.sprite?.width ?? FALLBACK_SIZE;
  }

  /** Topo visual (y) do objeto. */
  get top() {
    return FLOOR - (this.sprite?.height ?? FALLBACK_SIZE);
  }

  /**
   * Caixa do sprite (com pedestal, quando houver).
   * @returns {Box}
   */
  get box() {
    return { l: this.x - this.width / 2, r: this.x + this.width / 2, t: this.top, b: FLOOR };
  }

  /**
   * Quantos caracteres do rótulo cabem (px de tela por caractere = `small / scale` nativos).
   * @type {(small: number, scale: number, gateStep?: number) => number}
   */
  labelLimit(small, scale) {
    return Math.min(LABEL_MAX, Math.floor(LABEL_NATIVE_W / (small / scale)));
  }

  /**
   * Texto do rótulo como desenhado (truncado ao espaço disponível).
   * @param {number} small
   * @param {number} scale
   * @param {number} [gateStep]
   */
  labelText(small, scale, gateStep) {
    return truncate(this.label, this.labelLimit(small, scale, gateStep));
  }

  /**
   * Desenha o objeto e, se estiver perto, o brilho de destaque.
   * @param {Ctx2D} ctx
   * @param {boolean} near
   * @param {number} t
   */
  draw(ctx, near, t) {
    groundShadow(ctx, this.x, FLOOR, Math.round(this.width));
    this.paint(ctx, near, t);
    if (near && /** @type {typeof Interactable} */ (this.constructor).sparkles)
      sparkles(ctx, this.x, this.top, t);
  }

  /**
   * Desenha o sprite. Padrão: sprite parado, centrado no topo.
   * @type {(ctx: Ctx2D, near: boolean, t: number) => void}
   */
  paint(ctx) {
    if (this.sprite) blit(ctx, this.sprite, 0, this.x - this.sprite.width / 2, this.top);
  }

  /**
   * Conteúdo do painel aberto ao interagir. `env` = `{ profile, moreInfo(), stackRepos(id) }`.
   * @param {PanelEnv} env
   * @returns {PanelContent | null}
   */
  panelContent(env) {
    const { panel } = /** @type {typeof Interactable} */ (this.constructor);
    return panel?.(/** @type {never} */ (this.payload), env) ?? null;
  }
}
