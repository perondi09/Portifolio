/* global document */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { installDialogDom } from '../../../helpers/dialogDom.js';

const SETTLE_MS = 350;
const content = {
  title: 'X',
  description: 'abcd',
  prompt: 'Ver?',
  buttons: [{ label: 'Abrir', url: 'https://example.com', variant: 'primary', external: true }],
};

let dom;
let createPanels;
beforeAll(async () => {
  dom = installDialogDom();
  ({ createPanels } = await import('../../../../src/ui/panel/panels.js'));
});

describe('toques nos botões da caixa', () => {
  let box;
  const backdrop = () => dom.root.children.at(-1);
  const dialog = () => backdrop().firstElementChild;
  const action = () => dialog().querySelector('.btn');
  const typing = () => dialog().classList.contains('is-opening');

  const down = (node) => {
    const event = { target: node, preventDefault: vi.fn() };
    for (const fn of backdrop().listeners.pointerdown) fn(event);
  };
  /** Clique que chega primeiro ao fundo (captura) e só depois ao botão. Diz se o botão foi acionado. */
  const click = (node, detail = 1) => {
    let blocked = false;
    const inActions = node.className.includes('btn') || node.className.includes('panel-tag-link');
    const target = { closest: () => (inActions ? node : null) };
    const event = {
      target,
      detail,
      preventDefault: () => (blocked = true),
      stopPropagation: () => (blocked = true),
    };
    for (const fn of backdrop().listeners.click ?? []) fn(event);
    if (!blocked) node.click();
    return !blocked;
  };
  const tap = (node) => {
    down(node);
    return click(node);
  };
  const open = (animate, extra = {}) => {
    box = createPanels(dom.root, { animate: () => animate });
    box.open({ ...content, ...extra });
  };

  beforeEach(() => {
    vi.useFakeTimers();
    document.activeElement = null;
  });
  afterEach(() => {
    box.close(false);
    vi.useRealTimers();
  });

  it('enquanto o texto é escrito o toque só completa; o seguinte aciona', () => {
    open(true);
    vi.advanceTimersByTime(SETTLE_MS);
    expect(typing()).toBe(true);
    expect(tap(action())).toBe(false);
    expect(typing()).toBe(false);
    expect(tap(action())).toBe(true);
  });

  it('o botão Fechar também espera o texto', () => {
    open(true, { buttons: [] });
    expect(tap(action())).toBe(false);
    expect(box.isOpen()).toBe(true);
    vi.advanceTimersByTime(SETTLE_MS);
    tap(action());
    expect(box.isOpen()).toBe(false);
  });

  it('toque que começou antes de a caixa abrir não aciona nada', () => {
    open(false);
    vi.advanceTimersByTime(SETTLE_MS * 2);
    expect(click(action())).toBe(false);
    expect(tap(action())).toBe(true);
  });

  it('sem texto sendo escrito, ignora os primeiros instantes', () => {
    open(false);
    vi.advanceTimersByTime(SETTLE_MS - 1);
    expect(tap(action())).toBe(false);
    vi.advanceTimersByTime(1);
    expect(tap(action())).toBe(true);
  });

  it('teclado e leitor de tela acionam sem toque', () => {
    open(false);
    expect(click(action(), 0)).toBe(true);
  });

  it('o X e o fundo fecham mesmo com o texto sendo escrito', () => {
    open(true);
    tap(dialog().querySelector('.panel-close'));
    expect(box.isOpen()).toBe(false);
    open(true);
    vi.advanceTimersByTime(SETTLE_MS);
    expect(typing()).toBe(true);
    down(backdrop());
    expect(box.isOpen()).toBe(false);
  });

  it.each([true, false])(
    'segundo toque rápido fora da caixa não a fecha (animação: %s)',
    (animate) => {
      open(animate);
      vi.advanceTimersByTime(SETTLE_MS - 1);
      down(backdrop());
      expect(box.isOpen()).toBe(true);
      expect(typing()).toBe(animate);
      vi.advanceTimersByTime(1);
      down(backdrop());
      expect(box.isOpen()).toBe(false);
    },
  );

  it('o X e o Esc fecham desde o primeiro instante', () => {
    open(false);
    tap(dialog().querySelector('.panel-close'));
    expect(box.isOpen()).toBe(false);
    open(true);
    dom.press('Escape');
    expect(box.isOpen()).toBe(false);
  });
});
