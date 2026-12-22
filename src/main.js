import '@fontsource/press-start-2p/latin-400.css';
import './styles/palette.css';
import './styles/panel.css';
import './styles/style.css';
import { Game } from './game/Game.js';
import { loadRepos } from './data/github.js';
import { loadIntoGame } from './game/repoStatus.js';

const game = new Game({
  canvas: document.getElementById('stage'),
  gameRoot: document.getElementById('game'),
  hudRoot: document.getElementById('hud'),
  listRoot: document.getElementById('list-mode'),
  panelRoot: document.getElementById('panel-root'),
});

loadIntoGame(game, () => loadRepos({ user: 'perondi09' }));

game.start();
window.__game = import.meta.env.DEV ? game : undefined;
