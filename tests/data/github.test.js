// @vitest-environment node
import { describe, it, expect, vi, afterEach } from 'vitest';
import { fetchRepos, loadRepos, GitHubError, safeSessionStorage } from '../../src/data/github.js';

const repo = (o = {}) => ({
  name: 'r', description: null, language: null, stargazers_count: 0,
  html_url: 'https://github.com/perondi09/r', homepage: '', fork: false, archived: false,
  topics: undefined, pushed_at: '2024-01-01T00:00:00Z', ...o,
});
const res = (body, { status = 200, headers = {} } = {}) => ({
  ok: status >= 200 && status < 300, status,
  headers: new Headers(headers),
  json: async () => body,
});
const memStorage = (init = {}) => {
  const m = new Map(Object.entries(init));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => void m.set(k, String(v)), removeItem: (k) => void m.delete(k), _m: m };
};
const kind = async (p) => p.then(() => null, (e) => e);

afterEach(() => vi.useRealTimers());

describe('fetchRepos', () => {
  it('normalizes fields and calls the right URL/headers', async () => {
    const f = vi.fn().mockResolvedValue(res([repo({ name: 'a', description: 'd', language: 'JS', stargazers_count: 3, homepage: 'https://x.io', topics: ['t'] }), repo({ name: 'b' })]));
    const out = await fetchRepos({ fetchImpl: f });
    expect(f.mock.calls[0][0]).toBe('https://api.github.com/users/perondi09/repos?per_page=100&sort=pushed');
    expect(f.mock.calls[0][1].headers.Accept).toBe('application/vnd.github+json');
    expect(out.find((r) => r.name === 'a')).toEqual({ name: 'a', description: 'd', language: 'JS', stars: 3, url: 'https://github.com/perondi09/r', homepage: 'https://x.io', fork: false, topics: ['t'], pushedAt: '2024-01-01T00:00:00Z' });
    const b = out.find((r) => r.name === 'b');
    expect(b.description).toBeNull();
    expect(b.homepage).toBeNull();
    expect(b.topics).toEqual([]);
  });

  it('excludes profile repo (case-insensitive) and archived, keeps forks flagged', async () => {
    const f = async () => res([repo({ name: 'PERONDI09' }), repo({ name: 'old', archived: true }), repo({ name: 'fk', fork: true }), repo({ name: 'ok' })]);
    const out = await fetchRepos({ fetchImpl: f });
    expect(out.map((r) => r.name).sort()).toEqual(['fk', 'ok']);
    expect(out.find((r) => r.name === 'fk').fork).toBe(true);
  });

  it('sorts by pushedAt desc', async () => {
    const f = async () => res([repo({ name: 'a', pushed_at: '2023-01-01T00:00:00Z' }), repo({ name: 'b', pushed_at: '2025-01-01T00:00:00Z' }), repo({ name: 'c', pushed_at: '2024-01-01T00:00:00Z' })]);
    expect((await fetchRepos({ fetchImpl: f })).map((r) => r.name)).toEqual(['b', 'c', 'a']);
  });

  it('follows Link pagination', async () => {
    const f = vi.fn()
      .mockResolvedValueOnce(res([repo({ name: 'a' })], { headers: { link: '<https://api.github.com/p2>; rel="next", <https://api.github.com/p3>; rel="last"' } }))
      .mockResolvedValueOnce(res([repo({ name: 'b' })]));
    const out = await fetchRepos({ fetchImpl: f });
    expect(f).toHaveBeenCalledTimes(2);
    expect(f.mock.calls[1][0]).toBe('https://api.github.com/p2');
    expect(out).toHaveLength(2);
  });

  it('rate-limit error with reset date', async () => {
    const f = async () => res({}, { status: 403, headers: { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1700000000' } });
    const e = await kind(fetchRepos({ fetchImpl: f }));
    expect(e).toBeInstanceOf(GitHubError);
    expect(e.kind).toBe('rate-limit');
    expect(e.resetAt).toEqual(new Date(1700000000 * 1000));
    expect((await kind(fetchRepos({ fetchImpl: async () => res({}, { status: 429 }) }))).kind).toBe('rate-limit');
  });

  it('http error for other failures (403 with remaining quota too)', async () => {
    const e = await kind(fetchRepos({ fetchImpl: async () => res({}, { status: 404 }) }));
    expect(e.kind).toBe('http');
    expect(e.status).toBe(404);
    const e2 = await kind(fetchRepos({ fetchImpl: async () => res({}, { status: 403, headers: { 'x-ratelimit-remaining': '10' } }) }));
    expect(e2.kind).toBe('http');
  });

  it('network error', async () => {
    const e = await kind(fetchRepos({ fetchImpl: async () => { throw new TypeError('fail'); } }));
    expect(e.kind).toBe('network');
  });

  it('invalid payload', async () => {
    expect((await kind(fetchRepos({ fetchImpl: async () => res({ message: 'x' }) }))).kind).toBe('invalid');
  });

  it('timeout via AbortController', async () => {
    vi.useFakeTimers();
    const f = (_u, { signal }) => new Promise((_, rej) => signal.addEventListener('abort', () => rej(new DOMException('aborted', 'AbortError'))));
    const p = kind(fetchRepos({ fetchImpl: f, timeoutMs: 50 }));
    await vi.advanceTimersByTimeAsync(60);
    expect((await p).kind).toBe('timeout');
  });

  it('honors external signal', async () => {
    const ctl = new AbortController();
    const f = (_u, { signal }) => new Promise((_, rej) => signal.addEventListener('abort', () => rej(new DOMException('aborted', 'AbortError'))));
    const p = kind(fetchRepos({ fetchImpl: f, signal: ctl.signal }));
    ctl.abort();
    expect((await p).kind).toBe('network');
  });
});

describe('loadRepos', () => {
  const ok = () => vi.fn().mockResolvedValue(res([repo({ name: 'a' })]));

  it('fetches from network and caches', async () => {
    const storage = memStorage();
    const out = await loadRepos({ fetchImpl: ok(), storage });
    expect(out.source).toBe('network');
    expect(out.repos).toHaveLength(1);
    expect(storage._m.size).toBe(1);
  });

  it('serves cache hit within ttl without fetching', async () => {
    const storage = memStorage();
    await loadRepos({ fetchImpl: ok(), storage });
    const f = vi.fn();
    const out = await loadRepos({ fetchImpl: f, storage });
    expect(out.source).toBe('cache');
    expect(f).not.toHaveBeenCalled();
  });

  it('refetches after ttl expires', async () => {
    const storage = memStorage();
    await loadRepos({ fetchImpl: ok(), storage });
    const out = await loadRepos({ fetchImpl: ok(), storage, ttlMs: -1 });
    expect(out.source).toBe('network');
  });

  it('falls back to stale cache on failure, exposing the error', async () => {
    const storage = memStorage();
    await loadRepos({ fetchImpl: ok(), storage });
    const out = await loadRepos({ fetchImpl: async () => res({}, { status: 500 }), storage, ttlMs: -1 });
    expect(out.source).toBe('stale-cache');
    expect(out.repos).toHaveLength(1);
    expect(out.error.kind).toBe('http');
  });

  it('throws when failing with no cache', async () => {
    const e = await kind(loadRepos({ fetchImpl: async () => res({}, { status: 500 }), storage: memStorage() }));
    expect(e).toBeInstanceOf(GitHubError);
  });

  it('ignores corrupt cache', async () => {
    const storage = memStorage();
    await loadRepos({ fetchImpl: ok(), storage });
    for (const k of storage._m.keys()) storage._m.set(k, '{not json');
    expect((await loadRepos({ fetchImpl: ok(), storage })).source).toBe('network');
  });

  it('works when storage is unavailable or throws', async () => {
    expect((await loadRepos({ fetchImpl: ok(), storage: null })).source).toBe('network');
    const bad = { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('x'); } };
    expect((await loadRepos({ fetchImpl: ok(), storage: bad })).source).toBe('network');
  });

  it('safeSessionStorage does not throw without sessionStorage', () => {
    expect(() => safeSessionStorage()).not.toThrow();
    expect(safeSessionStorage()).toBeNull();
  });
});
