import {
  knight,
  runeGate,
  heroTomb,
  soulWisp,
  grimoire,
  pedestalSprite,
  crow,
  scrollSprite,
  gravestoneSprite,
  bannerSprite,
  doorWall,
  doorWallFrontLeft,
  doorWallFrontRight,
  relics,
} from '../art/sprites/index.js';
import { PALETTE } from '../art/palette.js';
import { animFrame, getSpriteCanvas } from '../art/render.js';
import {
  createRuinasScene,
  createCatacumbasScene,
  createTorreScene,
  createExitTransition,
  SCENE_H,
} from '../art/scenes/index.js';
import { screenVignette } from '../art/scenes/common.js';
import { computeViewport } from '../engine/viewport.js';
import { TILE_W } from '../engine/world.js';
import { doorsOverKnight, knightHeading, nextFarSides } from './doorOcclusion.js';
import { layerOrigin, parallaxFactors, stripTiles } from '../engine/parallax.js';
import { TEXT_MARGIN, labelSizes, textWidthNative, wrapText } from '../engine/labels.js';
import { promptText } from '../engine/interactions.js';
import { GRAVESTONE_X } from './interactables.js';
import { statusMessage } from './repoStatus.js';
import { FLOOR, PLATE_ALPHA, labelText, promptAlpha, topOf } from './spacing.js';

const FONT = '"Press Start 2P", monospace';
const PEDESTAL_H = pedestalSprite.height;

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
    case 'tomb': {
      // túmulo: velas acesas e um fogo-fátuo quando o projeto tem demo publicada; senão, velas apagadas
      const lit = Boolean(it.payload?.repo?.homepage);
      const frame = lit ? 1 + (Math.floor(t * 5 + x) % 2) : 0;
      blit(ctx, heroTomb, frame, x - heroTomb.width / 2, top);
      if (lit) {
        const bob = Math.round(Math.sin(t * 1.6 + x) * 2);
        blit(ctx, soulWisp, Math.floor(t * 3 + x) % 2, x + 8, top - 14 + bob);
      }
      if (it.payload?.repo?.fork) forkRune(ctx, x - 9, top + 14);
      if (near) sparkles(ctx, x, top, t);
      break;
    }
    case 'grimoire':
      blit(ctx, grimoire, Math.floor(t * 1.5) % 2, x - grimoire.width / 2, top);
      if (near) sparkles(ctx, x, top, t);
      break;
    case 'gate':
      blit(ctx, runeGate, near ? 1 : 0, x - runeGate.width / 2, top);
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

/**
 * Desenha o mundo num canvas único: mundo nativo (180px de altura) num backbuffer,
 * ampliado em escala inteira, e textos com a fonte pixel na resolução da tela.
 */
export function createRenderer(canvas) {
  let doorFar = []; // lado distante de cada porta, travado pela entrada (ver doorOcclusion.js)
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

  function text(str, wx, wy, camX, size, color, align = 'center', alpha = 1, plate = false) {
    const sx = Math.round((wx - camX) * vp.scale);
    const sy = Math.round(vp.offsetY + wy * vp.scale);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `${size}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    const o = Math.max(1, Math.round(size / 8));
    if (plate) {
      // placa escura atrás do texto: legível mesmo sobre nichos e caveiras
      const w = ctx.measureText(str).width;
      const left = align === 'center' ? sx - w / 2 : sx;
      ctx.globalAlpha = PLATE_ALPHA;
      ctx.fillStyle = PALETTE.k;
      ctx.fillRect(Math.round(left - o), Math.round(sy - size - o), Math.round(w + o * 2), size + o * 2 + o);
      ctx.globalAlpha = alpha;
    }
    ctx.fillStyle = PALETTE.k;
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

    const exitSeam = s.layout.seams[1] - camX;
    const exitVisible = exitSeam + exit.width > 0 && exitSeam - exit.seamX < vp.viewW;

    bctx.save();
    bctx.translate(-camX, 0);
    // muros com porta entre as zonas (atrás do cavaleiro; a frente do muro é desenhada depois dele)
    for (const d of s.doors) {
      if (d.x + doorWall.width / 2 < camX || d.x - doorWall.width / 2 > camX + vp.viewW) continue;
      blit(bctx, doorWall, 0, d.x - doorWall.width / 2, 0);
    }
    for (const it of s.interactables) {
      if (it.x + 40 < camX || it.x - 40 > camX + vp.viewW) continue;
      drawInteractable(bctx, it, it === s.near, s.t);
    }
    bctx.restore();

    // cavaleiro
    const k = s.knight;
    const frame = animFrame(knight, k.anim, k.animTime);
    bctx.save();
    bctx.translate(-camX, 0);
    blit(bctx, knight, frame, Math.round(k.x) - knight.width / 2, FLOOR - knight.height, k.facing < 0);
    // só a metade distante do muro (2ª viga + alvenaria além dela) passa por cima dele; a 1ª viga fica atrás
    doorFar = nextFarSides(doorFar, k.x, knightHeading(k), s.doors);
    for (const { index, side } of doorsOverKnight(k.x, s.doors, doorFar)) {
      const part = side > 0 ? doorWallFrontRight : doorWallFrontLeft;
      blit(bctx, part, 0, s.doors[index].x - part.width / 2, 0);
    }
    bctx.restore();

    paintLayer(bctx, s, 'front', camX, factors.front, tScene);
    // pedras e capim do descampado, à frente do cavaleiro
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
    const { big, small } = labelSizes(vp.scale, vp.dpr);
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

    if (s.featuredCount === 0 && (s.reposStatus !== 'ready' || s.repoCount === 0)) {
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
        text(labelText(it, small, vp.scale, s.layout.gateStep), it.x, top - 14, camX, small, PALETTE.x, 'center', 1, true);
      text(promptText(s.touch), it.x, top - 5, camX, small, PALETTE.y, 'center', promptAlpha(s.t), true);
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
