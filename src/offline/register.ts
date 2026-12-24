import { OFFLINE_ENABLED } from './config.ts';

/**
 * Registra o service worker depois que a página carrega, para não disputar a rede com o jogo.
 * @param options `base`: caminho do site, com barra no fim
 */
export function registerOffline(
  win: Window,
  { base, enabled = OFFLINE_ENABLED }: { base: string; enabled?: boolean },
) {
  const workers = win.navigator.serviceWorker;
  if (!enabled || !workers) return;

  // sem o worker o site funciona igual, só não abre sem internet
  const register = () => workers.register(`${base}sw.js`, { scope: base }).catch(() => {});
  if (win.document.readyState === 'complete') register();
  else win.addEventListener('load', register, { once: true });
}
