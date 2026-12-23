import { GROUND_Y } from '../../engine/world.js';
import { truncate } from '../../engine/interactions.js';
import { blit, groundShadow, sparkles } from '../drawing.js';

/** Linha logo abaixo dos pés. */
export const FLOOR = GROUND_Y + 1;

/** Largura/altura do objeto sem sprite conhecido. */
const FALLBACK_SIZE = 30;
/** Máximo de caracteres de um rótulo, e sua largura nativa (4 px por caractere). */
export const LABEL_MAX = 26;
const LABEL_NATIVE_W = LABEL_MAX * 4;

/**
 * Objeto do mundo com o qual o cavaleiro interage. A classe base cuida de posição, alcance, caixa
 * (topo/largura), brilho de destaque e texto do rótulo; cada subclasse sobrescreve só o que difere:
 * o sprite (`sprite`), como se desenha (`paint`) e o painel que abre (`panelContent`).
 */
export class Interactable {
  /** Nome do tipo (`kind`), usado pelos testes e pela depuração. */
  static kind = 'interactable';
  /** Sprite principal; define altura e largura padrão. */
  static sprite = null;
  /** Distância (px) em que o objeto pode ser acionado. */
  static radius = 26;
  /** `(payload, env) => conteúdo do painel`: o que muda de um tipo para outro. */
  static panel = null;
  /** Se o objeto brilha quando o cavaleiro está perto. */
  static sparkles = true;

  /**
   * @param {{id:string, zone:string, x:number, label:string, payload?:object}} init
   */
  constructor({ id, zone, x, label, payload = {} }) {
    this.id = id;
    this.zone = zone;
    this.x = x;
    this.radius = this.constructor.radius;
    this.label = label;
    this.payload = payload;
  }

  get kind() {
    return this.constructor.kind;
  }

  get sprite() {
    return this.constructor.sprite;
  }

  /** Sprite que aparece sobre a laje do painel. */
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

  /** Caixa do sprite (com pedestal, quando houver). */
  get box() {
    return { l: this.x - this.width / 2, r: this.x + this.width / 2, t: this.top, b: FLOOR };
  }

  /** Quantos caracteres do rótulo cabem (px de tela por caractere = `small / scale` nativos). */
  labelLimit(small, scale) {
    return Math.min(LABEL_MAX, Math.floor(LABEL_NATIVE_W / (small / scale)));
  }

  /** Texto do rótulo como desenhado (truncado ao espaço disponível). */
  labelText(small, scale, gateStep) {
    return truncate(this.label, this.labelLimit(small, scale, gateStep));
  }

  /** Desenha o objeto e, se estiver perto, o brilho de destaque. */
  draw(ctx, near, t) {
    groundShadow(ctx, this.x, FLOOR, Math.round(this.width));
    this.paint(ctx, near, t);
    if (near && this.constructor.sparkles) sparkles(ctx, this.x, this.top, t);
  }

  /** Desenha o sprite. Padrão: sprite parado, centrado no topo. */
  paint(ctx) {
    if (this.sprite) blit(ctx, this.sprite, 0, this.x - this.sprite.width / 2, this.top);
  }

  /** Conteúdo do painel aberto ao interagir. `env` = `{ profile, moreInfo() }`. */
  panelContent(env) {
    return this.constructor.panel?.(this.payload, env) ?? null;
  }
}
