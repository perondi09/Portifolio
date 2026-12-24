const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Mantém o Tab dentro de `container`: do último elemento volta ao primeiro, e vice-versa com Shift. */
export function trapTab(e: KeyboardEvent, container: HTMLElement) {
  const nodes = [...container.querySelectorAll(FOCUSABLE)] as HTMLElement[];
  if (nodes.length === 0) return;
  const first = nodes[0];
  const last = nodes.at(-1);
  const current = document.activeElement;
  let target = null;
  if (e.shiftKey && (current === first || !container.contains(current))) target = last;
  else if (!e.shiftKey && current === last) target = first;
  if (!target) return;
  e.preventDefault();
  target.focus();
}
