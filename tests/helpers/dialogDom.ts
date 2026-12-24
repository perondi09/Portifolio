import { installFakeDom } from './fakeDom.ts';
import type { FakeNode } from './fakeDom.ts';

type KeyEvent = {
  key: string;
  repeat: boolean;
  prevented: boolean;
  preventDefault: () => void;
  stopPropagation: () => void;
};
type KeyType = 'keydown' | 'keyup';
type KeyListener = (event: KeyEvent) => void;
type DialogNode = FakeNode & {
  href?: string;
  style: { vars: Record<string, string>; setProperty: (name: string, value: unknown) => void };
  querySelector: (selector: string) => FakeNode | null;
  remove: () => void;
  getContext: () => object;
  toDataURL: () => string;
};
type DialogDocument = {
  createElement: (tag: string) => FakeNode;
  documentElement: FakeNode;
  root: FakeNode;
  activeElement: FakeNode | null;
  contains: (node: FakeNode) => boolean;
  addEventListener: (type: KeyType, fn: KeyListener) => void;
  removeEventListener: (type: KeyType, fn: KeyListener) => void;
};

/**
 * Completa o DOM mínimo com o que a janela modal usa: foco, teclado, estilo, canvas e relógio de
 * animação parado. `press` entrega a tecla como o navegador: Enter e Espaço acionam o botão em foco se
 * ninguém os impedir.
 */
export function installDialogDom() {
  installFakeDom();
  const doc = globalThis.document as unknown as DialogDocument;
  const createElement = doc.createElement;
  const listeners = { keydown: new Set<KeyListener>(), keyup: new Set<KeyListener>() };

  const matches = (n: FakeNode, sel: string) =>
    sel.split(',').some((s) => {
      s = s.trim();
      if (s === '[data-close]') return 'close' in n.dataset;
      if (s === '[data-page]') return 'page' in n.dataset;
      if (s === 'a[href]') return n.tagName === 'a' && Boolean((n as DialogNode).href);
      if (s.startsWith('button')) return n.tagName === 'button';
      return s.startsWith('.') && n.classList.contains(s.slice(1));
    });

  doc.createElement = (tag: string) => {
    const node = createElement(tag) as DialogNode;
    const vars: Record<string, string> = {};
    node.style = { vars, setProperty: (k, v) => (vars[k] = String(v)) };
    node.querySelectorAll = (sel: string) => {
      const out: FakeNode[] = [];
      const walk = (n: FakeNode) => {
        for (const c of n.children) {
          if (c.tagName !== '#text' && matches(c, sel)) out.push(c);
          walk(c);
        }
      };
      walk(node);
      return out;
    };
    node.querySelector = (sel) => node.querySelectorAll(sel)[0] ?? null;
    node.contains = (other) => node === other || node.children.some((c) => c.contains?.(other));
    node.focus = () => (doc.activeElement = node);
    node.remove = () => (doc.root.children = doc.root.children.filter((c) => c !== node));
    Object.defineProperty(node, 'firstElementChild', { get: () => node.children[0] ?? null });
    if (tag === 'canvas') {
      node.getContext = () => ({ drawImage() {}, fillRect() {} });
      node.toDataURL = () => 'data:,';
    }
    return node;
  };
  doc.documentElement = doc.createElement('html');
  doc.root = doc.createElement('div');
  doc.contains = (n) => doc.root.contains(n);
  doc.addEventListener = (type, fn) => listeners[type].add(fn);
  doc.removeEventListener = (type, fn) => listeners[type].delete(fn);
  doc.activeElement = null;
  globalThis.HTMLElement = Object as unknown as typeof HTMLElement;
  globalThis.requestAnimationFrame = () => 0;
  globalThis.cancelAnimationFrame = () => {};

  const send = (type: KeyType, key: string, repeat: boolean) => {
    const e: KeyEvent = {
      key,
      repeat,
      prevented: false,
      preventDefault() {
        this.prevented = true;
      },
      stopPropagation() {},
    };
    for (const fn of [...listeners[type]]) fn(e);
    return e;
  };
  /** Aperta e solta a tecla; `repeat` simula a tecla segurada. */
  function press(key: string, { repeat = false } = {}) {
    const down = send('keydown', key, repeat);
    if (key === 'Enter' && !down.prevented) doc.activeElement?.click();
    const up = send('keyup', key, false);
    if (key === ' ' && !down.prevented && !up.prevented) doc.activeElement?.click();
  }
  return { root: doc.root, press };
}
