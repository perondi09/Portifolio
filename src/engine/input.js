/** Mapeia `KeyboardEvent.key` para uma ação do jogo. */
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

/** Eixo horizontal a partir dos botões segurados (ambos = parado). */
export function axisFromHeld(held) {
  return (held.right ? 1 : 0) - (held.left ? 1 : 0);
}

const INTERACTIVE = 'button, a, input, select, textarea, [role="dialog"]';

/**
 * Teclado + controles virtuais. `axis()` é o estado contínuo; `consumeInteract()` é por borda.
 * Teclas de ação ignoram eventos vindos de botões/links (para não roubar Enter/Espaço deles).
 */
export class InputManager {
  constructor(target = window) {
    this.target = target;
    this.keys = { left: false, right: false };
    this.virtual = { left: false, right: false };
    this.interactQueued = false;
    this.enabled = true;
    this.onFirstInput = null;

    this.onKeyDown = (e) => {
      const action = keyToAction(e.key);
      if (!action || e.ctrlKey || e.metaKey || e.altKey) return;
      if (action === 'left' || action === 'right') {
        this.keys[action] = true;
        if (this.enabled) {
          e.preventDefault();
          this.onFirstInput?.();
        }
      } else if (action === 'interact') {
        if (e.target instanceof Element && e.target.closest(INTERACTIVE)) return;
        if (this.enabled) {
          if (!e.repeat) this.interactQueued = true;
          e.preventDefault();
        }
      }
    };
    this.onKeyUp = (e) => {
      const action = keyToAction(e.key);
      if (action === 'left' || action === 'right') this.keys[action] = false;
    };
    this.onBlur = () => this.reset();

    target.addEventListener('keydown', this.onKeyDown);
    target.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }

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

  destroy() {
    this.target.removeEventListener('keydown', this.onKeyDown);
    this.target.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
  }
}
