import { t } from '../../i18n/index.ts';
import { buttonEl, el } from '../shared/dom.ts';
import { createLangButton } from '../shared/langButton.ts';
import { iconItem, listLink } from './listItems.ts';
import { createRepoSection } from './listRepos.ts';
import type { Contact, Profile, Repo, RepoStatus, Stack, StatusDetail } from '../../types.ts';
import type { RepoSectionState } from './listRepos.ts';

/** Seção fixa com título e lista; `fill` reescreve o conteúdo sem trocar a seção. */
function titledSection(titleId: string, listClass: string) {
  const section = el('section');
  section.setAttribute('aria-labelledby', titleId);
  function fill(title: string, items: HTMLElement[]) {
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
 * @param root elemento <main>
 * @param deps `iconFor` devolve o objeto do jogo, decorativo, ao lado de cada item
 */
export function createListMode(
  root: HTMLElement,
  initialProfile: Profile,
  {
    onClose,
    onToggleLang,
    iconFor = () => null,
  }: {
    onClose?: () => void;
    onToggleLang?: () => void;
    iconFor?: (type: 'stack' | 'contact', key: string) => HTMLElement | null;
  } = {},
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

  const stackItem = (s: Stack): HTMLElement =>
    iconItem(iconFor('stack', s.relic), el('strong', null, s.name), ` — ${s.description}`);

  /** Contato sem endereço seguro não entra na lista. */
  function contactItems(contact: Contact) {
    const link = listLink(contact.name, contact.url);
    return link ? [iconItem(iconFor('contact', contact.kind), link, ` — ${contact.handle}`)] : [];
  }

  /** Escreve todo o conteúdo dentro das seções, que são fixas: foco e rolagem sobrevivem à troca de idioma. */
  function build(repoChanges: Partial<RepoSectionState> = {}) {
    backBtn.textContent = t('hud.back');
    lang.relabel();
    header.replaceChildren(el('h1', null, profile.name), el('p', null, profile.summary));
    stacks.fill(t('list.stack'), profile.stacks.map(stackItem));
    contacts.fill(t('list.contact'), profile.contacts.flatMap(contactItems));
    projects.update(repoChanges);
  }

  /** Fechado: links fora da ordem de Tab (continuam acessíveis a leitores de tela). */
  function syncTabbable() {
    (root.querySelectorAll('a, button, summary') as NodeListOf<HTMLElement>).forEach((n) => {
      if (open) n.removeAttribute('tabindex');
      else n.tabIndex = -1;
    });
  }

  build();

  return {
    /** Reescreve tudo no idioma atual, com o conteúdo traduzido; aberto, filtro e foco ficam como estão. */
    relabel(newProfile: Profile, repos: Repo[]) {
      profile = newProfile;
      build({ repos });
    },
    setRepos(repos: Repo[], status?: RepoStatus) {
      projects.update({ repos, detail: null, ...(status && { status }) });
    },
    setStatus(status: RepoStatus, detail: StatusDetail | null = null) {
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
