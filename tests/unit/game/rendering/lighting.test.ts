import { describe, it, expect } from 'vitest';
import { LIGHTS, litSprite, rimRows } from '../../../../src/art/light.ts';
import { PALETTE } from '../../../../src/art/palette.ts';
import { knight } from '../../../../src/art/sprites/index.ts';
import { FootDust } from '../../../../src/game/knight/FootDust.ts';
import { FIRE_REACH, lightOn } from '../../../../src/game/rendering/lighting.ts';

describe('luz de borda', () => {
  const box = ['.....', '.kkk.', '.khk.', '.kkk.', '.....'];

  it('ilumina só a borda voltada para a fonte', () => {
    const rows = ['.......', '.kkkkk.', '.khhhk.', '.kkkkk.', '.......'];
    const light = { side: 'l', top: 'h' };
    expect(rimRows(rows, 1, light)[2]).toBe('.khhlk.');
    expect(rimRows(rows, -1, light)[2]).toBe('.klhhk.');
  });

  it('preserva contorno, transparência e quadro original', () => {
    const lit = rimRows(box, 1, LIGHTS.moon);
    expect(lit[1]).toBe(box[1]);
    expect(box[2]).toBe('.khk.');
  });

  it('usa só cores da paleta e mantém tamanho, quadros e silhueta do cavaleiro', () => {
    for (const { side, top } of Object.values(LIGHTS))
      for (const ch of [side, top]) expect(PALETTE[ch]).toBeDefined();
    const lit = litSprite(knight, 'fire', 1);
    expect(lit.frames).toHaveLength(knight.frames.length);
    expect(lit.animations).toBe(knight.animations);
    lit.frames.forEach((rows, f) =>
      rows.forEach((row, y) =>
        expect(row.replace(/[^.]/g, '#')).toBe(knight.frames[f][y].replace(/[^.]/g, '#')),
      ),
    );
    expect(litSprite(knight, 'fire', 1)).toBe(lit);
  });
});

describe('fonte de luz do cavaleiro', () => {
  it('a chama mais próxima vence a lua, dentro do alcance', () => {
    const env = { zoneId: 'ruinas', fires: [100], moonX: 300 };
    expect(lightOn(130, env)).toEqual({ light: 'fire', dir: -1 });
    expect(lightOn(100 + FIRE_REACH + 1, env)).toEqual({ light: 'moon', dir: 1 });
    expect(lightOn(70, { zoneId: 'catacumbas', fires: [0, 90] })).toEqual({
      light: 'fire',
      dir: 1,
    });
  });

  it('na torre vale a tempestade, e o relâmpago enquanto dura', () => {
    expect(lightOn(50, { zoneId: 'torre' }).light).toBe('storm');
    expect(lightOn(50, { zoneId: 'torre', boltX: 10 })).toEqual({ light: 'bolt', dir: -1 });
  });
});

describe('poeira dos passos', () => {
  it('nasce atrás de quem anda, some depois e não aparece parado', () => {
    const dust = new FootDust();
    dust.tick(0.016, { x: 50, facing: 1, stepTime: 0 });
    expect(dust.points()).toHaveLength(0);
    dust.tick(0.016, { x: 50, facing: 1, stepTime: 0.33 });
    expect(dust.points().length).toBeGreaterThan(0);
    for (const p of dust.points()) expect(p.x).toBeLessThan(50);
    dust.tick(1, { x: 50, facing: 1, stepTime: 0 });
    expect(dust.points()).toHaveLength(0);
  });
});
