import { tn } from '../../i18n/index.js';

/**
 * Seleção dos projetos em destaque (túmulos do jogo). Funções puras, sem DOM.
 */

/**
 * Repositórios em destaque, na ordem de `names` (comparação sem diferenciar maiúsculas).
 * Nomes ausentes na lista da API são ignorados; repetidos contam uma vez.
 * @template {{ name: string }} T
 * @param {T[]} repos todos os repositórios vindos da API
 * @param {readonly string[]} [names] `profile.featuredRepos`
 */
export function selectFeatured(repos, names = []) {
  /** @type {Map<string, T>} */
  const byName = new Map();
  for (const r of repos) {
    const key = r.name.toLowerCase();
    if (!byName.has(key)) byName.set(key, r);
  }
  /** @type {Set<string>} */
  const seen = new Set();
  /** @type {T[]} */
  const featured = [];
  for (const name of names) {
    const key = String(name).toLowerCase();
    const repo = byName.get(key);
    if (!repo || seen.has(key)) continue;
    seen.add(key);
    featured.push(repo);
  }
  return featured;
}

/**
 * Lista completa para o modo lista: destaques primeiro (na ordem configurada), depois os demais.
 * @template {{ name: string }} T
 * @param {T[]} repos
 * @param {readonly string[]} [names]
 */
export function orderWithFeatured(repos, names = []) {
  const featured = selectFeatured(repos, names);
  /** @type {Set<T>} */
  const set = new Set(featured);
  return [
    ...featured.map((r) => ({ ...r, featured: true })),
    ...repos.filter((r) => !set.has(r)).map((r) => ({ ...r, featured: false })),
  ];
}

/**
 * Quantos projetos ficam fora dos túmulos (o número da grimório).
 * @type {(total: number, featuredCount: number) => number}
 */
export const remainingCount = (total, featuredCount) => Math.max(0, total - featuredCount);

/**
 * "+17 projetos" / "+1 projeto".
 * @type {(n: number) => string}
 */
export const remainingLabel = (n) => tn('more.remaining', n);
