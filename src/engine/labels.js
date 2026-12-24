/**
 * Métricas dos textos desenhados no mundo (fonte pixel de avanço 1em), em funções puras
 * para poder verificar que nada fica cortado na tela.
 */
export const TEXT_MARGIN = 8; // px nativos mínimos entre o texto e a borda da tela

/** Tamanho mínimo legível dos textos do mundo, em px CSS (nome/título e rótulos/avisos). */
const MIN_BIG_CSS = 12;
const MIN_SMALL_CSS = 10;

/**
 * Tamanhos de fonte (px de tela) para a escala inteira atual. Em telas pequenas a escala dá
 * fontes minúsculas em px CSS; `dpr` garante o mínimo legível. Em desktop os mínimos não agem.
 * @param {number} scale escala inteira do mundo
 * @param {number} [dpr]
 */
export function labelSizes(scale, dpr = 1) {
  // o piso nunca passa de 6 (nome) / 4 (rótulos) px nativos por caractere, para o texto caber na tela
  const bigFloor = Math.min(Math.ceil(MIN_BIG_CSS * dpr), 6 * scale);
  const smallFloor = Math.min(Math.ceil(MIN_SMALL_CSS * dpr), 4 * scale);
  return {
    big: Math.max(8 * Math.max(1, Math.round(scale / 1.5)), bigFloor),
    small: Math.max(8 * Math.max(1, Math.round(scale / 2.5)), smallFloor),
  };
}

/**
 * Largura do texto em px nativos do mundo (Press Start 2P avança 1em por caractere).
 * @param {string} str
 * @param {number} size
 * @param {number} scale
 */
export function textWidthNative(str, size, scale) {
  return (str.length * size) / scale;
}

/**
 * Intervalo [left, right] do texto centrado em worldX, em px nativos da tela.
 * @param {string} str
 * @param {number} worldX
 * @param {number} camX
 * @param {number} size
 * @param {number} scale
 */
export function centeredSpan(str, worldX, camX, size, scale) {
  const w = textWidthNative(str, size, scale);
  const c = worldX - camX;
  return { left: c - w / 2, right: c + w / 2 };
}

/**
 * Quebra `str` em linhas de no máximo `max` caracteres, só em espaços (palavra longa fica inteira).
 * @param {string} str
 * @param {number} max
 */
export function wrapText(str, max) {
  /** @type {string[]} */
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
 * Quantos caracteres de um rótulo cabem no espaço entre dois túmulos vizinhos (`step`, px nativos),
 * para que os rótulos de túmulos adjacentes nunca se sobreponham. Mínimo de 6, máximo de 26.
 * @param {number} step
 * @param {number} size
 * @param {number} scale
 * @param {{ min?: number, max?: number }} [limits]
 */
export function maxLabelChars(step, size, scale, { min = 6, max = 26 } = {}) {
  const perChar = size / scale;
  return Math.max(min, Math.min(max, Math.floor(step / perChar)));
}
