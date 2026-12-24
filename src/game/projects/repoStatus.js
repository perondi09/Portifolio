/**
 * Estado dos repositórios -> mensagens e ligação com o jogo. Sem DOM: testável em Node. As mensagens são
 * montadas ao serem lidas, para acompanhar a troca de idioma.
 */
import { GitHubError } from '../../data/github.js';
import { locale, t } from '../../i18n/index.js';

/** @import { GitHubRepo, RepoStatus } from '../../types.js' */
/** @import { Game } from '../Game.js' */

/** @typedef {{ repos: GitHubRepo[], source: 'network' | 'cache' | 'stale-cache' }} LoadResult */
/** @typedef {{ timeZone?: string }} ErrorOptions `timeZone`: para testes determinísticos */

export const REPOS_URL = 'https://github.com/perondi09?tab=repositories';

export const staleNotice = () => t('status.stale');
export const genericError = () => t('status.error');

/**
 * Mensagem do estado vazio das catacumbas (canvas). `detail` é a mensagem do erro, se houver.
 * @param {RepoStatus} status
 * @param {string} [detail]
 */
export function statusMessage(status, detail) {
  if (status === 'loading') return t('status.loading');
  if (status === 'error') return detail || genericError();
  return t('status.empty');
}

/**
 * "HH:MM" no fuso local (ou em `timeZone`, para testes determinísticos).
 * @param {Date} date
 * @param {string} [timeZone]
 */
export function formatResetTime(date, timeZone) {
  return new Intl.DateTimeFormat(locale(), {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone,
  }).format(date);
}

/**
 * Texto para o usuário conforme o tipo de falha da API.
 * @param {unknown} error
 * @param {ErrorOptions} [options]
 */
export function errorMessage(error, { timeZone } = {}) {
  if (error instanceof GitHubError && error.kind === 'rate-limit') {
    const at = error.resetAt instanceof Date ? error.resetAt : null;
    if (at && !Number.isNaN(at.getTime()))
      return t('status.limitAt', { time: formatResetTime(at, timeZone) });
    return t('status.limit');
  }
  return genericError();
}

/**
 * Aplica o resultado de `loadRepos` ao jogo; dados em cache vencido avisam sem bloquear.
 * @param {Pick<Game, 'setRepos' | 'setNotice'>} game
 * @param {LoadResult} result
 */
export function applyRepoResult(game, result) {
  game.setRepos(result.repos);
  game.setNotice(result.source === 'stale-cache' ? staleNotice : null);
}

/**
 * Aplica uma falha de `loadRepos` ao jogo, com o link de saída para o GitHub.
 * @param {Pick<Game, 'setReposStatus'>} game
 * @param {unknown} error
 * @param {ErrorOptions} [opts]
 */
export function applyRepoError(game, error, opts) {
  game.setReposStatus('error', {
    get message() {
      return errorMessage(error, opts);
    },
    url: REPOS_URL,
  });
}

/**
 * Carrega os repositórios e entrega ao jogo (nunca rejeita).
 * @param {Pick<Game, 'setRepos' | 'setNotice' | 'setReposStatus'>} game
 * @param {() => Promise<LoadResult>} load
 * @param {ErrorOptions} [opts]
 */
export async function loadIntoGame(game, load, opts) {
  game.setReposStatus('loading');
  try {
    applyRepoResult(game, await load());
  } catch (error) {
    applyRepoError(game, error, opts);
  }
}
