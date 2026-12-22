/**
 * Travessia das portas entre zonas, como máquina de estados pura (sem DOM):
 * idle -> entering -> fade -> exiting -> idle.
 * Cada emenda tem UMA porta (sempre aberta) num muro; atravessá-la, em qualquer sentido, leva à zona
 * vizinha: o cavaleiro entra na sala e escurece, a tela vai ao preto e ele sai pela mesma porta, do outro
 * lado do muro. O "corte" (câmera e zona) acontece no meio do fade, sob a tela preta.
 */
import { DOOR_EXIT_WALK, DOOR_REACH } from '../engine/world.js';

export const DURATION = Object.freeze({ entering: 0.5, fade: 0.4, exiting: 0.5 });
const ORDER = ['entering', 'fade', 'exiting'];

export const idleTransition = () => ({
  phase: 'idle',
  t: 0,
  door: -1,
  dir: 0,
  fromX: 0,
  cut: false,
});
export const isLocked = (st) => st.phase !== 'idle';

/** Porta acionada por quem está em `x` andando para `axis` (-1/0/1), ou -1. */
export function triggerDoor(layout, x, axis) {
  if (!axis) return -1;
  for (let i = 0; i < layout.doors.length; i++) {
    const rel = (x - layout.doors[i].x) * axis; // negativo = ainda não chegou à porta
    if (rel >= -DOOR_REACH && rel <= 0) return i;
  }
  return -1;
}

/** Inicia a travessia pela porta `door` no sentido `dir`; ignorada se já houver uma em curso. */
export function beginTransition(st, door, dir, fromX) {
  if (st.phase !== 'idle' || door < 0 || !dir) return st;
  return { phase: 'entering', t: 0, door, dir, fromX, cut: false };
}

/**
 * Avança `dt` segundos. Eventos: `cut` (trocar de lado) e `done` (voltou a idle), ambos com
 * `door` e `dir`. Com `reduced`, corta na hora (sem animação).
 * @returns {{state:object, events:{type:'cut'|'done', door:number, dir:number}[]}}
 */
export function stepTransition(st, dt, reduced = false) {
  const events = [];
  if (st.phase === 'idle') return { state: st, events };
  const ev = (type) => ({ type, door: st.door, dir: st.dir });
  if (reduced) {
    if (!st.cut) events.push(ev('cut'));
    events.push(ev('done'));
    return { state: idleTransition(), events };
  }
  const s = { ...st, t: st.t + dt };
  while (s.phase !== 'idle' && s.t >= DURATION[s.phase]) {
    if (s.phase === 'fade' && !s.cut) {
      s.cut = true;
      events.push(ev('cut'));
    }
    s.t -= DURATION[s.phase];
    const next = ORDER[ORDER.indexOf(s.phase) + 1];
    if (next) {
      s.phase = next;
    } else {
      events.push(ev('done'));
      return { state: idleTransition(), events };
    }
  }
  if (s.phase === 'fade' && !s.cut && s.t >= DURATION.fade / 2) {
    s.cut = true;
    events.push(ev('cut'));
  }
  return { state: s, events };
}

const progress = (st) => (st.phase === 'idle' ? 0 : Math.min(1, st.t / DURATION[st.phase]));

/** Opacidade do cavaleiro (entra escurecendo, sai clareando). */
export function knightAlphaOf(st) {
  const p = progress(st);
  if (st.phase === 'entering') return 1 - p;
  if (st.phase === 'fade') return 0;
  if (st.phase === 'exiting') return p;
  return 1;
}

/** Opacidade do preto que cobre a tela: pico no corte. */
export function fadeOf(st) {
  return st.phase === 'fade' ? Math.min(1, Math.sin(Math.PI * progress(st)) * 1.5) : 0;
}

/** x do cavaleiro durante a travessia: anda até a porta e sai dela andando no mesmo sentido. */
export function knightXOf(st, layout) {
  const p = progress(st);
  const x = layout.doors[st.door].x;
  switch (st.phase) {
    case 'entering':
      return st.fromX + (x - st.fromX) * p;
    case 'fade':
      return x;
    case 'exiting':
      return x + st.dir * DOOR_EXIT_WALK * p;
    default:
      return x + st.dir * DOOR_EXIT_WALK;
  }
}

/** Animação do cavaleiro: anda ao entrar e ao sair; parado no resto. */
export const knightAnimOf = (st) =>
  st.phase === 'entering' || st.phase === 'exiting' ? 'walk' : 'idle';
