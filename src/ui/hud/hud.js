import { t } from '../../i18n/index.ts';
import { buttonEl, el } from '../shared/dom.js';
import { createLangButton } from '../shared/langButton.js';

/** @import { TextKey } from '../../types.ts' */

const BANNER_MS = 2800; // tempo do título da zona na tela
const HINT_FADE_DELAY_MS = 1200;

/**
 * Desenhos que entram no meio da dica: classe do CSS e nome para leitor de tela.
 * @type {Record<string, [className: string, label: TextKey]>}
 */
const HINT_ICONS = {
  left: ['hint-arrow is-left', 'hud.arrowLeft'],
  right: ['hint-arrow', 'hud.arrowRight'],
  hand: ['hint-hand', 'hud.hand'],
};

/**
 * Texto com `{left}`, `{right}` e `{hand}` trocados por ícones: a fonte pixel não tem setas.
 * @param {string} text
 */
function withIcons(text) {
  return text.split(/\{(\w+)\}/).map((part, i) => {
    if (i % 2 === 0) return part;
    const [className, label] = HINT_ICONS[part];
    const icon = el('span', className);
    icon.setAttribute('role', 'img');
    icon.setAttribute('aria-label', t(label));
    return icon;
  });
}

/**
 * Segura enquanto o ponteiro estiver pressionado (teclas virtuais).
 * @param {HTMLElement} btn
 * @param {(down: boolean) => void} onChange
 */
function holdButton(btn, onChange) {
  /** @type {(e: PointerEvent) => void} */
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
 * Botão quadrado só com ícone (a imagem vem do CSS); `aria-pressed` diz se está ligado.
 * @param {string} className
 * @param {(() => void) | null} onClick
 */
function iconButton(className, onClick) {
  const btn = buttonEl(`btn-icon ${className}`);
  btn.setAttribute('aria-pressed', 'false');
  btn.addEventListener('click', /** @type {() => void} */ (onClick));
  return btn;
}

/**
 * @param {HTMLElement} btn
 * @param {string} label
 */
function nameButton(btn, label) {
  btn.title = label;
  btn.setAttribute('aria-label', label);
}

/**
 * HUD em HTML sobre o canvas: título da zona, dica inicial, botões (som, parar animações, idioma
 * e "Modo lista") e controles de toque. Guarda o estado de cada parte para reescrever tudo em `relabel()`.
 * @param {HTMLElement} root
 * @param {{input: import('../../engine/input.ts').InputManager, onToggleList: ()=>void,
 *  onToggleMotion: ()=>void, onToggleLang: ()=>void, onToggleSound: (()=>void)|null}} deps `null` = navegador sem áudio
 */
export function createHud(
  root,
  { input, onToggleList, onToggleMotion, onToggleLang, onToggleSound },
) {
  const banner = el('div', 'zone-banner');
  banner.setAttribute('role', 'status');
  banner.setAttribute('aria-live', 'polite');

  const notice = el('p', 'hud-notice');
  notice.setAttribute('role', 'status');
  notice.hidden = true;

  const hint = el('p', 'hint');
  const listBtn = buttonEl('btn-list');
  listBtn.setAttribute('aria-pressed', 'false');
  listBtn.addEventListener('click', onToggleList);

  const motionBtn = iconButton('btn-motion', onToggleMotion);
  const bar = el('div', 'hud-bar');
  const soundBtn = iconButton('btn-sound', onToggleSound);
  const lang = createLangButton('btn-lang', onToggleLang);
  bar.append(...(onToggleSound ? [soundBtn] : []), motionBtn, lang.button, listBtn);

  const touch = el('div', 'touch-controls');
  const left = buttonEl('touch-btn touch-left');
  const right = buttonEl('touch-btn touch-right');
  const act = buttonEl('touch-btn touch-action');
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

  root.append(banner, hint, notice, bar, touch); // o aviso espera a dica sair (CSS)

  let bannerTimer = 0;
  let hintTimer = 0;
  let lastZone = '';
  let listOpen = false;
  let isTouch = false;

  function showListLabel() {
    listBtn.textContent = t(listOpen ? 'hud.back' : 'hud.list');
  }

  function showHint() {
    hint.replaceChildren(...withIcons(t(isTouch ? 'hud.hintTouch' : 'hud.hintKeys')));
  }

  /** Escreve (ou reescreve, ao trocar de idioma) todos os textos fixos, sem mexer no estado. */
  function relabel() {
    lang.relabel();
    nameButton(motionBtn, t('hud.motion'));
    nameButton(soundBtn, t('hud.sound'));
    touch.setAttribute('aria-label', t('touch.group'));
    left.setAttribute('aria-label', t('touch.left'));
    right.setAttribute('aria-label', t('touch.right'));
    act.setAttribute('aria-label', t('touch.act'));
    showListLabel();
    showHint();
  }

  relabel();

  return {
    relabel,
    /**
     * O nome da zona atual em outro idioma, sem mostrar o banner de novo.
     * @param {string} name
     */
    renameZone(name) {
      lastZone = name;
      banner.textContent = name;
    },
    /**
     * Mostra o título da zona (fade in/out). Ignora repetições.
     * @param {string} name
     */
    showZone(name) {
      if (name === lastZone) return;
      lastZone = name;
      banner.textContent = name;
      banner.classList.remove('is-visible');
      void banner.offsetWidth; // reinicia a transição
      banner.classList.add('is-visible');
      clearTimeout(bannerTimer);
      bannerTimer = setTimeout(() => banner.classList.remove('is-visible'), BANNER_MS);
    },
    /**
     * Aviso pequeno e não bloqueante (ex.: dados em cache). `null` limpa.
     * @param {string | null} text
     */
    setNotice(text) {
      notice.textContent = text ?? '';
      notice.hidden = !text;
    },
    /** Esmaece a dica depois do primeiro movimento. */
    dismissHint() {
      if (hintTimer || hint.classList.contains('is-gone')) return;
      hintTimer = setTimeout(() => hint.classList.add('is-gone'), HINT_FADE_DELAY_MS);
    },
    /** @param {boolean} open */
    setListOpen(open) {
      listOpen = open;
      listBtn.setAttribute('aria-pressed', String(open));
      showListLabel();
    },
    /**
     * O mundo está parado pelo botão de movimento.
     * @param {boolean} still
     */
    setStill(still) {
      motionBtn.setAttribute('aria-pressed', String(still));
    },
    /** @param {boolean} on */
    setSound(on) {
      soundBtn.setAttribute('aria-pressed', String(on));
    },
    /** @param {boolean} on */
    setTouch(on) {
      isTouch = on;
      root.classList.toggle('is-touch', on);
      showHint();
    },
    /** Borda das setas de toque na tela (px CSS); `null` quando não aparecem. */
    touchPad() {
      if (!isTouch) return null;
      const { right: edge, top } = pad.getBoundingClientRect();
      return { right: edge, top };
    },
    listButton: listBtn,
  };
}
