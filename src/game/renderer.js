import { knight, doorWall, doorWallFrontRight } from '../art/sprites/index.js';
import { PALETTE } from '../art/palette.js';
import { litSprite } from '../art/light.js';
import { animFrame } from '../art/render.js';
import {
  createRuinasScene,
  createCatacumbasScene,
  createTorreScene,
  createExitTransition,
  SCENE_H,
} from '../art/scenes/index.js';
import { screenVignette } from '../art/scenes/common.js';
import { computeViewport } from '../engine/viewport.js';
import { lightningAt } from '../art/scenes/torre.js';
import { TILE_W } from '../engine/world.js';
import { doorsOverKnight } from './doorOcclusion.js';
import { layerOrigin, parallaxFactors, stripTiles } from '../engine/parallax.js';
import { blit, groundShadow } from './drawing.js';
import { campfireX, lightOn } from './lighting.js';
import { drawLabels } from './worldText.js';
import { FLOOR } from './spacing.js';

/** Margem (px nativos) além da tela em que um objeto ainda é desenhado. */
const CULL_MARGIN = 40;
const KNIGHT_SHADOW_W = 20;
const TORCH_HALF = 8; // meia-largura do sprite da tocha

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
  const TORCH_XS = scenes.catacumbas.torches.map(([x]) => x + TORCH_HALF);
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

  /** x de tela de um ponto `localX` de cada tile visível de uma zona, na camada de fator `factor`. */
  function screenXs(zone, camX, factor, localXs) {
    const origin = layerOrigin(camX, vp.viewW, zone.x, scenes[zone.id].anchor, factor);
    return stripTiles(origin, TILE_W, 0, vp.viewW).flatMap((tile) =>
      localXs.map((x) => tile.x + (tile.mirror ? TILE_W - x : x)),
    );
  }

  /** Luz sobre o cavaleiro, a partir de onde as chamas, a lua e o raio estão desenhados agora. */
  function knightLight(s, camX, factors, tScene) {
    const [ruinas, catacumbas, torre] = s.layout.zones;
    const farX = (zone, x) =>
      layerOrigin(camX, vp.viewW, zone.x, scenes[zone.id].anchor, factors.far) + x;
    const env = { zoneId: s.zoneId };
    if (s.zoneId === 'catacumbas') {
      env.fires = screenXs(catacumbas, camX, factors.mid, TORCH_XS);
    } else if (s.zoneId === 'torre') {
      const index = s.layout.tiles.findIndex((tile) => tile.zone === 'torre');
      const bolt = lightningAt(tScene('torre', index), scenes.torre.seed);
      env.boltX = bolt ? farX(torre, bolt.x) : null;
    } else {
      env.fires = [campfireX(s.layout) - camX];
      env.moonX = farX(ruinas, scenes.ruinas.moonX);
    }
    return lightOn(s.knight.x - camX, env);
  }

  /** Poeira dos passos; na chuva da torre, respingos. */
  function paintDust(s) {
    bctx.fillStyle = s.zoneId === 'torre' ? PALETTE.l : PALETTE.h;
    for (const { x, up, size } of s.dust)
      bctx.fillRect(Math.round(x), Math.round(FLOOR - 1 - up), size, 1);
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

    for (const layer of ['far', 'mid', 'near'])
      paintLayer(bctx, s, layer, camX, factors[layer], tScene);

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
      if (it.x + CULL_MARGIN < camX || it.x - CULL_MARGIN > camX + vp.viewW) continue;
      it.draw(bctx, it === s.near, s.t);
    }
    bctx.restore();

    // cavaleiro
    const k = s.knight;
    const frame = animFrame(knight, k.anim, k.animTime);
    bctx.save();
    bctx.translate(-camX, 0);
    groundShadow(bctx, k.x, FLOOR, KNIGHT_SHADOW_W);
    paintDust(s);
    // o sprite é espelhado ao virar: a borda iluminada precisa continuar voltada para a fonte
    const { light, dir } = knightLight(s, camX, factors, tScene);
    blit(
      bctx,
      litSprite(knight, light, dir * (k.facing < 0 ? -1 : 1)),
      frame,
      Math.round(k.x) - knight.width / 2,
      FLOOR - knight.height,
      k.facing < 0,
    );
    // só a metade direita do muro (2ª viga + alvenaria além dela) passa por cima dele; a esquerda fica atrás
    for (const i of doorsOverKnight(k.x, s.doors)) {
      blit(bctx, doorWallFrontRight, 0, s.doors[i].x - doorWallFrontRight.width / 2, 0);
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

    drawLabels(ctx, vp, s, camX);
  }

  return {
    resize,
    draw,
    get viewport() {
      return vp;
    },
  };
}
