/** @import { Store } from '../types.js' */

const PREFIX = 'perondi:';

/**
 * `localStorage` protegido: com o armazenamento bloqueado, cheio ou com valor corrompido, o jogo segue
 * sem salvar. Os valores são JSON; `read` devolve `fallback` quando não há nada legível.
 * @param {Pick<Window, 'localStorage'>} [win]
 * @returns {Store}
 */
export function createStore(win = window) {
  return {
    read(key, fallback = null) {
      try {
        return (
          JSON.parse(/** @type {string} */ (win.localStorage.getItem(PREFIX + key))) ?? fallback
        );
      } catch {
        return fallback;
      }
    },
    write(key, value) {
      try {
        win.localStorage.setItem(PREFIX + key, JSON.stringify(value));
      } catch {
        // sem armazenamento: a escolha vale só nesta visita
      }
    },
  };
}
