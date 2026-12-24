// @vitest-environment node
import { beforeAll, describe, it, expect, vi } from 'vitest';
import { profileFor } from '../../../../src/data/localize.ts';
import {
  doorWall,
  doorWallFrontLeft,
  doorWallFrontRight,
} from '../../../../src/art/sprites/index.js';
import { DOOR_OPENING } from '../../../../src/art/sprites/props.js';
import { KNIGHT_PHYSICS, stepBody } from '../../../../src/engine/physics.ts';
import { layoutWorld, zoneAt } from '../../../../src/engine/world.ts';
import { WorldReactions } from '../../../../src/game/world/WorldReactions.js';
import { blit } from '../../../../src/game/rendering/drawing.js';
import { DOOR_HALF } from '../../../helpers/layout.js';

vi.mock('../../../../src/game/rendering/drawing.js', async (original) => ({
  ...(await original()),
  blit: vi.fn(),
}));

const layout = layoutWorld(2);
const [d0, d1] = layout.doors;

/** Canvas que aceita qualquer desenho: aqui só importa a ordem dos `blit`. */
function blankCanvas() {
  const ctx = new Proxy(
    { measureText: () => ({ width: 10 }) },
    { get: (o, key) => o[key] ?? (() => ctx), set: () => true },
  );
  return { clientWidth: 1280, clientHeight: 720, getContext: () => ctx };
}

describe('a metade direita do muro (2ª viga) passa sempre por cima do cavaleiro', () => {
  let renderer;
  beforeAll(async () => {
    vi.stubGlobal('document', { createElement: blankCanvas });
    vi.stubGlobal('window', { devicePixelRatio: 1 });
    const { createRenderer } = await import('../../../../src/game/rendering/renderer.js');
    renderer = createRenderer(blankCanvas());
    renderer.resize();
  });

  /** O que é desenhado, em ordem, com o cavaleiro em `x`. */
  function drawn(x, facing, anim) {
    blit.mockClear();
    renderer.draw({
      camX: x - renderer.viewport.viewW / 2,
      t: 0,
      layout,
      interactables: [],
      near: null,
      knight: { x, facing, anim, animTime: 0 },
      zoneId: zoneAt(layout, x).id,
      dust: [],
      reactions: new WorldReactions(layout),
      doors: layout.doors,
      motion: 'full',
      profile: profileFor('pt'),
    });
    return blit.mock.calls.map(([, sprite, , left]) => ({ name: sprite.name, left }));
  }

  it.each([
    [0, 1],
    [0, -1],
    [1, 1],
    [1, -1],
  ])('porta %i, sentido %i: sem piscar em nenhum ponto da travessia', (i, facing) => {
    const door = layout.doors[i];
    for (let dx = -70; dx <= 70; dx++) {
      const order = drawn(door.x + dx, facing, 'run');
      const at = (name) => order.findIndex((b) => b.name.startsWith(name));
      expect(at('door_wall_front_right')).toBeGreaterThan(at('knight'));
      expect(at('knight')).toBeGreaterThan(at(doorWall.name));
      expect(order[at('door_wall_front_right')].left).toBe(door.x - DOOR_HALF);
    }
  });

  it('as metades da frente somam a frente completa do muro (arte idêntica, vão transparente)', () => {
    const { x, y, w, h } = DOOR_OPENING;
    const back = doorWall.frames[0];
    const L = doorWallFrontLeft.frames[0];
    const R = doorWallFrontRight.frames[0];
    const half = doorWall.width / 2;
    expect(L).toHaveLength(back.length);
    back.forEach((row, j) => {
      const inside = j >= y && j < y + h;
      const merged = L[j].slice(0, half) + R[j].slice(half);
      const expected = inside ? row.slice(0, x) + '.'.repeat(w) + row.slice(x + w) : row;
      expect(merged).toBe(expected);
      expect(L[j].slice(half)).toBe('.'.repeat(half));
      expect(R[j].slice(0, half)).toBe('.'.repeat(half));
    });
    expect(x + w / 2).toBe(half);
  });
});

describe('atravessar a emenda a pé', () => {
  function walk(from, dir, seconds) {
    const body = { x: from, vx: 0 };
    const visited = new Set();
    for (let i = 0; i < seconds * 60; i++) {
      const next = stepBody(body, dir, 1 / 60, KNIGHT_PHYSICS, layout.minX, layout.maxX);
      body.x = next.x;
      body.vx = next.vx;
      visited.add(zoneAt(layout, body.x).id);
    }
    return { x: body.x, zones: visited };
  }

  it('os limites do mundo deixam passar pelas duas portas, indo e voltando', () => {
    expect(layout.minX).toBeLessThan(d0.x - DOOR_HALF);
    expect(layout.maxX).toBeGreaterThan(d1.x + DOOR_HALF);
    const right = walk(layout.spawnX, 1, 12);
    expect([...right.zones]).toEqual(['ruinas', 'catacumbas', 'torre']);
    const left = walk(right.x, -1, 12);
    expect([...left.zones]).toEqual(['torre', 'catacumbas', 'ruinas']);
  });

  it('a zona muda ao cruzar o centro da emenda, sem pulo de posição', () => {
    expect(zoneAt(layout, d0.x - 0.5).id).toBe('ruinas');
    expect(zoneAt(layout, d0.x).id).toBe('catacumbas');
    expect(zoneAt(layout, d1.x - 0.5).id).toBe('catacumbas');
    expect(zoneAt(layout, d1.x).id).toBe('torre');
  });
});
