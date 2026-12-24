// @vitest-environment node
import { afterEach, describe, it, expect, vi } from 'vitest';
import { GitHubError } from '../../../../src/data/github.js';
import { setLang } from '../../../../src/i18n/index.js';
import {
  REPOS_URL,
  applyRepoError,
  applyRepoResult,
  errorMessage,
  formatResetTime,
  genericError,
  loadIntoGame,
  staleNotice,
  statusMessage,
} from '../../../../src/game/projects/repoStatus.js';

/** Jogo falso: só registra as chamadas que o código de ligação faz. */
function fakeGame() {
  const calls = [];
  return {
    calls,
    setRepos: (list) => calls.push(['setRepos', list]),
    setReposStatus: (status, detail) => calls.push(['setReposStatus', status, detail]),
    setNotice: (text) => calls.push(['setNotice', text]),
  };
}
const repos = [{ name: 'a' }, { name: 'b' }];

afterEach(() => setLang('pt'));

describe('formatResetTime', () => {
  const reset = new Date('2026-03-10T17:05:00Z');
  it('formata HH:MM no fuso indicado (determinístico)', () => {
    expect(formatResetTime(reset, 'UTC')).toBe('17:05');
    expect(formatResetTime(reset, 'America/Sao_Paulo')).toBe('14:05');
  });
  it('usa 24h com zero à esquerda', () => {
    expect(formatResetTime(new Date('2026-03-10T03:07:00Z'), 'UTC')).toBe('03:07');
    expect(formatResetTime(new Date('2026-03-10T00:00:00Z'), 'UTC')).toBe('00:00');
  });
});

describe('errorMessage', () => {
  it('rate-limit informa o horário de liberação', () => {
    const err = new GitHubError('rate-limit', 'x', {
      status: 403,
      resetAt: new Date('2026-03-10T17:05:00Z'),
    });
    expect(errorMessage(err, { timeZone: 'America/Sao_Paulo' })).toBe(
      'Limite da API do GitHub atingido. Tente novamente às 14:05',
    );
  });
  it('rate-limit sem horário válido não exibe "Invalid Date"', () => {
    for (const resetAt of [null, new Date('nope')]) {
      const msg = errorMessage(new GitHubError('rate-limit', 'x', { resetAt }));
      expect(msg).toBe('Limite da API do GitHub atingido. Tente novamente mais tarde.');
    }
  });
  it('demais falhas usam a mensagem genérica', () => {
    for (const kind of ['http', 'network', 'timeout', 'invalid'])
      expect(errorMessage(new GitHubError(kind, 'x'))).toBe(genericError());
    expect(errorMessage(new TypeError('boom'))).toBe(genericError());
    expect(genericError()).toBe('Não foi possível carregar os projetos.');
  });
});

describe('em inglês', () => {
  it('a mensagem do erro é lida no idioma do momento', () => {
    const game = fakeGame();
    const resetAt = new Date('2026-03-10T17:05:00Z');
    applyRepoError(game, new GitHubError('rate-limit', 'x', { resetAt }), { timeZone: 'UTC' });
    const detail = game.calls[0][2];
    setLang('en');
    expect(detail.message).toBe('GitHub API limit reached. Try again at 17:05');
    expect(statusMessage('loading')).toBe('Loading projects...');
    expect(staleNotice()).toBe('Showing saved data — GitHub unavailable');
  });
});

describe('statusMessage', () => {
  it('mapeia cada estado', () => {
    expect(statusMessage('loading')).toBe('Carregando projetos...');
    expect(statusMessage('error', 'Falhou')).toBe('Falhou');
    expect(statusMessage('error')).toBe(genericError());
    expect(statusMessage('ready')).toBe('Nenhum projeto encontrado');
  });
});

describe('ligação com o jogo', () => {
  it('applyRepoResult: rede/cache mostram os repositórios sem aviso', () => {
    for (const source of ['network', 'cache']) {
      const game = fakeGame();
      applyRepoResult(game, { repos, source });
      expect(game.calls).toEqual([
        ['setRepos', repos],
        ['setNotice', null],
      ]);
    }
  });

  it('applyRepoResult: stale-cache mostra os repositórios e avisa sem bloquear', () => {
    const game = fakeGame();
    applyRepoResult(game, { repos, source: 'stale-cache', error: new GitHubError('network', 'x') });
    expect(game.calls).toEqual([
      ['setRepos', repos],
      ['setNotice', staleNotice],
    ]);
    expect(staleNotice()).toBe('Mostrando dados salvos — GitHub indisponível');
  });

  it('applyRepoError: status de erro com mensagem e link do GitHub', () => {
    const game = fakeGame();
    applyRepoError(game, new GitHubError('http', 'x', { status: 500 }));
    expect(game.calls).toEqual([
      ['setReposStatus', 'error', { message: genericError(), url: REPOS_URL }],
    ]);
    expect(REPOS_URL).toBe('https://github.com/perondi09?tab=repositories');
  });

  it('loadIntoGame: sucesso', async () => {
    const game = fakeGame();
    await loadIntoGame(game, async () => ({ repos, source: 'network' }));
    expect(game.calls.map((c) => c[0])).toEqual(['setReposStatus', 'setRepos', 'setNotice']);
    expect(game.calls[0][1]).toBe('loading');
  });

  it('loadIntoGame: stale-cache', async () => {
    const game = fakeGame();
    await loadIntoGame(game, async () => ({ repos, source: 'stale-cache' }));
    expect(game.calls.at(-1)).toEqual(['setNotice', staleNotice]);
  });

  it('loadIntoGame: erro de rate-limit nunca rejeita e mostra o horário', async () => {
    const game = fakeGame();
    const resetAt = new Date('2026-03-10T17:05:00Z');
    const load = vi.fn().mockRejectedValue(new GitHubError('rate-limit', 'x', { resetAt }));
    await expect(loadIntoGame(game, load, { timeZone: 'UTC' })).resolves.toBeUndefined();
    expect(game.calls.at(-1)).toEqual([
      'setReposStatus',
      'error',
      { message: 'Limite da API do GitHub atingido. Tente novamente às 17:05', url: REPOS_URL },
    ]);
    expect(game.calls.some((c) => c[0] === 'setRepos')).toBe(false);
  });
});
