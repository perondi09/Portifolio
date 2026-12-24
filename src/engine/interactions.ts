import { t } from '../i18n/index.ts';

/**
 * Interagível mais próximo dentro do próprio raio de alcance, ou null.
 * @param x posição do jogador
 */
export function nearestInteractable<T extends { x: number; radius?: number }>(
  x: number,
  list: T[],
  defaultRadius = 26,
): T | null {
  let best: T | null = null;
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

/** Texto do aviso sobre o objeto. */
export function promptText(touch: boolean, verb: string = t('verb.open')) {
  return touch ? verb[0].toUpperCase() + verb.slice(1) : `E: ${verb}`;
}

function parseUrl(url: unknown, protocols: string[]): string | null {
  if (typeof url !== 'string' || !url.trim()) return null;
  try {
    const u = new URL(url.trim());
    return protocols.includes(u.protocol) ? u.href : null;
  } catch {
    return null;
  }
}

/** Contatos: aceita http(s) e mailto; qualquer outra coisa (javascript:, data:, vbscript:) vira null. */
export function safeUrl(url: unknown) {
  return parseUrl(url, ['http:', 'https:', 'mailto:']);
}

/** Links de repositório (html_url, homepage): apenas http(s); mailto e demais esquemas viram null. */
export function safeWebUrl(url: unknown) {
  return parseUrl(url, ['http:', 'https:']);
}

/** Corta texto longo com reticências. */
export function truncate(text: string | null | undefined, max: number) {
  const s = String(text ?? '');
  return s.length <= max ? s : `${s.slice(0, Math.max(0, max - 1))}…`;
}
