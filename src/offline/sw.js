/* global CACHE_PREFIX, VERSION, FILES */
/*
 * Service worker: depois da primeira visita, o site abre sem internet.
 * As constantes acima são escritas no build por scripts/build/offline-plugin.js.
 *
 * A página vem sempre da rede quando há internet; por isso ninguém fica preso a uma versão antiga.
 * Uma versão nova espera as abas do site fecharem para assumir: nada muda no meio do jogo.
 */
const CACHE = CACHE_PREFIX + VERSION;
const PAGE_TIMEOUT_MS = 3000;
const SCOPE = self.registration.scope;

async function install() {
  const cache = await caches.open(CACHE);
  await cache.addAll(
    FILES.map(
      ({ path, integrity }) =>
        new Request(new URL(path, SCOPE).href, {
          integrity,
          cache: path.startsWith('assets/') ? 'default' : 'reload',
        }),
    ),
  );
}

async function removeOldVersions() {
  const names = await caches.keys();
  const old = names.filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE);
  await Promise.all(old.map((name) => caches.delete(name)));
}

/** @param {string} url */
async function saved(url) {
  const cache = await caches.open(CACHE);
  return cache.match(url, { ignoreVary: true });
}

/**
 * Rede primeiro; a cópia só entra se a rede falhar, demorar demais ou o servidor estiver com erro.
 * @param {Request} request
 */
async function respondPage(request) {
  // confere com o servidor em vez de aceitar a página do cache HTTP, que pode ter alguns minutos
  const network = fetch(request, { cache: 'no-cache' });
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('timeout')), PAGE_TIMEOUT_MS);
  });
  try {
    const response = await Promise.race([network, timeout]);
    if (response.status < 500) return response;
  } catch {
    // sem resposta a tempo: tenta a cópia guardada
  } finally {
    clearTimeout(timer);
  }
  return (await saved(SCOPE)) ?? network;
}

/** @param {Request} request */
async function respondFile(request) {
  return (await saved(request.url)) ?? fetch(request);
}

self.addEventListener('install', (event) => event.waitUntil(install()));
self.addEventListener('activate', (event) => event.waitUntil(removeOldVersions()));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(SCOPE)) return;

  if (request.mode !== 'navigate') {
    event.respondWith(respondFile(request));
    return;
  }
  const { origin, pathname } = new URL(request.url);
  const page = origin + pathname;
  if (page === SCOPE || page === `${SCOPE}index.html`) event.respondWith(respondPage(request));
});
