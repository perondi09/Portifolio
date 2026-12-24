const SETTLE_MS = 350; // depois de a caixa abrir, tempo em que um segundo toque ainda é o da interação
const ACTIONS = '.btn, .panel-tag-link';

/**
 * No celular, o botão da caixa aparece onde estava a mão: um segundo toque ali abriria o link sem querer.
 * Um toque só aciona botões e links de `container` se começou nele, com o texto já completo e a caixa
 * assentada; senão, apenas completa o texto. Fora da caixa (no próprio `container`), o toque só conta depois
 * de ela assentar. Teclado e leitor de tela (`detail` 0) passam direto.
 * @param {HTMLElement} container
 * @param {{finishText: () => boolean, onOutside: () => void}} actions `finishText` completa o texto e diz se
 *  ainda faltava escrever; `onOutside` recebe o toque fora da caixa
 */
export function guardPresses(container, { finishText, onOutside }) {
  const openedAt = performance.now();
  let accepted = false;

  container.addEventListener(
    'pointerdown',
    (e) => {
      const settled = performance.now() - openedAt >= SETTLE_MS;
      if (e.target === container) {
        if (settled) onOutside();
        return;
      }
      const wasTyping = finishText();
      accepted = settled && !wasTyping;
    },
    true,
  );
  container.addEventListener(
    'click',
    (e) => {
      const allowed = accepted || e.detail === 0;
      accepted = false;
      if (allowed || !(/** @type {Element} */ (e.target).closest(ACTIONS))) return;
      e.preventDefault();
      e.stopPropagation();
    },
    true,
  );
}
