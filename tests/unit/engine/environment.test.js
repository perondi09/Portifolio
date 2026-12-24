import { describe, expect, it } from 'vitest';
import { detectTouchDevice } from '../../../src/engine/environment.ts';
import { createMotion } from '../../../src/engine/motion.ts';
import { createStore } from '../../../src/engine/storage.ts';
import { fakeStorage } from '../../helpers/fakeStorage.js';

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

describe('createMotion', () => {
  const motionFor = (win, storage = fakeStorage()) =>
    createMotion(win, createStore({ localStorage: storage }));

  it('sem escolha salva, segue a preferência do sistema enquanto ela muda', () => {
    const win = fakeWindow({ reduced: true });
    const motion = motionFor(win);
    expect(motion.mode).toBe('calm');
    expect(motion.reduced).toBe(true);
    win.listeners[0]({ matches: false });
    expect(motion.mode).toBe('full');
    expect(motion.reduced).toBe(false);
  });

  it('o botão para tudo e, no segundo toque, liga tudo, mesmo com o sistema pedindo menos', () => {
    for (const reduced of [true, false]) {
      const motion = motionFor(fakeWindow({ reduced }));
      motion.toggle();
      expect(motion.mode).toBe('still');
      expect(motion.reduced).toBe(true);
      motion.toggle();
      expect(motion.mode).toBe('full');
    }
  });

  it('a escolha fica salva e vale mais que o sistema', () => {
    const storage = fakeStorage();
    motionFor(fakeWindow({}), storage).toggle();
    const win = fakeWindow({});
    const next = motionFor(win, storage);
    expect(next.mode).toBe('still');
    win.listeners[0]({ matches: false });
    expect(next.mode).toBe('still');
  });

  it('avisa quem escuta, já com o estado atual', () => {
    const motion = motionFor(fakeWindow({}));
    const seen = [];
    motion.subscribe((mode) => seen.push(mode));
    motion.toggle();
    expect(seen).toEqual(['full', 'still']);
  });

  it('continua funcionando sem armazenamento ou com valor salvo inválido', () => {
    const broken = motionFor(fakeWindow({}), fakeStorage({}, { broken: true }));
    broken.toggle();
    expect(broken.mode).toBe('still');
    expect(motionFor(fakeWindow({}), fakeStorage({ 'perondi:motion': '"x"' })).mode).toBe('full');
    expect(motionFor(fakeWindow({}), fakeStorage({ 'perondi:motion': '{' })).mode).toBe('full');
  });
});
