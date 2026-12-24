import { describe, it, expect } from 'vitest';
import { KNIGHT_PHYSICS, stepBody } from '../../../src/engine/physics.js';

const run = (seconds, dt, dir, start = { x: 100, vx: 0 }) => {
  let b = start;
  for (let t = 0; t < seconds - 1e-9; t += dt) b = stepBody(b, dir, dt, KNIGHT_PHYSICS, 0, 10000);
  return b;
};

describe('stepBody', () => {
  it('acelera até a velocidade máxima e não passa dela', () => {
    const b = run(2, 1 / 60, 1);
    expect(b.vx).toBeCloseTo(KNIGHT_PHYSICS.maxSpeed, 5);
  });

  it('é independente da taxa de quadros (60 vs 30 vs 144 fps)', () => {
    const a = run(1.5, 1 / 60, 1).x;
    const b = run(1.5, 1 / 30, 1).x;
    const c = run(1.5, 1 / 144, 1).x;
    expect(Math.abs(a - b)).toBeLessThan(1.5);
    expect(Math.abs(a - c)).toBeLessThan(1.5);
  });

  it('atrito para o cavaleiro sem passar do zero', () => {
    const b = run(1, 1 / 60, 0, { x: 100, vx: 70 });
    expect(b.vx).toBe(0);
    expect(b.x).toBeGreaterThan(100);
  });

  it('freia mais forte ao inverter a direção', () => {
    const b = stepBody({ x: 100, vx: 70 }, -1, 0.05, KNIGHT_PHYSICS, 0, 1000);
    expect(b.vx).toBeLessThan(70 - KNIGHT_PHYSICS.accel * 0.05);
  });

  it('limita ao mundo e zera a velocidade na parede', () => {
    const left = stepBody({ x: 1, vx: -70 }, -1, 0.1, KNIGHT_PHYSICS, 0, 500);
    expect(left).toMatchObject({ x: 0, vx: 0, blocked: true });
    const right = stepBody({ x: 499, vx: 70 }, 1, 0.1, KNIGHT_PHYSICS, 0, 500);
    expect(right).toMatchObject({ x: 500, vx: 0, blocked: true });
  });
});
