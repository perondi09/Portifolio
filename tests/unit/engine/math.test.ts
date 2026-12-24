import { describe, it, expect } from 'vitest';
import { clamp } from '../../../src/engine/math.ts';

describe('clamp', () => {
  it('returns the value when within range', () => {
    expect(clamp(5, 0, 10)).toBe(5);
  });
  it('clamps to min', () => {
    expect(clamp(-3, 0, 10)).toBe(0);
  });
  it('clamps to max', () => {
    expect(clamp(42, 0, 10)).toBe(10);
  });
});
