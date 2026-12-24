import { ALL_LANGUAGES, filterByLanguage, splitFeatured } from './repoFilter.js';

/** @import { Repo } from '../../types.js' */

/** Projetos próprios visíveis antes de "Ver mais". */
export const COLLAPSED_PROJECTS = 6;

/**
 * Divide os repositórios nas partes do modo lista. Função pura.
 * Sem filtro: destaques, projetos próprios (cortados até "Ver mais") e forks à parte.
 * Com filtro de linguagem: todos os resultados, sem corte nem grupo de forks.
 * @param {Repo[]} repos já ordenados
 * @param {{language?:string, expanded?:boolean}} [state]
 * @returns {{ featured: Repo[], projects: Repo[], hidden: number, forks: Repo[], total: number }}
 */
export function listSections(repos, { language = ALL_LANGUAGES, expanded = false } = {}) {
  const shown = filterByLanguage(repos, language);
  const { featured, others } = splitFeatured(shown);
  const all = { featured, projects: others, hidden: 0, forks: [], total: shown.length };
  if (language !== ALL_LANGUAGES) return all;

  const own = others.filter((r) => !r.fork);
  // só forks: um grupo fechado deixaria a página vazia
  const onlyForks = !featured.length && !own.length;
  const projects = onlyForks ? others : own;
  const forks = onlyForks ? [] : others.filter((r) => r.fork);

  // o botão ocupa o lugar de um cartão: não vale esconder um só
  const cut = !expanded && projects.length > COLLAPSED_PROJECTS + 1;
  const visible = cut ? projects.slice(0, COLLAPSED_PROJECTS) : projects;
  return { ...all, projects: visible, hidden: projects.length - visible.length, forks };
}
