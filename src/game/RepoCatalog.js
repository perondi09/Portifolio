import { profile as defaultProfile } from '../data/profile.js';
import { normalizeRepos } from './interactables.js';
import { REPOS_URL } from './repoStatus.js';
import { orderWithFeatured, remainingCount, selectFeatured } from './featured.js';

/**
 * Estado dos repositórios do GitHub: todos, os em destaque (que viram túmulos), o status do
 * carregamento e o detalhe do erro. Sem DOM nem jogo: testável em Node.
 */
export class RepoCatalog {
  constructor(profile = defaultProfile) {
    this.profile = profile;
    this.repos = []; // todos os repositórios públicos da API
    this.featured = []; // os que viram túmulos (profile.featuredRepos)
    this.status = 'loading'; // 'loading' | 'ready' | 'error'
    this.detail = null; // { message, url } em 'error'
  }

  /** Aceita a lista da API (normalizando) e deriva os destaques. */
  setRepos(list) {
    this.repos = normalizeRepos(list);
    this.featured = selectFeatured(this.repos, this.profile.featuredRepos);
    this.status = 'ready';
    this.detail = null;
  }

  setStatus(status, detail = null) {
    this.status = status;
    this.detail = detail;
  }

  /** Lista completa para o modo lista: destaques primeiro. */
  ordered() {
    return orderWithFeatured(this.repos, this.profile.featuredRepos);
  }

  /** Conteúdo do painel da grimório, conforme o estado dos repositórios. */
  moreInfo() {
    return {
      status: this.status,
      message: this.detail?.message,
      remaining: remainingCount(this.repos.length, this.featured.length),
      total: this.repos.length,
      url: this.detail?.url ?? REPOS_URL,
    };
  }
}
