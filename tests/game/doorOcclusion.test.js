// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { doorWall, doorWallFrontLeft, doorWallFrontRight } from '../../src/art/sprites/index.js';
import { DOOR_OPENING } from '../../src/art/sprites/props.js';
import { KNIGHT_PHYSICS, stepBody } from '../../src/engine/physics.js';
import { DOOR_HALF, layoutWorld, zoneAt } from '../../src/engine/world.js';
import { KNIGHT_BODY_HALF, doorsOverKnight } from '../../src/game/doorOcclusion.js';

const layout = layoutWorld(2);
const [d0, d1] = layout.doors;
const over = (x) => doorsOverKnight(x, layout.doors);

describe('oclusão do cavaleiro: só a metade direita (2ª viga) cobre, sempre', () => {
  const edge = DOOR_HALF + KNIGHT_BODY_HALF;

  it('longe do muro nada cobre', () => {
    for (const x of [
      d0.x - edge - 1,
      d0.x + edge + 1,
      d1.x - edge - 1,
      d1.x + edge + 1,
      layout.spawnX,
    ])
      expect(over(x)).toEqual([]);
  });

  it.each([0, 1])(
    'porta %i: antes do centro do vão (1ª viga e vão) nada cobre; depois, a direita cobre',
    (i) => {
      const d = layout.doors[i];
      for (const dx of [-edge + 1, -DOOR_HALF, -20, -11, -1, 0])
        expect(over(d.x + dx)).not.toContain(i);
      for (const dx of [1, 11, DOOR_HALF, edge - 1]) expect(over(d.x + dx)).toContain(i);
      expect(over(d.x + edge + 1)).not.toContain(i);
    },
  );

  it('é função pura da posição: o mesmo x dá o mesmo resultado em qualquer sentido ou histórico', () => {
    for (const x of [d0.x - 15, d0.x + 1, d0.x + 15, d1.x - 3, d1.x + 12]) {
      const a = over(x);
      over(x + 40);
      over(x - 40);
      expect(over(x)).toEqual(a);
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

// Anda de verdade (física) e registra, a cada quadro, quais portas cobrem o cavaleiro.
function sim(x0, plan) {
  const k = { x: x0, vx: 0 };
  const frames = [];
  for (const [dir, seconds] of plan) {
    for (let i = 0; i < Math.round(seconds * 60); i++) {
      const next = stepBody(k, dir, 1 / 60, KNIGHT_PHYSICS, layout.minX, layout.maxX);
      k.x = next.x;
      k.vx = next.vx;
      frames.push({ x: k.x, covered: over(k.x) });
    }
  }
  return frames;
}

describe('caminhada completa: a mesma viga cobre na ida, na volta e ao parar/virar', () => {
  it.each([0, 1])(
    'porta %i: ida, volta e ida de novo cobrem sempre e só quando passou do centro',
    (i) => {
      const d = layout.doors[i];
      const frames = sim(d.x - 90, [
        [1, 4],
        [-1, 5],
        [1, 4],
      ]);
      expect(frames.some((f) => f.covered.includes(i))).toBe(true);
      for (const f of frames)
        expect(f.covered.includes(i)).toBe(
          Math.abs(f.x - d.x) < DOOR_HALF + KNIGHT_BODY_HALF && f.x > d.x,
        );
    },
  );

  it.each([0, 1])('porta %i: parar ou virar dentro do muro não muda quem cobre', (i) => {
    const d = layout.doors[i];
    const frames = sim(d.x - 40, [
      [1, 0.5],
      [0, 0.3],
      [-1, 0.3],
      [0, 0.3],
      [1, 1.5],
      [0, 0.3],
      [-1, 3],
    ]);
    for (const f of frames)
      expect(f.covered.includes(i)).toBe(f.x > d.x && f.x - d.x < DOOR_HALF + KNIGHT_BODY_HALF);
  });
});
