import { safeUrl } from '../engine/interactions.js';
import { REPOS_LINK_LABEL, statusMessage } from '../game/repoStatus.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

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

  const backBtn = el('button', 'btn btn-secondary list-back', 'Voltar ao jogo');
  backBtn.type = 'button';
  backBtn.addEventListener('click', () => onClose?.());

  const reposSection = el('section');
  reposSection.setAttribute('aria-labelledby', 'list-repos-title');

  function renderRepos() {
    reposSection.replaceChildren();
    const h = el('h2', null, 'Projetos');
    h.id = 'list-repos-title';
    reposSection.append(h);
    if (repos.length === 0) {
      reposSection.append(el('p', null, statusMessage(status, detail?.message)));
      const fallback = status === 'error' && detail?.url ? externalLink(REPOS_LINK_LABEL, detail.url) : null;
      if (fallback) {
        const row = el('p', 'list-links');
        row.append(fallback);
        reposSection.append(row);
      }
    } else {
      const ul = el('ul', 'list-repos');
      for (const repo of repos) {
        const li = el('li');
        const title = el('h3', null, repo.name);
        if (repo.featured) title.append(el('span', 'badge badge-featured', 'Destaque'));
        if (repo.fork) title.append(el('span', 'badge badge-fork', 'Fork'));
        li.append(title, el('p', null, repo.description || 'Sem descrição'));
        const meta = [repo.language, `★ ${repo.stars ?? 0}`].filter(Boolean).join(' · ');
        li.append(el('p', 'list-meta', meta));
        if (repo.topics?.length)
          li.append(el('p', 'list-meta', `Tópicos: ${repo.topics.join(', ')}`));
        const row = el('p', 'list-links');
        const code = externalLink('Ver código', repo.url);
        const demo = externalLink('Ver demo', repo.homepage);
        if (code) row.append(code);
        if (demo) row.append(demo);
        li.append(row);
        ul.append(li);
      }
      reposSection.append(ul);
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
