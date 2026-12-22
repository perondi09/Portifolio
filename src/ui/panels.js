import { safeUrl } from '../engine/interactions.js';
import { remainingLabel } from '../game/featured.js';
import { GENERIC_ERROR, REPOS_URL } from '../game/repoStatus.js';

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

/**
 * Porta selada "Mais projetos": quantos projetos ficaram fora dos portões e a saída para o GitHub.
 * @param {{status:'loading'|'ready'|'error', message?:string, remaining:number, url?:string}} info
 */
export function moreContent({ status, message, remaining, url = REPOS_URL }) {
  const body = [];
  if (status === 'ready' && remaining > 0) {
    body.push(el('p', 'panel-text', 'Mais projetos repousam no GitHub.'));
    const count = el('p', 'panel-count', remainingLabel(remaining));
    body.push(count);
    body.push(el('p', 'panel-note', 'Cada repositório público, com código e demos, na minha página.'));
  } else if (status === 'ready') {
    body.push(el('p', 'panel-text', 'Todos os meus projetos públicos já estão à mostra. O resto da história está no GitHub.'));
  } else if (status === 'loading') {
    body.push(el('p', 'panel-text', 'Carregando projetos...'));
  } else {
    body.push(el('p', 'panel-text', message || GENERIC_ERROR));
    body.push(el('p', 'panel-note', 'O GitHub continua a um clique de distância.'));
  }
  const href = safeUrl(url);
  return {
    title: 'Mais projetos',
    subtitle: 'Cripta selada',
    body,
    actions: href ? [linkButton('Ver todos no GitHub', href)] : [],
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
 * Monta o DOM do painel temático (moldura de pedra e ferro, placa do título, runas). É o mesmo código
 * usado pelo jogo e pela página de preview da arte. `content` vem dos construtores `*Content`.
 * @returns {{dialog: HTMLElement, closeBtn: HTMLButtonElement}}
 */
export function renderPanel(content, id = 'panel') {
  const dialog = el('div', 'panel');
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', `${id}-title`);
  dialog.tabIndex = -1;

  for (const corner of ['tl', 'tr', 'bl', 'br']) {
    const rivet = el('span', `panel-rivet panel-rivet-${corner}`);
    rivet.setAttribute('aria-hidden', 'true');
    dialog.append(rivet);
  }

  const head = el('header', 'panel-head');
  const plate = el('div', 'panel-plate');
  const h2 = el('h2', 'panel-title', content.title);
  h2.id = `${id}-title`;
  plate.append(h2);
  if (content.subtitle) plate.append(el('p', 'panel-subtitle', content.subtitle));
  const closeBtn = el('button', 'panel-close', '✕');
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', 'Fechar');
  head.append(plate, closeBtn);

  const divider = el('div', 'panel-divider');
  divider.setAttribute('aria-hidden', 'true');
  divider.append(el('span', 'panel-rune'), el('span', 'panel-gem'), el('span', 'panel-rune'));

  const body = el('div', 'panel-body');
  body.append(...content.body);
  dialog.append(head, divider, body);
  if (content.actions.length) {
    const foot = el('footer', 'panel-actions');
    foot.append(...content.actions);
    dialog.append(foot);
  }
  return { dialog, closeBtn };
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

    backdrop = el('div', 'panel-backdrop');
    const { dialog, closeBtn } = renderPanel(content, `panel-${++uid}`);
    closeBtn.addEventListener('click', () => close());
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
