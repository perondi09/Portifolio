import type { Repo, StackRepos } from '../../types.ts';

/**
 * Quais repositórios usam cada stack, pelos tópicos e pela linguagem do GitHub. Funções puras, sem DOM.
 */

/** Quantos projetos cabem na caixa da relíquia. */
export const MAX_STACK_REPOS = 4;

export type StackRule = { topics: string[]; language?: string };

/** Regra de cada stack (`profile.stacks[i].id`), em minúsculas: basta um tópico ou a linguagem. */
const RULES: Record<string, StackRule> = {
  node: { topics: ['nodejs', 'express'] },
  typescript: { topics: ['typescript'], language: 'typescript' },
  react: { topics: ['react'] },
  csharp: { topics: ['csharp'], language: 'c#' },
  dotnet: { topics: ['dotnet'] },
  aws: { topics: ['aws', 'aws-s3'] },
};

function usesStack(repo: Repo, { topics, language }: StackRule) {
  if (language && repo.language?.toLowerCase() === language) return true;
  return (repo.topics ?? []).some((topic) => topics.includes(topic.toLowerCase()));
}

/** Destaques, depois projetos próprios, depois forks. */
const rank = (repo: Repo): number => (repo.featured ? 0 : repo.fork ? 2 : 1);

/**
 * @param repos normalizados; `featured` vem de `orderWithFeatured` (`RepoCatalog.ordered()`)
 * @returns até `max` repositórios e quantos usam a stack ao todo
 */
export function reposForStack(
  stackId: string,
  repos: Repo[],
  max: number = MAX_STACK_REPOS,
): StackRepos {
  const rule = RULES[stackId];
  if (!rule) return { repos: [], total: 0 };
  const found = repos.filter((repo) => usesStack(repo, rule)).sort((a, b) => rank(a) - rank(b));
  return { repos: found.slice(0, max), total: found.length };
}
