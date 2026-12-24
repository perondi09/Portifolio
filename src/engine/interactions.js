import { t } from '../i18n/index.js';

/**
 * Interagível mais próximo dentro do próprio raio de alcance, ou null.
 * @template {{ x: number, radius?: number }} T
 * @param {number} x posição do jogador
 * @param {T[]} list
 * @param {number} [defaultRadius]
 * @returns {T | null}
 */
export function nearestInteractable(x, list, defaultRadius = 26) {
  /** @type {T | null} */
  let best = null;
  let bestDist = Infinity;
  for (const item of list) {
    const d = Math.abs(x - item.x);
    if (d <= (item.radius ?? defaultRadius) && d < bestDist) {
      best = item;
      bestDist = d;
    }
  }
  return best;
}

/**
 * Texto do aviso sobre o objeto.
 * @param {boolean} touch
 * @param {string} [verb]
 */
export function promptText(touch, verb = t('verb.open')) {
  return touch ? verb[0].toUpperCase() + verb.slice(1) : `E: ${verb}`;
}

/** @type {(url: unknown, protocols: string[]) => string | null} */
function parseUrl(url, protocols) {
  if (typeof url !== 'string' || !url.trim()) return null;
  try {
    const u = new URL(url.trim());
    return protocols.includes(u.protocol) ? u.href : null;
  } catch {
    return null;
  }
}

/**
 * Contatos: aceita http(s) e mailto; qualquer outra coisa (javascript:, data:, vbscript:) vira null.
 * @param {unknown} url
 */
export function safeUrl(url) {
  return parseUrl(url, ['http:', 'https:', 'mailto:']);
}

/**
 * Links de repositório (html_url, homepage): apenas http(s); mailto e demais esquemas viram null.
 * @param {unknown} url
 */
export function safeWebUrl(url) {
  return parseUrl(url, ['http:', 'https:']);
}

/**
 * Corta texto longo com reticências.
 * @param {string | null | undefined} text
 * @param {number} max
 */
export function truncate(text, max) {
  const s = String(text ?? '');
  return s.length <= max ? s : `${s.slice(0, Math.max(0, max - 1))}…`;
}
