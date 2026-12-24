/**
 * DOM mínimo (elementos, classes, atributos, eventos de clique) para testar a renderização
 * sem jsdom. Instale com `installFakeDom()` antes de importar/usar `el()`.
 */
export class FakeNode {
  tagName: string;
  children: FakeNode[];
  attrs: Record<string, string>;
  dataset: Record<string, string>;
  listeners: Record<string, ((event: { target: FakeNode }) => void)[]>;
  className: string;
  textContent: string;
  tabIndex: number;

  constructor(tag: string) {
    this.tagName = tag;
    this.children = [];
    this.attrs = {};
    this.dataset = {};
    this.listeners = {};
    this.className = '';
    this.textContent = '';
    this.tabIndex = 0;
  }
  append(...nodes: (string | FakeNode)[]) {
    for (const n of nodes) this.children.push(typeof n === 'string' ? text(n) : n);
  }
  replaceChildren(...nodes: (string | FakeNode)[]) {
    this.textContent = '';
    this.children = [];
    this.append(...nodes);
  }
  setAttribute(k: string, v: unknown) {
    this.attrs[k] = String(v);
  }
  removeAttribute(k: string) {
    delete this.attrs[k];
  }
  getAttribute(k: string) {
    return this.attrs[k] ?? null;
  }
  addEventListener(type: string, fn: (event: { target: FakeNode }) => void) {
    (this.listeners[type] ??= []).push(fn);
  }
  click() {
    for (const fn of this.listeners.click ?? []) fn({ target: this });
  }
  get classList() {
    const list = () => this.className.split(/\s+/).filter(Boolean);
    return {
      add: (c: string) => (this.className = [...new Set([...list(), c])].join(' ')),
      remove: (c: string) =>
        (this.className = list()
          .filter((x) => x !== c)
          .join(' ')),
      contains: (c: string) => list().includes(c),
      toggle(c: string, on = !list().includes(c)) {
        if (on) this.add(c);
        else this.remove(c);
      },
    };
  }
  get text(): string {
    return this.textContent + this.children.map((c) => c.text).join('');
  }
  querySelectorAll(sel: string) {
    const out: FakeNode[] = [];
    const match = (n: FakeNode) =>
      sel.split(',').some((s) => {
        s = s.trim();
        return s.startsWith('.') ? n.classList?.contains(s.slice(1)) : n.tagName === s;
      });
    const walk = (n: FakeNode) => {
      for (const c of n.children) {
        if (match(c)) out.push(c);
        walk(c);
      }
    };
    walk(this);
    return out;
  }
  focus() {
    (globalThis.document as unknown as { activeElement: FakeNode }).activeElement = this;
  }
  contains(node: FakeNode): boolean {
    return node === this || this.children.some((c) => c.contains(node));
  }
}

const text = (t: string) => {
  const n = new FakeNode('#text');
  n.textContent = t;
  return n;
};

export function installFakeDom() {
  globalThis.document = {
    createElement: (tag: string) => new FakeNode(tag),
    createTextNode: text,
  } as unknown as Document;
}

export const byClass = (root: FakeNode, cls: string) => root.querySelectorAll(`.${cls}`);
