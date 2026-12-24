import { afterEach, describe, expect, it, vi } from 'vitest';
import { fakeCaches, runWorker, SCOPE } from '../../helpers/fakeWorker.js';
import { killWorker, listFiles, offlineWorker } from '../../../scripts/build/offline-plugin.ts';

const bytes = (files) =>
  Object.entries(files).map(([path, text]) => ({ path, bytes: Buffer.from(text) }));
const v1 = offlineWorker(
  bytes({ 'index.html': 'v1', 'assets/a-1.js': 'js1', 'favicon.svg': 'icon' }),
);
const v2 = offlineWorker(
  bytes({ 'index.html': 'v2', 'assets/a-2.js': 'js2', 'favicon.svg': 'icon' }),
);
const reply = (body, status = 200) => ({ body, status, ok: status < 400 });
const online = () => vi.fn(async (r) => reply(`net:${r.url}`));
const nav = { mode: 'navigate' };

async function active(source = v1, options = {}) {
  const net = { impl: options.fetch ?? online() };
  const worker = runWorker(source, {
    caches: options.caches,
    fetch: (...args) => net.impl(...args),
  });
  await worker.install();
  await worker.activate();
  return { worker, net };
}

afterEach(() => vi.useRealTimers());

describe('service worker: instalação e versões', () => {
  it('guarda a página e os arquivos, conferindo o conteúdo de cada um', async () => {
    const fetch = online();
    await active(v1, { fetch });
    const asked = fetch.mock.calls.map(([r]) => r);
    expect(asked.map((r) => r.url).sort()).toEqual([
      SCOPE,
      `${SCOPE}assets/a-1.js`,
      `${SCOPE}favicon.svg`,
    ]);
    expect(asked.every((r) => /^sha256-/.test(r.integrity))).toBe(true);
    // nomes sem hash não podem vir do cache HTTP, que guarda a versão antiga por alguns minutos
    expect(asked.find((r) => r.url === SCOPE).cache).toBe('reload');
  });

  it('a versão depende só do conteúdo', () => {
    const files = { 'index.html': 'v1', 'assets/a-1.js': 'js1', 'favicon.svg': 'icon' };
    expect(offlineWorker(bytes(files).reverse())).toBe(v1);
    expect(v2).not.toBe(v1);
  });

  it('ao ativar, apaga só as versões antigas deste site', async () => {
    const caches = fakeCaches();
    await caches.open('outro-projeto-v1');
    await active(v1, { caches });
    const [old] = (await caches.keys()).filter((k) => k !== 'outro-projeto-v1');
    await active(v2, { caches });
    const keys = await caches.keys();
    expect(keys).toHaveLength(2);
    expect(keys).toContain('outro-projeto-v1');
    expect(keys).not.toContain(old);
  });

  it('não toma o lugar da versão em uso no meio da visita', async () => {
    const { worker } = await active();
    expect(worker.calls.skipWaiting).toBe(0);
  });

  it('um arquivo com erro cancela a instalação', async () => {
    const worker = runWorker(v1, { fetch: async () => reply('', 404) });
    await expect(worker.install()).rejects.toThrow();
  });
});

describe('service worker: página', () => {
  it('com internet, vem sempre da rede', async () => {
    const { worker, net } = await active();
    net.impl = vi.fn(async () => reply('nova'));
    expect((await worker.request(SCOPE, nav)).body).toBe('nova');
    // o GitHub Pages deixa a página 10 min no cache HTTP; aqui ela é sempre conferida com o servidor
    expect(net.impl.mock.calls[0][1]).toEqual({ cache: 'no-cache' });
  });

  it('sem internet, abre a cópia guardada, com ou sem ?lang', async () => {
    const { worker, net } = await active();
    net.impl = async () => Promise.reject(new TypeError('offline'));
    for (const path of ['', '?lang=en', 'index.html']) {
      expect((await worker.request(SCOPE + path, nav)).body).toBe(`net:${SCOPE}`);
    }
  });

  it('rede lenta demais ou servidor com erro: usa a cópia', async () => {
    const { worker, net } = await active();
    net.impl = async () => reply('falha', 503);
    expect((await worker.request(SCOPE, nav)).body).toBe(`net:${SCOPE}`);
    vi.useFakeTimers();
    net.impl = () => new Promise(() => {});
    const answer = worker.request(SCOPE, nav);
    await vi.advanceTimersByTimeAsync(3000);
    expect((await answer).body).toBe(`net:${SCOPE}`);
  });

  it('sem cópia e sem internet, deixa o erro aparecer', async () => {
    const worker = runWorker(v1, { fetch: async () => Promise.reject(new TypeError('offline')) });
    await expect(worker.request(SCOPE, nav)).rejects.toThrow('offline');
  });

  it('outros endereços não recebem a página do jogo', async () => {
    const { worker } = await active();
    expect(worker.request(`${SCOPE}nao-existe`, nav)).toBeUndefined();
  });
});

describe('service worker: arquivos', () => {
  it('os guardados saem do cache; os demais vão à rede e não são guardados', async () => {
    const { worker, net } = await active();
    net.impl = vi.fn(async () => reply('rede'));
    expect((await worker.request(`${SCOPE}assets/a-1.js`)).body).toBe(`net:${SCOPE}assets/a-1.js`);
    expect(net.impl).not.toHaveBeenCalled();
    expect((await worker.request(`${SCOPE}assets/a-2.js`)).body).toBe('rede');
    const [store] = worker.caches.stores.values();
    expect(store.size).toBe(3);
  });

  it('ignora outras origens, outros projetos e envios', async () => {
    const { worker } = await active();
    expect(worker.request('https://api.github.com/users/x/repos')).toBeUndefined();
    expect(worker.request('https://perondi09.github.io/outro/a.js')).toBeUndefined();
    expect(worker.request(SCOPE, { method: 'POST' })).toBeUndefined();
  });
});

describe('service worker: desligado', () => {
  it('apaga as cópias deste site, sai de cena e não responde a nada', async () => {
    const caches = fakeCaches();
    await caches.open('outro-projeto-v1');
    await active(v1, { caches });
    const { worker } = await active(killWorker(), { caches });
    expect(await caches.keys()).toEqual(['outro-projeto-v1']);
    expect(worker.calls).toEqual({ skipWaiting: 1, unregister: 1 });
    expect(worker.request(SCOPE, nav)).toBeUndefined();
  });
});

describe('lista de arquivos guardados', () => {
  it('deixa de fora o que só interessa a robôs e a fonte reserva', () => {
    const all = [
      'index.html',
      'assets/a.js',
      'assets/f.woff2',
      'assets/f.woff',
      'site.webmanifest',
    ];
    const skipped = ['og-image.png', 'robots.txt', 'sitemap.xml', 'sw.js', 'assets/a.js.map'];
    expect(listFiles([...all, ...skipped])).toEqual(all.filter((f) => !f.endsWith('.woff')));
  });
});
