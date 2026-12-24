/** @import { MotionMode, Store } from '../types.js' */

const KEY = 'motion';

/**
 * Quanto o jogo se mexe:
 * - `full`: tudo;
 * - `calm`: o sistema pede menos movimento e ninguém tocou no botão. Sem relâmpago, chuva, parallax nem
 *   transições, mas corvos e chamas continuam vivos;
 * - `still`: o botão parou o mundo. Só o cavaleiro se mexe.
 * A escolha no botão fica salva e vale mais que a preferência do sistema.
 * @param {Pick<Window, 'matchMedia'>} win
 * @param {Store} store
 */
export function createMotion(win, store) {
  const query = win.matchMedia('(prefers-reduced-motion: reduce)');
  /** @type {((mode: MotionMode) => void)[]} */
  const listeners = [];
  let system = query.matches;
  const saved = store.read(KEY);
  /** @type {MotionMode | null} */
  let choice = saved === 'full' || saved === 'still' ? saved : null;

  /** @type {() => MotionMode} */
  const mode = () => choice ?? (system ? 'calm' : 'full');
  const notify = () => listeners.forEach((fn) => fn(mode()));

  query.addEventListener('change', (e) => {
    system = e.matches;
    notify();
  });

  return {
    get mode() {
      return mode();
    },
    /** Sem transições, parallax nem câmera suave (`calm` e `still`). */
    get reduced() {
      return mode() !== 'full';
    },
    toggle() {
      choice = mode() === 'still' ? 'full' : 'still';
      store.write(KEY, choice);
      notify();
    },
    /**
     * Chama `fn(mode)` agora e a cada mudança.
     * @param {(mode: MotionMode) => void} fn
     */
    subscribe(fn) {
      listeners.push(fn);
      fn(mode());
    },
  };
}
