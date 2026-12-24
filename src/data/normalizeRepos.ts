import { safeWebUrl } from '../engine/interactions.ts';
import type { Repo } from '../types.ts';

const STRING_FIELDS = ['name', 'description', 'language', 'url', 'homepage', 'pushedAt'];

/** Normaliza a lista vinda da API: descarta entradas inválidas e garante tipos simples. */
export function normalizeRepos(list: unknown): Repo[] {
  if (!Array.isArray(list)) return [];
  return list
    .filter((r) => r && typeof r === 'object' && typeof r.name === 'string' && r.name.trim() !== '')
    .map((r) => {
      const out: Record<string, unknown> = {
        stars: Number.isFinite(Number(r.stars)) ? Number(r.stars) : 0,
        fork: Boolean(r.fork),
        topics: Array.isArray(r.topics)
          ? r.topics.filter((t: unknown) => typeof t === 'string')
          : [],
      };
      for (const key of STRING_FIELDS) out[key] = typeof r[key] === 'string' ? r[key] : '';
      // links de repositório só podem ser http(s): vale também para o modo lista
      out.url = safeWebUrl(out.url) ?? '';
      out.homepage = safeWebUrl(out.homepage) ?? '';
      return out as unknown as Repo;
    });
}
