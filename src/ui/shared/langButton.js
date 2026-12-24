import { otherLang, tIn } from '../../i18n/index.ts';
import { buttonEl } from './dom.js';

/**
 * Botão de idioma: mostra a sigla do idioma para o qual muda e se descreve nele.
 * @returns {{button: HTMLButtonElement, relabel: () => void}}
 * @param {string} className
 * @param {() => void} [onClick]
 */
export function createLangButton(className, onClick) {
  const button = buttonEl(className);
  button.addEventListener('click', () => onClick?.());

  function relabel() {
    const lang = otherLang();
    const label = tIn(lang, 'lang.switchTo');
    button.lang = lang;
    button.textContent = tIn(lang, 'lang.code');
    button.title = label;
    button.setAttribute('aria-label', label);
  }

  relabel();
  return { button, relabel };
}
