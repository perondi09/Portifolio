/** Ritmo do texto que aparece letra por letra na caixa (funções puras, em ms). */
export const TYPE_DELAY_MS = 350; // a laje termina de subir antes
export const MAX_TYPE_MS = 1800;
const MS_PER_CHAR = 22;

/** @type {(length: number) => number} */
export const typeDuration = (length) => Math.min(MAX_TYPE_MS, length * MS_PER_CHAR);

/**
 * Quantos caracteres já aparecem `elapsed` ms depois de a caixa abrir.
 * @param {number} elapsed
 * @param {number} length
 */
export function typedChars(elapsed, length) {
  if (elapsed <= TYPE_DELAY_MS) return 0;
  const progress = (elapsed - TYPE_DELAY_MS) / typeDuration(length);
  return progress >= 1 ? length : Math.floor(length * progress);
}
