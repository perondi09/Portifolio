import { locale, t, tn } from '../../i18n/index.ts';

/** @import { Repo } from '../../types.ts' */

/**
 * Agrupamento e filtro por linguagem do modo lista. Funções puras, sem DOM: testáveis em Node.
 */

export const ALL_LANGUAGES = 'all';
/** Chave de quem não tem linguagem; o rótulo ("Outras") muda com o idioma, a chave não. */
export const NO_LANGUAGE = 'other';

/**
 * Chave de linguagem de um repositório (sem linguagem detectada cai em "Outras").
 * @type {(repo: Repo) => string}
 */
export const languageOf = (repo) => repo.language || NO_LANGUAGE;

/**
 * Opções do filtro: "Todas" primeiro, depois as linguagens presentes, da mais usada para a menos
 * (empate em ordem alfabética); "Outras" sempre por último.
 * @param {Repo[]} repos
 * @returns {{key:string,label:string,count:number}[]}
 */
export function languageOptions(repos) {
  /** @type {Map<string, number>} */
  const counts = new Map();
  for (const r of repos) counts.set(languageOf(r), (counts.get(languageOf(r)) ?? 0) + 1);
  /** @type {(a: [string, number], b: [string, number]) => number} */
  const rank = ([a, ca], [b, cb]) =>
    Number(a === NO_LANGUAGE) - Number(b === NO_LANGUAGE) ||
    cb - ca ||
    a.localeCompare(b, locale());
  const langs = [...counts].sort(rank).map(([key, count]) => ({
    key,
    label: key === NO_LANGUAGE ? t('list.other') : key,
    count,
  }));
  return [{ key: ALL_LANGUAGES, label: t('list.all'), count: repos.length }, ...langs];
}

/**
 * Repositórios da linguagem escolhida (`all` devolve todos), mantendo a ordem.
 * @type {(repos: Repo[], key?: string) => Repo[]}
 */
export const filterByLanguage = (repos, key = ALL_LANGUAGES) =>
  key === ALL_LANGUAGES ? repos : repos.filter((r) => languageOf(r) === key);

/**
 * Separa destaques (blocos grandes) dos demais (cartões compactos).
 * @param {Repo[]} repos
 */
export function splitFeatured(repos) {
  return {
    featured: repos.filter((r) => r.featured),
    others: repos.filter((r) => !r.featured),
  };
}

/**
 * Texto lido pelo leitor de tela ao filtrar: "1 repositório" / "N repositórios".
 * @type {(n: number) => string}
 */
export const resultsLabel = (n) => tn('list.results', n);
