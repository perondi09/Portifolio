/* global document */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { profileFor } from '../../../src/data/localize.ts';
import { setLang } from '../../../src/i18n/index.ts';
import { byClass, installFakeDom } from '../../helpers/fakeDom.js';

let createHud;
let createListMode;
let contentOf;

beforeAll(async () => {
  installFakeDom();
  ({ createHud } = await import('../../../src/ui/hud/hud.js'));
  ({ createListMode } = await import('../../../src/ui/list/listMode.js'));
  contentOf = await import('../../../src/ui/panel/panelContent.js');
});
afterEach(() => setLang('pt'));

const input = { setVirtual() {}, queueInteract() {} };

describe('HUD em dois idiomas', () => {
  const setup = () => {
    const root = document.createElement('div');
    const onToggleLang = vi.fn();
    const hud = createHud(root, {
      input,
      onToggleList() {},
      onToggleMotion() {},
      onToggleSound() {},
      onToggleLang,
    });
    return { root, hud, onToggleLang, one: (cls) => byClass(root, cls)[0] };
  };

  it('o botão mostra o idioma para o qual muda, com nome acessível nesse idioma', () => {
    const { one, onToggleLang } = setup();
    const btn = one('btn-lang');
    expect(btn.textContent).toBe('EN');
    expect(btn.lang).toBe('en');
    expect(btn.getAttribute('aria-label')).toBe('Switch to English (EN)');
    btn.click();
    expect(onToggleLang).toHaveBeenCalledOnce();
  });

  it('relabel troca todos os textos e mantém o estado', () => {
    const { root, hud, one } = setup();
    hud.setTouch(false);
    hud.setListOpen(true);
    hud.setSound(true);
    setLang('en');
    hud.relabel();
    expect(one('btn-lang').textContent).toBe('PT');
    expect(one('btn-lang').getAttribute('aria-label')).toBe('Mudar para português (PT)');
    expect(one('btn-list').textContent).toBe('Back to game');
    expect(one('btn-list').getAttribute('aria-pressed')).toBe('true');
    expect(one('btn-sound').getAttribute('aria-label')).toBe('Ambient sound');
    expect(one('btn-sound').getAttribute('aria-pressed')).toBe('true');
    expect(one('btn-motion').title).toBe('Stop animations');
    expect(one('hint').text).toMatch(/to walk/);
    expect(one('touch-left').getAttribute('aria-label')).toBe('Walk left');
    expect(root.text).not.toMatch(/andar|Modo|Voltar/);
  });

  it('as setas da dica são desenhos com nome, no teclado e no toque', () => {
    const { hud, one } = setup();
    for (const touch of [false, true]) {
      hud.setTouch(touch);
      const arrows = byClass(one('hint'), 'hint-arrow');
      expect(arrows.map((a) => a.getAttribute('aria-label'))).toEqual([
        'seta para a esquerda',
        'seta para a direita',
      ]);
      expect(one('hint').text).toMatch(/para andar/);
      expect(one('hint').text).not.toMatch(/[{}←→◀▶]/);
    }
  });

  it('o nome da zona muda sem repetir o banner', () => {
    vi.useFakeTimers();
    const { hud, one } = setup();
    hud.showZone('Torre do mensageiro');
    vi.runAllTimers();
    hud.renameZone('Messenger’s tower');
    expect(one('zone-banner').textContent).toBe('Messenger’s tower');
    expect(one('zone-banner').classList.contains('is-visible')).toBe(false);
    hud.showZone('Messenger’s tower');
    expect(one('zone-banner').classList.contains('is-visible')).toBe(false);
    vi.useRealTimers();
  });
});

describe('modo lista em dois idiomas', () => {
  const repo = (name, language, extra) => ({
    name,
    language,
    url: `https://x.dev/${name}`,
    ...extra,
  });
  const repos = [
    repo('A', 'Java', { featured: true, topics: ['x'], description: 'um' }),
    repo('B', ''),
    repo('C', 'Java', { homepage: 'https://c.dev' }),
  ];
  const setup = () => {
    const root = document.createElement('main');
    const onToggleLang = vi.fn();
    const mode = createListMode(root, profileFor('pt'), { onToggleLang });
    return { root, mode, onToggleLang };
  };
  const lang = (root, key) => byClass(root, 'lang-btn').find((b) => b.dataset.lang === key);

  it('troca os textos mantendo aberto, o filtro e os próprios botões do topo', () => {
    const { root, mode, onToggleLang } = setup();
    mode.setRepos(repos, 'ready');
    mode.open();
    expect(lang(root, 'other').textContent).toBe('Outras (1)');
    lang(root, 'other').click();
    const toggle = byClass(root, 'list-lang')[0];
    const back = byClass(root, 'list-back')[0];
    toggle.click();
    expect(onToggleLang).toHaveBeenCalledOnce();

    setLang('en');
    mode.relabel(profileFor('en'), repos);
    expect(mode.isOpen()).toBe(true);
    expect(byClass(root, 'list-lang')[0]).toBe(toggle); // o foco não se perde
    expect(byClass(root, 'list-back')[0]).toBe(back);
    expect(toggle.textContent).toBe('PT');
    expect(back.textContent).toBe('Back to game');
    expect(lang(root, 'other').textContent).toBe('Other (1)');
    expect(lang(root, 'other').getAttribute('aria-pressed')).toBe('true');
    expect(byClass(root, 'list-count')[0].textContent).toBe('1 repository');
    expect(root.text).toContain('Software Engineer');
    expect(root.text).toContain('No description');
    expect(root.text).not.toMatch(/Projetos|Contato|Voltar|Sem descrição/);

    lang(root, 'all').click();
    expect(root.text).toContain('Featured');
    expect(root.text).toContain('Topics: x');
    expect(root.text).toContain('View code');
    expect(root.text).toContain('Visit');
  });

  it('mantém a lista expandida e o grupo de forks aberto ao trocar de idioma', () => {
    const { root, mode } = setup();
    const many = [
      ...Array.from({ length: 9 }, (_, i) => repo(`p${i}`, 'Java')),
      repo('f', 'C#', { fork: true }),
    ];
    mode.setRepos(many, 'ready');
    byClass(root, 'list-more')[0].click();
    const group = byClass(root, 'list-forks')[0];
    group.open = true;

    setLang('en');
    mode.relabel(profileFor('en'), many);
    expect(byClass(root, 'repo-card')).toHaveLength(10);
    expect(byClass(root, 'list-more')).toHaveLength(0);
    expect(byClass(root, 'list-forks')[0]).toBe(group);
    expect(group.open).toBe(true);
    expect(group.children[0].textContent).toBe('Studies and forks (1)');
  });

  it('o erro da API também muda de idioma', async () => {
    const { applyRepoError } = await import('../../../src/game/projects/repoStatus.ts');
    const { root, mode } = setup();
    applyRepoError({ setReposStatus: mode.setStatus }, new Error('x'));
    expect(root.text).toContain('Não foi possível carregar os projetos.');
    setLang('en');
    mode.relabel(profileFor('en'), []);
    expect(root.text).toContain('Could not load the projects.');
    expect(root.text).toContain('See repositories on GitHub');
  });
});

describe('caixas em inglês', () => {
  it('nenhum texto em português sobra', () => {
    setLang('en');
    const p = profileFor('en');
    const contents = [
      contentOf.aboutContent(),
      contentOf.restContent(p),
      ...p.stacks.map((s) => contentOf.relicContent(s)),
      ...p.contacts.map((c) => contentOf.contactContent(c)),
      contentOf.moreContent({ status: 'ready', remaining: 17, total: 19 }),
      contentOf.moreContent({ status: 'ready', remaining: 1 }),
      contentOf.moreContent({ status: 'ready', remaining: 0 }),
      contentOf.moreContent({ status: 'loading', remaining: 0 }),
      contentOf.moreContent({ status: 'error', remaining: 0 }),
      contentOf.repoContent({
        name: 'x',
        stars: 2,
        fork: true,
        url: 'https://x.dev',
        pushedAt: '2026-03-10T12:00:00Z',
      }),
    ];
    // São Paulo é nome próprio: fica igual em inglês
    const text = JSON.stringify([contents, contents.map(contentOf.helpHints)]).replaceAll(
      'São Paulo',
      '',
    );
    expect(text).not.toMatch(
      /[ãõçáíóúâêô]|\b(de|do|da|para|projeto|projetos|Abrir|Ver|Fechar|Fale|Toque|Relíquia)\b/i,
    );
    expect(contents.at(-1).meta).toBe('Fork · Updated Mar 10, 2026');
    expect(contents.at(-1).header.aria).toBe('2 stars');
  });
});
