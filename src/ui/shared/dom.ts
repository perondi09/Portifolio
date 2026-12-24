/** Cria um elemento com classe e texto opcionais (`textContent`, sem interpretar HTML). */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string | null,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** `<button type="button">`: nunca envia formulário. */
export function buttonEl(className: string, text?: string) {
  const node = el('button', className, text);
  node.type = 'button';
  return node;
}

/** Faz o link abrir em nova aba, sem dar a ela acesso a esta página. */
export function openInNewTab(link: HTMLAnchorElement) {
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
}
