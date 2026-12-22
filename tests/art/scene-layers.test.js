import { describe, it, expect } from 'vitest';
import { PALETTE } from '../../src/art/palette.js';
import {
  createCatacumbasScene,
  createRuinasScene,
  createTorreScene,
  RUINAS_FIRE,
  SCENE_H,
  SCENE_W,
} from '../../src/art/scenes/index.js';
import { screenVignette } from '../../src/art/scenes/common.js';
import { campfire } from '../../src/art/sprites/index.js';
import { fbHash, fbPixel, framebuffer } from '../helpers/framebuffer.js';

const rgb = (ch) => {
  const c = Number.parseInt(PALETTE[ch].slice(1), 16);
  return `${(c >> 16) & 255},${(c >> 8) & 255},${c & 255}`;
};

/**
 * Hashes da imagem final de cada cena com o desenho ANTERIOR à separação em camadas
 * (paint monolítico: background + foreground). Garantem que o visual aprovado não mudou.
 */
const GOLDEN = {
  'ruinas@0': 876660682,
  'ruinas@1.5': 2516617686,
  'ruinas@3.3': 1927241515,
  // catacumbas: névoa do chão mais rala (densidade 0.34 -> 0.2); antes: 1326816459 / 4046597822 / 126946034
  'catacumbas@0': 1521845463,
  'catacumbas@1.5': 147178430,
  'catacumbas@3.3': 3996659649,
  'torre@0': 2365726447,
  'torre@1.5': 1568709517,
  'torre@3.3': 3375738332,
};
const makers = { ruinas: createRuinasScene, catacumbas: createCatacumbasScene, torre: createTorreScene };

describe('camadas das cenas (parallax)', () => {
  for (const [id, make] of Object.entries(makers)) {
    describe(id, () => {
      const scene = make();

      it('expõe as quatro camadas far/mid/near/front', () => {
        expect(Object.keys(scene.layers)).toEqual(['far', 'mid', 'near', 'front']);
        for (const fn of Object.values(scene.layers)) expect(typeof fn).toBe('function');
      });

      for (const t of [0, 1.5, 3.3]) {
        it(`paint() é pixel-idêntico ao desenho original (t=${t})`, () => {
          const fb = framebuffer();
          make().paint(fb.ctx, SCENE_W, SCENE_H, t);
          expect(fbHash(fb)).toBe(GOLDEN[`${id}@${t}`]);
        });

        it(`far+mid+near+front compostas em fator 1 igual ao desenho original (t=${t})`, () => {
          const s = make();
          const fb = framebuffer();
          for (const layer of ['far', 'mid', 'near', 'front']) s.layers[layer](fb.ctx, t);
          s.vignette(fb.ctx, t);
          expect(fbHash(fb)).toBe(GOLDEN[`${id}@${t}`]);
        });
      }

      it('paintBackground + paintForeground == far+mid+near + front (determinístico)', () => {
        const a = framebuffer();
        const s1 = make(77);
        s1.paintBackground(a.ctx, 2);
        s1.paintForeground(a.ctx, 2);
        const b = framebuffer();
        const s2 = make(77);
        for (const layer of ['far', 'mid', 'near', 'front']) s2.layers[layer](b.ctx, 2);
        s2.vignette(b.ctx, 2);
        expect(fbHash(a)).toBe(fbHash(b));
      });

      it('far é opaca (cobre a tela inteira) e define âncora de parallax', () => {
        const fb = framebuffer();
        make().layers.far(fb.ctx, 0);
        for (let y = 0; y < SCENE_H; y += 9) for (let x = 0; x < SCENE_W; x += 9) expect(fbPixel(fb, x, y)).not.toBeNull();
        expect(typeof scene.anchor).toBe('number');
      });
    });
  }
});

describe('ruínas: variante b (segunda metade da zona)', () => {
  const a = createRuinasScene();
  const b = createRuinasScene(undefined, { variant: 'b' });
  const paint = (scene, layer, t = 0) => {
    const fb = framebuffer();
    scene.layers[layer](fb.ctx, t);
    return fb;
  };

  it('é uma cena diferente de a, mas determinística', () => {
    const fa = framebuffer();
    a.paint(fa.ctx, SCENE_W, SCENE_H, 1.5);
    const fb1 = framebuffer();
    b.paint(fb1.ctx, SCENE_W, SCENE_H, 1.5);
    const fb2 = framebuffer();
    createRuinasScene(undefined, { variant: 'b' }).paint(fb2.ctx, SCENE_W, SCENE_H, 1.5);
    expect(fbHash(fb1)).not.toBe(fbHash(fa));
    expect(fbHash(fb1)).toBe(fbHash(fb2));
    expect(b.variant).toBe('b');
    expect(a.variant).toBe('a');
  });

  it('não tem lua (a região do disco lunar não tem tom de osso claro)', () => {
    const bone = new Set([rgb('x'), rgb('w')]);
    const count = (scene) => {
      const fb = paint(scene, 'far');
      let n = 0;
      for (let y = 20; y <= 56; y++) for (let x = 236; x <= 268; x++) if (bone.has(fbPixel(fb, x, y))) n++;
      return n;
    };
    expect(count(a)).toBeGreaterThan(300); // disco de raio 15 em 'a'
    expect(count(b)).toBeLessThan(5); // no máximo uma estrela perdida
  });

  it('não tem fogueira nem brasas no chão da zona da fogueira', () => {
    const fire = new Set([rgb('o'), rgb('y'), rgb('f')]);
    const count = (scene) => {
      const fb = paint(scene, 'near', 0.3);
      let n = 0;
      const x0 = RUINAS_FIRE.x - campfire.width / 2;
      const y0 = RUINAS_FIRE.y - 27;
      for (let y = y0; y < y0 + campfire.height; y++) {
        for (let x = x0; x < x0 + campfire.width; x++) if (fire.has(fbPixel(fb, x, y))) n++;
      }
      return n;
    };
    expect(count(a)).toBeGreaterThan(20);
    expect(count(b)).toBe(0);
    expect(b.campfire).toBeNull();
  });

  it('as ruínas (arcos) ficam em outro lugar', () => {
    expect(fbHash(paint(a, 'mid'))).not.toBe(fbHash(paint(b, 'mid')));
    // colunas do meio diferem
    const fa = paint(a, 'mid');
    const fb = paint(b, 'mid');
    let diff = 0;
    for (let y = 70; y < 142; y++) for (let x = 20; x < 120; x++) if (fbPixel(fa, x, y) !== fbPixel(fb, x, y)) diff++;
    expect(diff).toBeGreaterThan(300);
  });

  it('emendas limpas: as colunas das bordas de a e b coincidem em todas as camadas pintadas', () => {
    for (const layer of ['far', 'mid', 'near']) {
      const fa = paint(a, layer);
      const fb = paint(b, layer);
      // layers.* inclui estrelas/janelas/fogueira animadas: compara só o que é estático (cache) nas bordas
      for (const x of [0, 1, 2, 3, SCENE_W - 4, SCENE_W - 3, SCENE_W - 2, SCENE_W - 1]) {
        let diff = 0;
        // abaixo do céu estrelado e acima do chão animado: faixa de arquitetura/terreno
        for (let y = 84; y < SCENE_H; y++) if (fbPixel(fa, x, y) !== fbPixel(fb, x, y)) diff++;
        expect(diff, `${layer} x=${x}`).toBe(0);
      }
    }
  });

  it('mantém a mesma paleta (só cores da paleta, sem bordas fora da grade)', () => {
    const colors = new Set(Object.values(PALETTE).map((c) => {
      const n = Number.parseInt(c.slice(1), 16);
      return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
    }));
    const fb = framebuffer();
    b.paint(fb.ctx, SCENE_W, SCENE_H, 2);
    for (let y = 0; y < SCENE_H; y += 3) for (let x = 0; x < SCENE_W; x += 3) expect(colors.has(fbPixel(fb, x, y))).toBe(true);
  });
});

describe('vinheta separada do primeiro plano (sem faixa nas emendas dos tiles)', () => {
  const darkSeam = (scene, t = 0) => {
    // tile de 320px com `front` sem vinheta: nas colunas das bordas não pode haver mais 'k' do que no miolo
    const fb = framebuffer();
    scene.layers.front(fb.ctx, t);
    const k = rgb('k');
    const dark = (x0, x1) => {
      let n = 0;
      for (let x = x0; x < x1; x++) for (let y = 0; y < SCENE_H; y++) if (fbPixel(fb, x, y) === k) n++;
      return n / (x1 - x0);
    };
    return { edgeL: dark(0, 24), edgeR: dark(SCENE_W - 24, SCENE_W), mid: dark(100, 220) };
  };

  for (const [id, make] of Object.entries(makers)) {
    it(`${id}: layers.front não contém vinheta nas bordas do tile`, () => {
      const { edgeL, edgeR, mid } = darkSeam(make());
      // sem vinheta, as bordas não são mais escuras que o miolo (folga para a textura do mato)
      expect(edgeL).toBeLessThanOrEqual(mid * 1.25 + 1);
      expect(edgeR).toBeLessThanOrEqual(mid * 1.25 + 1);
    });

    it(`${id}: a vinheta existe separada e cobre só as bordas`, () => {
      const fb = framebuffer();
      make().vignette(fb.ctx, 0);
      let edge = 0;
      let mid = 0;
      for (let y = 20; y < SCENE_H - 20; y++) {
        for (let x = 0; x < 24; x++) if (fbPixel(fb, x, y)) edge++;
        for (let x = 100; x < 220; x++) if (fbPixel(fb, x, y)) mid++;
      }
      expect(edge).toBeGreaterThan(50);
      expect(mid).toBe(0);
    });
  }

  it('ruínas a|b: faixa da emenda (a + b espelhado) sem coluna mais escura que a vizinhança', () => {
    const a = createRuinasScene();
    const b = createRuinasScene(undefined, { variant: 'b' });
    const fa = framebuffer();
    const fb = framebuffer();
    a.layers.front(fa.ctx, 0);
    b.layers.front(fb.ctx, 0);
    const k = rgb('k');
    const colDark = (f, x) => {
      let n = 0;
      for (let y = 0; y < SCENE_H - 16; y++) if (fbPixel(f, x, y) === k) n++; // acima do mato baixo
      return n;
    };
    // coluna da emenda: borda direita de a encosta na borda direita de b espelhada
    const seam = [];
    for (let i = 0; i < 24; i++) seam.push(colDark(fa, SCENE_W - 1 - i) + colDark(fb, SCENE_W - 1 - i));
    const inner = [];
    for (let x = 100; x < 220; x++) inner.push(colDark(fa, x) + colDark(fb, x));
    const avg = (v) => v.reduce((p, c) => p + c, 0) / v.length;
    expect(avg(seam)).toBeLessThanOrEqual(avg(inner) + 3);
  });

  it('screenVignette pinta só bordas do viewport (não o miolo)', () => {
    const fb = framebuffer(640, 180);
    screenVignette(640).blit(fb.ctx, 0, 0);
    let edge = 0;
    let mid = 0;
    for (let y = 20; y < 160; y++) {
      for (let x = 0; x < 26; x++) if (fbPixel(fb, x, y)) edge++;
      for (let x = 200; x < 440; x++) if (fbPixel(fb, x, y)) mid++;
    }
    expect(edge).toBeGreaterThan(50);
    expect(mid).toBe(0);
  });
});
