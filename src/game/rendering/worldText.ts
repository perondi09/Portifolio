import { PALETTE } from '../../art/palette.ts';
import { TEXT_MARGIN, labelSizes, wrapText } from '../../engine/labels.ts';
import { promptText } from '../../engine/interactions.ts';
import { clamp } from '../../engine/math.ts';
import { DOOR_KEEPOUT } from '../../engine/world.ts';
import { GRAVESTONE_X } from '../world/interactables.ts';
import { statusMessage } from '../projects/repoStatus.ts';
import {
  LABEL_DY,
  PLATE_ALPHA,
  PLATE_PAD_X,
  PLATE_PAD_Y,
  PROMPT_DY,
  calloutBox,
  promptAlpha,
} from './spacing.ts';
import type { Box, Ctx2D, FrameState, Layout, Viewport } from '../../types.ts';
import type { Interactable } from '../entities/Interactable.ts';

/** onde se desenha */
export type View = { ctx: Ctx2D; vp: Viewport; camX: number };
export type Sizes = ReturnType<typeof labelSizes>;

const FONT = '"Press Start 2P", monospace';

// linhas-base (y nativo) dos textos fixos do mundo
const NAME_Y = 60;
const STATUS_Y = 90;
const TITLE_GAP = 2; // px nativos entre o nome e o cargo
const LINE_HEIGHT_BIG = 1.8;
const LINE_HEIGHT_SMALL = 1.6;

/**
 * Texto com a fonte pixel na resolução da tela, com sombra de 1 "pixel" ou contorno completo.
 * @param style `x`/`y` em coordenadas do mundo; `size` em px de tela
 */
function paintText(
  { ctx, vp, camX }: View,
  str: string,
  {
    x,
    y,
    size,
    color,
    alpha = 1,
    outline = false,
  }: { x: number; y: number; size: number; color: string; alpha?: number; outline?: boolean },
) {
  const sx = Math.round((x - camX) * vp.scale);
  const sy = Math.round(vp.offsetY + y * vp.scale);
  const o = Math.max(1, Math.round(size / 8));
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `${size}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = PALETTE.k;
  if (outline) {
    // contorno completo: legível sobre a lua e os arcos
    for (const dx of [-o, 0, o])
      for (const dy of [-o, 0, o]) if (dx || dy) ctx.fillText(str, sx + dx, sy + dy);
  }
  const drop = outline ? o * 2 : o;
  ctx.fillText(str, sx + drop, sy + drop);
  ctx.fillStyle = color;
  ctx.fillText(str, sx, sy);
  ctx.restore();
}

/** Nome e cargo sobre a lápide (ruínas). */
function drawHeading(view: View, s: FrameState, { big, small }: Sizes) {
  const [ruinas] = s.layout.zones;
  const x = ruinas.x + GRAVESTONE_X;
  const { name, title } = s.profile;
  paintText(view, name, { x, y: NAME_Y, size: big, color: PALETTE.x, outline: true });
  const titleY = NAME_Y + (big * LINE_HEIGHT_BIG) / view.vp.scale + TITLE_GAP;
  paintText(view, title, { x, y: titleY, size: small, color: PALETTE.y, outline: true });
}

/** Placa atrás do texto: face escura (legível sobre nichos e caveiras), fio de bronze e quinas recortadas. */
function paintPlate({ ctx, vp, camX }: View, box: Box) {
  const px = Math.max(1, Math.round(vp.scale));
  const l = Math.round((box.l - camX) * vp.scale);
  const t = Math.round(vp.offsetY + box.t * vp.scale);
  const w = Math.round((box.r - box.l) * vp.scale);
  const h = Math.round((box.b - box.t) * vp.scale);
  ctx.save();
  ctx.globalAlpha = PLATE_ALPHA;
  ctx.fillStyle = PALETTE.k;
  ctx.fillRect(l, t, w, h);
  ctx.globalAlpha = 1;
  ctx.fillStyle = PALETTE.t;
  ctx.fillRect(l + px, t, w - px * 2, px);
  ctx.fillRect(l + px, t + h - px, w - px * 2, px);
  ctx.fillRect(l, t + px, px, h - px * 2);
  ctx.fillRect(l + w - px, t + px, px, h - px * 2);
  ctx.restore();
}

/** Quebra no menor número de linhas que cabem em `max` caracteres, com larguras parecidas. */
function balancedLines(str: string, max: number) {
  let lines = wrapText(str, max);
  for (let m = max - 1; m > 0; m--) {
    const narrower = wrapText(str, m);
    if (narrower.length > lines.length) break;
    lines = narrower;
  }
  return lines;
}

/**
 * Aviso dos projetos (carregando, erro ou nenhum): linhas e placa, em px nativos do mundo. Fica no meio
 * das catacumbas e acompanha a janela visível, mas nunca passa por cima das portas.
 */
export function statusPlate(
  { vp, camX }: Omit<View, 'ctx'>,
  layout: Pick<Layout, 'zones'>,
  message: string,
) {
  const { small } = labelSizes(vp.scale, vp.dpr);
  const [, cat] = layout.zones;
  const charW = small / vp.scale;
  const lineStep = Math.ceil(charW * LINE_HEIGHT_SMALL);
  const room = Math.min(vp.viewW - TEXT_MARGIN * 2, cat.width - DOOR_KEEPOUT * 2);
  const texts = balancedLines(message, Math.floor((room - PLATE_PAD_X * 2) / charW));
  const half = (Math.max(...texts.map((l) => l.length)) * charW) / 2 + PLATE_PAD_X;
  const inView = clamp(
    cat.x + cat.width / 2,
    camX + TEXT_MARGIN + half,
    camX + vp.viewW - TEXT_MARGIN - half,
  );
  const x = clamp(inView, cat.x + DOOR_KEEPOUT + half, cat.x + cat.width - DOOR_KEEPOUT - half);
  const lines = texts.map((text, i) => ({ text, x, y: STATUS_Y + i * lineStep, size: small }));
  return {
    lines,
    box: {
      l: x - half,
      r: x + half,
      t: STATUS_Y - charW - PLATE_PAD_Y,
      b: (lines.at(-1) as { y: number }).y + PLATE_PAD_Y,
    },
  };
}

/** Mensagem do estado vazio das catacumbas, na mesma placa dos rótulos. */
function drawEmptyCatacombs(view: View, s: FrameState) {
  const message = statusMessage(s.reposStatus, s.reposMessage);
  const { box, lines } = statusPlate(view, s.layout, message);
  paintPlate(view, box);
  for (const { text, ...style } of lines) paintText(view, text, { ...style, color: PALETTE.x });
}

/** Rótulo e aviso ("E: abrir") sobre o objeto ao alcance. */
function drawCallout(view: View, s: FrameState, { small }: Sizes) {
  const { vp } = view;
  const it = s.near as Interactable;
  const { gateStep } = s.layout;
  paintPlate(view, calloutBox(it, { scale: vp.scale, dpr: vp.dpr, touch: s.touch, gateStep }));
  const line = { x: it.x, size: small };
  paintText(view, it.labelText(small, vp.scale, gateStep), {
    ...line,
    y: it.top - LABEL_DY,
    color: PALETTE.x,
  });
  paintText(view, promptText(s.touch, it.verb), {
    ...line,
    y: it.top - PROMPT_DY,
    color: PALETTE.y,
    alpha: promptAlpha(s.t),
  });
}

/** Todos os textos do mundo, por cima da cena já ampliada. */
export function drawLabels(ctx: Ctx2D, vp: Viewport, s: FrameState, camX: number) {
  const view = { ctx, vp, camX };
  const sizes = labelSizes(vp.scale, vp.dpr);
  drawHeading(view, s, sizes);
  if (s.featuredCount === 0 && (s.reposStatus !== 'ready' || s.repoCount === 0))
    drawEmptyCatacombs(view, s);
  if (s.near && !s.panelOpen) drawCallout(view, s, sizes);
}
