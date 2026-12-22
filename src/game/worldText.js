import { PALETTE } from '../art/palette.js';
import { TEXT_MARGIN, labelSizes, textWidthNative, wrapText } from '../engine/labels.js';
import { promptText } from '../engine/interactions.js';
import { GRAVESTONE_X } from './interactables.js';
import { statusMessage } from './repoStatus.js';
import { LABEL_DY, PLATE_ALPHA, PROMPT_DY, promptAlpha } from './spacing.js';

const FONT = '"Press Start 2P", monospace';

// linhas-base (y nativo) dos textos fixos do mundo
const NAME_Y = 60;
const STATUS_Y = 90;
const TITLE_GAP = 2; // px nativos entre o nome e o cargo
const LINE_HEIGHT_BIG = 1.8;
const LINE_HEIGHT_SMALL = 1.6;

/**
 * Texto com a fonte pixel na resolução da tela: sombra de 1 "pixel" e, opcionalmente, uma placa escura
 * atrás (legível mesmo sobre nichos e caveiras). `wx`/`wy` em coordenadas do mundo.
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
  { align = 'center', alpha = 1, plate = false } = {},
) {
  const sx = Math.round((wx - camX) * vp.scale);
  const sy = Math.round(vp.offsetY + wy * vp.scale);
  const o = Math.max(1, Math.round(size / 8));
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  if (plate) {
    const w = ctx.measureText(str).width;
    const left = align === 'center' ? sx - w / 2 : sx;
    ctx.globalAlpha = PLATE_ALPHA;
    ctx.fillStyle = PALETTE.k;
    ctx.fillRect(
      Math.round(left - o),
      Math.round(sy - size - o),
      Math.round(w + o * 2),
      size + o * 2 + o,
    );
    ctx.globalAlpha = alpha;
  }
  ctx.fillStyle = PALETTE.k;
  ctx.fillText(str, sx + o, sy + o);
  ctx.fillStyle = color;
  ctx.fillText(str, sx, sy);
  ctx.restore();
}

/** Nome e cargo sobre a lápide (ruínas). */
function drawHeading(ctx, vp, s, camX, { big, small }) {
  const x = s.layout.zones[0].x + GRAVESTONE_X;
  paintText(ctx, vp, s.profile.name, x, NAME_Y, camX, big, PALETTE.x);
  const titleY = NAME_Y + (big * LINE_HEIGHT_BIG) / vp.scale + TITLE_GAP;
  paintText(ctx, vp, s.profile.title, x, titleY, camX, small, PALETTE.y);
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

/** Rótulo e aviso ("E: abrir") sobre o objeto ao alcance. */
function drawCallout(ctx, vp, s, camX, { small }) {
  const it = s.near;
  const label = it.labelText(small, vp.scale, s.layout.gateStep);
  paintText(ctx, vp, label, it.x, it.top - LABEL_DY, camX, small, PALETTE.x, { plate: true });
  paintText(ctx, vp, promptText(s.touch), it.x, it.top - PROMPT_DY, camX, small, PALETTE.y, {
    alpha: promptAlpha(s.t),
    plate: true,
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
