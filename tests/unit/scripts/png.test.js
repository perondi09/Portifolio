import { describe, it, expect } from 'vitest';
import { inflateSync } from 'node:zlib';
import { encodePNG, crc32, upscale } from '../../../scripts/art/png.js';

describe('encoder PNG', () => {
  const w = 3;
  const h = 2;
  const rgba = new Uint8Array(w * h * 4).map((_, i) => (i * 7) % 256);
  const png = encodePNG(w, h, rgba);

  it('tem assinatura e IHDR corretos', () => {
    expect([...png.subarray(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    expect(png.subarray(12, 16).toString('ascii')).toBe('IHDR');
    expect(png.readUInt32BE(16)).toBe(w);
    expect(png.readUInt32BE(20)).toBe(h);
    expect(png[24]).toBe(8);
    expect(png[25]).toBe(6);
  });

  it('IDAT descomprime para (w*4+1)*h bytes e CRCs conferem', () => {
    let off = 8;
    const idat = [];
    while (off < png.length) {
      const len = png.readUInt32BE(off);
      const type = png.subarray(off + 4, off + 8).toString('ascii');
      const body = png.subarray(off + 8, off + 8 + len);
      expect(png.readUInt32BE(off + 8 + len)).toBe(crc32(png.subarray(off + 4, off + 8 + len)));
      if (type === 'IDAT') idat.push(body);
      off += 12 + len;
    }
    const raw = inflateSync(Buffer.concat(idat));
    expect(raw.length).toBe((w * 4 + 1) * h);
    expect(raw[0]).toBe(0);
    expect([...raw.subarray(1, 5)]).toEqual([...rgba.subarray(0, 4)]);
  });

  it('crc32 conhecido e upscale vizinho mais próximo', () => {
    expect(crc32(Buffer.from('123456789'))).toBe(0xcbf43926);
    const u = upscale(1, 1, new Uint8Array([1, 2, 3, 4]), 2);
    expect(u.width).toBe(2);
    expect(u.rgba).toHaveLength(16);
  });
});
