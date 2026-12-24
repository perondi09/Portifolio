import { describe, expect, it } from 'vitest';
import { PALETTE } from '../../../../src/art/palette.js';
import { computeViewport } from '../../../../src/engine/viewport.ts';
import { TEXT_MARGIN } from '../../../../src/engine/labels.ts';
import { DOOR_KEEPOUT, layoutWorld } from '../../../../src/engine/world.ts';
import { drawLabels, statusPlate } from '../../../../src/game/rendering/worldText.js';
import { calloutBox } from '../../../../src/game/rendering/spacing.js';
import { buildInteractables } from '../../../../src/game/world/interactables.js';
import { profile } from '../../../../src/data/profile.ts';
import { overlaps } from '../../../helpers/layout.js';

const layout = layoutWorld(0);
const [, cat] = layout.zones;
const LONG = 'Limite da API do GitHub atingido. Tente novamente mais tarde.';
const SCREENS = [
  [1280, 720, 1],
  [1900, 950, 1],
  [360, 640, 1],
  [375, 700, 3],
  [740, 360, 2],
];
const plateAt = ([w, h, dpr], camX, message = LONG) =>
  statusPlate({ vp: computeViewport(w, h, dpr), camX }, layout, message);
const middle = (vp) => cat.x + cat.width / 2 - vp.viewW / 2;

describe('aviso dos projetos nas catacumbas', () => {
  it.each(SCREENS)('cabe na tela com margem, sem perder texto (%ix%i @%i)', (...screen) => {
    const vp = computeViewport(...screen);
    const camX = middle(vp);
    const { box, lines } = plateAt(screen, camX);
    expect(lines.map((l) => l.text).join(' ')).toBe(LONG);
    expect(box.l).toBeGreaterThanOrEqual(camX + TEXT_MARGIN);
    expect(box.r).toBeLessThanOrEqual(camX + vp.viewW - TEXT_MARGIN);
  });

  it.each(SCREENS)('não cobre as portas nem o rótulo do grimório (%ix%i @%i)', (...screen) => {
    const vp = computeViewport(...screen);
    const grimoire = buildInteractables(layout, profile, []).find((i) => i.kind === 'grimoire');
    for (const camX of [cat.x - 60, middle(vp), cat.x + cat.width - vp.viewW + 60]) {
      const { box } = plateAt(screen, camX);
      expect(box.l).toBeGreaterThanOrEqual(cat.x + DOOR_KEEPOUT);
      expect(box.r).toBeLessThanOrEqual(cat.x + cat.width - DOOR_KEEPOUT);
      expect(overlaps(box, calloutBox(grimoire, { scale: vp.scale, dpr: vp.dpr }))).toBe(false);
    }
  });

  it('divide as linhas por igual, sem palavra sozinha no fim', () => {
    const [first, last] = plateAt([1280, 720, 1], cat.x).lines.map((l) => l.text.length);
    expect(last).toBeGreaterThan(first * 0.7);
  });

  it('fica nas catacumbas: do santuário não se vê', () => {
    const vp = computeViewport(1280, 720, 1);
    expect(plateAt([1280, 720, 1], 34).box.l).toBeGreaterThan(34 + vp.viewW);
  });

  it('a placa é pintada antes do texto', () => {
    const vp = computeViewport(1280, 720, 1);
    const calls = [];
    const ctx = {
      save() {},
      restore() {},
      fillRect: () => calls.push(`rect ${ctx.fillStyle}`),
      fillText: (str) => calls.push(str),
    };
    const s = {
      layout,
      profile,
      featuredCount: 0,
      repoCount: 0,
      reposStatus: 'loading',
      near: null,
    };
    drawLabels(ctx, vp, s, middle(vp));
    const plate = calls.indexOf(`rect ${PALETTE.k}`);
    expect(plate).toBeGreaterThanOrEqual(0);
    expect(calls).toContain(`rect ${PALETTE.t}`);
    expect(calls.indexOf('Carregando projetos...')).toBeGreaterThan(plate);
  });
});
