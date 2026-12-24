import { beforeAll, describe, expect, it, vi } from 'vitest';
import { knight as sprite } from '../../../../src/art/sprites/knight.ts';
import { cameraTarget, followCamera } from '../../../../src/engine/camera.ts';
import { KNIGHT_PHYSICS } from '../../../../src/engine/physics.ts';
import { layoutWorld } from '../../../../src/engine/world.ts';
import { Knight, RUN_SPEED } from '../../../../src/game/knight/Knight.js';
import { buildInteractables } from '../../../../src/game/world/interactables.js';
import { profile } from '../../../../src/data/profile.ts';
import { installFakeDom } from '../../../helpers/fakeDom.js';
import { VIEW_W, fakeGame } from '../../../helpers/fakeGame.js';

const WALK = KNIGHT_PHYSICS.maxSpeed;
const FAR = 100000;

function go(k, dir, seconds, { fps = 60, canRun = true, maxX = FAR } = {}) {
  for (let i = 0; i < Math.round(seconds * fps); i++) {
    k.move(dir, 1 / fps, 0, maxX, canRun);
    k.setLocomotionAnim();
    k.tick(1 / fps);
  }
  return k;
}

describe('corrida do cavaleiro', () => {
  it('começa andando e, depois de um segundo na mesma direção, acelera aos poucos até correr', () => {
    const k = go(new Knight(100), 1, 0.95);
    expect([k.vx, k.anim]).toEqual([WALK, 'walk']);
    go(k, 1, 0.3);
    expect(k.vx).toBeGreaterThan(WALK);
    expect(k.vx).toBeLessThan(RUN_SPEED);
    expect(k.anim).toBe('jog');
    go(k, 1, 0.6);
    expect(k.vx).toBeCloseTo(RUN_SPEED);
    expect(k.anim).toBe('run');
    expect(RUN_SPEED / WALK).toBeGreaterThanOrEqual(1.8);
    expect(RUN_SPEED / WALK).toBeLessThanOrEqual(2);
  });

  it('anda a mesma distância em 30, 60 e 144 quadros por segundo', () => {
    const [a, b, c] = [30, 60, 144].map((fps) => go(new Knight(0), 1, 4, { fps }).x);
    expect(Math.abs(a - b)).toBeLessThan(4);
    expect(Math.abs(c - b)).toBeLessThan(4);
  });

  it('soltar encerra a corrida: para logo, e recomeça andando', () => {
    const k = go(new Knight(0), 1, 3);
    const from = k.x;
    go(k, 0, 0.5);
    expect(k.vx).toBe(0);
    expect(k.anim).toBe('idle');
    const nearest = Math.min(
      ...buildInteractables(layoutWorld(2), profile, []).map((it) => it.radius),
    );
    expect(k.x - from).toBeLessThan(nearest * 0.6);
    go(k, 1, 0.5);
    expect(k.vx).toBe(WALK);
  });

  it('virar freia sem tranco e recomeça andando', () => {
    const k = go(new Knight(1000), 1, 3);
    k.move(-1, 1 / 60, 0, FAR);
    expect(k.vx).toBeGreaterThan(WALK);
    go(k, -1, 0.8);
    expect(k.vx).toBe(-WALK);
  });

  it('bater no limite encerra a corrida', () => {
    const k = go(new Knight(0), 1, 5, { maxX: 200 });
    expect([k.x, k.vx, k.anim]).toEqual([200, 0, 'idle']);
    k.move(1, 1 / 60, 0, FAR);
    expect(k.vx).toBeLessThan(WALK);
  });

  it('quem anda sozinho não corre', () => {
    expect(go(new Knight(0), 1, 4, { canRun: false }).vx).toBe(WALK);
  });

  it('os passos seguem a corrida: mais rápidos que andando, sem pular nem repetir na troca', () => {
    const stepsAt = (from, to) => {
      const k = new Knight(0);
      const at = [];
      for (let i = 0; i < to * 120; i++) {
        k.move(1, 1 / 120, 0, FAR);
        k.setLocomotionAnim();
        if (k.tick(1 / 120)) at.push(i / 120);
      }
      const gaps = at.slice(1).map((t, i) => t - at[i]);
      return gaps.filter((_, i) => at[i] >= from);
    };
    const all = stepsAt(0, 4);
    expect(Math.min(...all)).toBeGreaterThan(0.2);
    expect(Math.max(...all)).toBeLessThan(0.36);
    const running = stepsAt(2.5, 4);
    expect(Math.max(...running)).toBeLessThan(0.28);
  });

  it('a câmera o mantém na tela com espaço à frente', () => {
    const k = new Knight(300);
    let cam = 300 - VIEW_W / 2;
    for (const viewW of [VIEW_W, 125]) {
      for (let i = 0; i < 60 * 4; i++) {
        k.move(1, 1 / 60, 0, FAR);
        cam = followCamera(cam, cameraTarget(cam, k.x, viewW), 1 / 60, 6, viewW, FAR);
      }
      expect(cam + viewW - k.x).toBeGreaterThan(24);
    }
  });
});

describe('animação de corrida', () => {
  const { frames, animations } = sprite;
  const lowest = (f) => f.reduce((last, row, y) => (/[^.]/.test(row) ? y : last), 0);
  const visorX = (f) => Math.max(...f.map((r) => r.indexOf('o')));

  it.each(['jog', 'run'])('%s: 8 frames próprios, com dois voos e dois contatos', (name) => {
    const cycle = animations[name].frames.map((i) => frames[i]);
    expect(new Set(cycle.map((f) => f.join())).size).toBe(8);
    const ground = cycle.map((f) => frames[0].length - 1 - lowest(f));
    expect([ground[0], ground[4]]).toEqual([0, 0]);
    expect(ground[3]).toBeGreaterThan(0);
    expect(ground[7]).toBeGreaterThan(0);
  });

  it('o corpo se inclina para a frente: andando < acelerando < correndo', () => {
    const lean = (name) => Math.max(...animations[name].frames.map((i) => visorX(frames[i])));
    expect(lean('jog')).toBeGreaterThan(lean('walk'));
    expect(lean('run')).toBeGreaterThan(lean('jog'));
  });
});

describe('corrida no jogo', () => {
  let Game;
  beforeAll(async () => {
    installFakeDom();
    globalThis.window ??= globalThis;
    ({ Game } = await import('../../../../src/game/Game.js'));
  });
  const run = (g, seconds) => {
    for (let i = 0; i < seconds * 60; i++) g.update(1 / 60);
  };

  it('corre com a direção segurada, e a caixa encerra a corrida', () => {
    const g = fakeGame(Game);
    g.input.dir = 1;
    run(g, 2.5);
    expect(g.knight.anim).toBe('run');
    g.near = g.interactables.at(-1);
    g.startInteraction(g.near);
    run(g, 0.1);
    expect(g.knight.vx).toBe(0);
    g.interaction.target = null;
    run(g, 0.5);
    expect(Math.abs(g.knight.vx)).toBeLessThanOrEqual(WALK);
  });

  /** Atravessa o mundo inteiro na direção `dir`, chamando `each` a cada quadro. */
  const crossWorld = (g, dir, each) => {
    g.input.dir = dir;
    const end = dir > 0 ? g.layout.maxX : g.minX;
    for (let i = 0; i < 60 * 20 && g.knight.x !== end; i++) {
      g.update(1 / 60);
      each(g.knight);
    }
    expect(g.knight.x).toBe(end);
  };

  it('correndo, atravessa as portas nos dois sentidos sem perder velocidade; cada zona é anunciada uma vez', () => {
    const g = fakeGame(Game);
    const zones = vi.spyOn(g.hud, 'showZone');
    for (const dir of [1, -1]) {
      let running = false;
      crossWorld(g, dir, (k) => {
        running ||= k.anim === 'run' && Math.abs(k.vx) === RUN_SPEED;
        if (running && Math.abs(k.vx) > 0) expect([k.vx, k.anim]).toEqual([dir * RUN_SPEED, 'run']);
      });
      expect(running).toBe(true);
    }
    expect(zones).toHaveBeenCalledTimes(5); // ruínas, catacumbas, torre, catacumbas, ruínas
  });

  it('a contagem e a aceleração seguem pela porta quando ele chega nela ainda andando', () => {
    const g = fakeGame(Game);
    const [door] = g.layout.doors;
    g.knight.x = door.x - 40;
    g.input.dir = 1;
    run(g, 0.9);
    expect(g.knight.anim).toBe('walk');
    expect(Math.abs(g.knight.x - door.x)).toBeLessThan(36);
    run(g, 0.8);
    expect(g.knight.vx).toBe(RUN_SPEED);
  });

  it('até a fogueira ele vai andando, mesmo que viesse correndo', () => {
    const g = fakeGame(Game);
    const move = vi.spyOn(g.knight, 'move');
    g.rest.start(
      g.interactables.find((it) => it.restsKnight),
      g.knight,
    );
    g.update(1 / 60);
    expect(move.mock.calls[0][4]).toBe(false);
  });
});
