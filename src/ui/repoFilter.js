/**
 * Agrupamento e filtro por linguagem do modo lista. Funções puras, sem DOM: testáveis em Node.
 */

export const ALL_LANGUAGES = 'all';
export const NO_LANGUAGE = 'Outras';

/** Chave de linguagem de um repositório (sem linguagem detectada cai em "Outras"). */
export const languageOf = (repo) => repo.language || NO_LANGUAGE;

/**
 * Opções do filtro: "Todas" primeiro, depois as linguagens presentes, da mais usada para a menos
 * (empate em ordem alfabética); "Outras" sempre por último.
 * @param {{language?:string|null}[]} repos
 * @returns {{key:string,label:string,count:number}[]}
 */
export function languageOptions(repos) {
  const counts = new Map();
  for (const r of repos) counts.set(languageOf(r), (counts.get(languageOf(r)) ?? 0) + 1);
  const rank = ([a, ca], [b, cb]) =>
    (a === NO_LANGUAGE) - (b === NO_LANGUAGE) || cb - ca || a.localeCompare(b, 'pt-BR');
  const langs = [...counts].sort(rank).map(([key, count]) => ({ key, label: key, count }));
  return [{ key: ALL_LANGUAGES, label: 'Todas', count: repos.length }, ...langs];
}

/** Repositórios da linguagem escolhida (`all` devolve todos), mantendo a ordem. */
export const filterByLanguage = (repos, key = ALL_LANGUAGES) =>
  key === ALL_LANGUAGES ? repos : repos.filter((r) => languageOf(r) === key);

/** Separa destaques (blocos grandes) dos demais (cartões compactos). */
export function splitFeatured(repos) {
  return {
    featured: repos.filter((r) => r.featured),
    others: repos.filter((r) => !r.featured),
  };
}

/** Texto lido pelo leitor de tela ao filtrar: "1 repositório" / "N repositórios". */
export const resultsLabel = (n) => `${n} ${n === 1 ? 'repositório' : 'repositórios'}`;
