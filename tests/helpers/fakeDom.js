/**
 * DOM mínimo (elementos, classes, atributos, eventos de clique) para testar a renderização
 * sem jsdom. Instale com `installFakeDom()` antes de importar/usar `el()`.
 */
class FakeNode {
  constructor(tag) {
    this.tagName = tag;
    this.children = [];
    this.attrs = {};
    this.dataset = {};
    this.listeners = {};
    this.className = '';
    this.textContent = '';
    this.tabIndex = 0;
  }
  append(...nodes) {
    for (const n of nodes) this.children.push(typeof n === 'string' ? text(n) : n);
  }
  replaceChildren(...nodes) {
    this.textContent = '';
    this.children = [];
    this.append(...nodes);
  }
  setAttribute(k, v) {
    this.attrs[k] = String(v);
  }
  removeAttribute(k) {
    delete this.attrs[k];
  }
  getAttribute(k) {
    return this.attrs[k] ?? null;
  }
  addEventListener(type, fn) {
    (this.listeners[type] ??= []).push(fn);
  }
  click() {
    for (const fn of this.listeners.click ?? []) fn({ target: this });
  }
  get classList() {
    const node = this;
    const list = () => node.className.split(/\s+/).filter(Boolean);
    return {
      add: (c) => (node.className = [...new Set([...list(), c])].join(' ')),
      remove: (c) =>
        (node.className = list()
          .filter((x) => x !== c)
          .join(' ')),
      contains: (c) => list().includes(c),
      toggle(c, on = !list().includes(c)) {
        if (on) this.add(c);
        else this.remove(c);
      },
    };
  }
  get text() {
    return this.textContent + this.children.map((c) => c.text).join('');
  }
  querySelectorAll(sel) {
    const out = [];
    const match = (n) =>
      sel.split(',').some((s) => {
        s = s.trim();
        return s.startsWith('.') ? n.classList?.contains(s.slice(1)) : n.tagName === s;
      });
    const walk = (n) => {
      for (const c of n.children) {
        if (match(c)) out.push(c);
        walk(c);
      }
    };
    walk(this);
    return out;
  }
  focus() {
    globalThis.document.activeElement = this;
  }
  contains(node) {
    return node === this || this.children.some((c) => c.contains(node));
  }
}

const text = (t) => {
  const n = new FakeNode('#text');
  n.textContent = t;
  return n;
};

export function installFakeDom() {
  globalThis.document = {
    createElement: (tag) => new FakeNode(tag),
    createTextNode: text,
  };
}

export const byClass = (root, cls) => root.querySelectorAll(`.${cls}`);
