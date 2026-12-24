import { describe, it, expect } from 'vitest';
import { profileFor } from '../../../src/data/localize.ts';
import { profile } from '../../../src/data/profile.ts';
import { startCamera, clampCamera } from '../../../src/engine/camera.ts';
import { labelSizes, TEXT_MARGIN } from '../../../src/engine/labels.ts';
import { computeViewport, MIN_VIEW_W } from '../../../src/engine/viewport.ts';
import { CAMPFIRE_X, SPAWN_OFFSET, layoutWorld } from '../../../src/engine/world.ts';
import { GRAVESTONE_X } from '../../../src/game/world/interactables.ts';
import { RUINAS_FIRE } from '../../../src/art/scenes/index.ts';
import { campfire, knight } from '../../../src/art/sprites/index.ts';
import { centeredSpan } from '../../helpers/layout.js';

/** Câmera na partida, como em Game.start(): foco centrado limitado ao mundo. */
function startCam(layout, viewW) {
  return clampCamera(startCamera(layout.spawnX, viewW), viewW, layout.width);
}

describe('spawn do cavaleiro', () => {
  const layout = layoutWorld(0);

  it('nasce ao lado da fogueira (28–36 px à direita), sem cobri-la', () => {
    expect(CAMPFIRE_X).toBe(RUINAS_FIRE.x);
    const dx = layout.spawnX - RUINAS_FIRE.x;
    expect(dx).toBeGreaterThanOrEqual(28);
    expect(dx).toBeLessThanOrEqual(36);
    expect(dx).toBe(SPAWN_OFFSET);
  });

  it('o retângulo do cavaleiro não encosta no da fogueira', () => {
    const kLeft = layout.spawnX - knight.width / 2;
    const fireRight = RUINAS_FIRE.x - campfire.width / 2 + campfire.width;
    expect(kLeft).toBeGreaterThanOrEqual(fireRight);
  });

  it('fogueira inteira visível na partida em qualquer largura', () => {
    for (let viewW = MIN_VIEW_W; viewW <= 1100; viewW += 7) {
      const cam = startCam(layout, viewW);
      expect(RUINAS_FIRE.x - campfire.width / 2 - cam).toBeGreaterThanOrEqual(0);
      expect(RUINAS_FIRE.x + campfire.width / 2 - cam).toBeLessThanOrEqual(viewW);
    }
  });

  it('está dentro dos limites do jogo e o cavaleiro não nasce em cima de um interativo', () => {
    expect(layout.spawnX).toBeGreaterThan(layout.minX);
    expect(layout.spawnX).toBeLessThan(layout.maxX);
    expect(Math.abs(layout.spawnX - (layout.zones[0].x + GRAVESTONE_X))).toBeGreaterThan(26);
  });
});

describe('nome e cargo na tela inicial', () => {
  const layout = layoutWorld(0);
  const texts = [
    { str: profile.name, key: 'big' },
    { str: profile.title, key: 'small' },
    { str: profileFor('en').title, key: 'small' },
  ];

  it('ficam inteiros na tela (margem >= 8 px nativos) para viewports de 256 nativos até telas largas', () => {
    let checked = 0;
    for (let cssW = 256; cssW <= 2560; cssW += 11) {
      for (const cssH of [180, 360, 568, 720, 900, 1080, 1440]) {
        for (const dpr of [1, 2]) {
          const vp = computeViewport(cssW, cssH, dpr);
          const sizes = labelSizes(vp.scale);
          const cam = startCam(layout, vp.viewW);
          for (const { str, key } of texts) {
            const { left, right } = centeredSpan(str, GRAVESTONE_X, cam, sizes[key], vp.scale);
            expect(left, `${str} @${cssW}x${cssH}@${dpr}`).toBeGreaterThanOrEqual(TEXT_MARGIN);
            expect(right, `${str} @${cssW}x${cssH}@${dpr}`).toBeLessThanOrEqual(
              vp.viewW - TEXT_MARGIN,
            );
          }
          checked++;
        }
      }
    }
    expect(checked).toBeGreaterThan(500);
  });

  it('no pior caso (viewport mínimo de 256 px, escala 1) ainda cabem', () => {
    const vp = computeViewport(256, 180, 1);
    expect(vp.viewW).toBe(256);
    const sizes = labelSizes(vp.scale);
    const cam = startCam(layout, vp.viewW);
    for (const { str, key } of texts) {
      const { left, right } = centeredSpan(str, GRAVESTONE_X, cam, sizes[key], vp.scale);
      expect(left).toBeGreaterThanOrEqual(8);
      expect(right).toBeLessThanOrEqual(248);
    }
  });

  it('são texto de mundo: rolam para fora conforme a câmera anda', () => {
    const vp = computeViewport(1280, 720, 1);
    const sizes = labelSizes(vp.scale);
    const cam0 = startCam(layout, vp.viewW);
    const a = centeredSpan(profile.name, GRAVESTONE_X, cam0, sizes.big, vp.scale);
    const b = centeredSpan(profile.name, GRAVESTONE_X, cam0 + 100, sizes.big, vp.scale);
    expect(b.left).toBeCloseTo(a.left - 100);
  });
});
