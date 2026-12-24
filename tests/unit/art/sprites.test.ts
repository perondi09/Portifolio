import { describe, it, expect } from 'vitest';
import { PALETTE } from '../../../src/art/palette.ts';
import * as sprites from '../../../src/art/sprites/index.ts';
import { relicList, relics } from '../../../src/art/sprites/relics.ts';
import { mulberry32, renderSprite } from '../../../src/art/render.ts';
import {
  createRuinasScene, createCatacumbasScene, createTorreScene, SCENE_W, SCENE_H,
} from '../../../src/art/scenes/index.ts';
import { lightningAt, cliffProfile, buildCliff } from '../../../src/art/scenes/torre.ts';

const allSprites = [...Object.values(sprites).filter((v) => v && Array.isArray(v.frames)), ...relicList];

/** Contexto 2D falso que registra cada fillRect (com translação) para comparar execuções. */
function recorder() {
  const log = [];
  const stack = [];
  let tx = 0;
  let ty = 0;
  const ctx = {
    fillStyle: '',
    globalAlpha: 1,
    imageSmoothingEnabled: false,
    save() { stack.push([tx, ty]); },
    restore() { [tx, ty] = stack.pop(); },
    translate(x, y) { tx += x; ty += y; },
    scale() {},
    clearRect() {},
    drawImage() { throw new Error('drawImage inesperado sem canvas'); },
    fillRect(x, y, w, h) { log.push(`${ctx.fillStyle}|${ctx.globalAlpha}|${x + tx},${y + ty},${w},${h}`); },
  };
  return { ctx, log };
}

function hash(list) {
  let h = 2166136261;
  for (const s of list) {
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  }
  return h;
}

describe('paleta', () => {
  it('tem cores hex válidas e chaves de um caractere', () => {
    for (const [k, v] of Object.entries(PALETTE)) {
      expect(k).toHaveLength(1);
      expect(k).not.toBe('.');
      expect(v).toMatch(/^#[0-9a-f]{6}$/);
    }
  });
});

describe('sprites', () => {
  it('há sprites suficientes', () => {
    expect(allSprites.length).toBeGreaterThanOrEqual(12);
    expect(relicList).toHaveLength(6);
  });

  for (const sprite of allSprites) {
    describe(sprite.name, () => {
      it('todos os frames têm largura/altura consistentes', () => {
        expect(sprite.frames.length).toBeGreaterThan(0);
        for (const frame of sprite.frames) {
          expect(frame).toHaveLength(sprite.height);
          for (const row of frame) expect(row).toHaveLength(sprite.width);
        }
      });

      it('usa apenas caracteres da paleta (ou "." transparente)', () => {
        for (const frame of sprite.frames) {
          for (const row of frame) {
            for (const ch of row) expect(ch === '.' || ch in PALETTE).toBe(true);
          }
        }
      });

      it('animações referenciam frames existentes', () => {
        for (const anim of Object.values(sprite.animations)) {
          expect(anim.fps).toBeGreaterThan(0);
          for (const f of anim.frames) expect(f).toBeLessThan(sprite.frames.length);
        }
      });
    });
  }

  it('cavaleiro: 32x40 com idle(6) walk(6) interact(2)', () => {
    const k = sprites.knight;
    expect([k.width, k.height]).toEqual([32, 40]);
    expect(k.animations.idle.frames).toHaveLength(6);
    expect(k.animations.walk.frames).toHaveLength(6);
    expect(k.animations.interact.frames).toHaveLength(2);
    expect(k.animations.rest.frames.length).toBeGreaterThan(1);
  });

  it('cavaleiro: o corpo sobe e desce 1px no ciclo de caminhada', () => {
    const rowOfVisor = (i) => sprites.knight.frames[i].findIndex((r) => r.includes('o'));
    const rows = sprites.knight.animations.walk.frames.map(rowOfVisor);
    expect(Math.min(...rows)).toBeGreaterThan(0);
    expect(Math.max(...rows) - Math.min(...rows)).toBe(1);
  });

  it('cavaleiro: o penacho cai para trás (massa de penacho à esquerda do elmo)', () => {
    const f = sprites.knight.frames[0];
    const cols = [];
    f.slice(0, 12).forEach((row) => [...row].forEach((ch, x) => { if (ch === 't' || ch === 'r') cols.push(x); }));
    expect(Math.min(...cols)).toBeLessThan(11);
    expect(Math.max(...cols)).toBeLessThan(18);
  });

  it('tocha de parede tem placa de ferro na base e copo no alto', () => {
    expect([sprites.torch.width, sprites.torch.height]).toEqual([16, 34]);
    const f = sprites.torch.frames[0];
    const plateRow = f[28];
    expect(plateRow.slice(3, 13).replace(/[.k]/g, '').length).toBeGreaterThanOrEqual(6);
    expect(f.slice(0, 14).some((r) => r.includes('r'))).toBe(true); // trapo embebido
  });

  it('renderSprite espelha horizontalmente', () => {
    const s = { name: 't', width: 3, height: 1, frames: [['k..']], animations: {} };
    const a = recorder();
    renderSprite(a.ctx, s, 0, 0, 0, 2, false);
    const b = recorder();
    renderSprite(b.ctx, s, 0, 0, 0, 2, true);
    expect(a.log).toEqual([`${PALETTE.k}|1|0,0,2,2`]);
    expect(b.log).toEqual([`${PALETTE.k}|1|4,0,2,2`]);
  });
});

describe('relíquias 32x32', () => {
  it('todas têm 32x32, 2 frames e cabem no pedestal', () => {
    for (const r of relicList) {
      expect([r.width, r.height]).toEqual([32, 32]);
      expect(r.frames).toHaveLength(2);
    }
    expect(sprites.pedestalSprite.width).toBeGreaterThanOrEqual(32);
  });

  it('o frame de brilho difere do normal', () => {
    for (const r of relicList) expect(r.frames[1]).not.toEqual(r.frames[0]);
  });

  it('aws: letras claras (osso) acima do sorriso laranja, ambos legíveis', () => {
    const f = relics.aws.frames[0];
    const rowsWith = (ch) => f.map((r, y) => (r.includes(ch) ? y : -1)).filter((y) => y >= 0);
    const text = rowsWith('x');
    const smile = rowsWith('o');
    expect(Math.max(...text)).toBeLessThan(Math.min(...smile));
    expect(Math.max(...text) - Math.min(...text) + 1).toBe(5); // 5px de altura
  });

  it('c#: o # é inclinado (topo deslocado para a direita) e tem barras horizontais', () => {
    const f = relics.csharp.frames[0];
    const leftmost = (y) => [...f[y]].findIndex((ch, x) => ch === 'x' && x >= 16);
    expect(leftmost(11)).toBeGreaterThan(leftmost(21));
    const bar = f[14].slice(16);
    expect(bar.split('x').length - 1).toBeGreaterThanOrEqual(9); // barra larga
  });
});

describe('relâmpagos', () => {
  it('são determinísticos, ocasionais e visíveis na cena', () => {
    const times = [];
    for (let t = 0; t < 120; t += 0.05) if (lightningAt(t)?.age < 0.06) times.push(t);
    expect(times.length).toBeGreaterThan(2);
    expect(lightningAt(times[0])).toEqual(lightningAt(times[0]));
    expect(lightningAt(0.01)).toBeNull();
    const strike = recorder();
    createTorreScene(3303).paint(strike.ctx, SCENE_W, SCENE_H, times[0] + 0.02);
    const calm = recorder();
    createTorreScene(3303).paint(calm.ctx, SCENE_W, SCENE_H, 0.01);
    expect(strike.log.some((e) => e.startsWith(PALETTE.x))).toBe(true);
    expect(hash(strike.log)).not.toBe(hash(calm.log));
  });
});

describe('encosta da torre', () => {
  const X0 = 160;
  const longestRun = (arr) => {
    let best = 1;
    let run = 1;
    for (let i = 1; i < arr.length; i++) {
      run = arr[i] === arr[i - 1] ? run + 1 : 1;
      best = Math.max(best, run);
    }
    return best;
  };

  it('silhueta orgânica: sem degraus nem trechos retos longos', () => {
    const top = cliffProfile(3303).slice(X0);
    expect(top.length).toBeGreaterThan(150);
    expect(longestRun(top)).toBeLessThanOrEqual(12);
    expect(new Set(top).size).toBeGreaterThan(20);
    // sem saltos verticais de degrau
    for (let i = 1; i < top.length; i++) expect(Math.abs(top[i] - top[i - 1])).toBeLessThanOrEqual(4);
  });

  it('é determinística por seed e a estrada sobe até a porta', () => {
    const a = buildCliff(3303, mulberry32(3304));
    const b = buildCliff(3303, mulberry32(3304));
    expect(a.grid.rows()).toEqual(b.grid.rows());
    expect(cliffProfile(3303)).not.toEqual(cliffProfile(3999));
    const roadCols = (y) => { const xs = []; for (let x = 0; x < SCENE_W; x++) if (a.road.get(x, y) === '#') xs.push(x); return xs; };
    expect(roadCols(150).length).toBeGreaterThan(6); // base da trilha
    expect(roadCols(118).length).toBeGreaterThan(5); // diante da porta
    const door = roadCols(118);
    expect(door[0]).toBeLessThan(252);
    expect(door[door.length - 1]).toBeGreaterThan(246);
  });

  it('a estrada e a rocha não têm arestas horizontais longas', () => {
    const { grid, road } = buildCliff(3303, mulberry32(3304));
    let longest = 0;
    for (let y = 100; y < SCENE_H; y++) {
      let run = 0;
      for (let x = X0; x < SCENE_W; x++) {
        const c = grid.get(x, y);
        run = road.get(x, y) === '#' && (c === 'k' || c === 'd') ? run + 1 : 0;
        longest = Math.max(longest, run);
      }
    }
    expect(longest).toBeLessThanOrEqual(12); // juntas irregulares, sem grade
  });
});

describe('mulberry32', () => {
  it('é determinístico por seed', () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    const seqA = Array.from({ length: 5 }, a);
    const seqB = Array.from({ length: 5 }, b);
    expect(seqA).toEqual(seqB);
    expect(seqA.every((n) => n >= 0 && n < 1)).toBe(true);
    expect(Array.from({ length: 5 }, mulberry32(43))).not.toEqual(seqA);
  });
});

describe('cenas', () => {
  const factories = { ruinas: createRuinasScene, catacumbas: createCatacumbasScene, torre: createTorreScene };

  for (const [id, make] of Object.entries(factories)) {
    describe(id, () => {
      it('expõe a API e resolução nativa 320x180', () => {
        const s = make();
        expect([s.width, s.height]).toEqual([SCENE_W, SCENE_H]);
        expect(typeof s.paint).toBe('function');
        expect(typeof s.paintBackground).toBe('function');
        expect(typeof s.paintForeground).toBe('function');
      });

      it('é determinística para a mesma seed', () => {
        const a = recorder();
        make(123).paint(a.ctx, SCENE_W, SCENE_H, 1.5);
        const b = recorder();
        make(123).paint(b.ctx, SCENE_W, SCENE_H, 1.5);
        expect(a.log.length).toBeGreaterThan(1000);
        expect(hash(a.log)).toBe(hash(b.log));
      });

      it('muda com outra seed', () => {
        const a = recorder();
        make(123).paint(a.ctx, SCENE_W, SCENE_H, 0);
        const b = recorder();
        make(124).paint(b.ctx, SCENE_W, SCENE_H, 0);
        expect(hash(a.log)).not.toBe(hash(b.log));
      });

      it('anima com o tempo', () => {
        const a = recorder();
        make(5).paint(a.ctx, SCENE_W, SCENE_H, 0);
        const b = recorder();
        make(5).paint(b.ctx, SCENE_W, SCENE_H, 0.7);
        expect(hash(a.log)).not.toBe(hash(b.log));
      });

      it('só pinta com cores da paleta e dentro de limites razoáveis', () => {
        const { ctx, log } = recorder();
        make(9).paint(ctx, SCENE_W, SCENE_H, 3.3);
        const colors = new Set(Object.values(PALETTE));
        for (const entry of log) {
          const [color, , rect] = entry.split('|');
          expect(colors.has(color)).toBe(true);
          const [x, y, w, h] = rect.split(',').map(Number);
          expect(Number.isInteger(x) && Number.isInteger(y) && w > 0 && h > 0).toBe(true);
        }
      });
    });
  }
});
