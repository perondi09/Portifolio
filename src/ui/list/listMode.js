import { t } from '../../i18n/index.ts';
import { buttonEl, el } from '../shared/dom.js';
import { createLangButton } from '../shared/langButton.js';
import { iconItem, listLink } from './listItems.js';
import { createRepoSection } from './listRepos.js';

/** @import { Contact, Profile, Repo, RepoStatus, Stack, StatusDetail } from '../../types.ts' */
/** @import { RepoSectionState } from './listRepos.js' */

/**
 * Seção fixa com título e lista; `fill` reescreve o conteúdo sem trocar a seção.
 * @param {string} titleId
 * @param {string} listClass
 */
function titledSection(titleId, listClass) {
  const section = el('section');
  section.setAttribute('aria-labelledby', titleId);
  /**
   * @param {string} title
   * @param {HTMLElement[]} items
   */
  function fill(title, items) {
    const heading = el('h2', null, title);
    heading.id = titleId;
    const list = el('ul', listClass);
    list.append(...items);
    section.replaceChildren(heading, list);
  }
  return { section, fill };
}

/**
 * Versão semântica de todo o conteúdo ("Modo lista"). Sempre presente no DOM:
 * fechada fica visualmente oculta (leitores de tela continuam lendo); aberta cobre o jogo.
 * @param {HTMLElement} root elemento <main>
 * @param {Profile} initialProfile
 * @param {{onClose?:()=>void, onToggleLang?:()=>void, iconFor?:(type:'stack'|'contact', key:string)=>HTMLElement|null}} [deps]
 *  `iconFor` devolve o objeto do jogo, decorativo, ao lado de cada item
 */
export function createListMode(
  root,
  initialProfile,
  { onClose, onToggleLang, iconFor = () => null } = {},
) {
  root.classList.add('list-mode');
  let profile = initialProfile;
  let open = false;

  const backBtn = buttonEl('btn btn-secondary list-back');
  backBtn.addEventListener('click', () => onClose?.());
  const lang = createLangButton('btn btn-secondary list-lang', onToggleLang);
  const topBar = el('div', 'list-top');
  topBar.append(backBtn, lang.button);

  const header = el('header');
  const stacks = titledSection('list-stacks-title', 'list-stacks');
  const projects = createRepoSection({ onRender: syncTabbable });
  const contacts = titledSection('list-contacts-title', 'list-contacts');
  root.replaceChildren(topBar, header, stacks.section, projects.section, contacts.section);

  /** @type {(s: Stack) => HTMLElement} */
  const stackItem = (s) =>
    iconItem(iconFor('stack', s.relic), el('strong', null, s.name), ` — ${s.description}`);

  /**
   * Contato sem endereço seguro não entra na lista.
   * @param {Contact} contact
   */
  function contactItems(contact) {
    const link = listLink(contact.name, contact.url);
    return link ? [iconItem(iconFor('contact', contact.kind), link, ` — ${contact.handle}`)] : [];
  }

  /**
   * Escreve todo o conteúdo dentro das seções, que são fixas: foco e rolagem sobrevivem à troca de idioma.
   * @param {Partial<RepoSectionState>} [repoChanges]
   */
  function build(repoChanges = {}) {
    backBtn.textContent = t('hud.back');
    lang.relabel();
    header.replaceChildren(el('h1', null, profile.name), el('p', null, profile.summary));
    stacks.fill(t('list.stack'), profile.stacks.map(stackItem));
    contacts.fill(t('list.contact'), profile.contacts.flatMap(contactItems));
    projects.update(repoChanges);
  }

  /** Fechado: links fora da ordem de Tab (continuam acessíveis a leitores de tela). */
  function syncTabbable() {
    /** @type {NodeListOf<HTMLElement>} */ (root.querySelectorAll('a, button, summary')).forEach(
      (n) => {
        if (open) n.removeAttribute('tabindex');
        else n.tabIndex = -1;
      },
    );
  }

  build();

  return {
    /**
     * Reescreve tudo no idioma atual, com o conteúdo traduzido; aberto, filtro e foco ficam como estão.
     * @param {Profile} newProfile
     * @param {Repo[]} repos
     */
    relabel(newProfile, repos) {
      profile = newProfile;
      build({ repos });
    },
    /**
     * @param {Repo[]} repos
     * @param {RepoStatus} [status]
     */
    setRepos(repos, status) {
      projects.update({ repos, detail: null, ...(status && { status }) });
    },
    /**
     * @param {RepoStatus} status
     * @param {StatusDetail | null} [detail]
     */
    setStatus(status, detail = null) {
      projects.update({ status, detail });
    },
    open() {
      open = true;
      root.classList.add('is-open');
      syncTabbable();
      backBtn.focus({ preventScroll: true });
      root.scrollTop = 0;
    },
    close() {
      open = false;
      root.classList.remove('is-open');
      syncTabbable();
    },
    isOpen: () => open,
  };
}
