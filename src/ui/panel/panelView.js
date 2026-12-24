import { t } from '../../i18n/index.js';
import { buttonEl, el, openInNewTab } from '../shared/dom.js';
import { installPanelArt } from '../shared/panelArt.js';
import { helpHints } from './panelContent.js';
import { spriteIcon } from '../shared/spriteIcon.js';

/** @import { ButtonVariant, LinkButton, PanelContent, PanelHeader, PanelTag, Sprite } from '../../types.js' */

/** @param {LinkButton} button */
function actionLink({ label, url, variant, external }) {
  const link = el('a', `btn btn-${variant}`);
  link.append(el('span', 'btn-label', label));
  link.href = url;
  if (external) openInNewTab(link);
  return link;
}

/**
 * Botão sem link: `data-close` fecha a caixa e `data-page` vira a página (ligados em `createPanels`).
 * @param {string} label
 * @param {ButtonVariant} variant
 * @param {'close' | 'page'} role
 */
function actionButton(label, variant, role) {
  const button = buttonEl(`btn btn-${variant}`);
  button.dataset[role] = '';
  button.append(el('span', 'btn-label', label));
  return button;
}

/**
 * Captura do projeto, com texto alternativo.
 * @param {{ sprite: Sprite, alt: string }} image
 */
function capture({ sprite, alt }) {
  const canvas = spriteIcon(sprite, 'panel-capture');
  canvas.removeAttribute('aria-hidden');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', alt);
  return canvas;
}

/**
 * Etiqueta da caixa: tópico em texto ou, com `{label, url}`, link que abre em nova aba.
 * @param {PanelTag} tag
 */
export function panelTag(tag) {
  if (typeof tag === 'string') return el('li', 'panel-tag', tag);
  const li = el('li', 'panel-tag');
  const link = el('a', 'panel-tag-link', tag.label);
  link.href = tag.url;
  openInNewTab(link);
  li.append(link);
  return li;
}

/** Régua gravada em pixel art: fio de bronze com um florão no meio. Decorativa. */
function rule() {
  const r = el('div', 'panel-rule');
  r.setAttribute('aria-hidden', 'true');
  r.append(el('span', 'rule-line'), el('span', 'rule-center'), el('span', 'rule-line'));
  return r;
}

/**
 * Altar sobre a laje: o objeto que foi aberto, entre duas velas. Decorativo.
 * @param {Sprite} sprite
 */
function altar(sprite) {
  const node = el('div', 'panel-altar');
  node.setAttribute('aria-hidden', 'true');
  const emblem = spriteIcon(sprite, 'panel-emblem');
  emblem.style.setProperty('--emblem-w', String(sprite.width));
  node.append(el('span', 'panel-candle'), emblem, el('span', 'panel-candle panel-candle-r'));
  return node;
}

/** @param {PanelHeader} header */
function headerPair({ label, value, aria }) {
  const pair = el('p', 'panel-pair');
  if (aria) pair.setAttribute('aria-label', aria);
  pair.append(el('span', 'panel-pair-label', label));
  if (value) pair.append(el('span', 'panel-pair-value', value));
  return pair;
}

/**
 * Faixa superior: texto pequeno, par rótulo/valor (se houver) e o botão de fechar.
 * @param {Pick<PanelContent, 'kicker' | 'header'>} content
 */
function renderHead({ kicker = '', header }) {
  const closeBtn = buttonEl('panel-close');
  closeBtn.setAttribute('aria-label', t('panel.close'));
  const head = el('header', 'panel-head');
  head.append(el('p', 'panel-kicker', kicker));
  if (header) head.append(headerPair(header));
  head.append(closeBtn);
  return { head, closeBtn };
}

/** @param {PanelTag[]} tags */
function tagList(tags) {
  const list = el('ul', 'panel-tags');
  if (tags.some((tag) => typeof tag !== 'string' && tag.url)) list.classList.add('has-links');
  list.append(...tags.map(panelTag));
  return list;
}

/**
 * Faixa da mensagem: título, captura, parágrafos, linha discreta e etiquetas, com o que houver.
 * @param {PanelContent} content
 * @param {string} titleId
 */
function renderBody({ title, image, description = [], meta, tags = [] }, titleId) {
  const body = el('div', 'panel-body');
  const heading = el('h2', 'panel-title', title);
  heading.id = titleId;
  body.append(heading, rule());
  if (image) body.append(capture(image));
  for (const text of [description].flat()) if (text) body.append(el('p', 'panel-desc', text));
  if (meta) body.append(el('p', 'panel-meta', meta));
  if (tags.length) body.append(tagList(tags));
  return body;
}

/**
 * Faixa inferior: pergunta, dica de teclado ou toque e os botões; sem nenhum, o de fechar.
 * @param {PanelContent} content
 */
function renderFoot(content) {
  const { prompt: question, buttons = [] } = content;
  const hints = helpHints(content);
  const prompt = el('p', 'panel-prompt');
  if (question) prompt.append(el('span', 'prompt-q', question));
  prompt.append(el('span', 'prompt-keys', hints.keys), el('span', 'prompt-touch', hints.touch));

  const actions = el('div', 'panel-actions');
  for (const spec of buttons)
    actions.append(spec.page ? actionButton(spec.label, spec.variant, 'page') : actionLink(spec));
  if (buttons.length === 0) actions.append(actionButton(t('panel.close'), 'secondary', 'close'));
  if (buttons.length <= 1) actions.classList.add('is-single');
  if (buttons.length === 3) actions.classList.add('is-triple');

  const foot = el('footer', 'panel-foot');
  foot.append(prompt, actions);
  return foot;
}

/**
 * Monta o DOM da janela: laje de pedra em pixel art (a moldura e as texturas vêm de src/art/ui/panel.js)
 * com o objeto aberto em pé sobre ela e três faixas (cabeçalho, mensagem, confirmação). É o mesmo código
 * usado pelo jogo e pela página de preview da arte. `content` vem de `panelContent.js`.
 * @returns {{dialog: HTMLElement, closeBtn: HTMLButtonElement}}
 * @param {PanelContent} content
 * @param {string} [id]
 */
export function renderPanel(content, id = 'panel') {
  installPanelArt();
  const titleId = `${id}-title`;
  const dialog = el('div', `panel panel-${content.kind}`);
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', titleId);
  dialog.tabIndex = -1;

  if (content.emblem) {
    dialog.style.setProperty('--altar', String(content.emblem.height));
    dialog.append(altar(content.emblem));
  }
  const { head, closeBtn } = renderHead(content);
  dialog.append(head, renderBody(content, titleId), renderFoot(content));
  return { dialog, closeBtn };
}
