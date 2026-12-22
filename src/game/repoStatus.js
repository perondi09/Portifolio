/**
 * Estado dos repositórios -> mensagens e ligação com o jogo. Sem DOM: testável em Node.
 */
import { GitHubError } from '../data/github.js';

export const REPOS_URL = 'https://github.com/perondi09?tab=repositories';
export const REPOS_LINK_LABEL = 'Ver repositórios no GitHub';
export const STALE_NOTICE = 'Mostrando dados salvos — GitHub indisponível';
export const GENERIC_ERROR = 'Não foi possível carregar os projetos.';

/** Mensagem do estado vazio das catacumbas (canvas). `detail` é a mensagem do erro, se houver. */
export function statusMessage(status, detail) {
  if (status === 'loading') return 'Carregando projetos...';
  if (status === 'error') return detail || GENERIC_ERROR;
  return 'Nenhum projeto encontrado';
}

/** "HH:MM" no fuso local (ou em `timeZone`, para testes determinísticos). */
export function formatResetTime(date, timeZone) {
  return new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone,
  }).format(date);
}

/** Texto para o usuário conforme o tipo de falha da API. */
export function errorMessage(error, { timeZone } = {}) {
  if (error instanceof GitHubError && error.kind === 'rate-limit') {
    const at = error.resetAt instanceof Date ? error.resetAt : null;
    if (at && !Number.isNaN(at.getTime()))
      return `Limite da API do GitHub atingido. Tente novamente às ${formatResetTime(at, timeZone)}`;
    return 'Limite da API do GitHub atingido. Tente novamente mais tarde.';
  }
  return GENERIC_ERROR;
}

/** Aplica o resultado de `loadRepos` ao jogo; dados em cache vencido avisam sem bloquear. */
export function applyRepoResult(game, result) {
  game.setRepos(result.repos);
  game.setNotice(result.source === 'stale-cache' ? STALE_NOTICE : null);
}

/** Aplica uma falha de `loadRepos` ao jogo, com o link de saída para o GitHub. */
export function applyRepoError(game, error, opts) {
  game.setReposStatus('error', { message: errorMessage(error, opts), url: REPOS_URL });
}

/** Carrega os repositórios e entrega ao jogo (nunca rejeita). */
export async function loadIntoGame(game, load, opts) {
  game.setReposStatus('loading');
  try {
    applyRepoResult(game, await load());
  } catch (error) {
    applyRepoError(game, error, opts);
  }
}
