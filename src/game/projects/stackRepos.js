/** @import { Repo, StackRepos } from '../../types.js' */

/**
 * Quais repositórios usam cada stack, pelos tópicos e pela linguagem do GitHub. Funções puras, sem DOM.
 */

/** Quantos projetos cabem na caixa da relíquia. */
export const MAX_STACK_REPOS = 4;

/** @typedef {{ topics: string[], language?: string }} StackRule */

/**
 * Regra de cada stack (`profile.stacks[i].id`), em minúsculas: basta um tópico ou a linguagem.
 * @type {Record<string, StackRule>}
 */
const RULES = {
  node: { topics: ['nodejs', 'express'] },
  typescript: { topics: ['typescript'], language: 'typescript' },
  react: { topics: ['react'] },
  csharp: { topics: ['csharp'], language: 'c#' },
  dotnet: { topics: ['dotnet'] },
  aws: { topics: ['aws', 'aws-s3'] },
};

/**
 * @param {Repo} repo
 * @param {StackRule} rule
 */
function usesStack(repo, { topics, language }) {
  if (language && repo.language?.toLowerCase() === language) return true;
  return (repo.topics ?? []).some((topic) => topics.includes(topic.toLowerCase()));
}

/**
 * Destaques, depois projetos próprios, depois forks.
 * @type {(repo: Repo) => number}
 */
const rank = (repo) => (repo.featured ? 0 : repo.fork ? 2 : 1);

/**
 * @param {string} stackId
 * @param {Repo[]} repos normalizados; `featured` vem de `orderWithFeatured` (`RepoCatalog.ordered()`)
 * @param {number} [max]
 * @returns {StackRepos} até `max` repositórios e quantos usam a stack ao todo
 */
export function reposForStack(stackId, repos, max = MAX_STACK_REPOS) {
  const rule = RULES[stackId];
  if (!rule) return { repos: [], total: 0 };
  const found = repos.filter((repo) => usesStack(repo, rule)).sort((a, b) => rank(a) - rank(b));
  return { repos: found.slice(0, max), total: found.length };
}
