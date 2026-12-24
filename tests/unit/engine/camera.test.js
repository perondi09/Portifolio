import { describe, it, expect } from 'vitest';
import {
  cameraTarget,
  centerOn,
  clampCamera,
  deadZone,
  followCamera,
} from '../../../src/engine/camera.js';

describe('camera', () => {
  it('limita aos extremos do mundo', () => {
    expect(clampCamera(-50, 320, 1000)).toBe(0);
    expect(clampCamera(900, 320, 1000)).toBe(680);
    expect(clampCamera(100, 320, 1000)).toBe(100);
  });

  it('centraliza quando o mundo é menor que a tela', () => {
    expect(clampCamera(0, 400, 320)).toBe(-40);
  });

  it('dentro da zona morta a câmera não se move (virar de lado não a empurra)', () => {
    const cam = 340; // centro da tela em 500
    const dz = deadZone(320);
    for (const x of [500 - dz, 500, 500 + dz]) expect(cameraTarget(cam, x, 320)).toBe(cam);
    // o alvo não depende do lado para onde o cavaleiro olha: não há mais parâmetro de direção
    expect(cameraTarget.length).toBeLessThanOrEqual(4);
  });

  it('ao sair da janela o alvo encosta o foco na borda dela', () => {
    const dz = deadZone(320);
    expect(cameraTarget(340, 500 + dz + 10, 320)).toBe(350);
    expect(cameraTarget(340, 500 - dz - 10, 320)).toBe(330);
  });

  it('a zona morta escala com a largura, entre 12 e 32 px', () => {
    expect(deadZone(160)).toBe(16);
    expect(deadZone(320)).toBe(32);
    expect(deadZone(100)).toBe(12);
    expect(deadZone(2000)).toBe(32);
  });

  it('centerOn põe o foco no centro', () => {
    expect(centerOn(500, 320)).toBe(340);
  });

  it('seguir + limite: o alvo fora do mundo é limitado', () => {
    const t = cameraTarget(0, 5, 320);
    expect(clampCamera(t, 320, 1000)).toBe(0);
  });

  it('movimento reduzido: sem suavização, mas ainda com zona morta (sem salto ao virar)', () => {
    let cam = 340;
    cam = followCamera(cam, cameraTarget(cam, 505, 320), 0.016, Infinity, 320, 2000);
    expect(cam).toBe(340);
    cam = followCamera(cam, cameraTarget(cam, 500 + 32 + 20, 320), 0.016, Infinity, 320, 2000);
    expect(cam).toBe(360);
  });

  it('segue suavemente e converge ao alvo', () => {
    const next = followCamera(0, 100, 1 / 60, 6, 320, 2000);
    expect(next).toBeGreaterThan(0);
    expect(next).toBeLessThan(100);
    let c = 0;
    for (let i = 0; i < 600; i++) c = followCamera(c, 100, 1 / 60, 6, 320, 2000);
    expect(c).toBeCloseTo(100, 3);
  });

  it('é independente da taxa de quadros', () => {
    let a = 0;
    let b = 0;
    for (let i = 0; i < 60; i++) a = followCamera(a, 200, 1 / 60, 6, 320, 5000);
    for (let i = 0; i < 30; i++) b = followCamera(b, 200, 1 / 30, 6, 320, 5000);
    expect(a).toBeCloseTo(b, 6);
  });

  it('sem suavização (movimento reduzido) vai direto ao alvo', () => {
    expect(followCamera(0, 150, 0.016, Infinity, 320, 2000)).toBe(150);
  });
});
