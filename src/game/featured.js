/**
 * Seleção dos projetos em destaque (portões do jogo). Funções puras, sem DOM.
 */

/**
 * Repositórios em destaque, na ordem de `names` (comparação sem diferenciar maiúsculas).
 * Nomes ausentes na lista da API são ignorados; repetidos contam uma vez.
 * @param {{name:string}[]} repos todos os repositórios vindos da API
 * @param {readonly string[]} names `profile.featuredRepos`
 */
export function selectFeatured(repos, names = []) {
  const byName = new Map();
  for (const r of repos) {
    const key = r.name.toLowerCase();
    if (!byName.has(key)) byName.set(key, r);
  }
  const seen = new Set();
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

/** Lista completa para o modo lista: destaques primeiro (na ordem configurada), depois os demais. */
export function orderWithFeatured(repos, names = []) {
  const featured = selectFeatured(repos, names);
  const set = new Set(featured);
  return [
    ...featured.map((r) => ({ ...r, featured: true })),
    ...repos.filter((r) => !set.has(r)).map((r) => ({ ...r, featured: false })),
  ];
}

/** Quantos projetos ficam fora dos portões (o número da porta selada). */
export const remainingCount = (total, featuredCount) => Math.max(0, total - featuredCount);

/** "+17 projetos" / "+1 projeto". */
export function remainingLabel(n) {
  return `+${n} ${n === 1 ? 'projeto' : 'projetos'}`;
}
