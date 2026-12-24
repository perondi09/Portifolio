import { t } from '../../i18n/index.js';
import { el } from '../shared/dom.js';
import { TYPE_DELAY_MS, typeDuration, typedChars } from './typewriter.js';

const FINISH_SLACK_MS = 50; // folga para o último quadro da animação

/**
 * Escreve a descrição letra por letra, um parágrafo depois do outro. O texto inteiro já está na página, só
 * transparente: o leitor de tela lê tudo e a caixa não muda de tamanho. Devolve `finish()`, que completa na
 * hora e diz se ainda faltava texto.
 * @param {HTMLElement} dialog
 */
export function typeDescription(dialog) {
  const keys = /** @type {HTMLElement} */ (dialog.querySelector('.prompt-keys'));
  const touch = /** @type {HTMLElement} */ (dialog.querySelector('.prompt-touch'));
  const hints = [keys.textContent, touch.textContent];
  let length = 0;
  const parts = /** @type {HTMLElement[]} */ ([...dialog.querySelectorAll('.panel-desc')]).map(
    (node) => {
      const text = node.textContent;
      const from = length;
      length += text.length;
      const shown = document.createTextNode('');
      const rest = el('span', 'is-untyped', text);
      node.replaceChildren(shown, rest);
      return { node, text, from, shown, rest };
    },
  );
  let timer = 0;
  let raf = 0;
  let done = false;

  function finish() {
    if (done) return false;
    done = true;
    clearTimeout(timer);
    cancelAnimationFrame(raf);
    for (const { node, text } of parts) node.replaceChildren(text);
    [keys.textContent, touch.textContent] = hints;
    dialog.classList.remove('is-opening');
    return true;
  }

  keys.textContent = t('panel.keysSkip');
  touch.textContent = t('panel.touchSkip');
  dialog.classList.add('is-opening');

  /** @type {number | null} */
  let start = null;
  /** @param {number} now */
  function step(now) {
    start ??= now;
    const typed = typedChars(now - start, length);
    for (const { text, from, shown, rest } of parts) {
      const n = Math.max(0, typed - from);
      shown.data = text.slice(0, n);
      rest.textContent = text.slice(n);
    }
    raf = requestAnimationFrame(step);
  }
  raf = requestAnimationFrame(step);
  timer = setTimeout(finish, TYPE_DELAY_MS + typeDuration(length) + FINISH_SLACK_MS);
  return finish;
}
