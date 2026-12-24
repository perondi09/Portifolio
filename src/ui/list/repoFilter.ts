import { locale, t, tn } from '../../i18n/index.ts';
import type { Repo } from '../../types.ts';

/**
 * Agrupamento e filtro por linguagem do modo lista. Funções puras, sem DOM: testáveis em Node.
 */

export const ALL_LANGUAGES = 'all';
/** Chave de quem não tem linguagem; o rótulo ("Outras") muda com o idioma, a chave não. */
export const NO_LANGUAGE = 'other';

/** Chave de linguagem de um repositório (sem linguagem detectada cai em "Outras"). */
export const languageOf = (repo: Repo): string => repo.language || NO_LANGUAGE;

/**
 * Opções do filtro: "Todas" primeiro, depois as linguagens presentes, da mais usada para a menos
 * (empate em ordem alfabética); "Outras" sempre por último.
 */
export function languageOptions(repos: Repo[]): { key: string; label: string; count: number }[] {
  const counts: Map<string, number> = new Map();
  for (const r of repos) counts.set(languageOf(r), (counts.get(languageOf(r)) ?? 0) + 1);
  const rank = ([a, ca]: [string, number], [b, cb]: [string, number]): number =>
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

/** Repositórios da linguagem escolhida (`all` devolve todos), mantendo a ordem. */
export const filterByLanguage = (repos: Repo[], key: string = ALL_LANGUAGES): Repo[] =>
  key === ALL_LANGUAGES ? repos : repos.filter((r) => languageOf(r) === key);

/** Separa destaques (blocos grandes) dos demais (cartões compactos). */
export function splitFeatured(repos: Repo[]) {
  return {
    featured: repos.filter((r) => r.featured),
    others: repos.filter((r) => !r.featured),
  };
}

/** Texto lido pelo leitor de tela ao filtrar: "1 repositório" / "N repositórios". */
export const resultsLabel = (n: number): string => tn('list.results', n);
