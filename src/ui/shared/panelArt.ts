import { HUD_ART } from '../../art/ui/hud.ts';
import { PANEL_ART } from '../../art/ui/panel.ts';
import { paintRows } from '../../art/render.ts';
import type { ArtMap, Ctx2D, Sprite } from '../../types.ts';

let installed = false;

/** `btnStoneHover` vira `btn-stone-hover` (propriedades CSS em kebab-case). */
export const kebab = (key: string): string => key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

function toDataUrl(sprite: Sprite, frame: number) {
  const canvas = document.createElement('canvas');
  canvas.width = sprite.width;
  canvas.height = sprite.height;
  const ctx = canvas.getContext('2d') as Ctx2D;
  ctx.imageSmoothingEnabled = false;
  paintRows(ctx, sprite.frames[frame], 0, 0, 1, false);
  return canvas.toDataURL('image/png');
}

/**
 * Pinta a arte da janela e do HUD (moldura, tile, botões, réguas, vela, ícones) em tamanho nativo e publica cada peça
 * como variável CSS `--art-<chave-em-kebab>: url(data:...)`. O CSS as escala em inteiros (`--px`) com
 * image-rendering: pixelated, então os pixels da janela têm o mesmo tamanho dos do jogo.
 * Idempotente; sem DOM (testes em Node) não faz nada.
 */
export function installPanelArt(
  doc: Document | null = typeof document === 'undefined' ? null : document,
) {
  if (installed || !doc) return;
  const style = doc.documentElement.style;
  for (const [key, [sprite, frame]] of Object.entries({
    ...PANEL_ART,
    ...HUD_ART,
  } as unknown as ArtMap)) {
    style.setProperty(`--art-${kebab(key)}`, `url(${toDataUrl(sprite, frame)})`);
  }
  installed = true;
}
