import type { Game } from './game/Game.js';

declare global {
  interface Window {
    /** O jogo, para depurar no console: só no servidor de desenvolvimento. */
    __game?: Game;
  }
}
