/**
 * Interagível mais próximo dentro do próprio raio de alcance, ou null.
 * @param {number} x posição do jogador
 * @param {{x:number, radius?:number}[]} list
 */
export function nearestInteractable(x, list, defaultRadius = 26) {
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

/** Texto do aviso sobre o objeto. */
export function promptText(touch) {
  return touch ? 'Toque ✋' : 'E: abrir';
}

function parseUrl(url, protocols) {
  if (typeof url !== 'string' || !url.trim()) return null;
  try {
    const u = new URL(url.trim());
    return protocols.includes(u.protocol) ? u.href : null;
  } catch {
    return null;
  }
}

/** Contatos: aceita http(s) e mailto; qualquer outra coisa (javascript:, data:, vbscript:) vira null. */
export function safeUrl(url) {
  return parseUrl(url, ['http:', 'https:', 'mailto:']);
}

/** Links de repositório (html_url, homepage): apenas http(s); mailto e demais esquemas viram null. */
export function safeWebUrl(url) {
  return parseUrl(url, ['http:', 'https:']);
}

/** Corta texto longo com reticências. */
export function truncate(text, max) {
  const s = String(text ?? '');
  return s.length <= max ? s : `${s.slice(0, Math.max(0, max - 1))}…`;
}
