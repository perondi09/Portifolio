/**
 * Estado dos repositórios -> mensagens e ligação com o jogo. Sem DOM: testável em Node. As mensagens são
 * montadas ao serem lidas, para acompanhar a troca de idioma.
 */
import { GitHubError } from '../../data/github.ts';
import { locale, t } from '../../i18n/index.ts';
import type { GitHubRepo, RepoStatus } from '../../types.ts';
import type { Game } from '../Game.ts';

export type LoadResult = { repos: GitHubRepo[]; source: 'network' | 'cache' | 'stale-cache' };
/** `timeZone`: para testes determinísticos */
export type ErrorOptions = { timeZone?: string };

export const REPOS_URL = 'https://github.com/perondi09?tab=repositories';

export const staleNotice = () => t('status.stale');
export const genericError = () => t('status.error');

/** Mensagem do estado vazio das catacumbas (canvas). `detail` é a mensagem do erro, se houver. */
export function statusMessage(status: RepoStatus, detail?: string) {
  if (status === 'loading') return t('status.loading');
  if (status === 'error') return detail || genericError();
  return t('status.empty');
}

/** "HH:MM" no fuso local (ou em `timeZone`, para testes determinísticos). */
export function formatResetTime(date: Date, timeZone?: string) {
  return new Intl.DateTimeFormat(locale(), {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone,
  }).format(date);
}

/** Texto para o usuário conforme o tipo de falha da API. */
export function errorMessage(error: unknown, { timeZone }: ErrorOptions = {}) {
  if (error instanceof GitHubError && error.kind === 'rate-limit') {
    const at = error.resetAt instanceof Date ? error.resetAt : null;
    if (at && !Number.isNaN(at.getTime()))
      return t('status.limitAt', { time: formatResetTime(at, timeZone) });
    return t('status.limit');
  }
  return genericError();
}

/** Aplica o resultado de `loadRepos` ao jogo; dados em cache vencido avisam sem bloquear. */
export function applyRepoResult(game: Pick<Game, 'setRepos' | 'setNotice'>, result: LoadResult) {
  game.setRepos(result.repos);
  game.setNotice(result.source === 'stale-cache' ? staleNotice : null);
}

/** Aplica uma falha de `loadRepos` ao jogo, com o link de saída para o GitHub. */
export function applyRepoError(
  game: Pick<Game, 'setReposStatus'>,
  error: unknown,
  opts?: ErrorOptions,
) {
  game.setReposStatus('error', {
    get message() {
      return errorMessage(error, opts);
    },
    url: REPOS_URL,
  });
}

/** Carrega os repositórios e entrega ao jogo (nunca rejeita). */
export async function loadIntoGame(
  game: Pick<Game, 'setRepos' | 'setNotice' | 'setReposStatus'>,
  load: () => Promise<LoadResult>,
  opts?: ErrorOptions,
) {
  game.setReposStatus('loading');
  try {
    applyRepoResult(game, await load());
  } catch (error) {
    applyRepoError(game, error, opts);
  }
}
