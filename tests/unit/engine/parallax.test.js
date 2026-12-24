import { describe, it, expect } from 'vitest';
import {
  PARALLAX,
  NO_PARALLAX,
  layerOrigin,
  parallaxFactors,
  stripTiles,
} from '../../../src/engine/parallax.js';

const TILE = 320;

describe('layerOrigin', () => {
  it('fator 1 acompanha a câmera (coordenada de mundo)', () => {
    for (const camX of [0, 37, 500, 1900]) {
      expect(layerOrigin(camX, 384, 640, 160, 1)).toBe(640 - camX);
    }
  });

  it('fator menor desliza menos que a câmera', () => {
    const a = layerOrigin(100, 384, 0, 160, 0.3);
    const b = layerOrigin(200, 384, 0, 160, 0.3);
    expect(a - b).toBeCloseTo(100 * 0.3); // câmera andou 100, camada 30
    const m = layerOrigin(100, 384, 0, 160, 0.6) - layerOrigin(200, 384, 0, 160, 0.6);
    expect(m).toBeCloseTo(60);
  });

  it('fica alinhada ao mundo quando o centro da câmera está na âncora', () => {
    const viewW = 400;
    const zoneX = 640;
    const anchor = 194;
    const camX = zoneX + anchor - viewW / 2;
    for (const f of [0.3, 0.6, 1]) expect(layerOrigin(camX, viewW, zoneX, anchor, f)).toBeCloseTo(zoneX - camX);
  });

  it('fator 0 fixa a camada na tela', () => {
    expect(layerOrigin(0, 400, 0, 100, 0)).toBeCloseTo(layerOrigin(900, 400, 0, 100, 0));
  });
});

describe('parallaxFactors', () => {
  it('far < mid < near/front = 1', () => {
    expect(PARALLAX.far).toBeCloseTo(0.3);
    expect(PARALLAX.mid).toBeCloseTo(0.6);
    expect(PARALLAX.near).toBe(1);
    expect(PARALLAX.front).toBe(1);
  });

  it('movimento reduzido desliga o parallax (fator 1 em tudo)', () => {
    expect(parallaxFactors(true)).toBe(NO_PARALLAX);
    expect(Object.values(parallaxFactors(true)).every((f) => f === 1)).toBe(true);
    expect(parallaxFactors(false)).toBe(PARALLAX);
  });
});

describe('stripTiles (tiling e wrap)', () => {
  it('cobre o recorte inteiro, contíguo e sem sobreposição, para qualquer origem', () => {
    for (const origin of [-1234.4, -640, -321, -1, 0, 1, 319.6, 5000, 7777.5]) {
      for (const [l, r] of [[0, 256], [0, 427], [100, 600], [0, 1920]]) {
        const tiles = stripTiles(origin, TILE, l, r);
        expect(tiles.length).toBeGreaterThan(0);
        expect(tiles[0].x).toBeLessThanOrEqual(l);
        expect(tiles.at(-1).x + TILE).toBeGreaterThanOrEqual(r);
        for (let i = 1; i < tiles.length; i++) {
          expect(tiles[i].x - tiles[i - 1].x).toBe(TILE);
          expect(tiles[i].k - tiles[i - 1].k).toBe(1);
        }
      }
    }
  });

  it('mirror alterna por paridade de k, inclusive para k negativo', () => {
    const tiles = stripTiles(-700, TILE, 0, 1000);
    expect(tiles.map((t) => t.k)).toEqual([2, 3, 4, 5]);
    expect(tiles.map((t) => t.mirror)).toEqual([false, true, false, true]);
    const neg = stripTiles(900, TILE, 0, 500);
    expect(neg[0].k).toBeLessThan(0);
    for (const t of neg) expect(t.mirror).toBe(Math.abs(t.k) % 2 === 1);
  });

  it('tile 0 na origem e tile 1 espelhado logo depois (igual ao layout do mundo)', () => {
    const [t0, t1] = stripTiles(0, TILE, 0, 640);
    expect([t0.k, t0.x, t0.mirror]).toEqual([0, 0, false]);
    expect([t1.k, t1.x, t1.mirror]).toEqual([1, 320, true]);
  });

  it('percorrer a câmera por todo o mundo nunca deixa vão (far e mid)', () => {
    const viewW = 427;
    for (const f of [0.3, 0.6]) {
      for (let camX = 0; camX <= 3200 - viewW; camX += 13) {
        for (const zone of [{ x: 0, w: 640 }, { x: 640, w: 960 }, { x: 1600, w: 320 }]) {
          const l = Math.max(0, zone.x - camX);
          const r = Math.min(viewW, zone.x + zone.w - camX);
          if (r <= l) continue;
          const tiles = stripTiles(layerOrigin(camX, viewW, zone.x, 160, f), TILE, l, r);
          expect(tiles[0].x).toBeLessThanOrEqual(l);
          expect(tiles.at(-1).x + TILE).toBeGreaterThanOrEqual(r);
        }
      }
    }
  });

  it('recorte vazio não gera tiles', () => {
    expect(stripTiles(0, TILE, 50, 50)).toEqual([]);
  });
});
