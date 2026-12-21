/**
 * Small dependency-free GitHub API client for the portfolio.
 *
 * - `fetchRepos()`  raw network call, returns `Repo[]`, throws `GitHubError`.
 * - `loadRepos()`   cached wrapper, returns `{ repos, source, error? }`.
 */

const CACHE_VERSION = 1;
const CACHE_PREFIX = 'portfolio:github:repos:v' + CACHE_VERSION + ':';
const MAX_PAGES = 10;

/**
 * @typedef {Object} Repo
 * @property {string} name
 * @property {string|null} description
 * @property {string|null} language
 * @property {number} stars
 * @property {string} url
 * @property {string|null} homepage
 * @property {boolean} fork
 * @property {string[]} topics
 * @property {string|null} pushedAt ISO date string
 */

/**
 * Typed error. `kind`: 'rate-limit' | 'http' | 'network' | 'timeout' | 'invalid'.
 * `status` is set for 'http'/'rate-limit'; `resetAt` (Date|null) for 'rate-limit'.
 * An abort through the caller's own signal is reported as 'network'.
 */
export class GitHubError extends Error {
  constructor(kind, message, { status = null, resetAt = null, cause } = {}) {
    super(message, cause ? { cause } : undefined);
    this.name = 'GitHubError';
    this.kind = kind;
    this.status = status;
    this.resetAt = resetAt;
  }
}

/** sessionStorage if usable, otherwise null. Never throws. */
export function safeSessionStorage() {
  try {
    const s = globalThis.sessionStorage;
    if (!s) return null;
    const probe = '__portfolio_probe__';
    s.setItem(probe, '1');
    s.removeItem(probe);
    return s;
  } catch {
    return null;
  }
}

function normalize(r) {
  return {
    name: String(r.name),
    description: r.description ?? null,
    language: r.language ?? null,
    stars: Number(r.stargazers_count) || 0,
    url: r.html_url,
    homepage: r.homepage ? r.homepage : null,
    fork: Boolean(r.fork),
    topics: Array.isArray(r.topics) ? r.topics : [],
    pushedAt: r.pushed_at ?? null,
  };
}

function nextLink(header) {
  if (!header) return null;
  for (const part of header.split(',')) {
    const m = part.match(/<([^>]+)>\s*;\s*rel="next"/);
    if (m) return m[1];
  }
  return null;
}

function rateLimitError(res) {
  const remaining = res.headers.get('x-ratelimit-remaining');
  if (res.status === 429 || (res.status === 403 && remaining === '0')) {
    const reset = Number(res.headers.get('x-ratelimit-reset'));
    return new GitHubError('rate-limit', 'GitHub API rate limit exceeded', {
      status: res.status,
      resetAt: reset > 0 ? new Date(reset * 1000) : null,
    });
  }
  return null;
}

/**
 * Raw network call: all public, non-archived repos of `user` except the
 * profile repo, forks included (flagged), newest push first.
 * @returns {Promise<Repo[]>}
 * @throws {GitHubError}
 */
export async function fetchRepos({
  user = 'perondi09',
  fetchImpl = globalThis.fetch,
  signal,
  timeoutMs = 8000,
} = {}) {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const onAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener('abort', onAbort, { once: true });
  }

  try {
    let url = `https://api.github.com/users/${encodeURIComponent(user)}/repos?per_page=100&sort=pushed`;
    const raw = [];
    for (let page = 0; url && page < MAX_PAGES; page++) {
      let res;
      try {
        res = await fetchImpl(url, {
          headers: { Accept: 'application/vnd.github+json' },
          signal: controller.signal,
        });
      } catch (err) {
        if (timedOut) throw new GitHubError('timeout', `Request timed out after ${timeoutMs}ms`, { cause: err });
        throw new GitHubError('network', err?.message || 'Network error', { cause: err });
      }
      if (!res.ok) {
        throw (
          rateLimitError(res) ||
          new GitHubError('http', `GitHub API responded with ${res.status}`, { status: res.status })
        );
      }
      let data;
      try {
        data = await res.json();
      } catch (err) {
        if (timedOut) throw new GitHubError('timeout', `Request timed out after ${timeoutMs}ms`, { cause: err });
        throw new GitHubError('invalid', 'Response is not valid JSON', { cause: err });
      }
      if (!Array.isArray(data)) throw new GitHubError('invalid', 'Expected an array of repositories');
      raw.push(...data);
      url = nextLink(res.headers.get('link'));
    }

    const profile = user.toLowerCase();
    return raw
      .filter((r) => r && !r.archived && String(r.name).toLowerCase() !== profile)
      .map(normalize)
      .sort((a, b) => (Date.parse(b.pushedAt) || 0) - (Date.parse(a.pushedAt) || 0));
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

function readCache(storage, key) {
  try {
    const parsed = JSON.parse(storage?.getItem(key));
    if (parsed && Array.isArray(parsed.repos) && Number.isFinite(parsed.ts)) return parsed;
  } catch {
    /* ignore corrupt cache */
  }
  return null;
}

function writeCache(storage, key, repos) {
  try {
    storage?.setItem(key, JSON.stringify({ ts: Date.now(), repos }));
  } catch {
    /* quota / privacy mode: ignore */
  }
}

/**
 * Cached loader.
 * @param {Object} [opts] same as fetchRepos plus `storage` (Storage-like or null)
 *   and `ttlMs` (default 10 min).
 * @returns {Promise<{ repos: Repo[], source: 'network'|'cache'|'stale-cache', error?: GitHubError }>}
 *   `cache` = fresh within ttl; `stale-cache` = network failed, older cache served
 *   (the failure is in `error`). Throws GitHubError when the network fails and no cache exists.
 */
export async function loadRepos({
  user = 'perondi09',
  fetchImpl = globalThis.fetch,
  signal,
  timeoutMs = 8000,
  storage = safeSessionStorage(),
  ttlMs = 10 * 60 * 1000,
} = {}) {
  const key = CACHE_PREFIX + user.toLowerCase();
  const cached = readCache(storage, key);
  if (cached && Date.now() - cached.ts < ttlMs) return { repos: cached.repos, source: 'cache' };

  try {
    const repos = await fetchRepos({ user, fetchImpl, signal, timeoutMs });
    writeCache(storage, key, repos);
    return { repos, source: 'network' };
  } catch (err) {
    if (cached) {
      const error = err instanceof GitHubError ? err : new GitHubError('network', String(err?.message || err), { cause: err });
      return { repos: cached.repos, source: 'stale-cache', error };
    }
    throw err;
  }
}
