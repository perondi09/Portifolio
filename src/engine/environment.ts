import { detectTouch } from './viewport.ts';

/** Dispositivo de toque, lido do navegador (`?touch` força o modo de toque). */
export function detectTouchDevice(win = window) {
  return detectTouch({
    coarse: win.matchMedia('(pointer: coarse)').matches,
    hoverNone: win.matchMedia('(hover: none)').matches,
    maxTouchPoints: win.navigator.maxTouchPoints ?? 0,
    forced: new URLSearchParams(win.location.search).has('touch'),
  });
}
