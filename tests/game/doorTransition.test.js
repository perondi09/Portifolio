// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { PALETTE } from '../../src/art/palette.js';
import { layoutWorld, DOOR_EXIT_WALK, DOOR_REACH } from '../../src/engine/world.js';
import {
  DURATION,
  beginTransition,
  fadeOf,
  idleTransition,
  isLocked,
  knightAlphaOf,
  knightXOf,
  stepTransition,
  triggerDoor,
} from '../../src/game/doorTransition.js';
import { PLATE_ALPHA, PROMPT_BLINK_MIN, promptAlpha } from '../../src/game/spacing.js';

const layout = layoutWorld(2);

/** Avança em passos de 1/60 s até voltar a idle; devolve as fases visitadas e os eventos. */
function run(st, reduced = false) {
  const phases = [st.phase];
  const events = [];
  for (let i = 0; i < 600 && st.phase !== 'idle'; i++) {
    const r = stepTransition(st, 1 / 60, reduced);
    st = r.state;
    events.push(...r.events);
    if (phases.at(-1) !== st.phase) phases.push(st.phase);
  }
  return { phases, events, state: st };
}

describe('layout das portas', () => {
  it('uma porta por emenda, exatamente sobre ela', () => {
    expect(layout.doors).toHaveLength(2);
    expect(layout.doors.map((d) => d.x)).toEqual(layout.seams);
  });
});

describe('triggerDoor: só dispara andando em direção à porta e perto dela', () => {
  const door = layout.doors[0];
  it('da esquerda para a direita (ruínas -> catacumbas)', () => {
    expect(triggerDoor(layout, door.x - DOOR_REACH, 1)).toBe(0);
    expect(triggerDoor(layout, door.x, 1)).toBe(0);
    expect(triggerDoor(layout, door.x - DOOR_REACH - 1, 1)).toBe(-1);
    expect(triggerDoor(layout, door.x - 4, -1)).toBe(-1); // andando para longe
    expect(triggerDoor(layout, door.x - 4, 0)).toBe(-1); // parado
  });
  it('da direita para a esquerda (volta)', () => {
    expect(triggerDoor(layout, door.x + DOOR_REACH, -1)).toBe(0);
    expect(triggerDoor(layout, door.x + DOOR_REACH + 1, -1)).toBe(-1);
    expect(triggerDoor(layout, door.x + 4, 1)).toBe(-1);
  });
  it('quem acabou de sair da porta não a aciona de novo', () => {
    expect(DOOR_EXIT_WALK).toBeGreaterThan(DOOR_REACH);
    expect(triggerDoor(layout, door.x + DOOR_EXIT_WALK, -1)).toBe(-1);
    expect(triggerDoor(layout, door.x - DOOR_EXIT_WALK, 1)).toBe(-1);
  });
  it('a segunda emenda tem a sua porta', () => {
    expect(triggerDoor(layout, layout.doors[1].x - 3, 1)).toBe(1);
  });
});

describe('máquina de estados da travessia', () => {
  it('começa parada e destrava no fim', () => {
    const st = idleTransition();
    expect(isLocked(st)).toBe(false);
    expect(stepTransition(st, 1).events).toEqual([]);
    const begun = beginTransition(st, 0, 1, 100);
    expect(isLocked(begun)).toBe(true);
    expect(run(begun).state.phase).toBe('idle');
  });

  it('percorre idle -> entering -> fade -> exiting -> idle', () => {
    expect(run(beginTransition(idleTransition(), 0, 1, 100)).phases).toEqual([
      'entering',
      'fade',
      'exiting',
      'idle',
    ]);
  });

  it('o corte acontece uma única vez, no meio do fade, e o fim vem depois', () => {
    const { events } = run(beginTransition(idleTransition(), 0, 1, 100));
    expect(events.map((e) => e.type)).toEqual(['cut', 'done']);
    let st = beginTransition(idleTransition(), 0, 1, 100);
    let t = 0;
    let cutAt = null;
    while (st.phase !== 'idle') {
      const r = stepTransition(st, 1 / 60);
      st = r.state;
      t += 1 / 60;
      if (r.events.some((e) => e.type === 'cut')) cutAt = t;
    }
    expect(cutAt).toBeGreaterThanOrEqual(DURATION.entering + DURATION.fade / 2 - 0.02);
    expect(cutAt).toBeLessThanOrEqual(DURATION.entering + DURATION.fade / 2 + 0.03);
  });

  it('dt grande não pula o corte nem trava', () => {
    const r = stepTransition(beginTransition(idleTransition(), 1, -1, 0), 100);
    expect(r.events.map((e) => e.type)).toEqual(['cut', 'done']);
    expect(r.state.phase).toBe('idle');
  });

  it('os dois sentidos: a direção é a de quem entrou e vai nos eventos', () => {
    for (const dir of [1, -1]) {
      const st = beginTransition(idleTransition(), 0, dir, 0);
      expect(st.dir).toBe(dir);
      expect(run(st).events[0]).toMatchObject({ type: 'cut', door: 0, dir });
    }
  });

  it('trava a entrada: ignora novo início durante a travessia', () => {
    const st = beginTransition(idleTransition(), 0, 1, 100);
    expect(beginTransition(st, 1, -1, 5)).toBe(st);
    expect(isLocked(stepTransition(st, 0.1).state)).toBe(true);
    expect(beginTransition(idleTransition(), -1, 1, 0).phase).toBe('idle');
    expect(beginTransition(idleTransition(), 0, 0, 0).phase).toBe('idle');
  });

  it('movimento reduzido: corte imediato, sem fade, mas ainda pela porta', () => {
    const r = stepTransition(beginTransition(idleTransition(), 1, 1, 50), 0, true);
    expect(r.state.phase).toBe('idle');
    expect(r.events.map((e) => [e.type, e.door])).toEqual([
      ['cut', 1],
      ['done', 1],
    ]);
    expect(fadeOf(r.state)).toBe(0);
  });
});

describe('visual da travessia', () => {
  const at = (phase, t, { dir = 1, cut = false, door = 0 } = {}) => ({
    phase,
    t,
    door,
    dir,
    fromX: layout.doors[door].x - 6 * dir,
    cut,
  });

  it('o cavaleiro some ao entrar, fica oculto no fade e reaparece ao sair', () => {
    expect(knightAlphaOf(at('entering', 0))).toBe(1);
    expect(knightAlphaOf(at('entering', DURATION.entering - 0.001))).toBeLessThan(0.05);
    expect(knightAlphaOf(at('fade', 0.2))).toBe(0);
    expect(knightAlphaOf(at('exiting', DURATION.exiting - 0.001, { cut: true }))).toBeGreaterThan(
      0.95,
    );
    expect(knightAlphaOf(idleTransition())).toBe(1);
  });

  it('o preto cobre a tela só no fade, com pico no corte', () => {
    expect(fadeOf(at('entering', 0.2))).toBe(0);
    expect(fadeOf(at('fade', 0))).toBe(0);
    expect(fadeOf(at('fade', DURATION.fade / 2))).toBe(1);
    expect(fadeOf(at('exiting', 0.1, { cut: true }))).toBe(0);
  });

  it('o cavaleiro anda até a porta e sai dela pelo mesmo ponto, no mesmo sentido', () => {
    const x = layout.doors[0].x;
    for (const dir of [1, -1]) {
      const o = { dir };
      expect(knightXOf(at('entering', 0, o), layout)).toBe(x - 6 * dir);
      expect(knightXOf(at('entering', DURATION.entering - 1e-6, o), layout)).toBeCloseTo(x, 3);
      expect(knightXOf(at('fade', 0.1, o), layout)).toBe(x);
      expect(knightXOf(at('exiting', 0, { ...o, cut: true }), layout)).toBe(x);
      expect(
        knightXOf(at('exiting', DURATION.exiting - 1e-6, { ...o, cut: true }), layout),
      ).toBeCloseTo(x + dir * DOOR_EXIT_WALK, 3);
    }
  });
});

describe('legibilidade do aviso sobre o cenário', () => {
  const lum = (hex) => {
    const c = [1, 3, 5].map((i) => {
      const v = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const mix = (a, b, t) => {
    const n = (h) => [1, 3, 5].map((i) => Number.parseInt(h.slice(i, i + 2), 16));
    const [ra, rb] = [n(a), n(b)];
    return `#${ra
      .map((v, i) =>
        Math.round(v * t + rb[i] * (1 - t))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')}`;
  };
  const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);

  it('o aviso mais apagado do piscar continua ≥ 4,5:1 sobre a placa, mesmo sobre o fundo mais claro', () => {
    expect(promptAlpha(0)).toBeGreaterThanOrEqual(PROMPT_BLINK_MIN);
    for (let t = 0; t < 4; t += 0.05)
      expect(promptAlpha(t)).toBeGreaterThanOrEqual(PROMPT_BLINK_MIN - 1e-9);
    for (const bg of [PALETTE.x, PALETTE.l, PALETTE.f]) {
      const plate = mix(PALETTE.k, bg, PLATE_ALPHA);
      for (const [text, a] of [
        [PALETTE.y, PROMPT_BLINK_MIN],
        [PALETTE.x, 1],
      ]) {
        expect(ratio(mix(text, plate, a), plate)).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});
