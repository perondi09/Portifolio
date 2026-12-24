import { t } from '../../i18n/index.ts';
import { el } from '../shared/dom.ts';
import { TYPE_DELAY_MS, typeDuration, typedChars } from './typewriter.ts';

const FINISH_SLACK_MS = 50; // folga para o último quadro da animação

/**
 * Escreve a descrição letra por letra, um parágrafo depois do outro. O texto inteiro já está na página, só
 * transparente: o leitor de tela lê tudo e a caixa não muda de tamanho. Devolve `finish()`, que completa na
 * hora e diz se ainda faltava texto.
 */
export function typeDescription(dialog: HTMLElement) {
  const keys = dialog.querySelector('.prompt-keys') as HTMLElement;
  const touch = dialog.querySelector('.prompt-touch') as HTMLElement;
  const hints = [keys.textContent, touch.textContent];
  let length = 0;
  const parts = ([...dialog.querySelectorAll('.panel-desc')] as HTMLElement[]).map((node) => {
    const text = node.textContent;
    const from = length;
    length += text.length;
    const shown = document.createTextNode('');
    const rest = el('span', 'is-untyped', text);
    node.replaceChildren(shown, rest);
    return { node, text, from, shown, rest };
  });
  let timer: number | ReturnType<typeof setTimeout> = 0;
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

  let start: number | null = null;
  function step(now: number) {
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
