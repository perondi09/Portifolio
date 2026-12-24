import type { Axis } from '../types.ts';

/** Mapeia `KeyboardEvent.key` para uma ação do jogo. */
export function keyToAction(key: string) {
  switch (key) {
    case 'ArrowLeft':
    case 'a':
    case 'A':
      return 'left';
    case 'ArrowRight':
    case 'd':
    case 'D':
      return 'right';
    case 'e':
    case 'E':
    case 'Enter':
    case ' ':
    case 'Spacebar':
      return 'interact';
    case 'Escape':
    case 'Esc':
      return 'close';
    default:
      return null;
  }
}

/** Eixo horizontal a partir dos botões segurados (ambos = parado). */
export function axisFromHeld(held: Held): Axis {
  return ((held.right ? 1 : 0) - (held.left ? 1 : 0)) as Axis;
}

/** botões de andar segurados */
export type Held = { left: boolean; right: boolean };

const TYPING = 'input, select, textarea, [role="dialog"]';
const INTERACTIVE = `button, a, ${TYPING}`;

/** Enter e Espaço são do botão ou link em foco; E não os aciona, então só respeita campos e caixas. */
function belongsToTarget(e: KeyboardEvent) {
  const owners = e.key.toLowerCase() === 'e' ? TYPING : INTERACTIVE;
  return e.target instanceof Element && e.target.closest(owners) !== null;
}

/**
 * Teclado + controles virtuais. `axis()` é o estado contínuo; `consumeInteract()` é por borda.
 */
export class InputManager {
  keys: Held;
  virtual: Held;
  interactQueued: boolean;
  enabled: boolean;
  onFirstInput: (() => void) | null;

  constructor(target: Window = window) {
    this.keys = { left: false, right: false };
    this.virtual = { left: false, right: false };
    this.interactQueued = false;
    this.enabled = true;
    this.onFirstInput = null;

    target.addEventListener('keydown', (e) => this.onKeyDown(e));
    target.addEventListener('keyup', (e) => this.onKeyUp(e));
    window.addEventListener('blur', () => this.reset());
  }

  onKeyDown(e: KeyboardEvent) {
    const action = keyToAction(e.key);
    if (!action || e.ctrlKey || e.metaKey || e.altKey) return;
    if (action === 'left' || action === 'right') {
      this.keys[action] = true;
      if (this.enabled) {
        e.preventDefault();
        this.onFirstInput?.();
      }
    } else if (action === 'interact') {
      if (belongsToTarget(e)) return;
      if (this.enabled) {
        if (!e.repeat) this.interactQueued = true;
        e.preventDefault();
      }
    }
  }

  onKeyUp(e: KeyboardEvent) {
    const action = keyToAction(e.key);
    if (action === 'left' || action === 'right') this.keys[action] = false;
  }

  setVirtual(name: keyof Held, down: boolean) {
    this.virtual[name] = down;
    if (down) this.onFirstInput?.();
  }

  queueInteract() {
    if (this.enabled) this.interactQueued = true;
  }

  axis() {
    if (!this.enabled) return 0;
    return axisFromHeld({
      left: this.keys.left || this.virtual.left,
      right: this.keys.right || this.virtual.right,
    });
  }

  consumeInteract() {
    const v = this.interactQueued;
    this.interactQueued = false;
    return v;
  }

  reset() {
    this.keys.left = false;
    this.keys.right = false;
    this.virtual.left = false;
    this.virtual.right = false;
    this.interactQueued = false;
  }
}
