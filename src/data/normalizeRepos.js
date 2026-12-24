import { safeWebUrl } from '../engine/interactions.js';

/** @import { Repo } from '../types.js' */

const STRING_FIELDS = ['name', 'description', 'language', 'url', 'homepage', 'pushedAt'];

/**
 * Normaliza a lista vinda da API: descarta entradas inválidas e garante tipos simples.
 * @param {unknown} list
 * @returns {Repo[]}
 */
export function normalizeRepos(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((r) => r && typeof r === 'object' && typeof r.name === 'string' && r.name.trim() !== '')
    .map((r) => {
      /** @type {Record<string, unknown>} */
      const out = {
        stars: Number.isFinite(Number(r.stars)) ? Number(r.stars) : 0,
        fork: Boolean(r.fork),
        topics: Array.isArray(r.topics)
          ? r.topics.filter((/** @type {unknown} */ t) => typeof t === 'string')
          : [],
      };
      for (const key of STRING_FIELDS) out[key] = typeof r[key] === 'string' ? r[key] : '';
      // links de repositório só podem ser http(s): vale também para o modo lista
      out.url = safeWebUrl(out.url) ?? '';
      out.homepage = safeWebUrl(out.homepage) ?? '';
      return /** @type {Repo} */ (/** @type {unknown} */ (out));
    });
}
