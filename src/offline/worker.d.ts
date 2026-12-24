/** Tipos do service worker: as constantes que `scripts/build/offline-plugin.js` escreve no topo do arquivo publicado. */
declare const CACHE_PREFIX: string;
declare const VERSION: string;
declare const FILES: { path: string; integrity: string }[];

/** `self` é sempre um service worker aqui; a biblioteca do TypeScript só o conhece como worker genérico. */
interface WorkerGlobalScope {
  readonly registration: ServiceWorkerRegistration;
  skipWaiting(): Promise<void>;
}
interface WorkerGlobalScopeEventMap {
  install: ExtendableEvent;
  activate: ExtendableEvent;
  fetch: FetchEvent;
}
