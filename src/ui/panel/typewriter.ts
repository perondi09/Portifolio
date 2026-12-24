/** Ritmo do texto que aparece letra por letra na caixa (funções puras, em ms). */
export const TYPE_DELAY_MS = 350; // a laje termina de subir antes
export const MAX_TYPE_MS = 1800;
const MS_PER_CHAR = 22;

export const typeDuration = (length: number): number => Math.min(MAX_TYPE_MS, length * MS_PER_CHAR);

/** Quantos caracteres já aparecem `elapsed` ms depois de a caixa abrir. */
export function typedChars(elapsed: number, length: number) {
  if (elapsed <= TYPE_DELAY_MS) return 0;
  const progress = (elapsed - TYPE_DELAY_MS) / typeDuration(length);
  return progress >= 1 ? length : Math.floor(length * progress);
}
