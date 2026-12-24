import { describe, expect, it, vi } from 'vitest';
import { PALETTE } from '../../../src/art/palette.js';
import { captureFor, captures } from '../../../src/art/captures.js';

describe('capturas dos projetos em destaque', () => {
  it('há uma por destaque, achada pelo nome sem diferenciar maiúsculas', () => {
    expect(captureFor('BeShuffle')).toBe(captures.beshuffle);
    expect(captureFor('PORTIFOLIO')).toBe(captures.portifolio);
    expect(captureFor('outro')).toBeNull();
    expect(captureFor('constructor')).toBeNull();
    expect(captureFor(undefined)).toBeNull();
  });

  it.each(Object.entries(captures))('%s: 96x60, opaca e só com cores da paleta', (_, sprite) => {
    expect([sprite.width, sprite.height, sprite.frames.length]).toEqual([96, 60, 1]);
    const [rows] = sprite.frames;
    expect(rows).toHaveLength(60);
    for (const row of rows) {
      expect(row).toHaveLength(96);
      for (const ch of row) expect(PALETTE).toHaveProperty(ch);
    }
  });

  it('é determinística', async () => {
    vi.resetModules();
    const again = await import('../../../src/art/captures.js');
    expect(again.captures).not.toBe(captures);
    for (const key of Object.keys(captures))
      expect(again.captures[key].frames).toEqual(captures[key].frames);
  });
});
