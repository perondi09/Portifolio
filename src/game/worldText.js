import { PALETTE } from '../art/palette.js';
import { TEXT_MARGIN, labelSizes, textWidthNative, wrapText } from '../engine/labels.js';
import { promptText } from '../engine/interactions.js';
import { GRAVESTONE_X } from './interactables.js';
import { statusMessage } from './repoStatus.js';
import { LABEL_DY, PLATE_ALPHA, PROMPT_DY, calloutBox, promptAlpha } from './spacing.js';

const FONT = '"Press Start 2P", monospace';

// linhas-base (y nativo) dos textos fixos do mundo
const NAME_Y = 60;
const STATUS_Y = 90;
const TITLE_GAP = 2; // px nativos entre o nome e o cargo
const LINE_HEIGHT_BIG = 1.8;
const LINE_HEIGHT_SMALL = 1.6;

/**
 * Texto com a fonte pixel na resolução da tela: sombra de 1 "pixel" ou contorno completo. `wx`/`wy` em coordenadas do mundo.
 */
export function paintText(
  ctx,
  vp,
  str,
  wx,
  wy,
  camX,
  size,
  color,
  { align = 'center', alpha = 1, outline = false } = {},
) {
  const sx = Math.round((wx - camX) * vp.scale);
  const sy = Math.round(vp.offsetY + wy * vp.scale);
  const o = Math.max(1, Math.round(size / 8));
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = PALETTE.k;
  if (outline) {
    // contorno completo: legível sobre a lua e os arcos
    for (const dx of [-o, 0, o])
      for (const dy of [-o, 0, o]) if (dx || dy) ctx.fillText(str, sx + dx, sy + dy);
  }
  ctx.fillText(str, sx + o * (outline ? 2 : 1), sy + o * (outline ? 2 : 1));
  ctx.fillStyle = color;
  ctx.fillText(str, sx, sy);
  ctx.restore();
}

/** Nome e cargo sobre a lápide (ruínas). */
function drawHeading(ctx, vp, s, camX, { big, small }) {
  const x = s.layout.zones[0].x + GRAVESTONE_X;
  paintText(ctx, vp, s.profile.name, x, NAME_Y, camX, big, PALETTE.x, { outline: true });
  const titleY = NAME_Y + (big * LINE_HEIGHT_BIG) / vp.scale + TITLE_GAP;
  paintText(ctx, vp, s.profile.title, x, titleY, camX, small, PALETTE.y, { outline: true });
}

/** Mensagem do estado vazio das catacumbas, em linhas que cabem na tela, sem sair da janela visível. */
function drawEmptyCatacombs(ctx, vp, s, camX, { small }) {
  const cat = s.layout.zones[1];
  const perChar = small / vp.scale;
  const lines = wrapText(
    statusMessage(s.reposStatus, s.reposMessage),
    Math.floor((vp.viewW - TEXT_MARGIN * 2) / perChar),
  );
  const half =
    textWidthNative('x'.repeat(Math.max(...lines.map((l) => l.length))), small, vp.scale) / 2;
  const cx = Math.min(
    Math.max(cat.x + cat.width / 2, camX + TEXT_MARGIN + half),
    camX + vp.viewW - TEXT_MARGIN - half,
  );
  const lineStep = (small * LINE_HEIGHT_SMALL) / vp.scale;
  lines.forEach((line, i) =>
    paintText(ctx, vp, line, cx, STATUS_Y + i * lineStep, camX, small, PALETTE.l),
  );
}

/** Placa do rótulo: face escura (legível sobre nichos e caveiras), fio de bronze e quinas recortadas. */
function paintPlate(ctx, vp, box, camX) {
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

/** Rótulo e aviso ("E: abrir") sobre o objeto ao alcance. */
function drawCallout(ctx, vp, s, camX, { small }) {
  const it = s.near;
  const { gateStep } = s.layout;
  const box = calloutBox(it, { scale: vp.scale, dpr: vp.dpr, touch: s.touch, gateStep });
  paintPlate(ctx, vp, box, camX);
  const label = it.labelText(small, vp.scale, gateStep);
  paintText(ctx, vp, label, it.x, it.top - LABEL_DY, camX, small, PALETTE.x);
  paintText(ctx, vp, promptText(s.touch), it.x, it.top - PROMPT_DY, camX, small, PALETTE.y, {
    alpha: promptAlpha(s.t),
  });
}

/** Todos os textos do mundo, por cima da cena já ampliada. */
export function drawLabels(ctx, vp, s, camX) {
  const sizes = labelSizes(vp.scale, vp.dpr);
  drawHeading(ctx, vp, s, camX, sizes);
  if (s.featuredCount === 0 && (s.reposStatus !== 'ready' || s.repoCount === 0))
    drawEmptyCatacombs(ctx, vp, s, camX, sizes);
  if (s.near && !s.panelOpen) drawCallout(ctx, vp, s, camX, sizes);
}
