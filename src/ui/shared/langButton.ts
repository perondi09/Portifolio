import { otherLang, tIn } from '../../i18n/index.ts';
import { buttonEl } from './dom.ts';

/** Botão de idioma: mostra a sigla do idioma para o qual muda e se descreve nele. */
export function createLangButton(
  className: string,
  onClick?: () => void,
): { button: HTMLButtonElement; relabel: () => void } {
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
