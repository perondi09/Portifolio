import { tn } from '../../i18n/index.ts';

/**
 * Seleção dos projetos em destaque (túmulos do jogo). Funções puras, sem DOM.
 */

/**
 * Repositórios em destaque, na ordem de `names` (comparação sem diferenciar maiúsculas).
 * Nomes ausentes na lista da API são ignorados; repetidos contam uma vez.
 * @param repos todos os repositórios vindos da API
 * @param names `profile.featuredRepos`
 */
export function selectFeatured<T extends { name: string }>(
  repos: T[],
  names: readonly string[] = [],
) {
  const byName: Map<string, T> = new Map();
  for (const r of repos) {
    const key = r.name.toLowerCase();
    if (!byName.has(key)) byName.set(key, r);
  }
  const seen: Set<string> = new Set();
  const featured: T[] = [];
  for (const name of names) {
    const key = String(name).toLowerCase();
    const repo = byName.get(key);
    if (!repo || seen.has(key)) continue;
    seen.add(key);
    featured.push(repo);
  }
  return featured;
}

/** Lista completa para o modo lista: destaques primeiro (na ordem configurada), depois os demais. */
export function orderWithFeatured<T extends { name: string }>(
  repos: T[],
  names: readonly string[] = [],
) {
  const featured = selectFeatured(repos, names);
  const set: Set<T> = new Set(featured);
  return [
    ...featured.map((r) => ({ ...r, featured: true })),
    ...repos.filter((r) => !set.has(r)).map((r) => ({ ...r, featured: false })),
  ];
}

/** Quantos projetos ficam fora dos túmulos (o número da grimório). */
export const remainingCount = (total: number, featuredCount: number): number =>
  Math.max(0, total - featuredCount);

/** "+17 projetos" / "+1 projeto". */
export const remainingLabel = (n: number): string => tn('more.remaining', n);
