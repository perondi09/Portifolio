import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { InputManager } from '../../../src/engine/input.ts';

/** Elemento que só sabe dizer de que tipo é, como o alvo de uma tecla. */
class FakeElement {
  matches: string[];

  constructor(...matches) {
    this.matches = matches;
  }
  closest(selector) {
    return selector.split(', ').some((s) => this.matches.includes(s)) ? this : null;
  }
}

describe('teclas de interação', () => {
  let input;
  let keydown;
  const press = (key, target = new FakeElement('body'), extra = {}) => {
    const event = { key, target, preventDefault: vi.fn(), ...extra };
    keydown(event);
    return event;
  };

  beforeEach(() => {
    vi.stubGlobal('Element', FakeElement);
    vi.stubGlobal('window', { addEventListener: () => {} });
    const target = { addEventListener: (type, fn) => type === 'keydown' && (keydown = fn) };
    input = new InputManager(target);
  });
  afterEach(() => vi.unstubAllGlobals());

  it.each(['e', 'E', 'Enter', ' '])('no cenário, "%s" interage', (key) => {
    press(key);
    expect(input.consumeInteract()).toBe(true);
  });

  it.each(['e', 'E'])('com o foco em um botão do topo, "%s" ainda interage', (key) => {
    press(key, new FakeElement('button'));
    expect(input.consumeInteract()).toBe(true);
  });

  it.each(['Enter', ' '])('com o foco em um botão, "%s" fica só com o botão', (key) => {
    const event = press(key, new FakeElement('button'));
    expect(input.consumeInteract()).toBe(false);
    expect(event.preventDefault).not.toHaveBeenCalled();
  });

  it.each(['input', 'select', 'textarea', '[role="dialog"]'])('E não interage em %s', (kind) => {
    const event = press('e', new FakeElement(kind));
    expect(input.consumeInteract()).toBe(false);
    expect(event.preventDefault).not.toHaveBeenCalled();
  });

  it('com caixa ou lista aberta nada interage, nem com o foco em um botão', () => {
    input.enabled = false;
    press('e');
    press('e', new FakeElement('button'));
    press('Enter');
    expect(input.consumeInteract()).toBe(false);
  });

  it('tecla segurada e atalhos do navegador não contam', () => {
    press('e', new FakeElement('button'), { repeat: true });
    press('e', new FakeElement('button'), { ctrlKey: true });
    expect(input.consumeInteract()).toBe(false);
  });
});
