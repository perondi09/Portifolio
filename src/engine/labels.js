/**
 * Métricas dos textos desenhados no mundo (fonte pixel de avanço 1em), em funções puras
 * para poder verificar que nada fica cortado na tela.
 */
export const TEXT_MARGIN = 8; // px nativos mínimos entre o texto e a borda da tela

/** Tamanhos de fonte (px de tela) para a escala inteira atual. */
export function labelSizes(scale) {
  return {
    big: 8 * Math.max(1, Math.round(scale / 1.5)),
    small: 8 * Math.max(1, Math.round(scale / 2.5)),
  };
}

/** Largura do texto em px nativos do mundo (Press Start 2P avança 1em por caractere). */
export function textWidthNative(str, size, scale) {
  return (str.length * size) / scale;
}

/** Intervalo [left, right] do texto centrado em worldX, em px nativos da tela. */
export function centeredSpan(str, worldX, camX, size, scale) {
  const w = textWidthNative(str, size, scale);
  const c = worldX - camX;
  return { left: c - w / 2, right: c + w / 2 };
}
