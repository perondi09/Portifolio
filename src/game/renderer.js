import {
  knight,
  runeGate,
  pedestalSprite,
  crow,
  scrollSprite,
  gravestoneSprite,
  bannerSprite,
  relics,
} from '../art/sprites/index.js';
import { PALETTE } from '../art/palette.js';
import { animFrame, createLayerCache, getSpriteCanvas } from '../art/render.js';
import {
  createRuinasScene,
  createCatacumbasScene,
  createTorreScene,
  createExitTransition,
  SCENE_H,
} from '../art/scenes/index.js';
import { bayer, screenVignette } from '../art/scenes/common.js';
import { computeViewport } from '../engine/viewport.js';
import { GROUND_Y, SEAM_W, TILE_W } from '../engine/world.js';
import { layerOrigin, parallaxFactors, stripTiles } from '../engine/parallax.js';
import { TEXT_MARGIN, labelSizes, maxLabelChars, textWidthNative, wrapText } from '../engine/labels.js';
import { promptText, truncate } from '../engine/interactions.js';
import { GRAVESTONE_X } from './interactables.js';
import { statusMessage } from './repoStatus.js';

const FONT = '"Press Start 2P", monospace';
const FLOOR = GROUND_Y + 1; // linha logo abaixo dos pés
const PEDESTAL_H = pedestalSprite.height;

/** Altura (px nativos acima do chão) do topo visual de cada tipo de objeto, para posicionar rótulos. */
function topOf(it) {
  switch (it.kind) {
    case 'gravestone':
      return FLOOR - gravestoneSprite.height;
    case 'relic':
      return FLOOR - PEDESTAL_H - 32 - 2;
    case 'gate':
      return FLOOR - runeGate.height;
    case 'banner':
      return FLOOR - bannerSprite.height;
    case 'scroll':
      return FLOOR - PEDESTAL_H - scrollSprite.height;
    case 'crow':
      return FLOOR - PEDESTAL_H - crow.height;
    default:
      return FLOOR - 30;
  }
}

function blit(ctx, sprite, frame, x, y, flip = false) {
  ctx.drawImage(getSpriteCanvas(sprite, frame, 1, flip), Math.round(x), Math.round(y));
}

/** Pontinhos de brilho para objetos sem frame de destaque. */
function sparkles(ctx, cx, top, t) {
  const pts = [
    [-12, 6, 0],
    [11, 14, 1.7],
    [-6, -4, 3.1],
    [8, 0, 4.4],
  ];
  ctx.fillStyle = PALETTE.f;
  for (const [dx, dy, ph] of pts) {
    if (Math.sin(t * 5 + ph) < 0.1) continue;
    const x = Math.round(cx + dx);
    const y = Math.round(top + dy);
    ctx.fillRect(x, y - 1, 1, 3);
    ctx.fillRect(x - 1, y, 3, 1);
  }
}

/** Runa de bifurcação (fork): pequeno "Y" ciano com contorno, sobre o portal, na paleta da arte. */
const FORK_RUNE = ['x.x', 'x.x', 'xxx', '.x.', '.x.'];
function forkRune(ctx, cx, top) {
  const x0 = Math.round(cx) - 1;
  const y0 = Math.round(top) - FORK_RUNE.length - 2;
  const each = (fn) => {
    for (let j = 0; j < FORK_RUNE.length; j++)
      for (let i = 0; i < 3; i++) if (FORK_RUNE[j][i] !== '.') fn(x0 + i, y0 + j);
  };
  ctx.fillStyle = PALETTE.k;
  each((x, y) => {
    ctx.fillRect(x - 1, y, 3, 1);
    ctx.fillRect(x, y - 1, 1, 3);
  });
  ctx.fillStyle = PALETTE.c;
  each((x, y) => ctx.fillRect(x, y, 1, 1));
}

function drawInteractable(ctx, it, near, t) {
  const x = it.x;
  const top = topOf(it);
  switch (it.kind) {
    case 'gravestone':
      blit(ctx, gravestoneSprite, 0, x - gravestoneSprite.width / 2, top);
      if (near) sparkles(ctx, x, top, t);
      break;
    case 'relic': {
      blit(ctx, pedestalSprite, 0, x - 18, FLOOR - PEDESTAL_H);
      const sprite = relics[it.relicId];
      const bob = Math.round(Math.sin(t * 2.5 + x));
      const frame = near ? Math.floor(t * 4) % 2 : 0;
      blit(ctx, sprite, frame, x - 16, FLOOR - PEDESTAL_H - 32 - 2 + bob);
      if (near) sparkles(ctx, x, top, t);
      break;
    }
    case 'gate':
      blit(ctx, runeGate, near ? 1 : 0, x - runeGate.width / 2, top);
      if (it.payload?.repo?.fork) forkRune(ctx, x, top);
      break;
    case 'banner':
      blit(ctx, bannerSprite, animFrame(bannerSprite, 'wave', t), x - bannerSprite.width / 2, top);
      if (near) sparkles(ctx, x, top, t);
      break;
    case 'scroll':
      blit(ctx, pedestalSprite, 0, x - 18, FLOOR - PEDESTAL_H);
      blit(
        ctx,
        scrollSprite,
        near ? animFrame(scrollSprite, 'glow', t) : 0,
        x - scrollSprite.width / 2,
        top,
      );
      if (near) sparkles(ctx, x, top, t);
      break;
    case 'crow':
      blit(ctx, pedestalSprite, 0, x - 18, FLOOR - PEDESTAL_H);
      blit(ctx, crow, animFrame(crow, 'idle', t), x - crow.width / 2, top);
      if (near) sparkles(ctx, x, top, t);
      break;
    default:
      break;
  }
}

/** Névoa de transição entre zonas (dithering, opaca no centro). */
function makeSeamLayer() {
  return createLayerCache(SEAM_W, SCENE_H, (ctx) => {
    for (let x = 0; x < SEAM_W; x++) {
      const tri = 1 - Math.abs(x + 0.5 - SEAM_W / 2) / (SEAM_W / 2);
      const level = Math.min(1, tri * 1.3);
      for (let y = 0; y < SCENE_H; y++) {
        const b = bayer(x, y);
        if (b >= level) continue;
        ctx.fillStyle = level > 0.7 ? PALETTE.d : b < level * 0.55 ? PALETTE.d : PALETTE.n;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
}

/**
 * Desenha o mundo num canvas único: mundo nativo (180px de altura) num backbuffer,
 * ampliado em escala inteira, e textos com a fonte pixel na resolução da tela.
 */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const back = document.createElement('canvas');
  const bctx = back.getContext('2d');
  const scenes = {
    ruinas: createRuinasScene(),
    ruinasB: createRuinasScene(undefined, { variant: 'b' }),
    catacumbas: createCatacumbasScene(),
    torre: createTorreScene(),
  };
  const exit = createExitTransition();
  const seam = makeSeamLayer();
  let vp = computeViewport(canvas.clientWidth || 1, canvas.clientHeight || 1, 1);
  // vinheta única em espaço de tela (a camada 'front' repete em tiles no mundo e não a contém)
  let vignette = screenVignette(vp.viewW);

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    vp = computeViewport(canvas.clientWidth || 1, canvas.clientHeight || 1, dpr);
    canvas.width = vp.pxW;
    canvas.height = vp.pxH;
    back.width = vp.viewW;
    back.height = SCENE_H;
    vignette = screenVignette(vp.viewW);
    return vp;
  }

  function text(str, wx, wy, camX, size, color, align = 'center', alpha = 1) {
    const sx = Math.round((wx - camX) * vp.scale);
    const sy = Math.round(vp.offsetY + wy * vp.scale);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `${size}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = PALETTE.k;
    const o = Math.max(1, Math.round(size / 8));
    ctx.fillText(str, sx + o, sy + o);
    ctx.fillStyle = color;
    ctx.fillText(str, sx, sy);
    ctx.restore();
  }

  /** Cena de um tile da faixa de uma zona: nas ruínas os tiles ímpares são a variante 'b'. */
  function sceneFor(zoneId, k) {
    if (zoneId === 'ruinas' && ((k % 2) + 2) % 2 === 1) return scenes.ruinasB;
    return scenes[zoneId];
  }

  /**
   * Pinta uma camada ('far' | 'mid' | 'near' | 'front') de todas as zonas visíveis. Cada zona é uma faixa
   * de tiles (alternando espelhado) recortada pelos limites da zona no mundo; far/mid deslizam menos
   * que a câmera (parallax) e a faixa se repete, então não há vãos nas bordas nem nas emendas.
   */
  function paintLayer(c, s, layerName, camX, factor, tScene) {
    for (const zone of s.layout.zones) {
      const clipL = Math.max(0, zone.x - camX);
      const clipR = Math.min(vp.viewW, zone.x + zone.width - camX);
      if (clipR <= clipL) continue;
      const anchor = scenes[zone.id].anchor ?? zone.width / 2;
      const origin = layerOrigin(camX, vp.viewW, zone.x, anchor, factor);
      const base = s.layout.tiles.findIndex((t) => t.zone === zone.id);
      for (const tile of stripTiles(origin, TILE_W, clipL, clipR)) {
        const scene = sceneFor(zone.id, tile.k);
        const x0 = Math.max(tile.x, clipL);
        const x1 = Math.min(tile.x + TILE_W, clipR);
        if (x1 <= x0) continue;
        c.save();
        c.beginPath();
        c.rect(x0, 0, x1 - x0, SCENE_H);
        c.clip();
        if (tile.mirror) {
          c.translate(tile.x + TILE_W, 0);
          c.scale(-1, 1);
        } else {
          c.translate(tile.x, 0);
        }
        scene.layers[layerName](c, tScene(zone.id, base + tile.k));
        c.restore();
      }
    }
  }

  /**
   * @param {object} s estado: camX, t, layout, interactables, near, knight, reposStatus, repoCount, touch, reducedMotion
   */
  function draw(s) {
    const camX = Math.round(s.camX);
    const tScene = (zoneId, i) => (s.reducedMotion && zoneId === 'torre' ? 0.5 : s.t + i * 1.3);
    const factors = parallaxFactors(s.reducedMotion);

    bctx.imageSmoothingEnabled = false;
    bctx.fillStyle = PALETTE.d;
    bctx.fillRect(0, 0, back.width, back.height);

    for (const layer of ['far', 'mid', 'near']) paintLayer(bctx, s, layer, camX, factors[layer], tScene);

    // arco de saída quebrado sobre a fronteira catacumbas -> torre (a névoa da emenda vem por cima)
    const exitSeam = s.layout.seams[1] - camX;
    const exitVisible = exitSeam + exit.width > 0 && exitSeam - exit.seamX < vp.viewW;
    if (exitVisible) exit.paintArch(bctx, exitSeam);

    bctx.save();
    bctx.translate(-camX, 0);
    for (const it of s.interactables) {
      if (it.x + 40 < camX || it.x - 40 > camX + vp.viewW) continue;
      drawInteractable(bctx, it, it === s.near, s.t);
    }
    bctx.restore();

    // cavaleiro
    const k = s.knight;
    const frame = animFrame(knight, k.anim, k.animTime);
    blit(
      bctx,
      knight,
      frame,
      Math.round(k.x) - camX - knight.width / 2,
      FLOOR - knight.height,
      k.facing < 0,
    );

    paintLayer(bctx, s, 'front', camX, factors.front, tScene);
    for (const sx of s.layout.seams) {
      const x = sx - SEAM_W / 2 - camX;
      if (x + SEAM_W > 0 && x < vp.viewW) seam.blit(bctx, x, 0);
    }
    // pedras e capim do descampado: à frente da névoa, que senão os esconderia
    if (exitVisible) exit.paintGround(bctx, exitSeam);
    vignette.blit(bctx, 0, 0);

    // ampliação em escala inteira + letterbox
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = PALETTE.k;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(
      back,
      0,
      0,
      vp.viewW,
      SCENE_H,
      0,
      vp.offsetY,
      vp.viewW * vp.scale,
      SCENE_H * vp.scale,
    );

    drawLabels(s, camX);
  }

  function drawLabels(s, camX) {
    const { big, small } = labelSizes(vp.scale);
    const ruinas = s.layout.zones[0];

    text(s.profile.name, ruinas.x + GRAVESTONE_X, 60, camX, big, PALETTE.x);
    text(
      s.profile.title,
      ruinas.x + GRAVESTONE_X,
      60 + (big * 1.8) / vp.scale + 2,
      camX,
      small,
      PALETTE.y,
    );

    if (s.repoCount === 0) {
      const cat = s.layout.zones[1];
      // mensagem em linhas que cabem na tela, centrada na zona sem sair da janela visível
      const perChar = small / vp.scale;
      const lines = wrapText(
        statusMessage(s.reposStatus, s.reposMessage),
        Math.floor((vp.viewW - TEXT_MARGIN * 2) / perChar),
      );
      const half = textWidthNative('x'.repeat(Math.max(...lines.map((l) => l.length))), small, vp.scale) / 2;
      const cx = Math.min(
        Math.max(cat.x + cat.width / 2, camX + TEXT_MARGIN + half),
        camX + vp.viewW - TEXT_MARGIN - half,
      );
      lines.forEach((line, i) => text(line, cx, 90 + i * (small * 1.6) / vp.scale, camX, small, PALETTE.l));
    }

    if (s.near && !s.panelOpen) {
      const it = s.near;
      const top = topOf(it);
      const blink = 0.65 + 0.35 * Math.sin(s.t * 6);
      const limit = maxLabelChars(s.layout.gateStep || 64, small, vp.scale);
      text(truncate(it.label, it.kind === 'gate' ? limit : 26), it.x, top - 14, camX, small, PALETTE.x);
      text(promptText(s.touch), it.x, top - 5, camX, small, PALETTE.y, 'center', blink);
    }
  }

  return {
    resize,
    draw,
    get viewport() {
      return vp;
    },
  };
}
