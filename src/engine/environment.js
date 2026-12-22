import { detectTouch } from './viewport.js';

/** Dispositivo de toque, lido do navegador (`?touch` força o modo de toque). */
export function detectTouchDevice(win = window) {
  return detectTouch({
    coarse: win.matchMedia('(pointer: coarse)').matches,
    hoverNone: win.matchMedia('(hover: none)').matches,
    maxTouchPoints: win.navigator.maxTouchPoints ?? 0,
    forced: new URLSearchParams(win.location.search).has('touch'),
  });
}

/** Preferência por menos movimento, sempre atual. Use `.reduced`. */
export function watchReducedMotion(win = window) {
  const query = win.matchMedia('(prefers-reduced-motion: reduce)');
  const state = { reduced: query.matches };
  query.addEventListener('change', (e) => {
    state.reduced = e.matches;
  });
  return state;
}
