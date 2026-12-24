import vm from 'node:vm';

export const SCOPE = 'https://perondi09.github.io/Portifolio/';

type Reply = { body: string; status: number; ok: boolean };
type Asked = { url: string; method: string; mode: string; cache?: string; integrity?: string };
type FakeEvent = {
  waitUntil?: (work: Promise<unknown>) => void;
  request?: Asked;
  respondWith?: (answer: Promise<Reply>) => void;
};
type WorkerOptions = {
  caches?: ReturnType<typeof fakeCaches>;
  fetch: (request: Asked, init?: RequestInit) => Promise<Reply>;
};

/** `caches` em memória, com o mínimo que o service worker usa; `caches` pode ser dividido entre versões. */
export function fakeCaches() {
  const stores = new Map<string, Map<string, Reply>>();
  return {
    stores,
    keys: async () => [...stores.keys()],
    delete: async (name: string) => stores.delete(name),
    async open(name: string) {
      const store = stores.get(name) ?? new Map<string, Reply>();
      stores.set(name, store);
      return {
        store,
        match: async (url: unknown) => store.get(String(url)),
      };
    },
  };
}

/** Executa o código gerado do service worker e devolve formas de disparar seus eventos. */
export function runWorker(source: string, { caches = fakeCaches(), fetch }: WorkerOptions) {
  const listeners: Record<string, (event: FakeEvent) => void> = {};
  const calls = { skipWaiting: 0, unregister: 0 };
  const open = caches.open;
  const withAddAll = {
    ...caches,
    async open(name: string) {
      const cache = await open(name);
      const addAll = async (requests: Asked[]) => {
        const all = await Promise.all(requests.map(async (r) => [r.url, await fetch(r)] as const));
        if (all.some(([, res]) => !res.ok)) throw new TypeError('addAll');
        for (const [url, res] of all) cache.store.set(url, res);
      };
      return { ...cache, addAll };
    },
  };
  const self = {
    location: { origin: new URL(SCOPE).origin },
    registration: { scope: SCOPE, unregister: async () => calls.unregister++ },
    skipWaiting: async () => calls.skipWaiting++,
    addEventListener: (type: string, fn: (event: FakeEvent) => void) => (listeners[type] = fn),
  };
  class Request implements Asked {
    declare url: string;
    declare method: string;
    declare mode: string;
    constructor(url: string, init: Partial<Asked> = {}) {
      Object.assign(this, { url: String(url), method: 'GET', mode: 'cors', ...init });
    }
  }
  vm.runInNewContext(source, {
    self,
    caches: withAddAll,
    fetch,
    Request,
    URL,
    setTimeout,
    clearTimeout,
  });

  const lifecycle = async (type: string) => {
    let done: Promise<unknown> | undefined;
    listeners[type]?.({ waitUntil: (p) => (done = p) });
    await done;
  };
  return {
    calls,
    caches,
    install: () => lifecycle('install'),
    activate: () => lifecycle('activate'),
    /** Resposta do worker, ou `undefined` quando ele deixa o pedido seguir para o navegador. */
    request(url: string, init?: Partial<Asked>) {
      let answer: Promise<Reply> | undefined;
      listeners.fetch?.({ request: new Request(url, init), respondWith: (p) => (answer = p) });
      return answer;
    },
  };
}
