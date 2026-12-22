import { describe, expect, it } from 'vitest';
import { detectTouchDevice, watchReducedMotion } from '../../src/engine/environment.js';

const fakeWindow = ({
  coarse = false,
  hoverNone = false,
  points = 0,
  search = '',
  reduced = false,
}) => {
  const listeners = [];
  const queries = {
    '(pointer: coarse)': { matches: coarse },
    '(hover: none)': { matches: hoverNone },
    '(prefers-reduced-motion: reduce)': {
      matches: reduced,
      addEventListener: (_, fn) => listeners.push(fn),
    },
  };
  return {
    listeners,
    matchMedia: (q) => queries[q],
    navigator: { maxTouchPoints: points },
    location: { search },
  };
};

describe('detectTouchDevice', () => {
  it('lê o navegador e respeita ?touch', () => {
    expect(detectTouchDevice(fakeWindow({}))).toBe(false);
    expect(detectTouchDevice(fakeWindow({ coarse: true, hoverNone: true, points: 5 }))).toBe(true);
    expect(detectTouchDevice(fakeWindow({ search: '?touch' }))).toBe(true);
  });
});

describe('watchReducedMotion', () => {
  it('mantém o estado atualizado quando a preferência muda', () => {
    const win = fakeWindow({ reduced: true });
    const motion = watchReducedMotion(win);
    expect(motion.reduced).toBe(true);
    win.listeners[0]({ matches: false });
    expect(motion.reduced).toBe(false);
  });
});
