import vm from 'node:vm';

export const SCOPE = 'https://perondi09.github.io/Portifolio/';

/** `caches` em memória, com o mínimo que o service worker usa; `caches` pode ser dividido entre versões. */
export function fakeCaches() {
  const stores = new Map();
  return {
    stores,
    keys: async () => [...stores.keys()],
    delete: async (name) => stores.delete(name),
    async open(name) {
      if (!stores.has(name)) stores.set(name, new Map());
      const store = stores.get(name);
      return {
        store,
        match: async (url) => store.get(String(url)),
      };
    },
  };
}

/** Executa o código gerado do service worker e devolve formas de disparar seus eventos. */
export function runWorker(source, { caches = fakeCaches(), fetch }) {
  const listeners = {};
  const calls = { skipWaiting: 0, unregister: 0 };
  const open = caches.open;
  const withAddAll = {
    ...caches,
    async open(name) {
      const cache = await open(name);
      cache.addAll = async (requests) => {
        const all = await Promise.all(requests.map(async (r) => [r.url, await fetch(r)]));
        if (all.some(([, res]) => !res.ok)) throw new TypeError('addAll');
        for (const [url, res] of all) cache.store.set(url, res);
      };
      return cache;
    },
  };
  const self = {
    location: { origin: new URL(SCOPE).origin },
    registration: { scope: SCOPE, unregister: async () => calls.unregister++ },
    skipWaiting: async () => calls.skipWaiting++,
    addEventListener: (type, fn) => (listeners[type] = fn),
  };
  class Request {
    constructor(url, init = {}) {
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

  const lifecycle = async (type) => {
    let done;
    listeners[type]?.({ waitUntil: (p) => (done = p) });
    await done;
  };
  return {
    calls,
    caches,
    install: () => lifecycle('install'),
    activate: () => lifecycle('activate'),
    /** Resposta do worker, ou `undefined` quando ele deixa o pedido seguir para o navegador. */
    request(url, init) {
      let answer;
      listeners.fetch?.({ request: new Request(url, init), respondWith: (p) => (answer = p) });
      return answer;
    },
  };
}
