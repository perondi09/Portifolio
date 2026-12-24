import { profile as defaultProfile } from '../../data/profile.ts';
import { normalizeRepos } from '../../data/normalizeRepos.ts';
import { REPOS_URL } from './repoStatus.js';
import { orderWithFeatured, remainingCount, selectFeatured } from './featured.js';

/** @import { MoreInfo, Profile, Repo, RepoStatus, StatusDetail } from '../../types.ts' */

/**
 * Estado dos repositórios do GitHub: todos, os em destaque (que viram túmulos), o status do
 * carregamento e o detalhe do erro. Sem DOM nem jogo: testável em Node.
 */
export class RepoCatalog {
  /** @param {Profile} [profile] */
  constructor(profile = defaultProfile) {
    this.profile = profile;
    /** @type {Repo[]} */
    this.repos = []; // todos os repositórios públicos da API
    /** @type {Repo[]} */
    this.featured = []; // os que viram túmulos (profile.featuredRepos)
    /** @type {RepoStatus} */
    this.status = 'loading'; // 'loading' | 'ready' | 'error'
    /** @type {StatusDetail | null} */
    this.detail = null; // { message, url } em 'error'
  }

  /**
   * Aceita a lista da API (normalizando) e deriva os destaques.
   * @param {unknown} list dados externos: `normalizeRepos` confere cada item
   */
  setRepos(list) {
    this.repos = normalizeRepos(list);
    this.featured = selectFeatured(this.repos, this.profile.featuredRepos);
    this.status = 'ready';
    this.detail = null;
  }

  /**
   * @param {RepoStatus} status
   * @param {StatusDetail | null} [detail]
   */
  setStatus(status, detail = null) {
    this.status = status;
    this.detail = detail;
  }

  /** Lista completa para o modo lista: destaques primeiro. */
  ordered() {
    return orderWithFeatured(this.repos, this.profile.featuredRepos);
  }

  /**
   * Conteúdo do painel do grimório, conforme o estado dos repositórios.
   * @returns {MoreInfo}
   */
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
