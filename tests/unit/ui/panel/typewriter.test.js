import { describe, expect, it } from 'vitest';
import { MAX_TYPE_MS, TYPE_DELAY_MS, typeDuration, typedChars } from '../../../../src/ui/panel/typewriter.js';

describe('texto letra por letra', () => {
  it('espera a laje subir, avança e termina com o texto inteiro', () => {
    const len = 60;
    expect(typedChars(0, len)).toBe(0);
    expect(typedChars(TYPE_DELAY_MS, len)).toBe(0);
    const mid = typedChars(TYPE_DELAY_MS + typeDuration(len) / 2, len);
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(len);
    expect(typedChars(TYPE_DELAY_MS + typeDuration(len), len)).toBe(len);
    expect(typedChars(1e6, len)).toBe(len);
  });

  it('textos longos nunca passam de 1,8 s', () => {
    expect(MAX_TYPE_MS).toBe(1800);
    expect(typeDuration(5000)).toBe(MAX_TYPE_MS);
    expect(typeDuration(20)).toBeLessThan(MAX_TYPE_MS);
  });
});
