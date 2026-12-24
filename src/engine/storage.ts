import type { Store } from '../types.ts';

const PREFIX = 'perondi:';

/**
 * `localStorage` protegido: com o armazenamento bloqueado, cheio ou com valor corrompido, o jogo segue
 * sem salvar. Os valores são JSON; `read` devolve `fallback` quando não há nada legível.
 */
export function createStore(win: Pick<Window, 'localStorage'> = window): Store {
  return {
    read(key, fallback = null) {
      try {
        return JSON.parse(win.localStorage.getItem(PREFIX + key) as string) ?? fallback;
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
