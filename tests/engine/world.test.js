import { describe, it, expect } from 'vitest';
import {
  catacombTiles,
  layoutWorld,
  visibleTiles,
  zoneAt,
  GATE_PAD,
  TILE_W,
} from '../../src/engine/world.js';
import { computeViewport } from '../../src/engine/viewport.js';

describe('layoutWorld', () => {
  it('sem repositórios mantém uma tela de catacumbas', () => {
    const l = layoutWorld(0);
    expect(l.zones.map((z) => z.id)).toEqual(['ruinas', 'catacumbas', 'torre']);
    expect(l.zones[1].tiles).toBe(1);
    expect(l.gateX).toEqual([]);
    expect(l.width).toBe(4 * TILE_W);
  });

  it('zonas são contíguas e somam a largura do mundo', () => {
    for (const n of [0, 1, 3, 10, 40]) {
      const l = layoutWorld(n);
      let x = 0;
      for (const z of l.zones) {
        expect(z.x).toBe(x);
        x += z.width;
      }
      expect(l.width).toBe(x);
      expect(l.tiles).toHaveLength(l.zones.reduce((s, z) => s + z.tiles, 0));
    }
  });

  it('cresce com o número de repositórios e cada portão cabe na zona', () => {
    expect(catacombTiles(3)).toBe(1);
    expect(catacombTiles(10)).toBeGreaterThan(catacombTiles(3));
    for (const n of [1, 3, 5, 12, 33]) {
      const l = layoutWorld(n);
      const cat = l.zones[1];
      expect(l.gateX).toHaveLength(n);
      l.gateX.forEach((gx, i) => {
        expect(gx).toBeGreaterThanOrEqual(cat.x + GATE_PAD / 2);
        expect(gx).toBeLessThanOrEqual(cat.x + cat.width - GATE_PAD / 2);
        if (i > 0) expect(gx - l.gateX[i - 1]).toBeGreaterThanOrEqual(60);
      });
    }
  });

  it('tiles alternam espelhamento dentro da zona', () => {
    const l = layoutWorld(10);
    const cat = l.tiles.filter((t) => t.zone === 'catacumbas');
    cat.forEach((t, i) => expect(t.mirror).toBe(i % 2 === 1));
  });

  it('zoneAt e visibleTiles', () => {
    const l = layoutWorld(3);
    expect(zoneAt(l, 0).id).toBe('ruinas');
    expect(zoneAt(l, l.zones[1].x).id).toBe('catacumbas');
    expect(zoneAt(l, l.width - 1).id).toBe('torre');
    expect(visibleTiles(l, 0, 320)).toHaveLength(1);
    expect(visibleTiles(l, 300, 100)).toHaveLength(2);
  });
});

describe('computeViewport', () => {
  it('usa escala inteira pela altura', () => {
    const v = computeViewport(1920, 1080, 1);
    expect(v.scale).toBe(6);
    expect(v.viewW).toBe(320);
    expect(v.offsetY).toBe(0);
  });

  it('faz letterbox vertical quando sobra altura', () => {
    const v = computeViewport(1920, 1000, 1);
    expect(v.scale).toBe(5);
    expect(v.offsetY).toBe(50);
  });

  it('considera devicePixelRatio', () => {
    const v = computeViewport(960, 540, 2);
    expect(v.pxW).toBe(1920);
    expect(v.scale).toBe(6);
  });

  it('em telas estreitas reduz a escala para manter largura mínima', () => {
    const v = computeViewport(390, 844, 3);
    expect(v.scale).toBe(4);
    expect(v.viewW).toBeGreaterThanOrEqual(256);
  });

  it('nunca retorna escala menor que 1', () => {
    expect(computeViewport(100, 100, 1).scale).toBe(1);
  });
});

describe('variantes de tile', () => {
  it('nas ruínas o tile espelhado é a variante b; nas demais zonas tudo é a', () => {
    const l = layoutWorld(5);
    const ruinas = l.tiles.filter((t) => t.zone === 'ruinas');
    expect(ruinas.map((t) => [t.mirror, t.variant])).toEqual([
      [false, 'a'],
      [true, 'b'],
    ]);
    expect(l.tiles.filter((t) => t.zone !== 'ruinas').every((t) => t.variant === 'a')).toBe(true);
  });
});
