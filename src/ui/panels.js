import { safeUrl } from '../engine/interactions.js';
import { remainingLabel } from '../game/featured.js';
import { GENERIC_ERROR, REPOS_URL } from '../game/repoStatus.js';
import { getSpriteCanvas } from '../art/render.js';
import {
  heroTomb,
  relics,
  scrollSprite,
  bannerSprite,
  crow,
  runeGate,
  grimoire,
} from '../art/sprites/index.js';
import { portrait } from '../art/sprites/portrait.js';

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
 * {
 *   kind: 'repo' | 'relic' | 'contact' | 'more' | 'about',
 *   title, rating: {text, label},         // cabeçalho: título à esquerda, valor à direita
 *   rows: [{label, value} | {label, tags: string[]}, hot?],   // tabela de estatísticas
 *   description,                          // faixa de texto
 *   prompt,                               // linha central ("Visitar projeto?"), ou ''
 *   buttons: [{label, url, variant: 'primary'|'secondary', external}],  // urls já passaram por safeUrl
 *   emblem: {sprite, frame} | null,       // ícone do brasão no canto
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
    title: profile.name,
    rating: { text: 'Perfil', label: 'Perfil' },
    rows: [{ label: 'Ofício', value: profile.title }],
    description: profile.summary,
    prompt: '',
    buttons: [],
    emblem: { sprite: portrait, frame: 0 },
  };
}

export function relicContent(stack) {
  return {
    kind: 'relic',
    title: stack.name,
    rating: { text: 'Stack', label: 'Relíquia da stack' },
    rows: [
      { label: 'Tipo', value: 'Relíquia da stack' },
      { label: 'Tecnologia', value: stack.name, hot: true },
    ],
    description: stack.description,
    prompt: '',
    buttons: [],
    emblem: { sprite: relics[stack.relic] ?? null, frame: 0 },
  };
}

const CONTACT_SPRITES = { scroll: scrollSprite, banner: bannerSprite, crow, gate: runeGate };

export function contactContent(contact) {
  const url = safeUrl(contact.url);
  return {
    kind: 'contact',
    title: contact.name,
    rating: { text: 'Contato', label: 'Contato' },
    rows: [
      { label: 'Canal', value: contact.name },
      { label: 'Endereço', value: contact.handle, hot: true },
    ],
    description: `Fale comigo por ${contact.name}.`,
    prompt: url ? 'Abrir contato?' : '',
    buttons: url ? [button(contact.cta, url, 'primary')] : [],
    emblem: { sprite: CONTACT_SPRITES[contact.kind] ?? null, frame: 0 },
  };
}

/**
 * Porta selada "Mais projetos": quantos projetos ficaram fora dos portões e a saída para o GitHub.
 * @param {{status:'loading'|'ready'|'error', message?:string, remaining:number, total?:number, url?:string}} info
 */
export function moreContent({ status, message, remaining, total, url = REPOS_URL }) {
  const rows = [];
  let description;
  let rating = { text: '...', label: 'Carregando' };
  if (status === 'ready' && remaining > 0) {
    description =
      'Mais projetos repousam no GitHub. Cada repositório público, com código e demos, na minha página.';
    rating = { text: `+${remaining}`, label: remainingLabel(remaining) };
    if (Number.isFinite(total)) rows.push({ label: 'Total de repositórios', value: String(total), hot: true });
    rows.push({ label: 'Fora dos portões', value: String(remaining), hot: !Number.isFinite(total) });
  } else if (status === 'ready') {
    description =
      'Todos os meus projetos públicos já estão à mostra. O resto da história está no GitHub.';
    rating = { text: '0', label: 'Nenhum projeto restante' };
    if (Number.isFinite(total)) rows.push({ label: 'Total de repositórios', value: String(total), hot: true });
  } else if (status === 'loading') {
    description = 'Carregando projetos...';
  } else {
    description = `${message || GENERIC_ERROR} O GitHub continua a um clique de distância.`;
    rating = { text: '!', label: 'Erro ao carregar' };
  }
  const href = safeUrl(url);
  return {
    kind: 'more',
    title: 'Mais projetos',
    rating,
    rows,
    description,
    prompt: href ? 'Ver todos os projetos?' : '',
    buttons: href ? [button('Ver todos no GitHub', href, 'primary')] : [],
    emblem: { sprite: grimoire, frame: 0 },
  };
}

export function repoContent(repo) {
  const stars = repo.stars ?? 0;
  const rows = [];
  if (repo.language) rows.push({ label: 'Linguagem', value: repo.language });
  rows.push({ label: 'Estrelas', value: `★ ${stars}`, hot: true });
  const pushed = validDate(repo.pushedAt);
  if (pushed) rows.push({ label: 'Atualizado', value: dateFmt.format(pushed) });
  if (repo.fork) rows.push({ label: 'Fork', value: 'Sim' });
  if (repo.topics?.length) rows.push({ label: 'Tópicos', tags: [...repo.topics] });

  const code = safeUrl(repo.url);
  const demo = safeUrl(repo.homepage);
  const buttons = [];
  if (demo) {
    if (code) buttons.push(button('Ver código', code, 'secondary'));
    buttons.push(button('Acessar', demo, 'primary'));
  } else if (code) {
    buttons.push(button('Ver código', code, 'primary'));
  }
  return {
    kind: 'repo',
    title: repo.name,
    rating: { text: `★ ${stars}`, label: `${stars} ${stars === 1 ? 'estrela' : 'estrelas'}` },
    rows,
    description: repo.description || 'Sem descrição',
    prompt: demo ? 'Visitar projeto?' : code ? 'Ver o código?' : '',
    buttons,
    emblem: { sprite: heroTomb, frame: demo ? 1 : 0 },
  };
}

/** Dicas da barra de ajuda: teclado (desktop) e toque. A ação principal é o botão `primary`. */
export function helpHints(content) {
  const primary = content.buttons?.find((b) => b.variant === 'primary');
  return {
    keys: primary ? `Enter: ${primary.label} · Esc: Fechar` : 'Esc: Fechar',
    touch: primary ? `Toque para ${primary.label.toLowerCase()}` : 'Toque fora para fechar',
  };
}

/* ---------- DOM ---------- */

/** Desenha o ícone do brasão (sprite do jogo) num canvas 32x32, centralizado e sem suavização. */
function drawEmblem(canvas, emblem) {
  const ctx = canvas.getContext?.('2d');
  const sprite = emblem?.sprite;
  if (!ctx || !sprite) return;
  ctx.imageSmoothingEnabled = false;
  const box = 30;
  let k = Math.min(box / sprite.width, box / sprite.height);
  k = k >= 2 ? 2 : k >= 1 ? 1 : k;
  const w = Math.round(sprite.width * k);
  const h = Math.round(sprite.height * k);
  const src = getSpriteCanvas(sprite, emblem.frame ?? 0, 1, false);
  ctx.drawImage(src, 0, 0, sprite.width, sprite.height, Math.floor((32 - w) / 2), Math.floor((32 - h) / 2), w, h);
}

function actionLink(spec) {
  const a = el('a', `btn btn-${spec.variant}`);
  a.append(el('span', 'btn-cap btn-cap-l'), el('span', 'btn-label', spec.label), el('span', 'btn-cap btn-cap-r'));
  a.href = spec.url;
  if (spec.external) {
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  }
  return a;
}

/**
 * Monta o DOM da janela (pedra gasta, brasão, tabela, botões com ponteiras de metal). É o mesmo código
 * usado pelo jogo e pela página de preview da arte. `content` vem dos construtores `*Content`.
 * @returns {{dialog: HTMLElement, closeBtn: HTMLButtonElement}}
 */
export function renderPanel(content, id = 'panel') {
  const dialog = el('div', `panel panel-${content.kind ?? 'info'}`);
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', `${id}-title`);
  dialog.tabIndex = -1;

  for (const corner of ['tl', 'tr', 'bl', 'br']) {
    const bracket = el('span', `panel-bracket panel-bracket-${corner}`);
    bracket.setAttribute('aria-hidden', 'true');
    dialog.append(bracket);
  }

  const emblem = el('div', 'panel-emblem');
  emblem.setAttribute('aria-hidden', 'true');
  const inner = el('div', 'panel-emblem-inner');
  const canvas = el('canvas', 'panel-emblem-canvas');
  canvas.width = 32;
  canvas.height = 32;
  inner.append(canvas);
  emblem.append(inner);
  dialog.append(emblem);
  drawEmblem(canvas, content.emblem);

  const head = el('header', 'panel-head');
  const h2 = el('h2', 'panel-title', content.title);
  h2.id = `${id}-title`;
  const rating = el('p', 'panel-rating', content.rating?.text ?? '');
  if (content.rating?.label) rating.setAttribute('aria-label', content.rating.label);
  const closeBtn = el('button', 'panel-close', '✕');
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', 'Fechar');
  head.append(h2, rating, closeBtn);

  const rule = el('div', 'panel-rule');
  rule.setAttribute('aria-hidden', 'true');

  const body = el('div', 'panel-body');
  if (content.rows?.length) {
    const dl = el('dl', 'panel-stats');
    for (const row of content.rows) {
      const line = el('div', row.hot ? 'panel-row is-hot' : 'panel-row');
      const dd = el('dd', 'panel-value');
      if (row.tags) {
        const ul = el('ul', 'panel-tags');
        for (const tag of row.tags) ul.append(el('li', 'tag', tag));
        dd.append(ul);
      } else {
        dd.textContent = row.value;
      }
      line.append(el('dt', 'panel-label', row.label), dd);
      dl.append(line);
    }
    body.append(dl);
  }
  if (content.description) body.append(el('p', 'panel-desc', content.description));

  dialog.append(head, rule, body);

  if (content.prompt) dialog.append(el('p', 'panel-prompt', content.prompt));

  const foot = el('footer', 'panel-actions');
  const buttons = content.buttons ?? [];
  for (const spec of buttons) foot.append(actionLink(spec));
  if (buttons.length === 0) {
    const dismiss = el('button', 'btn btn-secondary');
    dismiss.type = 'button';
    dismiss.dataset.close = '';
    dismiss.append(el('span', 'btn-cap btn-cap-l'), el('span', 'btn-label', 'Fechar'), el('span', 'btn-cap btn-cap-r'));
    foot.append(dismiss);
  }
  if (buttons.length === 1) foot.classList.add('is-single');
  dialog.append(foot);

  const hints = helpHints(content);
  const help = el('div', 'panel-help');
  help.append(el('span', 'help-keys', hints.keys), el('span', 'help-touch', hints.touch));
  dialog.append(help);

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
