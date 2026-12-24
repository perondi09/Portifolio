/* global document */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { captureFor } from '../../../../src/art/captures.ts';
import { profileFor } from '../../../../src/data/localize.ts';
import { setLang } from '../../../../src/i18n/index.ts';
import { installDialogDom } from '../../../helpers/dialogDom.js';
import { byClass } from '../../../helpers/fakeDom.js';

let dom;
let createPanels;
let helpHints;
let repoContent;
let Tomb;
let renderPanel;
beforeAll(async () => {
  dom = installDialogDom();
  ({ createPanels } = await import('../../../../src/ui/panel/panels.js'));
  ({ helpHints, repoContent } = await import('../../../../src/ui/panel/panelContent.js'));
  ({ renderPanel } = await import('../../../../src/ui/panel/panelView.js'));
  ({ Tomb } = await import('../../../../src/game/entities/index.ts'));
});
afterEach(() => setLang('pt'));

const repo = {
  name: 'BeShuffle',
  description: 'Jukebox de álbuns.',
  language: 'Java',
  stars: 3,
  topics: ['react'],
  url: 'https://github.com/perondi09/BeShuffle',
  homepage: 'https://example.com',
};
const details = (lang = 'pt') => profileFor(lang).projects.beshuffle;
const labels = (c) => c.buttons.map((b) => b.label);
const detailsPage = (r = repo, lang) => repoContent(r, details(lang)).buttons[0].page();

describe('conteúdo da página de detalhes', () => {
  it('sem detalhes a caixa do repositório não muda', () => {
    expect(labels(repoContent(repo))).toEqual(['Ver código', 'Acessar']);
    expect(repoContent(repo, undefined)).toEqual(repoContent(repo));
  });

  it('com detalhes só ganha o botão "Detalhes"', () => {
    const { buttons, ...rest } = repoContent(repo, details());
    const { buttons: plain, ...same } = repoContent(repo);
    expect(rest).toEqual(same);
    expect(buttons[0]).toMatchObject({ label: 'Detalhes', variant: 'secondary' });
    expect(buttons.slice(1)).toEqual(plain);
  });

  it('traz a captura, um texto só e as mesmas saídas', () => {
    const c = detailsPage();
    expect(c).toMatchObject({ kind: 'project', title: 'BeShuffle', kicker: 'Java', tags: [] });
    expect(c.image).toEqual({
      sprite: captureFor('beshuffle'),
      alt: 'Captura em pixel art de BeShuffle',
    });
    expect(c.description).toBe(details());
    expect(labels(c)).toEqual(['Voltar', 'Ver código', 'Acessar']);
    expect(labels(c.buttons[0].page())).toEqual(['Detalhes', 'Ver código', 'Acessar']);
  });

  it('sem estrelas, a contagem não aparece na caixa nem nos detalhes', () => {
    const none = { ...repo, stars: 0 };
    expect(detailsPage(none).header).toBeNull();
    const pairs = (content) => byClass(renderPanel(content).dialog, 'panel-pair').length;
    expect(pairs(repoContent(none))).toBe(0);
    expect(pairs(detailsPage(none))).toBe(0);
    expect(pairs(repoContent(repo))).toBe(1);
  });

  it('descarta endereços inseguros também nesta página', () => {
    const c = detailsPage({ ...repo, url: 'javascript:alert(1)', homepage: 'data:text/html,x' });
    expect(labels(c)).toEqual(['Voltar']);
  });

  it('fala inglês', () => {
    setLang('en');
    const c = detailsPage(repo, 'en');
    expect(labels(c)).toEqual(['Back', 'View code', 'Visit']);
    expect(c.image.alt).toBe('Pixel art screenshot of BeShuffle');
    expect(c.description).toMatch(/^BeShuffle is for anyone/);
    expect(labels(c.buttons[0].page())[0]).toBe('Details');
  });

  it('as dicas não prometem confirmar: o foco está em "Voltar"', () => {
    expect(helpHints(detailsPage()).keys).toBe('Esc : Fechar');
  });

  it('o túmulo usa os detalhes do perfil, sem diferenciar maiúsculas', () => {
    const open = (name) => Tomb.panel({ repo: { ...repo, name } }, { profile: profileFor('pt') });
    expect(labels(open('BeShuffle'))[0]).toBe('Detalhes');
    expect(labels(open('Portifolio'))[0]).toBe('Detalhes');
    for (const name of ['PetFinder', 'constructor'])
      expect(labels(open(name))).toEqual(['Ver código', 'Acessar']);
  });
});

describe('virar a página', () => {
  const emblem = captureFor('portifolio');
  let box;
  let opts;
  const dialog = () => dom.root.children.at(-1).firstElementChild;
  const focused = () => document.activeElement.text;
  const pageButton = () => dialog().querySelector('[data-page]');

  beforeEach(() => {
    vi.useFakeTimers();
    opts = { onOpen: vi.fn(), onClose: vi.fn(), animate: vi.fn(() => true), background: [{}] };
    opts.restoreFocus = document.createElement('main');
    document.activeElement = null;
    box = createPanels(dom.root, opts);
    box.open({ ...repoContent(repo, details()), emblem });
  });
  afterEach(() => {
    box.close(false);
    vi.useRealTimers();
  });

  it('abre como sempre: foco em "Acessar" e texto sendo escrito', () => {
    expect(focused()).toBe('Acessar');
    expect(dialog().classList.contains('is-opening')).toBe(true);
  });

  it('vai e volta com o foco no botão da outra página', () => {
    pageButton().click();
    expect(focused()).toBe('Voltar');
    expect(
      dialog()
        .querySelectorAll('.panel-desc')
        .map((n) => n.text),
    ).toEqual([details()]);
    expect(dialog().querySelectorAll('h3')).toHaveLength(0);
    const canvas = dialog().querySelector('.panel-capture');
    expect(canvas.attrs).toMatchObject({
      role: 'img',
      'aria-label': 'Captura em pixel art de BeShuffle',
    });
    expect(canvas.attrs).not.toHaveProperty('aria-hidden');
    expect(dialog().querySelector('.is-triple')).not.toBeNull();
    dom.press('Enter');
    expect(focused()).toBe('Detalhes');
    expect(dom.root.children).toHaveLength(1);
  });

  it('não conta como nova visita e mantém o fundo inerte e o objeto no altar', () => {
    pageButton().click();
    pageButton().click();
    expect(opts.onOpen).toHaveBeenCalledTimes(1);
    expect(opts.onClose).not.toHaveBeenCalled();
    expect(opts.background[0].inert).toBe(true);
    expect(dialog().querySelector('.panel-emblem')).not.toBeNull();
    expect(dialog().style.vars['--altar']).toBe(String(emblem.height));
  });

  it('a captura vem antes do texto', () => {
    pageButton().click();
    const order = dialog()
      .querySelector('.panel-body')
      .children.map((n) => n.className);
    expect(order).toEqual(['panel-title', 'panel-rule', 'panel-capture', 'panel-desc']);
  });

  it('o miolo não repete a classe da janela: o CSS dele esticaria a caixa inteira', () => {
    pageButton().click();
    expect(dialog().className.split(' ')).toContain('panel-project');
    expect(dialog().querySelectorAll('.panel-project')).toHaveLength(0);
  });

  it('o texto não é escrito de novo', () => {
    pageButton().click();
    expect(dialog().classList.contains('is-opening')).toBe(false);
    pageButton().click();
    expect(dialog().classList.contains('is-opening')).toBe(false);
    expect(dialog().querySelector('.is-untyped')).toBeNull();
    expect(opts.animate).toHaveBeenCalledTimes(1);
  });

  it('Espaço durante a escrita só completa o texto; depois vira a página', () => {
    pageButton().focus();
    dom.press(' ');
    expect(focused()).toBe('Detalhes');
    expect(dialog().classList.contains('is-opening')).toBe(false);
    dom.press(' ');
    expect(focused()).toBe('Voltar');
  });

  it('tecla segurada não vira a página de volta', () => {
    pageButton().focus();
    dom.press('Enter');
    dom.press('Enter', { repeat: true });
    expect(focused()).toBe('Voltar');
  });

  it.each([0, 1, 2])('Esc fecha depois de %i viradas e devolve o foco', (turns) => {
    for (let i = 0; i < turns; i++) pageButton().click();
    dom.press('Escape');
    expect(box.isOpen()).toBe(false);
    expect(dom.root.children).toHaveLength(0);
    expect(opts.onClose).toHaveBeenCalledTimes(1);
    expect(opts.background[0].inert).toBe(false);
    expect(document.activeElement).toBe(opts.restoreFocus);
  });

  it('o X da segunda página também fecha', () => {
    pageButton().click();
    dialog().querySelector('.panel-close').click();
    expect(box.isOpen()).toBe(false);
  });

  it('o fundo guarda a altura do objeto, contrapeso que centra a caixa, em todas as páginas', () => {
    const weight = () => dom.root.children[0].style.vars['--altar'];
    expect(weight()).toBe(String(emblem.height));
    pageButton().click();
    expect(weight()).toBe(String(emblem.height));
  });
});
