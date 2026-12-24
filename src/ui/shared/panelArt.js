import { HUD_ART } from '../../art/ui/hud.js';
import { PANEL_ART } from '../../art/ui/panel.js';
import { paintRows } from '../../art/render.js';

/** @import { ArtMap, Ctx2D, Sprite } from '../../types.ts' */

let installed = false;

/**
 * `btnStoneHover` vira `btn-stone-hover` (propriedades CSS em kebab-case).
 * @type {(key: string) => string}
 */
export const kebab = (key) => key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/**
 * @param {Sprite} sprite
 * @param {number} frame
 */
function toDataUrl(sprite, frame) {
  const canvas = document.createElement('canvas');
  canvas.width = sprite.width;
  canvas.height = sprite.height;
  const ctx = /** @type {Ctx2D} */ (canvas.getContext('2d'));
  ctx.imageSmoothingEnabled = false;
  paintRows(ctx, sprite.frames[frame], 0, 0, 1, false);
  return canvas.toDataURL('image/png');
}

/**
 * Pinta a arte da janela e do HUD (moldura, tile, botões, réguas, vela, ícones) em tamanho nativo e publica cada peça
 * como variável CSS `--art-<chave-em-kebab>: url(data:...)`. O CSS as escala em inteiros (`--px`) com
 * image-rendering: pixelated, então os pixels da janela têm o mesmo tamanho dos do jogo.
 * Idempotente; sem DOM (testes em Node) não faz nada.
 * @param {Document | null} [doc]
 */
export function installPanelArt(doc = typeof document === 'undefined' ? null : document) {
  if (installed || !doc) return;
  const style = doc.documentElement.style;
  for (const [key, [sprite, frame]] of Object.entries(
    /** @type {ArtMap} */ (/** @type {unknown} */ ({ ...PANEL_ART, ...HUD_ART })),
  )) {
    style.setProperty(`--art-${kebab(key)}`, `url(${toDataUrl(sprite, frame)})`);
  }
  installed = true;
}
