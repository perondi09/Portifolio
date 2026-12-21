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
  return touch ? 'Toque ✋' : 'E — interagir';
}

/** Aceita apenas http(s) e mailto; qualquer outra coisa (javascript:, data:) vira null. */
export function safeUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return null;
  try {
    const u = new URL(url.trim());
    return ['http:', 'https:', 'mailto:'].includes(u.protocol) ? u.href : null;
  } catch {
    return null;
  }
}

/** Corta texto longo com reticências. */
export function truncate(text, max) {
  const s = String(text ?? '');
  return s.length <= max ? s : `${s.slice(0, Math.max(0, max - 1))}…`;
}
