import { safeUrl } from '../../engine/interactions.ts';
import { t } from '../../i18n/index.ts';
import { el, openInNewTab } from '../shared/dom.ts';
import type { Repo } from '../../types.ts';

/** Link do modo lista; `null` se o endereço não for seguro. E-mail abre na mesma aba. */
export function listLink(label: string, url: string) {
  const href = safeUrl(url);
  if (!href) return null;
  const link = el('a', 'list-link', label);
  link.href = href;
  if (!href.startsWith('mailto:')) openInNewTab(link);
  return link;
}

/** Linha de links; os que não existem (`null`) ficam de fora. */
export function linkRow(...links: (HTMLElement | null)[]) {
  const row = el('p', 'list-links');
  row.append(...(links.filter(Boolean) as HTMLElement[]));
  return row;
}

/** Item com o objeto do jogo à esquerda, quando houver. */
export function iconItem(icon: HTMLElement | null, ...content: (Node | string)[]) {
  const li = el('li', 'list-entry');
  const text = el('p');
  text.append(...content);
  if (icon) li.append(icon);
  li.append(text);
  return li;
}

const badge = (kind: 'featured' | 'fork', text: string): HTMLElement =>
  el('span', `badge badge-${kind}`, text);

/** Linguagem e estrelas, com o que houver: zero estrelas não aparece. */
function repoMeta(repo: Repo) {
  const text = [repo.language, repo.stars > 0 && `★ ${repo.stars}`].filter(Boolean).join(' · ');
  return text ? [el('p', 'list-meta', text)] : [];
}

const repoText = (repo: Repo): string => repo.description || t('repo.noDescription');
const repoLinks = (repo: Repo): HTMLElement =>
  linkRow(listLink(t('repo.code'), repo.url), listLink(t('repo.visit'), repo.homepage));

/** Destaque: bloco grande, com a descrição inteira e os tópicos. */
export function featuredItem(repo: Repo) {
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

/** Demais repositórios: cartão compacto (nome, linguagem/estrelas, descrição em 2 linhas, links). */
export function compactItem(repo: Repo) {
  const li = el('li', 'repo-card');
  const title = el('h3', null, repo.name);
  if (repo.fork) title.append(badge('fork', t('repo.fork')));
  li.append(title, ...repoMeta(repo), el('p', 'repo-desc', repoText(repo)), repoLinks(repo));
  return li;
}
