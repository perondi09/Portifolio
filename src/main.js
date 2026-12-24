import '@fontsource/press-start-2p/latin-400.css';
import './styles/palette.css';
import './styles/panel.css';
import './styles/project.css';
import './styles/style.css';
import { Game } from './game/Game.js';
import { loadRepos } from './data/github.js';
import { loadIntoGame } from './game/projects/repoStatus.js';
import { registerOffline } from './offline/register.js';

/** @param {string} id elemento que está sempre no index.html */
const byId = (id) => /** @type {HTMLElement} */ (document.getElementById(id));

const game = new Game({
  canvas: /** @type {HTMLCanvasElement} */ (byId('stage')),
  gameRoot: byId('game'),
  hudRoot: byId('hud'),
  listRoot: byId('list-mode'),
  panelRoot: byId('panel-root'),
});

loadIntoGame(game, () => loadRepos({ user: 'perondi09' }));

game.start();
if (import.meta.env.PROD) registerOffline(window, { base: import.meta.env.BASE_URL });
window.__game = import.meta.env.DEV ? game : undefined;
