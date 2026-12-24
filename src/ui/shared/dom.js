/**
 * Cria um elemento com classe e texto opcionais (`textContent`, sem interpretar HTML).
 * @template {keyof HTMLElementTagNameMap} K
 * @param {K} tag
 * @param {string | null} [className]
 * @param {string} [text]
 * @returns {HTMLElementTagNameMap[K]}
 */
export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/**
 * `<button type="button">`: nunca envia formulário.
 * @param {string} className
 * @param {string} [text]
 */
export function buttonEl(className, text) {
  const node = el('button', className, text);
  node.type = 'button';
  return node;
}

/**
 * Faz o link abrir em nova aba, sem dar a ela acesso a esta página.
 * @param {HTMLAnchorElement} link
 */
export function openInNewTab(link) {
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
}
