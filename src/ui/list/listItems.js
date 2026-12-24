import { safeUrl } from '../../engine/interactions.js';
import { t } from '../../i18n/index.js';
import { el, openInNewTab } from '../shared/dom.js';

/** @import { Repo } from '../../types.js' */

/**
 * Link do modo lista; `null` se o endereço não for seguro. E-mail abre na mesma aba.
 * @param {string} label
 * @param {string} url
 */
export function listLink(label, url) {
  const href = safeUrl(url);
  if (!href) return null;
  const link = el('a', 'list-link', label);
  link.href = href;
  if (!href.startsWith('mailto:')) openInNewTab(link);
  return link;
}

/**
 * Linha de links; os que não existem (`null`) ficam de fora.
 * @param {...(HTMLElement | null)} links
 */
export function linkRow(...links) {
  const row = el('p', 'list-links');
  row.append(.../** @type {HTMLElement[]} */ (links.filter(Boolean)));
  return row;
}

/**
 * Item com o objeto do jogo à esquerda, quando houver.
 * @param {HTMLElement | null} icon
 * @param {...(Node | string)} content
 */
export function iconItem(icon, ...content) {
  const li = el('li', 'list-entry');
  const text = el('p');
  text.append(...content);
  if (icon) li.append(icon);
  li.append(text);
  return li;
}

/** @type {(kind: 'featured' | 'fork', text: string) => HTMLElement} */
const badge = (kind, text) => el('span', `badge badge-${kind}`, text);

/**
 * Linguagem e estrelas, com o que houver: zero estrelas não aparece.
 * @param {Repo} repo
 */
function repoMeta(repo) {
  const text = [repo.language, repo.stars > 0 && `★ ${repo.stars}`].filter(Boolean).join(' · ');
  return text ? [el('p', 'list-meta', text)] : [];
}

/** @type {(repo: Repo) => string} */
const repoText = (repo) => repo.description || t('repo.noDescription');
/** @type {(repo: Repo) => HTMLElement} */
const repoLinks = (repo) =>
  linkRow(listLink(t('repo.code'), repo.url), listLink(t('repo.visit'), repo.homepage));

/**
 * Destaque: bloco grande, com a descrição inteira e os tópicos.
 * @param {Repo} repo
 */
export function featuredItem(repo) {
  const li = el('li');
  const title = el('h3', null, repo.name);
  title.append(badge('featured', t('list.featured')));
  if (repo.fork) title.append(badge('fork', t('repo.fork')));
  li.append(title, el('p', null, repoText(repo)), ...repoMeta(repo));
  if (repo.topics?.length)
    li.append(el('p', 'list-meta', t('list.topics', { topics: repo.topics.join(', ') })));
  li.append(repoLinks(repo));
  return li;
}

/**
 * Demais repositórios: cartão compacto (nome, linguagem/estrelas, descrição em 2 linhas, links).
 * @param {Repo} repo
 */
export function compactItem(repo) {
  const li = el('li', 'repo-card');
  const title = el('h3', null, repo.name);
  if (repo.fork) title.append(badge('fork', t('repo.fork')));
  li.append(title, ...repoMeta(repo), el('p', 'repo-desc', repoText(repo)), repoLinks(repo));
  return li;
}
