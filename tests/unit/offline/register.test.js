import { describe, expect, it, vi } from 'vitest';
import { registerOffline } from '../../../src/offline/register.js';

function setup({ readyState = 'complete', register = vi.fn(async () => {}) } = {}) {
  const listeners = {};
  const win = {
    document: { readyState },
    navigator: { serviceWorker: { register } },
    addEventListener: (type, fn) => (listeners[type] = fn),
  };
  return { win, register, listeners };
}
const site = { base: '/Portifolio/', enabled: true };

describe('registro do modo sem internet', () => {
  it('registra só dentro da pasta do site', () => {
    const { win, register } = setup();
    registerOffline(win, site);
    expect(register).toHaveBeenCalledWith('/Portifolio/sw.js', { scope: '/Portifolio/' });
  });

  it('espera a página carregar', () => {
    const { win, register, listeners } = setup({ readyState: 'interactive' });
    registerOffline(win, site);
    expect(register).not.toHaveBeenCalled();
    listeners.load();
    expect(register).toHaveBeenCalledOnce();
  });

  it('desligado, sem suporte ou com falha: o site segue normal', async () => {
    const off = setup();
    registerOffline(off.win, { ...site, enabled: false });
    expect(off.register).not.toHaveBeenCalled();
    expect(() => registerOffline({ navigator: {} }, site)).not.toThrow();
    const failing = setup({ register: vi.fn(async () => Promise.reject(new Error('x'))) });
    registerOffline(failing.win, site);
    await Promise.resolve();
  });
});
