import { el } from './dom.js';
import { safeUrl } from '../engine/interactions.js';
import {
  ALL_LANGUAGES,
  filterByLanguage,
  languageOptions,
  resultsLabel,
  splitFeatured,
} from './repoFilter.js';
import { REPOS_LINK_LABEL, statusMessage } from '../game/repoStatus.js';

function externalLink(label, url) {
  const href = safeUrl(url);
  if (!href) return null;
  const a = el('a', 'list-link', label);
  a.href = href;
  if (!href.startsWith('mailto:')) {
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  }
  return a;
}

/**
 * Versão semântica de todo o conteúdo ("Modo lista"). Sempre presente no DOM:
 * fechada fica visualmente oculta (leitores de tela continuam lendo); aberta cobre o jogo.
 * @param {HTMLElement} root elemento <main>
 */
export function createListMode(root, profile, { onClose } = {}) {
  root.classList.add('list-mode');
  let open = false;
  let repos = [];
  let status = 'loading';
  let detail = null;
  let language = ALL_LANGUAGES;

  const backBtn = el('button', 'btn btn-secondary list-back', 'Voltar ao jogo');
  backBtn.type = 'button';
  backBtn.addEventListener('click', () => onClose?.());

  const reposSection = el('section');
  reposSection.setAttribute('aria-labelledby', 'list-repos-title');
  reposSection.className = 'list-projects';

  function repoLinks(repo) {
    const row = el('p', 'list-links');
    const code = externalLink('Ver código', repo.url);
    const demo = externalLink('Acessar', repo.homepage);
    if (code) row.append(code);
    if (demo) row.append(demo);
    return row;
  }

  const metaOf = (repo) => [repo.language, `★ ${repo.stars ?? 0}`].filter(Boolean).join(' · ');

  /** Destaque: bloco grande, igual ao modo lista original. */
  function featuredItem(repo) {
    const li = el('li');
    const title = el('h3', null, repo.name);
    title.append(el('span', 'badge badge-featured', 'Destaque'));
    if (repo.fork) title.append(el('span', 'badge badge-fork', 'Fork'));
    li.append(title, el('p', null, repo.description || 'Sem descrição'));
    li.append(el('p', 'list-meta', metaOf(repo)));
    if (repo.topics?.length) li.append(el('p', 'list-meta', `Tópicos: ${repo.topics.join(', ')}`));
    li.append(repoLinks(repo));
    return li;
  }

  /** Demais repositórios: cartão compacto (nome, linguagem/estrelas, descrição em 2 linhas, links). */
  function compactItem(repo) {
    const li = el('li', 'repo-card');
    const title = el('h3', null, repo.name);
    if (repo.fork) title.append(el('span', 'badge badge-fork', 'Fork'));
    li.append(
      title,
      el('p', 'list-meta', metaOf(repo)),
      el('p', 'repo-desc', repo.description || 'Sem descrição'),
      repoLinks(repo),
    );
    return li;
  }

  const filterBar = el('div', 'lang-filter');
  filterBar.setAttribute('role', 'group');
  filterBar.setAttribute('aria-label', 'Filtrar por linguagem');
  const resultsStatus = el('p', 'list-meta list-count');
  resultsStatus.setAttribute('role', 'status');
  resultsStatus.setAttribute('aria-live', 'polite');
  const results = el('div', 'list-results');
  const filterButtons = new Map();

  function buildFilter() {
    filterBar.replaceChildren();
    filterButtons.clear();
    for (const opt of languageOptions(repos)) {
      const btn = el('button', 'btn lang-btn', `${opt.label} (${opt.count})`);
      btn.type = 'button';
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
    const shown = filterByLanguage(repos, language);
    const { featured, others } = splitFeatured(shown);
    resultsStatus.textContent = resultsLabel(shown.length);
    results.replaceChildren();
    if (featured.length) {
      const ul = el('ul', 'list-repos list-featured');
      ul.append(...featured.map(featuredItem));
      results.append(ul);
    }
    if (others.length) {
      const ul = el('ul', 'list-repos list-compact');
      ul.append(...others.map(compactItem));
      results.append(ul);
    }
    if (!shown.length) results.append(el('p', null, 'Nenhum repositório nesta linguagem.'));
    syncTabbable();
  }

  function renderRepos() {
    reposSection.replaceChildren();
    const h = el('h2', null, 'Projetos');
    h.id = 'list-repos-title';
    reposSection.append(h);
    if (repos.length === 0) {
      reposSection.append(el('p', null, statusMessage(status, detail?.message)));
      const fallback =
        status === 'error' && detail?.url ? externalLink(REPOS_LINK_LABEL, detail.url) : null;
      if (fallback) {
        const row = el('p', 'list-links');
        row.append(fallback);
        reposSection.append(row);
      }
    } else {
      if (!languageOptions(repos).some((o) => o.key === language)) language = ALL_LANGUAGES;
      buildFilter();
      reposSection.append(filterBar, resultsStatus, results);
      renderResults();
    }
    syncTabbable();
  }

  function build() {
    const header = el('header');
    header.append(
      el('h1', null, profile.name),
      el('p', 'list-title', profile.title),
      el('p', null, profile.summary),
    );

    const stacks = el('section');
    stacks.setAttribute('aria-labelledby', 'list-stacks-title');
    const sh = el('h2', null, 'Stack');
    sh.id = 'list-stacks-title';
    const sul = el('ul');
    for (const s of profile.stacks) {
      const li = el('li');
      li.append(el('strong', null, s.name), document.createTextNode(` — ${s.description}`));
      sul.append(li);
    }
    stacks.append(sh, sul);

    const contacts = el('section');
    contacts.setAttribute('aria-labelledby', 'list-contacts-title');
    const ch = el('h2', null, 'Contato');
    ch.id = 'list-contacts-title';
    const cul = el('ul');
    for (const c of profile.contacts) {
      const li = el('li');
      const link = externalLink(c.name, c.url);
      if (link) li.append(link, document.createTextNode(` — ${c.handle}`));
      cul.append(li);
    }
    contacts.append(ch, cul);

    root.replaceChildren(backBtn, header, stacks, reposSection, contacts);
    renderRepos();
  }

  /** Fechado: links fora da ordem de Tab (continuam acessíveis a leitores de tela). */
  function syncTabbable() {
    root.querySelectorAll('a, button').forEach((n) => {
      if (open) n.removeAttribute('tabindex');
      else n.tabIndex = -1;
    });
  }

  build();
  syncTabbable();

  return {
    setRepos(list, newStatus = status) {
      repos = list;
      status = newStatus;
      detail = null;
      renderRepos();
    },
    setStatus(newStatus, newDetail = null) {
      status = newStatus;
      detail = newDetail;
      renderRepos();
    },
    open() {
      open = true;
      root.classList.add('is-open');
      syncTabbable();
      backBtn.focus({ preventScroll: true });
      root.scrollTop = 0;
    },
    close() {
      open = false;
      root.classList.remove('is-open');
      syncTabbable();
    },
    isOpen: () => open,
  };
}
