import { el } from '../shared/dom.ts';
import { trapTab } from './focusTrap.ts';
import { installPanelArt } from '../shared/panelArt.ts';
import { typeDescription } from './panelTyping.ts';
import { renderPanel } from './panelView.ts';
import { guardPresses } from './pressGuard.ts';
import type { PageButton, PanelContent, Sprite } from '../../types.ts';

/**
 * Diálogo modal acessível: role=dialog, aria-modal, foco preso, Esc/botão fechar/clique fora,
 * devolve o foco a quem o abriu e torna o fundo `inert`.
 * @param root onde o diálogo é montado
 * @param opts `animate` diz se a caixa abre com animação (senão, abre pronta)
 */
export function createPanels(
  root: HTMLElement,
  opts: {
    background?: HTMLElement[];
    restoreFocus?: HTMLElement;
    onOpen?: () => void;
    onClose?: () => void;
    animate?: () => boolean;
  } = {},
) {
  installPanelArt();
  let backdrop: HTMLElement | null = null;
  let emblem: Sprite | null | undefined = null;
  let lastFocus: HTMLElement | null = null;
  let uid = 0;
  let finishTyping: (() => boolean) | null = null;
  let swallowSpace = false;

  function setBackgroundInert(value: boolean) {
    for (const node of opts.background ?? []) node.inert = value;
  }

  function completeText() {
    finishTyping?.();
    finishTyping = null;
  }

  /**
   * Espaço completa o texto; sem isto ele acionaria o botão em foco (fechar, nas caixas sem link). A tecla
   * ainda segurada desde a interação que abriu a caixa também não conta.
   */
  function swallowsKey(e: KeyboardEvent) {
    const held = e.repeat && (e.key === ' ' || e.key === 'Enter');
    return held || (e.key === ' ' && Boolean(finishTyping?.()));
  }

  /** Enter com o foco na própria caixa aciona o botão principal. */
  function confirm(e: KeyboardEvent) {
    if (document.activeElement !== backdrop?.firstElementChild) return;
    const primary = backdrop?.querySelector('.btn-primary') as HTMLElement | null;
    if (!primary) return;
    e.preventDefault();
    primary.click();
  }

  function onKeyDown(e: KeyboardEvent) {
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

  /** Alguns navegadores acionam o botão ao soltar o Espaço: o que pulou o texto não conta. */
  function onKeyUp(e: KeyboardEvent) {
    if (e.key !== ' ' || !swallowSpace) return;
    swallowSpace = false;
    e.preventDefault();
  }

  /** Monta a janela de `content` dentro do fundo, no lugar da que estiver lá. */
  function mount(content: PanelContent) {
    const { dialog, closeBtn } = renderPanel(content, `panel-${++uid}`);
    closeBtn.addEventListener('click', () => close());
    dialog
      .querySelectorAll('[data-close]')
      .forEach((b) => b.addEventListener('click', () => close()));
    const pages = (content.buttons ?? []).filter((b) => b.page) as PageButton[];
    dialog
      .querySelectorAll('[data-page]')
      .forEach((b, i) => b.addEventListener('click', () => turnPage(pages[i].page())));
    const back = backdrop as HTMLElement;
    back.style.setProperty('--altar', String(content.emblem?.height ?? 0)); // contrapeso que centra a laje
    back.replaceChildren(dialog);
    return { dialog, closeBtn };
  }

  /** Vira a página na mesma caixa: não reescreve o texto e não conta como abrir de novo. */
  function turnPage(content: PanelContent) {
    completeText();
    const { dialog, closeBtn } = mount({ ...content, emblem });
    ((dialog.querySelector('[data-page]') ?? closeBtn) as HTMLElement).focus({
      preventScroll: true,
    });
  }

  function open(content: PanelContent) {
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
    ((dialog.querySelector('.btn-primary') ?? closeBtn) as HTMLElement).focus({
      preventScroll: true,
    });
    opts.onOpen?.();
  }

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
