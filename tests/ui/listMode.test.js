import { beforeAll, describe, expect, it } from 'vitest';
import { byClass, installFakeDom } from '../helpers/fakeDom.js';

let createListMode;

beforeAll(async () => {
  installFakeDom();
  ({ createListMode } = await import('../../src/ui/listMode.js'));
});

const profile = { name: 'N', title: 'T', summary: 'S', stacks: [], contacts: [] };
const repo = (name, language, extra = {}) => ({
  name,
  description: `desc ${name}`,
  language,
  stars: 1,
  topics: ['a', 'b'],
  url: `https://github.com/x/${name}`,
  homepage: '',
  featured: false,
  ...extra,
});
const repos = [
  repo('BeShuffle', 'TypeScript', { featured: true, homepage: 'https://be.example' }),
  repo('Portifolio', 'JavaScript', { featured: true }),
  repo('api', 'Java', { homepage: 'https://api.example' }),
  repo('lib', 'Java'),
  repo('app', 'C#'),
];

function setup(list = repos, status = 'ready') {
  const root = globalThis.document.createElement('main');
  const mode = createListMode(root, profile);
  mode.setRepos(list, status);
  return { root, mode };
}
const pressed = (root) =>
  byClass(root, 'lang-btn').filter((b) => b.getAttribute('aria-pressed') === 'true');

describe('modo lista: destaque x compacto', () => {
  it('destaques em blocos completos (badge, tópicos); demais em cartões compactos, todos visíveis', () => {
    const { root } = setup();
    expect(byClass(root, 'list-featured')[0].children).toHaveLength(2);
    const featured = byClass(root, 'list-featured')[0].children[0];
    expect(featured.text).toContain('Destaque');
    expect(featured.text).toContain('Tópicos: a, b');
    const cards = byClass(root, 'repo-card');
    expect(cards).toHaveLength(3);
    expect(cards[0].text).not.toContain('Tópicos');
    expect(cards[0].text).not.toContain('Destaque');
    expect(byClass(cards[0], 'list-link').map((a) => a.textContent)).toEqual([
      'Ver código',
      'Acessar',
    ]);
    expect(byClass(cards[1], 'list-link').map((a) => a.textContent)).toEqual(['Ver código']);
  });

  it('anuncia a contagem em região aria-live', () => {
    const { root } = setup();
    const status = byClass(root, 'list-count')[0];
    expect(status.getAttribute('aria-live')).toBe('polite');
    expect(status.getAttribute('role')).toBe('status');
    expect(status.textContent).toBe('5 repositórios');
  });
});

describe('modo lista: filtro de linguagem', () => {
  it('um botão por linguagem com contagem, "Todas" pressionado no início', () => {
    const { root } = setup();
    const labels = byClass(root, 'lang-btn').map((b) => b.textContent);
    expect(labels).toEqual(['Todas (5)', 'Java (2)', 'C# (1)', 'JavaScript (1)', 'TypeScript (1)']);
    expect(pressed(root).map((b) => b.dataset.lang)).toEqual(['all']);
    expect(
      byClass(root, 'lang-btn').every((b) => b.tagName === 'button' && b.type === 'button'),
    ).toBe(true);
  });

  it('filtra destaques e compactos juntos e atualiza aria-pressed e contagem', () => {
    const { root } = setup();
    const btn = (k) => byClass(root, 'lang-btn').find((b) => b.dataset.lang === k);
    btn('Java').click();
    expect(pressed(root).map((b) => b.dataset.lang)).toEqual(['Java']);
    expect(byClass(root, 'repo-card')).toHaveLength(2);
    expect(byClass(root, 'list-featured')).toHaveLength(0);
    expect(byClass(root, 'list-count')[0].textContent).toBe('2 repositórios');

    btn('TypeScript').click();
    expect(byClass(root, 'list-featured')[0].children).toHaveLength(1);
    expect(byClass(root, 'repo-card')).toHaveLength(0);
    expect(byClass(root, 'list-count')[0].textContent).toBe('1 repositório');

    btn('all').click();
    expect(byClass(root, 'repo-card')).toHaveLength(3);
  });

  it('mantém os mesmos botões ao filtrar (a barra não é recriada)', () => {
    const { root } = setup();
    const before = byClass(root, 'lang-btn');
    before[1].click();
    expect(byClass(root, 'lang-btn')[1]).toBe(before[1]);
  });

  it('volta para "Todas" se a linguagem escolhida some após recarregar', () => {
    const { root, mode } = setup();
    byClass(root, 'lang-btn')
      .find((b) => b.dataset.lang === 'C#')
      .click();
    mode.setRepos(repos.filter((r) => r.language !== 'C#'));
    expect(pressed(root).map((b) => b.dataset.lang)).toEqual(['all']);
    expect(byClass(root, 'list-count')[0].textContent).toBe('4 repositórios');
  });
});

describe('modo lista: estados de carregamento e erro', () => {
  it('sem repositórios mostra a mensagem do estado e nenhum filtro', () => {
    const { root, mode } = setup([], 'loading');
    expect(root.text).toContain('Carregando projetos...');
    expect(byClass(root, 'lang-btn')).toHaveLength(0);
    mode.setStatus('error', {
      message: 'Falhou',
      url: 'https://github.com/perondi09?tab=repositories',
    });
    expect(root.text).toContain('Falhou');
    expect(root.text).toContain('Ver repositórios no GitHub');
    expect(byClass(root, 'lang-btn')).toHaveLength(0);
  });
});
