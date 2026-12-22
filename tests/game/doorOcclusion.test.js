// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { doorWall, doorWallFront } from '../../src/art/sprites/index.js';
import { DOOR_OPENING } from '../../src/art/sprites/props.js';
import { KNIGHT_PHYSICS, stepBody } from '../../src/engine/physics.js';
import { DOOR_HALF, layoutWorld, zoneAt } from '../../src/engine/world.js';
import { KNIGHT_BODY_HALF, doorsOverKnight, overlapsDoor } from '../../src/game/doorOcclusion.js';

const layout = layoutWorld(2);
const [d0, d1] = layout.doors;

describe('oclusão do cavaleiro pelo muro da porta', () => {
  it('longe do muro nada é desenhado por cima dele', () => {
    expect(doorsOverKnight(d0.x - DOOR_HALF - KNIGHT_BODY_HALF - 1, layout.doors)).toEqual([]);
    expect(doorsOverKnight(d0.x + DOOR_HALF + KNIGHT_BODY_HALF + 1, layout.doors)).toEqual([]);
    expect(doorsOverKnight(layout.spawnX, layout.doors)).toEqual([]);
  });

  it('o corpo encosta no muro: a frente passa por cima, nos dois lados e no centro', () => {
    expect(overlapsDoor(d0.x - DOOR_HALF - KNIGHT_BODY_HALF + 1, d0.x)).toBe(true);
    expect(doorsOverKnight(d0.x, layout.doors)).toEqual([0]);
    expect(doorsOverKnight(d0.x + DOOR_HALF + KNIGHT_BODY_HALF - 1, layout.doors)).toEqual([0]);
  });

  it('cada emenda tem a sua porta', () => {
    expect(doorsOverKnight(d1.x + 5, layout.doors)).toEqual([1]);
  });

  it('a frente do muro tem o vão da porta transparente e o resto igual ao muro', () => {
    const { x, y, w, h } = DOOR_OPENING;
    const back = doorWall.frames[0];
    const front = doorWallFront.frames[0];
    expect(front).toHaveLength(back.length);
    front.forEach((row, j) => {
      const inside = j >= y && j < y + h;
      expect(row.slice(x, x + w)).toBe(inside ? '.'.repeat(w) : back[j].slice(x, x + w));
      expect(row.slice(0, x)).toBe(back[j].slice(0, x));
      expect(row.slice(x + w)).toBe(back[j].slice(x + w));
    });
    // o vão fica no centro do muro: o cavaleiro parado na porta fica visível por ele
    expect(x + w / 2).toBe(doorWall.width / 2);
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
