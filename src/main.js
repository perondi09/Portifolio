import './styles/style.css';
import { Game } from './game/Game.js';

/** Amostra só para desenvolvimento: dados obviamente falsos, até a API real ser integrada. */
const DEV_SAMPLE_REPOS = [
  {
    name: 'exemplo-api',
    description: '[DEV] Repositório de exemplo para testar as portas rúnicas.',
    language: 'JavaScript',
    stars: 12,
    url: 'https://github.com/perondi09',
    homepage: 'https://example.com',
    fork: false,
    topics: ['exemplo', 'api'],
    pushedAt: '2025-01-15T12:00:00Z',
  },
  {
    name: 'exemplo-sem-descricao',
    description: '',
    language: 'C#',
    stars: 0,
    url: 'https://github.com/perondi09',
    homepage: '',
    fork: true,
    topics: [],
    pushedAt: '2024-06-01T12:00:00Z',
  },
  {
    name: 'exemplo-com-nome-bem-longo-para-testar-o-corte',
    description: '[DEV] Terceiro item fictício.',
    language: 'TypeScript',
    stars: 3,
    url: 'https://github.com/perondi09',
    homepage: '',
    fork: false,
    topics: ['demo', 'typescript', 'placeholder'],
    pushedAt: '',
  },
];

const game = new Game({
  canvas: document.getElementById('stage'),
  gameRoot: document.getElementById('game'),
  hudRoot: document.getElementById('hud'),
  listRoot: document.getElementById('list-mode'),
  panelRoot: document.getElementById('panel-root'),
});

if (import.meta.env.DEV) {
  game.setRepos(DEV_SAMPLE_REPOS);
} else {
  // Produção: "Carregando projetos..." até a integração com a API do GitHub chamar game.setRepos(lista).
  game.setReposStatus('loading');
}

game.start();
window.__game = import.meta.env.DEV ? game : undefined;
