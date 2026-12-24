import { el } from '../shared/dom.js';
import { trapTab } from './focusTrap.js';
import { installPanelArt } from '../shared/panelArt.js';
import { typeDescription } from './panelTyping.js';
import { renderPanel } from './panelView.js';
import { guardPresses } from './pressGuard.js';

/** @import { PageButton, PanelContent, Sprite } from '../../types.ts' */

/**
 * Diálogo modal acessível: role=dialog, aria-modal, foco preso, Esc/botão fechar/clique fora,
 * devolve o foco a quem o abriu e torna o fundo `inert`.
 * @param {HTMLElement} root onde o diálogo é montado
 * @param {{background?: HTMLElement[], restoreFocus?: HTMLElement, onOpen?:()=>void, onClose?:()=>void,
 *  animate?:()=>boolean}} [opts] `animate` diz se a caixa abre com animação (senão, abre pronta)
 */
export function createPanels(root, opts = {}) {
  installPanelArt();
  /** @type {HTMLElement | null} */
  let backdrop = null;
  /** @type {Sprite | null | undefined} */
  let emblem = null;
  /** @type {HTMLElement | null} */
  let lastFocus = null;
  let uid = 0;
  /** @type {(() => boolean) | null} */
  let finishTyping = null;
  let swallowSpace = false;

  /** @param {boolean} value */
  function setBackgroundInert(value) {
    for (const node of opts.background ?? []) node.inert = value;
  }

  function completeText() {
    finishTyping?.();
    finishTyping = null;
  }

  /**
   * Espaço completa o texto; sem isto ele acionaria o botão em foco (fechar, nas caixas sem link). A tecla
   * ainda segurada desde a interação que abriu a caixa também não conta.
   * @param {KeyboardEvent} e
   */
  function swallowsKey(e) {
    const held = e.repeat && (e.key === ' ' || e.key === 'Enter');
    return held || (e.key === ' ' && Boolean(finishTyping?.()));
  }

  /**
   * Enter com o foco na própria caixa aciona o botão principal.
   * @param {KeyboardEvent} e
   */
  function confirm(e) {
    if (document.activeElement !== backdrop?.firstElementChild) return;
    const primary = /** @type {HTMLElement | null} */ (backdrop?.querySelector('.btn-primary'));
    if (!primary) return;
    e.preventDefault();
    primary.click();
  }

  /** @param {KeyboardEvent} e */
  function onKeyDown(e) {
    if (!backdrop) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (swallowsKey(e)) {
      e.preventDefault();
      e.stopPropagation();
      swallowSpace = e.key === ' ';
    } else if (e.key === 'Enter') {
      confirm(e);
    } else if (e.key === 'Tab') {
      trapTab(e, backdrop);
    }
  }

  /**
   * Alguns navegadores acionam o botão ao soltar o Espaço: o que pulou o texto não conta.
   * @param {KeyboardEvent} e
   */
  function onKeyUp(e) {
    if (e.key !== ' ' || !swallowSpace) return;
    swallowSpace = false;
    e.preventDefault();
  }

  /**
   * Monta a janela de `content` dentro do fundo, no lugar da que estiver lá.
   * @param {PanelContent} content
   */
  function mount(content) {
    const { dialog, closeBtn } = renderPanel(content, `panel-${++uid}`);
    closeBtn.addEventListener('click', () => close());
    dialog
      .querySelectorAll('[data-close]')
      .forEach((b) => b.addEventListener('click', () => close()));
    const pages = /** @type {PageButton[]} */ ((content.buttons ?? []).filter((b) => b.page));
    dialog
      .querySelectorAll('[data-page]')
      .forEach((b, i) => b.addEventListener('click', () => turnPage(pages[i].page())));
    const back = /** @type {HTMLElement} */ (backdrop);
    back.style.setProperty('--altar', String(content.emblem?.height ?? 0)); // contrapeso que centra a laje
    back.replaceChildren(dialog);
    return { dialog, closeBtn };
  }

  /**
   * Vira a página na mesma caixa: não reescreve o texto e não conta como abrir de novo.
   * @param {PanelContent} content
   */
  function turnPage(content) {
    completeText();
    const { dialog, closeBtn } = mount({ ...content, emblem });
    /** @type {HTMLElement} */ (dialog.querySelector('[data-page]') ?? closeBtn).focus({
      preventScroll: true,
    });
  }

  /** @param {PanelContent} content */
  function open(content) {
    close(false);
    lastFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;

    backdrop = el('div', 'panel-backdrop');
    emblem = content.emblem;
    const { dialog, closeBtn } = mount(content);
    guardPresses(backdrop, {
      finishText: () => Boolean(finishTyping?.()),
      onOutside: () => close(),
    });
    root.append(backdrop);
    setBackgroundInert(true);
    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('keyup', onKeyUp, true);
    if (opts.animate?.()) finishTyping = typeDescription(dialog);
    requestAnimationFrame(() => backdrop?.classList.add('is-open'));
    /** @type {HTMLElement} */ (dialog.querySelector('.btn-primary') ?? closeBtn).focus({
      preventScroll: true,
    });
    opts.onOpen?.();
  }

  /** @param {boolean} [notify] */
  function close(notify = true) {
    if (!backdrop) return;
    completeText();
    swallowSpace = false;
    backdrop.remove();
    backdrop = null;
    document.removeEventListener('keydown', onKeyDown, true);
    document.removeEventListener('keyup', onKeyUp, true);
    setBackgroundInert(false);
    const target = lastFocus && document.contains(lastFocus) ? lastFocus : opts.restoreFocus;
    target?.focus({ preventScroll: true });
    lastFocus = null;
    if (notify) opts.onClose?.();
  }

  return { open, close, isOpen: () => backdrop !== null };
}
