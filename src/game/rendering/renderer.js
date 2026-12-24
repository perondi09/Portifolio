import { litSprite } from '../../art/light.ts';
import { PALETTE } from '../../art/palette.ts';
import { animFrame } from '../../art/render.ts';
import { screenVignette } from '../../art/scenes/common.ts';
import {
  createRuinasScene,
  createCatacumbasScene,
  createTorreScene,
  createExitTransition,
  SCENE_H,
} from '../../art/scenes/index.ts';
import { lightningAt } from '../../art/scenes/torre.ts';
import { knight, doorWall, doorWallFrontRight } from '../../art/sprites/index.ts';
import { layerOrigin, parallaxFactors, stripTiles } from '../../engine/parallax.ts';
import { computeViewport } from '../../engine/viewport.ts';
import { TILE_W } from '../../engine/world.ts';
import { blit, groundShadow } from './drawing.js';
import { FLOOR } from '../entities/Interactable.js';
import { campfireX, lightOn } from './lighting.js';
import { paintCrows, paintRipples, paintTufts } from './reactionArt.js';
import { layerTime } from './sceneTime.js';
import { drawLabels } from './worldText.js';

/** @import { Ctx2D, Door, FrameState, LayerName, Light, Side, Zone, ZoneId } from '../../types.ts' */

/** @typedef {(zoneId: ZoneId, layer: LayerName, tileIndex: number) => number} SceneClock instante de cada camada */

/** Margem (px nativos) além da tela em que um objeto ainda é desenhado. */
const CULL_MARGIN = 40;
const KNIGHT_SHADOW_W = 20;
const TORCH_HALF = 8; // meia-largura do sprite da tocha

/**
 * Desenha o mundo num canvas único: mundo nativo (180px de altura) num backbuffer,
 * ampliado em escala inteira, e textos com a fonte pixel na resolução da tela.
 * @param {HTMLCanvasElement} canvas
 */
export function createRenderer(canvas) {
  const ctx = /** @type {Ctx2D} */ (canvas.getContext('2d'));
  const back = document.createElement('canvas');
  const bctx = /** @type {Ctx2D} */ (back.getContext('2d'));
  const scenes = {
    ruinas: createRuinasScene(),
    ruinasB: createRuinasScene(undefined, { variant: 'b' }),
    catacumbas: createCatacumbasScene(),
    torre: createTorreScene(),
  };
  const torchXs = scenes.catacumbas.torches.map(([x]) => x + TORCH_HALF);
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

  /**
   * Cena de um tile da faixa de uma zona: nas ruínas os tiles ímpares são a variante 'b'.
   * @param {ZoneId} zoneId
   * @param {number} k
   */
  function sceneFor(zoneId, k) {
    if (zoneId === 'ruinas' && ((k % 2) + 2) % 2 === 1) return scenes.ruinasB;
    return scenes[zoneId];
  }

  /**
   * Pinta uma camada ('far' | 'mid' | 'near' | 'front') de todas as zonas visíveis. Cada zona é uma faixa
   * de tiles (alternando espelhado) recortada pelos limites da zona no mundo; far/mid deslizam menos
   * que a câmera (parallax) e a faixa se repete, então não há vãos nas bordas nem nas emendas.
   * @param {Ctx2D} c
   * @param {FrameState} s
   * @param {LayerName} layerName
   * @param {number} camX
   * @param {number} factor
   * @param {SceneClock} tScene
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
        scene.layers[layerName](c, tScene(zone.id, layerName, base + tile.k));
        c.restore();
      }
    }
  }

  /**
   * x de tela de um ponto `localX` de cada tile visível de uma zona, na camada de fator `factor`.
   * @type {(zone: Zone, camX: number, factor: number, localXs: number[]) => number[]}
   */
  function screenXs(zone, camX, factor, localXs) {
    const origin = layerOrigin(camX, vp.viewW, zone.x, scenes[zone.id].anchor, factor);
    return stripTiles(origin, TILE_W, 0, vp.viewW).flatMap((tile) =>
      localXs.map((x) => tile.x + (tile.mirror ? TILE_W - x : x)),
    );
  }

  /**
   * Luz sobre o cavaleiro, a partir de onde as chamas, a lua e o raio estão desenhados agora.
   * @param {FrameState} s
   * @param {number} camX
   * @param {Record<LayerName, number>} factors
   * @param {SceneClock} tScene
   */
  function knightLight(s, camX, factors, tScene) {
    const [ruinas, catacumbas, torre] = s.layout.zones;
    /** @type {(zone: Zone, x: number) => number} */
    const farX = (zone, x) =>
      layerOrigin(camX, vp.viewW, zone.x, scenes[zone.id].anchor, factors.far) + x;
    /** @type {Parameters<typeof lightOn>[1]} */
    const env = { zoneId: s.zoneId };
    if (s.zoneId === 'catacumbas') {
      env.fires = screenXs(catacumbas, camX, factors.mid, torchXs);
    } else if (s.zoneId === 'torre') {
      const index = s.layout.tiles.findIndex((tile) => tile.zone === 'torre');
      const bolt = lightningAt(tScene('torre', 'far', index), scenes.torre.seed);
      env.boltX = bolt ? farX(torre, bolt.x) : null;
    } else {
      env.fires = [campfireX(s.layout) - camX];
      env.moonX = farX(ruinas, scenes.ruinas.moonX);
    }
    return lightOn(s.knight.x - camX, env);
  }

  /**
   * Poeira dos passos; na chuva da torre, respingos.
   * @param {FrameState} s
   */
  function paintDust(s) {
    bctx.fillStyle = s.zoneId === 'torre' ? PALETTE.l : PALETTE.h;
    for (const { x, up, size } of s.dust)
      bctx.fillRect(Math.round(x), Math.round(FLOOR - 1 - up), size, 1);
  }

  /**
   * Desenha em coordenadas do mundo, com a câmera em `camX`.
   * @param {number} camX
   * @param {() => void} paint
   */
  function inWorld(camX, paint) {
    bctx.save();
    bctx.translate(-camX, 0);
    paint();
    bctx.restore();
  }

  /** @type {(x: number, half: number, camX: number) => boolean} */
  const isVisible = (x, half, camX) => x + half >= camX && x - half <= camX + vp.viewW;

  /**
   * Muros com porta entre as zonas (atrás do cavaleiro) e os objetos do mundo.
   * @param {FrameState} s
   * @param {number} camX
   */
  function paintObjects(s, camX) {
    for (const d of s.doors) {
      if (!isVisible(d.x, doorWall.width / 2, camX)) continue;
      blit(bctx, doorWall, 0, d.x - doorWall.width / 2, 0);
    }
    for (const it of s.interactables)
      if (isVisible(it.x, CULL_MARGIN, camX)) it.draw(bctx, it === s.near, s.t);
  }

  /**
   * Metade direita dos muros (2ª viga + alvenaria além dela), por cima do cavaleiro e da poeira; a esquerda
   * fica atrás. Vale para qualquer posição e sentido, então nada pisca enquanto ele atravessa.
   * @param {FrameState} s
   * @param {number} camX
   */
  function paintDoorFronts(s, camX) {
    for (const d of s.doors)
      if (isVisible(d.x, doorWall.width / 2, camX))
        blit(bctx, doorWallFrontRight, 0, d.x - doorWallFrontRight.width / 2, 0);
  }

  /**
   * Cavaleiro com sombra e poeira.
   * @param {FrameState} s
   * @param {Light} light
   */
  function paintKnight(s, { light, dir }) {
    const k = s.knight;
    const flip = k.facing < 0;
    groundShadow(bctx, k.x, FLOOR, KNIGHT_SHADOW_W);
    paintDust(s);
    // o sprite é espelhado ao virar: a borda iluminada precisa continuar voltada para a fonte
    const sprite = litSprite(knight, light, /** @type {Side} */ (flip ? -dir : dir));
    const frame = animFrame(knight, k.anim, k.animTime);
    blit(bctx, sprite, frame, Math.round(k.x) - knight.width / 2, FLOOR - knight.height, flip);
  }

  /**
   * Pedras e capim do descampado na saída para a torre, à frente do cavaleiro.
   * @param {FrameState} s
   * @param {number} camX
   */
  function paintExit(s, camX) {
    const seam = s.layout.seams[1] - camX;
    if (seam + exit.width > 0 && seam - exit.seamX < vp.viewW) exit.paintGround(bctx, seam);
  }

  /** Leva o mundo nativo para a tela: ampliação em escala inteira + letterbox. */
  function present() {
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = PALETTE.k;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const [w, h] = [vp.viewW, SCENE_H];
    ctx.drawImage(back, 0, 0, w, h, 0, vp.offsetY, w * vp.scale, h * vp.scale);
  }

  /**
   * Desenha um quadro. `s` é o estado montado em `Game.render`.
   * @param {FrameState} s
   */
  function draw(s) {
    const camX = Math.round(s.camX);
    /** @type {SceneClock} */
    const tScene = (zoneId, layer, i) => layerTime(s.motion, zoneId, layer, s.t, i);
    const factors = parallaxFactors(s.motion !== 'full');

    bctx.imageSmoothingEnabled = false;
    bctx.fillStyle = PALETTE.d;
    bctx.fillRect(0, 0, back.width, back.height);

    for (const layer of /** @type {const} */ (['far', 'mid', 'near']))
      paintLayer(bctx, s, layer, camX, factors[layer], tScene);
    inWorld(camX, () => {
      paintObjects(s, camX);
      paintCrows(bctx, s.reactions.crows, s.t, (x, half) => isVisible(x, half, camX));
    });
    inWorld(camX, () => {
      paintKnight(s, knightLight(s, camX, factors, tScene));
      paintDoorFronts(s, camX);
    });
    inWorld(camX, () => {
      /** @type {(x: number, half: number) => boolean} */
      const visible = (x, half) => isVisible(x, half, camX);
      paintRipples(bctx, s.reactions.ripples, visible); // por cima da sombra dele
      paintTufts(bctx, s.reactions.tufts, visible);
    });
    paintLayer(bctx, s, 'front', camX, factors.front, tScene);
    paintExit(s, camX);
    vignette.blit(bctx, 0, 0);

    present();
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
