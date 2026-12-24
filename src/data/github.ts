/**
 * Small dependency-free GitHub API client for the portfolio.
 *
 * - `fetchRepos()`  raw network call, returns `GitHubRepo[]`, throws `GitHubError`.
 * - `loadRepos()`   cached wrapper, returns `{ repos, source, error? }`.
 */
import type { GitHubRepo } from '../types.ts';

const CACHE_VERSION = 1;
const CACHE_PREFIX = 'portfolio:github:repos:v' + CACHE_VERSION + ':';
const MAX_PAGES = 10;
const API_ORIGIN = 'https://api.github.com';
/** Folga para pequenos ajustes do relógio; além dela, um cache "do futuro" é recusado. */
const CLOCK_TOLERANCE_MS = 60 * 1000;

export type GitHubErrorKind = 'rate-limit' | 'http' | 'network' | 'timeout' | 'invalid';

/** The fields read from GitHub's response. */
export interface ApiRepo {
  name: string;
  description?: string | null;
  language?: string | null;
  stargazers_count?: number;
  html_url: string;
  homepage?: string | null;
  fork?: boolean;
  archived?: boolean;
  topics?: string[];
  pushed_at?: string | null;
}

export type RepoCache = { ts: number; repos: GitHubRepo[] };
export type CacheStorageLike = Pick<Storage, 'getItem' | 'setItem'> | null;

export interface FetchOptions {
  user?: string;
  fetchImpl?: typeof fetch;
  signal?: AbortSignal;
  timeoutMs?: number;
}

export type LoadResult = { repos: GitHubRepo[]; source: 'network' | 'cache' | 'stale-cache'; error?: GitHubError };

/**
 * Typed error. `kind`: 'rate-limit' | 'http' | 'network' | 'timeout' | 'invalid'.
 * `status` is set for 'http'/'rate-limit'; `resetAt` (Date|null) for 'rate-limit'.
 * An abort through the caller's own signal is reported as 'network'.
 */
export class GitHubError extends Error {
  kind: GitHubErrorKind;
  status: number | null;
  resetAt: Date | null;

  constructor(kind: GitHubErrorKind, message: string, { status = null, resetAt = null, cause }: { status?: number | null; resetAt?: Date | null; cause?: unknown } = {}) {
    super(message, cause ? { cause } : undefined);
    this.name = 'GitHubError';
    this.kind = kind;
    this.status = status;
    this.resetAt = resetAt;
  }
}

/** localStorage if usable, otherwise null: the last good list also serves visits without internet. Never throws. */
export function safeLocalStorage() {
  try {
    const s = globalThis.localStorage;
    if (!s) return null;
    const probe = '__portfolio_probe__';
    s.setItem(probe, '1');
    s.removeItem(probe);
    return s;
  } catch {
    return null;
  }
}

function normalize(r: ApiRepo): GitHubRepo {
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

/** Só páginas da própria API do GitHub são seguidas. */
function isApiUrl(url: string) {
  try {
    return new URL(url).origin === API_ORIGIN;
  } catch {
    return false;
  }
}

function nextLink(header: string | null) {
  if (!header) return null;
  for (const part of header.split(',')) {
    const m = part.match(/<([^>]+)>\s*;\s*rel="next"/);
    if (m) return isApiUrl(m[1]) ? m[1] : null;
  }
  return null;
}

function rateLimitError(res: Response) {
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
 * @throws {GitHubError}
 */
export async function fetchRepos({
  user = 'perondi09',
  fetchImpl = globalThis.fetch,
  signal,
  timeoutMs = 8000,
}: FetchOptions = {}): Promise<GitHubRepo[]> {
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
    let url: string | null = `${API_ORIGIN}/users/${encodeURIComponent(user)}/repos?per_page=100&sort=pushed`;
    const raw: ApiRepo[] = [];
    for (let page = 0; url && page < MAX_PAGES; page++) {
      let res: Response;
      try {
        res = await fetchImpl(url, {
          headers: { Accept: 'application/vnd.github+json' },
          signal: controller.signal,
        });
      } catch (err) {
        if (timedOut) throw new GitHubError('timeout', `Request timed out after ${timeoutMs}ms`, { cause: err });
        throw new GitHubError('network', (err as Error)?.message || 'Network error', { cause: err });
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
      .sort((a, b) => (Date.parse(b.pushedAt as string) || 0) -
          (Date.parse(a.pushedAt as string) || 0));
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

function isCachedRepo(r: Partial<GitHubRepo> | null) {
  return Boolean(r && typeof r.name === 'string' && r.name && typeof r.url === 'string' && Array.isArray(r.topics));
}

/** @param cache what the storage held: may be anything, so every field is checked */
function isValidCache(cache: RepoCache): boolean {
  return (
    Number.isFinite(cache?.ts) &&
    cache.ts <= Date.now() + CLOCK_TOLERANCE_MS &&
    Array.isArray(cache.repos) &&
    cache.repos.every(isCachedRepo)
  );
}

function readCache(storage: CacheStorageLike, key: string) {
  try {
    const parsed = JSON.parse(storage?.getItem(key) as string);
    if (isValidCache(parsed)) return parsed;
  } catch {
    /* ignore corrupt cache */
  }
  return null;
}

function writeCache(storage: CacheStorageLike, key: string, repos: GitHubRepo[]) {
  try {
    storage?.setItem(key, JSON.stringify({ ts: Date.now(), repos }));
  } catch {
    /* quota / privacy mode: ignore */
  }
}

/**
 * Cached loader.
 * @param opts same as fetchRepos plus `storage` (Storage-like or null)
 *   and `ttlMs` (default 10 min).
 * @returns `cache` = fresh within ttl; `stale-cache` = network failed, older cache served
 *   (the failure is in `error`). Throws GitHubError when the network fails and no cache exists.
 */
export async function loadRepos({
  user = 'perondi09',
  fetchImpl = globalThis.fetch,
  signal,
  timeoutMs = 8000,
  storage = safeLocalStorage(),
  ttlMs = 10 * 60 * 1000,
}: FetchOptions & { storage?: CacheStorageLike; ttlMs?: number } = {}): Promise<LoadResult> {
  const key = CACHE_PREFIX + user.toLowerCase();
  const cached = readCache(storage, key);
  if (cached && Date.now() - cached.ts < ttlMs) return { repos: cached.repos, source: 'cache' };

  try {
    const repos = await fetchRepos({ user, fetchImpl, signal, timeoutMs });
    writeCache(storage, key, repos);
    return { repos, source: 'network' };
  } catch (err) {
    if (cached) {
      const error = err instanceof GitHubError ? err : new GitHubError('network', String((err as Error)?.message || err), { cause: err });
      return { repos: cached.repos, source: 'stale-cache', error };
    }
    throw err;
  }
}
