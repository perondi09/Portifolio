import { safeUrl } from '../engine/interactions.js';

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** Botão-link externo. `url` já deve ter passado por safeUrl. */
function linkButton(label, url, variant = 'primary') {
  const a = el('a', `btn btn-${variant}`, label);
  a.href = url;
  if (!url.startsWith('mailto:')) {
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  }
  return a;
}

const dateFmt = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium' });

/* ---------- construtores de conteúdo (DOM puro, sem innerHTML) ---------- */

export function aboutContent(profile) {
  return {
    title: profile.name,
    subtitle: profile.title,
    body: [el('p', 'panel-text', profile.summary)],
    actions: [],
  };
}

export function relicContent(stack) {
  return {
    title: stack.name,
    subtitle: 'Relíquia da stack',
    body: [el('p', 'panel-text', stack.description)],
    actions: [],
  };
}

export function contactContent(contact) {
  const url = safeUrl(contact.url);
  return {
    title: contact.name,
    subtitle: contact.handle,
    body: [],
    actions: url ? [linkButton(contact.cta, url)] : [],
  };
}

/** Painel com um único link externo (ex.: saída para o GitHub quando a API falha). */
export function linkContent({ title, subtitle, text, url, label }) {
  const href = safeUrl(url);
  return {
    title,
    subtitle,
    body: text ? [el('p', 'panel-text', text)] : [],
    actions: href ? [linkButton(label, href)] : [],
  };
}

export function repoContent(repo) {
  const body = [];
  const meta = el('ul', 'panel-meta');
  if (repo.fork) meta.append(el('li', 'badge badge-fork', 'Fork'));
  if (repo.language) meta.append(el('li', 'badge', repo.language));
  const stars = el('li', 'badge badge-stars', `★ ${repo.stars ?? 0}`);
  stars.setAttribute('aria-label', `${repo.stars ?? 0} estrelas`);
  meta.append(stars);
  body.push(meta);

  body.push(el('p', 'panel-text', repo.description || 'Sem descrição'));

  if (repo.topics?.length) {
    const tags = el('ul', 'panel-tags');
    tags.setAttribute('aria-label', 'Tópicos');
    for (const topic of repo.topics) tags.append(el('li', 'tag', topic));
    body.push(tags);
  }
  const pushed = repo.pushedAt ? new Date(repo.pushedAt) : null;
  if (pushed && !Number.isNaN(pushed.getTime())) {
    body.push(el('p', 'panel-note', `Atualizado em ${dateFmt.format(pushed)}`));
  }

  const actions = [];
  const code = safeUrl(repo.url);
  const demo = safeUrl(repo.homepage);
  if (code) actions.push(linkButton('Ver código', code));
  if (demo) actions.push(linkButton('Ver demo', demo, 'secondary'));
  return { title: repo.name, subtitle: 'Portal do projeto', body, actions };
}

/**
 * Diálogo modal acessível: role=dialog, aria-modal, foco preso, Esc/botão fechar/clique fora,
 * devolve o foco a quem o abriu e torna o fundo `inert`.
 * @param {HTMLElement} root onde o diálogo é montado
 * @param {{background?: HTMLElement[], restoreFocus?: HTMLElement, onOpen?:()=>void, onClose?:()=>void}} opts
 */
export function createPanels(root, opts = {}) {
  let backdrop = null;
  let lastFocus = null;
  let uid = 0;

  function setBackgroundInert(value) {
    for (const node of opts.background ?? []) node.inert = value;
  }

  function onKeyDown(e) {
    if (!backdrop) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
      return;
    }
    if (e.key !== 'Tab') return;
    const nodes = [...backdrop.querySelectorAll(FOCUSABLE)];
    if (nodes.length === 0) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (
      e.shiftKey &&
      (document.activeElement === first || !backdrop.contains(document.activeElement))
    ) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function open(content) {
    close(false);
    lastFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const id = `panel-${++uid}`;
    backdrop = el('div', 'panel-backdrop');
    const dialog = el('div', 'panel');
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', `${id}-title`);
    dialog.tabIndex = -1;

    const head = el('header', 'panel-head');
    const heading = el('div', 'panel-heading');
    const h2 = el('h2', 'panel-title', content.title);
    h2.id = `${id}-title`;
    heading.append(h2);
    if (content.subtitle) heading.append(el('p', 'panel-subtitle', content.subtitle));
    const closeBtn = el('button', 'panel-close', '✕');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Fechar');
    closeBtn.addEventListener('click', () => close());
    head.append(heading, closeBtn);

    const body = el('div', 'panel-body');
    body.append(...content.body);
    dialog.append(head, body);
    if (content.actions.length) {
      const foot = el('footer', 'panel-actions');
      foot.append(...content.actions);
      dialog.append(foot);
    }

    backdrop.append(dialog);
    backdrop.addEventListener('pointerdown', (e) => {
      if (e.target === backdrop) close();
    });
    root.append(backdrop);
    setBackgroundInert(true);
    document.addEventListener('keydown', onKeyDown, true);
    requestAnimationFrame(() => backdrop?.classList.add('is-open'));
    (dialog.querySelector('.btn-primary') ?? closeBtn).focus({ preventScroll: true });
    opts.onOpen?.();
  }

  function close(notify = true) {
    if (!backdrop) return;
    backdrop.remove();
    backdrop = null;
    document.removeEventListener('keydown', onKeyDown, true);
    setBackgroundInert(false);
    const target = lastFocus && document.contains(lastFocus) ? lastFocus : opts.restoreFocus;
    target?.focus({ preventScroll: true });
    lastFocus = null;
    if (notify) opts.onClose?.();
  }

  return { open, close, isOpen: () => backdrop !== null };
}
