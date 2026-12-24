import '@fontsource/press-start-2p/latin-400.css';
import './styles/palette.css';
import './styles/panel.css';
import './styles/project.css';
import './styles/style.css';
import { Game } from './game/Game.ts';
import { loadRepos } from './data/github.ts';
import { loadIntoGame } from './game/projects/repoStatus.ts';
import { registerOffline } from './offline/register.ts';

/** @param id elemento que está sempre no index.html */
const byId = (id: string) => document.getElementById(id) as HTMLElement;

const game = new Game({
  canvas: byId('stage') as HTMLCanvasElement,
  gameRoot: byId('game'),
  hudRoot: byId('hud'),
  listRoot: byId('list-mode'),
  panelRoot: byId('panel-root'),
});

loadIntoGame(game, () => loadRepos({ user: 'perondi09' }));

game.start();
if (import.meta.env.PROD) registerOffline(window, { base: import.meta.env.BASE_URL });
window.__game = import.meta.env.DEV ? game : undefined;
