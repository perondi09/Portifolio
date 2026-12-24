/** @import { Axis } from '../types.js' */

/**
 * Mapeia `KeyboardEvent.key` para uma ação do jogo.
 * @param {string} key
 */
export function keyToAction(key) {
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

/**
 * Eixo horizontal a partir dos botões segurados (ambos = parado).
 * @param {Held} held
 * @returns {Axis}
 */
export function axisFromHeld(held) {
  return /** @type {Axis} */ ((held.right ? 1 : 0) - (held.left ? 1 : 0));
}

/** @typedef {{ left: boolean, right: boolean }} Held botões de andar segurados */

const TYPING = 'input, select, textarea, [role="dialog"]';
const INTERACTIVE = `button, a, ${TYPING}`;

/**
 * Enter e Espaço são do botão ou link em foco; E não os aciona, então só respeita campos e caixas.
 * @param {KeyboardEvent} e
 */
function belongsToTarget(e) {
  const owners = e.key.toLowerCase() === 'e' ? TYPING : INTERACTIVE;
  return e.target instanceof Element && e.target.closest(owners) !== null;
}

/**
 * Teclado + controles virtuais. `axis()` é o estado contínuo; `consumeInteract()` é por borda.
 */
export class InputManager {
  /** @param {Window} [target] */
  constructor(target = window) {
    this.keys = { left: false, right: false };
    this.virtual = { left: false, right: false };
    this.interactQueued = false;
    this.enabled = true;
    /** @type {(() => void) | null} */
    this.onFirstInput = null;

    target.addEventListener('keydown', (e) => this.onKeyDown(e));
    target.addEventListener('keyup', (e) => this.onKeyUp(e));
    window.addEventListener('blur', () => this.reset());
  }

  /** @param {KeyboardEvent} e */
  onKeyDown(e) {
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

  /** @param {KeyboardEvent} e */
  onKeyUp(e) {
    const action = keyToAction(e.key);
    if (action === 'left' || action === 'right') this.keys[action] = false;
  }

  /**
   * @param {keyof Held} name
   * @param {boolean} down
   */
  setVirtual(name, down) {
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
