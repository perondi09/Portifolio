function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** Segura enquanto o ponteiro estiver pressionado (teclas virtuais). */
function holdButton(btn, onChange) {
  const release = (e) => {
    if (btn.hasPointerCapture?.(e.pointerId)) btn.releasePointerCapture(e.pointerId);
    btn.classList.remove('is-down');
    onChange(false);
  };
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    btn.setPointerCapture?.(e.pointerId);
    btn.classList.add('is-down');
    onChange(true);
  });
  btn.addEventListener('pointerup', release);
  btn.addEventListener('pointercancel', release);
  btn.addEventListener('lostpointercapture', () => {
    btn.classList.remove('is-down');
    onChange(false);
  });
  btn.addEventListener('contextmenu', (e) => e.preventDefault());
}

/**
 * HUD em HTML sobre o canvas: título da zona, dica inicial, botão "Modo lista"
 * e controles de toque.
 * @param {HTMLElement} root
 * @param {{input: import('../engine/input.js').InputManager, onToggleList: ()=>void}} deps
 */
export function createHud(root, { input, onToggleList }) {
  const banner = el('div', 'zone-banner');
  banner.setAttribute('role', 'status');
  banner.setAttribute('aria-live', 'polite');

  const notice = el('p', 'hud-notice');
  notice.setAttribute('role', 'status');
  notice.hidden = true;

  const hint = el('p', 'hint', '← → / A D para andar · E para interagir');
  const listBtn = el('button', 'btn-list', 'Modo lista');
  listBtn.type = 'button';
  listBtn.setAttribute('aria-pressed', 'false');
  listBtn.addEventListener('click', onToggleList);

  const touch = el('div', 'touch-controls');
  touch.setAttribute('aria-label', 'Controles de toque');
  const left = el('button', 'touch-btn touch-left', '◀');
  const right = el('button', 'touch-btn touch-right', '▶');
  const act = el('button', 'touch-btn touch-action', '✋');
  left.setAttribute('aria-label', 'Andar para a esquerda');
  right.setAttribute('aria-label', 'Andar para a direita');
  act.setAttribute('aria-label', 'Interagir');
  for (const b of [left, right, act]) b.type = 'button';
  holdButton(left, (d) => input.setVirtual('left', d));
  holdButton(right, (d) => input.setVirtual('right', d));
  act.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    act.classList.add('is-down');
    input.queueInteract();
  });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) {
    act.addEventListener(ev, () => act.classList.remove('is-down'));
  }
  act.addEventListener('contextmenu', (e) => e.preventDefault());
  const pad = el('div', 'touch-pad');
  pad.append(left, right);
  touch.append(pad, act);

  root.append(banner, notice, hint, listBtn, touch);

  let bannerTimer = 0;
  let hintTimer = 0;
  let lastZone = '';

  return {
    /** Mostra o título da zona (fade in/out). Ignora repetições. */
    showZone(name) {
      if (name === lastZone) return;
      lastZone = name;
      banner.textContent = name;
      banner.classList.remove('is-visible');
      void banner.offsetWidth; // reinicia a transição
      banner.classList.add('is-visible');
      clearTimeout(bannerTimer);
      bannerTimer = setTimeout(() => banner.classList.remove('is-visible'), 2800);
    },
    /** Aviso pequeno e não bloqueante (ex.: dados em cache). `null` limpa. */
    setNotice(text) {
      notice.textContent = text ?? '';
      notice.hidden = !text;
    },
    /** Esmaece a dica depois do primeiro movimento. */
    dismissHint() {
      if (hintTimer || hint.classList.contains('is-gone')) return;
      hintTimer = setTimeout(() => hint.classList.add('is-gone'), 1200);
    },
    setListOpen(open) {
      listBtn.setAttribute('aria-pressed', String(open));
      listBtn.textContent = open ? 'Voltar ao jogo' : 'Modo lista';
    },
    setTouch(on) {
      root.classList.toggle('is-touch', on);
      hint.textContent = on
        ? '◀ ▶ para andar · ✋ para interagir'
        : '← → / A D para andar · E para interagir';
    },
    listButton: listBtn,
  };
}
