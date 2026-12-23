import { safeUrl, safeWebUrl } from '../engine/interactions.js';
import { remainingLabel } from '../game/featured.js';
import { GENERIC_ERROR, REPOS_URL } from '../game/repoStatus.js';
import { getSpriteCanvas } from '../art/render.js';
import { installPanelArt } from './panelArt.js';

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

const dateFmt = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium' });

/* ---------- modelo do painel (dados puros, sem DOM: testável em Node) ----------
 *
 * Caixa de mensagem em três faixas (como a mensagem de pedra dos soulslikes):
 * {
 *   kind: 'repo' | 'relic' | 'contact' | 'more' | 'about',
 *   kicker,                               // texto pequeno à esquerda da faixa superior (ex.: linguagem), ou ''
 *   header: {label, value, aria},         // par à direita da faixa superior ("Estrelas  3")
 *   title, description,                   // faixa da mensagem
 *   meta,                                 // linha discreta sob a descrição, ou ''
 *   tags: string[],                       // tópicos em texto simples
 *   prompt,                               // pergunta da faixa inferior ("Visitar projeto?"), ou ''
 *   emblem,                               // sprite do objeto aberto, em pé sobre a laje (opcional)
 *   buttons: [{label, url, variant: 'primary'|'secondary', external}],  // urls já passaram por safeUrl
 * }
 */

function button(label, url, variant) {
  return { label, url, variant, external: !url.startsWith('mailto:') };
}

function validDate(value) {
  const d = value ? new Date(value) : null;
  return d && !Number.isNaN(d.getTime()) ? d : null;
}

export function aboutContent(profile) {
  return {
    kind: 'about',
    kicker: '',
    header: { label: 'Perfil', value: '', aria: 'Perfil' },
    title: profile.name,
    description: profile.summary,
    meta: profile.title,
    tags: [],
    prompt: '',
    buttons: [],
  };
}

export function relicContent(stack) {
  return {
    kind: 'relic',
    kicker: '',
    header: { label: 'Stack', value: 'Relíquia', aria: 'Relíquia da stack' },
    title: stack.name,
    description: stack.description,
    meta: '',
    tags: [],
    prompt: '',
    buttons: [],
  };
}

export function contactContent(contact) {
  const url = safeUrl(contact.url);
  return {
    kind: 'contact',
    kicker: '',
    header: { label: 'Contato', value: '', aria: 'Contato' },
    title: contact.name,
    description: `Fale comigo por ${contact.name}.`,
    meta: contact.handle ?? '',
    tags: [],
    prompt: url ? 'Abrir contato?' : '',
    buttons: url ? [button(contact.cta, url, 'primary')] : [],
  };
}

/**
 * Grimório "Mais projetos": quantos projetos ficaram fora dos túmulos e a saída para o GitHub.
 * @param {{status:'loading'|'ready'|'error', message?:string, remaining:number, total?:number, url?:string}} info
 */
export function moreContent({ status, message, remaining, total, url = REPOS_URL }) {
  const totalHeader = { label: 'Repositórios', value: String(total), aria: `${total} repositórios` };
  let description;
  let meta = '';
  let header = { label: 'Repositórios', value: '...', aria: 'Carregando' };
  if (status === 'ready' && remaining > 0) {
    description =
      'Mais projetos repousam no GitHub. Cada repositório público, com código e demos, na minha página.';
    header = Number.isFinite(total)
      ? totalHeader
      : { label: 'Restantes', value: `+${remaining}`, aria: remainingLabel(remaining) };
    meta = remainingLabel(remaining);
  } else if (status === 'ready') {
    description =
      'Todos os meus projetos públicos já estão à mostra. O resto da história está no GitHub.';
    header = Number.isFinite(total)
      ? totalHeader
      : { label: 'Restantes', value: '0', aria: 'Nenhum projeto restante' };
  } else if (status === 'loading') {
    description = 'Carregando projetos...';
  } else {
    description = `${message || GENERIC_ERROR} O GitHub continua a um clique de distância.`;
    header = { label: 'Repositórios', value: '!', aria: 'Erro ao carregar' };
  }
  const href = safeUrl(url);
  return {
    kind: 'more',
    kicker: '',
    header,
    title: 'Mais projetos',
    description,
    meta,
    tags: [],
    prompt: href ? 'Ver todos os projetos?' : '',
    buttons: href ? [button('Ver todos no GitHub', href, 'primary')] : [],
  };
}

export function repoContent(repo) {
  const stars = repo.stars ?? 0;
  const pushed = validDate(repo.pushedAt);
  const meta = [repo.fork ? 'Fork' : '', pushed ? `Atualizado em ${dateFmt.format(pushed)}` : '']
    .filter(Boolean)
    .join(' · ');

  const code = safeWebUrl(repo.url);
  const demo = safeWebUrl(repo.homepage);
  const buttons = [];
  if (demo) {
    if (code) buttons.push(button('Ver código', code, 'secondary'));
    buttons.push(button('Acessar', demo, 'primary'));
  } else if (code) {
    buttons.push(button('Ver código', code, 'primary'));
  }
  return {
    kind: 'repo',
    kicker: repo.language || '',
    header: {
      label: 'Estrelas',
      value: String(stars),
      aria: `${stars} ${stars === 1 ? 'estrela' : 'estrelas'}`,
    },
    title: repo.name,
    description: repo.description || 'Sem descrição',
    meta,
    tags: repo.topics?.length ? [...repo.topics] : [],
    prompt: demo ? 'Visitar projeto?' : code ? 'Ver o código?' : '',
    buttons,
  };
}

/** Dicas da linha de confirmação: teclado (desktop) e toque. A ação principal é o botão `primary`. */
export function helpHints(content) {
  const primary = content.buttons?.find((b) => b.variant === 'primary');
  return {
    keys: primary ? 'Enter : Confirmar' : 'Esc : Fechar',
    touch: primary ? 'Toque para confirmar' : 'Toque fora para fechar',
  };
}

/* ---------- DOM ---------- */

function actionLink(spec) {
  const a = el('a', `btn btn-${spec.variant}`);
  a.append(el('span', 'btn-label', spec.label));
  a.href = spec.url;
  if (spec.external) {
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  }
  return a;
}

/** Régua gravada em pixel art: fio de bronze com um florão no meio. Decorativa. */
function rule() {
  const r = el('div', 'panel-rule');
  r.setAttribute('aria-hidden', 'true');
  r.append(el('span', 'rule-line'), el('span', 'rule-center'), el('span', 'rule-line'));
  return r;
}

/** Altar sobre a laje: o objeto que foi aberto, entre duas velas. Decorativo. */
function altar(sprite) {
  const node = el('div', 'panel-altar');
  node.setAttribute('aria-hidden', 'true');
  const emblem = el('canvas', 'panel-emblem');
  emblem.width = sprite.width;
  emblem.height = sprite.height;
  emblem.style.setProperty('--emblem-w', sprite.width);
  emblem.getContext('2d').drawImage(getSpriteCanvas(sprite, 0, 1, false), 0, 0);
  node.append(el('span', 'panel-candle'), emblem, el('span', 'panel-candle panel-candle-r'));
  return node;
}

/**
 * Monta o DOM da janela: laje de pedra em pixel art (a moldura e as texturas vêm de src/art/ui/panel.js)
 * com o objeto aberto em pé sobre ela e três faixas (cabeçalho, mensagem, confirmação). É o mesmo código usado pelo jogo e pela página de preview da arte.
 * `content` vem dos construtores `*Content`.
 * @returns {{dialog: HTMLElement, closeBtn: HTMLButtonElement}}
 */
export function renderPanel(content, id = 'panel') {
  installPanelArt();
  const dialog = el('div', `panel panel-${content.kind ?? 'info'}`);
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', `${id}-title`);
  dialog.tabIndex = -1;

  const head = el('header', 'panel-head');
  head.append(el('p', 'panel-kicker', content.kicker ?? ''));
  const pair = el('p', 'panel-pair');
  if (content.header?.aria) pair.setAttribute('aria-label', content.header.aria);
  pair.append(el('span', 'panel-pair-label', content.header?.label ?? ''));
  if (content.header?.value) pair.append(el('span', 'panel-pair-value', content.header.value));
  const closeBtn = el('button', 'panel-close');
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', 'Fechar');
  head.append(pair, closeBtn);

  const body = el('div', 'panel-body');
  const h2 = el('h2', 'panel-title', content.title);
  h2.id = `${id}-title`;
  body.append(h2, rule());
  if (content.description) body.append(el('p', 'panel-desc', content.description));
  if (content.meta) body.append(el('p', 'panel-meta', content.meta));
  if (content.tags?.length) {
    const ul = el('ul', 'panel-tags');
    for (const tag of content.tags) ul.append(el('li', 'panel-tag', tag));
    body.append(ul);
  }

  const foot = el('footer', 'panel-foot');
  const hints = helpHints(content);
  const prompt = el('p', 'panel-prompt');
  if (content.prompt) prompt.append(el('span', 'prompt-q', content.prompt));
  prompt.append(el('span', 'prompt-keys', hints.keys), el('span', 'prompt-touch', hints.touch));
  const actions = el('div', 'panel-actions');
  const buttons = content.buttons ?? [];
  for (const spec of buttons) actions.append(actionLink(spec));
  if (buttons.length === 0) {
    const dismiss = el('button', 'btn btn-secondary');
    dismiss.type = 'button';
    dismiss.dataset.close = '';
    dismiss.append(el('span', 'btn-label', 'Fechar'));
    actions.append(dismiss);
  }
  if (buttons.length <= 1) actions.classList.add('is-single');
  foot.append(prompt, actions);

  if (content.emblem) {
    dialog.style.setProperty('--altar', content.emblem.height);
    dialog.append(altar(content.emblem));
  }
  dialog.append(head, body, foot);
  return { dialog, closeBtn };
}

/**
 * Diálogo modal acessível: role=dialog, aria-modal, foco preso, Esc/botão fechar/clique fora,
 * devolve o foco a quem o abriu e torna o fundo `inert`.
 * @param {HTMLElement} root onde o diálogo é montado
 * @param {{background?: HTMLElement[], restoreFocus?: HTMLElement, onOpen?:()=>void, onClose?:()=>void}} opts
 */
export function createPanels(root, opts = {}) {
  installPanelArt();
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
    if (e.key === 'Enter' && document.activeElement === backdrop.firstElementChild) {
      const primary = backdrop.querySelector('.btn-primary');
      if (primary) {
        e.preventDefault();
        primary.click();
      }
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
    dialog.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => close()));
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
