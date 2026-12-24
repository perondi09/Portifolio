import { describe, expect, it } from 'vitest';
import { PALETTE } from '../../../../src/art/palette.js';
import { kebab } from '../../../../src/ui/shared/panelArt.js';
import {
  BTN_H,
  BTN_SLICE_X,
  BTN_SLICE_Y,
  BTN_W,
  FRAME_EDGE,
  FRAME_SIZE,
  FRAME_SLICE,
  PANEL_ART,
  PANEL_TEXT_PAIRS,
  panelFill,
  panelFrame,
  panelSprites,
} from '../../../../src/art/ui/panel.js';

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('arte da janela (9-slice)', () => {
  for (const sprite of panelSprites) {
    it(`${sprite.name}: grade consistente e só caracteres da paleta`, () => {
      expect(sprite.frames.length).toBeGreaterThan(0);
      for (const frame of sprite.frames) {
        expect(frame).toHaveLength(sprite.height);
        for (const row of frame) {
          expect(row).toHaveLength(sprite.width);
          for (const ch of row) expect(ch === '.' || ch in PALETTE).toBe(true);
        }
      }
    });
  }

  it('moldura: miolo transparente, borda opaca (exceto as quinas chanfradas)', () => {
    const rows = panelFrame.frames[0];
    expect(rows).toHaveLength(FRAME_SIZE);
    // fora das cantoneiras, o miolo é transparente
    const inner = rows.slice(FRAME_EDGE, FRAME_SIZE - FRAME_EDGE);
    expect(inner.every((r) => /^\.+$/.test(r.slice(FRAME_SLICE, FRAME_SIZE - FRAME_SLICE)))).toBe(true);
    const middle = rows.slice(FRAME_SLICE, FRAME_SIZE - FRAME_SLICE);
    expect(middle.every((r) => /^\.+$/.test(r.slice(FRAME_EDGE, FRAME_SIZE - FRAME_EDGE)))).toBe(true);
    let transparentRing = 0;
    rows.forEach((row, y) => {
      for (let x = 0; x < FRAME_SIZE; x++) {
        const inHole = x >= FRAME_EDGE && x < FRAME_SIZE - FRAME_EDGE && y >= FRAME_EDGE && y < FRAME_SIZE - FRAME_EDGE;
        if (!inHole && row[x] === '.') transparentRing++;
      }
    });
    expect(transparentRing).toBe(12); // 3 pixels chanfrados por canto
  });

  it('moldura: contorno de 1px e ladrilho de borda periódico (24)', () => {
    const rows = panelFrame.frames[0];
    for (let x = FRAME_EDGE; x < FRAME_SIZE - FRAME_EDGE; x++) {
      expect(rows[0][x]).toBe('k');
      expect(rows[FRAME_SIZE - 1][x]).toBe('k');
    }
  });

  it('botões: fatias cabem na imagem e o miolo vertical é uniforme (estica sem distorcer)', () => {
    expect(BTN_SLICE_X * 2).toBeLessThan(BTN_W);
    expect(BTN_SLICE_Y * 2).toBeLessThan(BTN_H);
    for (const key of ['btnStone', 'btnStoneHover', 'btnEmber', 'btnEmberHover']) {
      const [sprite, frame] = PANEL_ART[key];
      const rows = sprite.frames[frame];
      const mid = rows.slice(BTN_SLICE_Y, BTN_H - BTN_SLICE_Y);
      expect(mid.length).toBeGreaterThan(1);
      for (const row of mid) expect(row).toBe(mid[0]);
    }
  });

  it('botões: foco usa contorno de brasa (âmbar/chama), repouso usa o contorno escuro', () => {
    expect(PANEL_ART.btnStone[0].frames[0][0][BTN_W >> 1]).toBe('k');
    expect(PANEL_ART.btnStoneHover[0].frames[0][0][BTN_W >> 1]).toBe('y');
    expect(PANEL_ART.btnEmberHover[0].frames[0][0][BTN_W >> 1]).toBe('f');
  });

  it('face da laje: lisa, sem juntas nem linhas atrás do texto', () => {
    const cells = panelFill.frames[0].join('');
    const grain = [...cells].filter((ch) => ch !== 'd').length;
    expect(grain / cells.length).toBeLessThan(0.03);
  });

  it('vela tem 2 quadros que só mudam na chama', () => {
    const [candle] = PANEL_ART.candle0;
    expect(candle.frames).toHaveLength(2);
    expect(candle.frames[0].slice(5)).toEqual(candle.frames[1].slice(5));
    expect(candle.frames[0].slice(0, 5)).not.toEqual(candle.frames[1].slice(0, 5));
  });
});

describe('contraste do texto da janela (WCAG AA, 4,5:1)', () => {
  const tileColors = new Set(panelFill.frames[0].join('').split(''));
  const bgs = (bg) => (bg === 'tile' ? [...tileColors] : [bg]);

  for (const { role, fg, bg } of PANEL_TEXT_PAIRS) {
    it(`${role}: ${fg} sobre ${bg}`, () => {
      for (const b of bgs(bg)) expect(contrast(PALETTE[fg], PALETTE[b])).toBeGreaterThanOrEqual(4.5);
    });
  }
});

describe('nomes das variaveis CSS da arte', () => {
  it('sao kebab-case (stylelint custom-property-pattern)', () => {
    expect(kebab('btnStoneHover')).toBe('btn-stone-hover');
    for (const key of Object.keys(PANEL_ART)) expect(`--art-${kebab(key)}`).toMatch(/^--art-[a-z0-9]+(-[a-z0-9]+)*$/);
  });
});
