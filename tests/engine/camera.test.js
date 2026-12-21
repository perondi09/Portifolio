import { describe, it, expect } from 'vitest';
import { cameraTarget, clampCamera, followCamera } from '../../src/engine/camera.js';

describe('camera', () => {
  it('limita aos extremos do mundo', () => {
    expect(clampCamera(-50, 320, 1000)).toBe(0);
    expect(clampCamera(900, 320, 1000)).toBe(680);
    expect(clampCamera(100, 320, 1000)).toBe(100);
  });

  it('centraliza quando o mundo é menor que a tela', () => {
    expect(clampCamera(0, 400, 320)).toBe(-40);
  });

  it('alvo põe o foco no centro com antecipação', () => {
    expect(cameraTarget(500, 1, 320, 20)).toBe(360);
    expect(cameraTarget(500, -1, 320, 20)).toBe(320);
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
