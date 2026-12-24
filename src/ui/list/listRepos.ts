import { statusMessage } from '../../game/projects/repoStatus.ts';
import { t } from '../../i18n/index.ts';
import { buttonEl, el } from '../shared/dom.ts';
import { compactItem, featuredItem, linkRow, listLink } from './listItems.ts';
import { listSections } from './listSections.ts';
import { ALL_LANGUAGES, languageOptions, resultsLabel } from './repoFilter.ts';
import type { Repo, RepoStatus, StatusDetail } from '../../types.ts';

function repoList(className: string, items: HTMLElement[]) {
  const ul = el('ul', `list-repos ${className}`);
  ul.append(...items);
  return ul;
}

export type RepoSectionState = { repos: Repo[]; status: RepoStatus; detail: StatusDetail | null };

/**
 * Seção "Projetos" do modo lista: filtro por linguagem, destaques, cartões, "Ver mais" e forks. Guarda o
 * filtro e o que está aberto, que sobrevivem à troca de idioma.
 * @param deps `onRender` roda depois de cada redesenho
 * @returns `update` troca `repos`, `status` e/ou `detail` e redesenha
 */
export function createRepoSection({ onRender = () => {} }: { onRender?: () => void } = {}): {
  section: HTMLElement;
  update: (changes: Partial<RepoSectionState>) => void;
} {
  let repos: Repo[] = [];
  let status: RepoStatus = 'loading';
  let detail: StatusDetail | null = null;
  let language = ALL_LANGUAGES;
  let expanded = false;

  const section = el('section', 'list-projects');
  section.setAttribute('aria-labelledby', 'list-repos-title');
  const filterBar = el('div', 'lang-filter');
  filterBar.setAttribute('role', 'group');
  const resultsStatus = el('p', 'list-meta list-count');
  resultsStatus.setAttribute('role', 'status');
  resultsStatus.setAttribute('aria-live', 'polite');
  const results = el('div', 'list-results');
  const filterButtons: Map<string, HTMLButtonElement> = new Map();

  let compactCards: HTMLElement[] = [];
  const moreBtn = buttonEl('btn btn-secondary list-more');
  moreBtn.addEventListener('click', () => {
    const firstHidden = compactCards.length;
    expanded = true;
    renderResults();
    const title = compactCards[firstHidden].children[0] as HTMLElement;
    title.tabIndex = -1;
    title.focus();
  });

  // o mesmo <details> é reaproveitado: aberto ou fechado, sobrevive a filtro e troca de idioma
  const forksGroup = el('details', 'list-forks');
  const forksTitle = el('summary');
  const forksList = repoList('list-compact', []);
  forksGroup.append(forksTitle, forksList);

  function buildFilter() {
    filterBar.setAttribute('aria-label', t('list.filter'));
    filterBar.replaceChildren();
    filterButtons.clear();
    for (const opt of languageOptions(repos)) {
      const btn = buttonEl('btn lang-btn', `${opt.label} (${opt.count})`);
      btn.dataset.lang = opt.key;
      btn.addEventListener('click', () => {
        language = opt.key;
        renderResults();
      });
      filterButtons.set(opt.key, btn);
      filterBar.append(btn);
    }
  }

  /** Atualiza só botões, contagem anunciada e resultados: a barra de filtros não se move. */
  function renderResults() {
    for (const [key, btn] of filterButtons)
      btn.setAttribute('aria-pressed', String(key === language));
    const { featured, projects, hidden, forks, total } = listSections(repos, {
      language,
      expanded,
    });
    resultsStatus.textContent = resultsLabel(total);
    results.replaceChildren();
    if (featured.length) {
      results.append(repoList('list-featured', featured.map(featuredItem)));
    }
    compactCards = projects.map(compactItem);
    if (compactCards.length) {
      results.append(repoList('list-compact', compactCards));
    }
    if (hidden) {
      moreBtn.textContent = t('list.more', { n: hidden });
      results.append(moreBtn);
    }
    if (forks.length) {
      forksTitle.textContent = t('list.forks', { n: forks.length });
      forksList.replaceChildren(...forks.map(compactItem));
      results.append(forksGroup);
    }
    if (!total) results.append(el('p', null, t('list.none')));
    onRender();
  }

  /** Sem repositórios: o estado do carregamento e, em erro, a saída para o GitHub. */
  function renderEmpty() {
    section.append(el('p', null, statusMessage(status, detail?.message)));
    const fallback = status === 'error' && detail?.url && listLink(t('status.link'), detail.url);
    if (fallback) section.append(linkRow(fallback));
  }

  function renderFiltered() {
    if (!languageOptions(repos).some((o) => o.key === language)) language = ALL_LANGUAGES;
    buildFilter();
    section.append(filterBar, resultsStatus, results);
    renderResults();
  }

  function render() {
    const focused = document.activeElement as HTMLElement | null;
    const hadFocus = focused && section.contains(focused);
    const heading = el('h2', null, t('list.projects'));
    heading.id = 'list-repos-title';
    section.replaceChildren(heading);
    if (repos.length === 0) renderEmpty();
    else renderFiltered();
    onRender();
    // redesenhar tira o foco de quem saiu do DOM: devolve se o mesmo elemento voltou
    if (hadFocus && section.contains(focused)) focused.focus({ preventScroll: true });
  }

  return {
    section,
    update(changes) {
      ({ repos, status, detail } = { repos, status, detail, ...changes });
      render();
    },
  };
}
