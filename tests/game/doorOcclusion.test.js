// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { doorWall, doorWallFrontLeft, doorWallFrontRight } from '../../src/art/sprites/index.js';
import { DOOR_OPENING } from '../../src/art/sprites/props.js';
import { KNIGHT_PHYSICS, stepBody } from '../../src/engine/physics.js';
import { DOOR_HALF, layoutWorld, zoneAt } from '../../src/engine/world.js';
import { KNIGHT_BODY_HALF, doorsOverKnight, nextFarSides } from '../../src/game/doorOcclusion.js';

const layout = layoutWorld(2);
const [d0, d1] = layout.doors;

const over = (x, far) => doorsOverKnight(x, layout.doors, far).map((o) => o.index + ':' + o.side);
const farOf = (x, facing = 1, prev = []) => nextFarSides(prev, x, facing, layout.doors);

describe('oclusão do cavaleiro pelas vigas do muro da porta', () => {
  const edge = DOOR_HALF + KNIGHT_BODY_HALF;

  it('longe do muro nada é desenhado por cima dele', () => {
    for (const x of [d0.x - edge - 1, d0.x + edge + 1, layout.spawnX]) expect(over(x, farOf(x))).toEqual([]);
  });

  it('andando para a direita: antes da 1ª viga, na 1ª viga e no vão ele fica NA FRENTE de tudo', () => {
    let far = farOf(d0.x - edge - 1, 1); // entrada pela esquerda: lado distante = direita
    expect(far[0]).toBe(1);
    for (const dx of [-edge + 1, -DOOR_HALF, -20, -11, 0]) {
      far = farOf(d0.x + dx, 1, far);
      expect(over(d0.x + dx, far)).toEqual([]);
    }
  });

  it('andando para a direita: só ao passar a 2ª viga a metade direita cobre, até sair do muro', () => {
    let far = farOf(d0.x - edge - 1, 1);
    far = farOf(d0.x + 1, 1, far);
    expect(over(d0.x + 1, far)).toEqual(['0:1']);
    far = farOf(d0.x + DOOR_HALF, 1, far);
    expect(over(d0.x + DOOR_HALF, far)).toEqual(['0:1']);
    expect(over(d0.x + edge - 1, far)).toEqual(['0:1']);
    expect(over(d0.x + edge + 1, farOf(d0.x + edge + 1, 1, far))).toEqual([]);
  });

  it('andando para a esquerda é o espelho: só a metade esquerda cobre', () => {
    let far = farOf(d1.x + edge + 1, -1);
    expect(far[1]).toBe(-1);
    for (const dx of [edge - 1, DOOR_HALF, 20, 11, 0]) {
      far = farOf(d1.x + dx, -1, far);
      expect(over(d1.x + dx, far)).toEqual([]);
    }
    far = farOf(d1.x - 1, -1, far);
    expect(over(d1.x - 1, far)).toEqual(['1:-1']);
    expect(over(d1.x - DOOR_HALF, far)).toEqual(['1:-1']);
    expect(over(d1.x - edge - 1, farOf(d1.x - edge - 1, -1, far))).toEqual([]);
  });

  it('virar no meio do vão não troca a metade desenhada (sem pop); ele sai pela entrada sem ser coberto', () => {
    let far = farOf(d0.x - edge - 1, 1);
    far = farOf(d0.x + 5, 1, far);
    const before = over(d0.x + 5, far);
    far = farOf(d0.x + 5, -1, far); // vira para a esquerda parado dentro do vão
    expect(over(d0.x + 5, far)).toEqual(before);
    far = farOf(d0.x - 5, -1, far);
    expect(over(d0.x - 5, far)).toEqual([]); // voltando pelo lado de entrada: fica na frente
    far = farOf(d0.x - edge - 1, -1, far);
    expect(far[0]).toBe(1); // fora do muro, o lado distante recomeça pela entrada
  });

  it('nascer dentro do muro usa o facing; cada emenda tem a sua porta', () => {
    expect(farOf(d0.x, -1)[0]).toBe(-1);
    expect(farOf(d0.x, 1)[0]).toBe(1);
    const far = farOf(d1.x - edge - 1, 1);
    expect(over(d1.x + 5, farOf(d1.x + 5, 1, far))).toEqual(['1:1']);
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
