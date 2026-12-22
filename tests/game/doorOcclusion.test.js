// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { doorWall, doorWallFrontLeft, doorWallFrontRight } from '../../src/art/sprites/index.js';
import { DOOR_OPENING } from '../../src/art/sprites/props.js';
import { KNIGHT_PHYSICS, stepBody } from '../../src/engine/physics.js';
import { DOOR_HALF, layoutWorld, zoneAt } from '../../src/engine/world.js';
import {
  KNIGHT_BODY_HALF,
  doorsOverKnight,
  knightHeading,
  nextFarSides,
} from '../../src/game/doorOcclusion.js';

const layout = layoutWorld(2);
const [d0, d1] = layout.doors;

const over = (x, far) => doorsOverKnight(x, layout.doors, far).map((o) => o.index + ':' + o.side);
const farOf = (x, facing = 1, prev = []) => nextFarSides(prev, x, facing, layout.doors);

describe('oclusão do cavaleiro pelas vigas do muro da porta', () => {
  const edge = DOOR_HALF + KNIGHT_BODY_HALF;

  it('longe do muro nada é desenhado por cima dele', () => {
    for (const x of [d0.x - edge - 1, d0.x + edge + 1, layout.spawnX])
      expect(over(x, farOf(x))).toEqual([]);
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

  it('recuar ANTES do centro do vão sai pela entrada sem ser coberto', () => {
    let far = farOf(d0.x - edge - 1, 1);
    far = farOf(d0.x - 5, 1, far);
    far = farOf(d0.x - 5, -1, far); // vira para a esquerda ainda antes do centro
    expect(far[0]).toBe(1);
    far = farOf(d0.x - 20, -1, far);
    expect(over(d0.x - 20, far)).toEqual([]);
    far = farOf(d0.x - edge - 1, -1, far);
    expect(far[0]).toBe(1); // fora do muro, o lado distante recomeça pela entrada
  });

  it('virar DEPOIS do centro é uma nova entrada: a viga por onde passou fica atrás, a outra o cobre', () => {
    let far = farOf(d0.x - edge - 1, 1);
    far = farOf(d0.x + 20, 1, far);
    expect(over(d0.x + 20, far)).toEqual(['0:1']); // indo: coberto pela 2ª viga
    far = farOf(d0.x + 20, -1, far); // dá meia-volta na metade distante
    expect(over(d0.x + 20, far)).toEqual([]); // a antiga 2ª viga passa a ser a 1ª: ele fica na frente
    far = farOf(d0.x + 1, -1, far);
    expect(over(d0.x + 1, far)).toEqual([]);
    far = farOf(d0.x - 1, -1, far);
    expect(over(d0.x - 1, far)).toEqual(['0:-1']); // cruzou o centro de novo: agora a esquerda o cobre
    expect(over(d0.x - DOOR_HALF, far)).toEqual(['0:-1']);
    expect(over(d0.x - edge - 1, farOf(d0.x - edge - 1, -1, far))).toEqual([]);
  });

  it('o sentido do movimento vem da velocidade (inércia) e, parado, do facing', () => {
    expect(knightHeading({ vx: 30, facing: -1 })).toBe(1);
    expect(knightHeading({ vx: -30, facing: 1 })).toBe(-1);
    expect(knightHeading({ vx: 0, facing: -1 })).toBe(-1);
    expect(knightHeading({ vx: 0.5, facing: 1 })).toBe(1);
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

// Anda de verdade (física + facing como em Game.update) e roda o estado do lado distante a cada quadro, como o renderer.
function sim(x0, plan) {
  const k = { x: x0, vx: 0, facing: 1 };
  let far = [];
  const frames = [];
  for (const [dir, seconds] of plan) {
    for (let i = 0; i < Math.round(seconds * 60); i++) {
      const next = stepBody(k, dir, 1 / 60, KNIGHT_PHYSICS, layout.minX, layout.maxX);
      k.x = next.x;
      k.vx = next.vx;
      if (dir !== 0) k.facing = dir;
      else if (Math.abs(k.vx) > 1) k.facing = Math.sign(k.vx);
      far = nextFarSides(far, k.x, knightHeading(k), layout.doors);
      frames.push({
        x: k.x,
        covered: doorsOverKnight(k.x, layout.doors, far).map((o) => o.index + ':' + o.side),
      });
    }
  }
  return frames;
}
const coveredAt = (frames, index, fn) =>
  frames.filter((f) => fn(f.x - layout.doors[index].x)).map((f) => f.covered.join());

describe('caminhada completa: ida e volta seguem a mesma lógica', () => {
  it.each([0, 1])(
    'porta %i: indo para a direita e voltando para a esquerda, um espelho do outro',
    (idx) => {
      const d = layout.doors[idx];
      const edge = DOOR_HALF + KNIGHT_BODY_HALF;
      const frames = sim(d.x - 90, [
        [1, 4],
        [-1, 4],
      ]);
      const toRight = frames.slice(0, 240);
      const toLeft = frames.slice(240);
      const rel = (f) => f.x - d.x;
      // ida: cobertura só com o centro além do centro do vão, sempre pela metade direita
      expect(toRight.filter((f) => f.covered.includes(idx + ':1')).every((f) => rel(f) > 0)).toBe(
        true,
      );
      expect(toRight.some((f) => f.covered.includes(idx + ':1'))).toBe(true);
      expect(toRight.some((f) => f.covered.includes(idx + ':-1'))).toBe(false);
      // volta: espelho exato, só a metade esquerda e só depois do centro (na direção da volta)
      expect(toLeft.filter((f) => f.covered.includes(idx + ':-1')).every((f) => rel(f) < 0)).toBe(
        true,
      );
      expect(toLeft.some((f) => f.covered.includes(idx + ':-1'))).toBe(true);
      expect(toLeft.some((f) => f.covered.includes(idx + ':1'))).toBe(false);
      // nenhum quadro cobre fora do muro
      for (const f of frames)
        if (Math.abs(rel(f)) >= edge)
          expect(f.covered.filter((c) => c.startsWith(idx + ':'))).toEqual([]);
    },
  );

  it.each([0, 1])(
    'porta %i: atravessa para a direita, anda além e volta atravessando: volta é o espelho da ida',
    (idx) => {
      const d = layout.doors[idx];
      const frames = sim(d.x - 90, [
        [1, 6],
        [-1, 6],
      ]);
      const half = Math.floor(frames.length / 2);
      const out = frames.slice(0, half).filter((f) => Math.abs(f.x - d.x) < 60);
      const back = frames.slice(half).filter((f) => Math.abs(f.x - d.x) < 60);
      // ida: cobre só do centro para a direita; volta: cobre só do centro para a esquerda
      expect(
        out
          .filter((f) => f.covered.length)
          .every((f) => f.x > d.x && f.covered.every((c) => c === idx + ':1')),
      ).toBe(true);
      expect(
        back
          .filter((f) => f.covered.length)
          .every((f) => f.x < d.x && f.covered.every((c) => c === idx + ':-1')),
      ).toBe(true);
      expect(coveredAt(frames, idx, (r) => r > 0 && r < 30).length).toBeGreaterThan(0);
    },
  );

  it('para na borda da frente do muro (ainda encostando) e volta: na volta a viga por onde passou fica ATRÁS dele', () => {
    const d = layout.doors[0];
    // anda até ~x=+40 (corpo ainda encosta no muro), para, e então volta
    const frames = sim(d.x - 90, [
      [1, 1.9],
      [0, 1.5],
      [-1, 4],
    ]);
    const last = frames.filter((f, i) => i >= 1.9 * 60 + 90);
    const back = last.filter((f) => Math.abs(f.x - d.x) < DOOR_HALF + KNIGHT_BODY_HALF);
    expect(back.length).toBeGreaterThan(0);
    // na volta nunca é coberto pela metade direita; só pela esquerda e só depois do centro
    expect(back.some((f) => f.covered.includes('0:1'))).toBe(false);
    expect(
      back
        .filter((f) => f.covered.length)
        .every((f) => f.x < d.x && f.covered.every((c) => c === '0:-1')),
    ).toBe(true);
  });

  it('dá meia-volta dentro do vão depois do centro e segue para o lado de onde veio: espelho da entrada', () => {
    const d = layout.doors[1];
    const frames = sim(d.x - 90, [
      [1, 1.9], // passa do centro
      [-1, 5], // volta e atravessa para a esquerda
    ]);
    const back = frames.slice(Math.round(1.9 * 60) + 20);
    const inWall = back.filter((f) => Math.abs(f.x - d.x) < DOOR_HALF + KNIGHT_BODY_HALF);
    expect(inWall.some((f) => f.covered.includes('1:1'))).toBe(false);
    expect(inWall.filter((f) => f.covered.length).every((f) => f.x < d.x)).toBe(true);
    expect(inWall.some((f) => f.covered.includes('1:-1'))).toBe(true);
  });

  it('nascer nos dois lados da porta e andar para dentro cobre só depois do centro', () => {
    for (const idx of [0, 1]) {
      const d = layout.doors[idx];
      const left = sim(d.x - 70, [[1, 3]]);
      const right = sim(d.x + 70, [[-1, 3]]);
      expect(left.filter((f) => f.covered.length).every((f) => f.x > d.x)).toBe(true);
      expect(right.filter((f) => f.covered.length).every((f) => f.x < d.x)).toBe(true);
      expect(left.some((f) => f.covered.length)).toBe(true);
      expect(right.some((f) => f.covered.length)).toBe(true);
    }
  });
});
