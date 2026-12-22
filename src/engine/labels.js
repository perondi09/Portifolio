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

/** Quebra `str` em linhas de no máximo `max` caracteres, só em espaços (palavra longa fica inteira). */
export function wrapText(str, max) {
  const lines = [];
  let line = '';
  for (const word of String(str).split(/\s+/).filter(Boolean)) {
    if (line && line.length + 1 + word.length > max) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * Quantos caracteres de um rótulo cabem no espaço entre dois portões vizinhos (`step`, px nativos),
 * para que os rótulos de portões adjacentes nunca se sobreponham. Mínimo de 6, máximo de 26.
 */
export function maxLabelChars(step, size, scale, { min = 6, max = 26 } = {}) {
  const perChar = size / scale;
  return Math.max(min, Math.min(max, Math.floor(step / perChar)));
}
