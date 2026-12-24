import { beforeAll, describe, expect, it } from 'vitest';
import { byClass, installFakeDom } from '../../../helpers/fakeDom.ts';

let createListMode;

beforeAll(async () => {
  installFakeDom();
  ({ createListMode } = await import('../../../../src/ui/list/listMode.ts'));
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

describe('modo lista: topo', () => {
  it('mostra o nome e o resumo, sem repetir o cargo', () => {
    const { root } = setup();
    const header = root.children[1];
    expect(header.children.map((n) => n.textContent)).toEqual(['N', 'S']);
  });
});

describe('modo lista: estrelas', () => {
  const metas = (extra) => {
    const { root } = setup([
      repo('BeShuffle', 'Java', { featured: true, ...extra }),
      repo('api', 'Java', extra),
    ]);
    return byClass(root, 'list-meta')
      .map((n) => n.textContent)
      .filter((text) => !/^Tópicos|repositórios$/.test(text));
  };

  it('aparecem ao lado da linguagem quando há pelo menos uma', () => {
    expect(metas({ stars: 1 })).toEqual(['Java · ★ 1', 'Java · ★ 1']);
  });

  it('com zero, fica só a linguagem', () => {
    expect(metas({ stars: 0 })).toEqual(['Java', 'Java']);
  });

  it('com zero e sem linguagem, a linha não existe', () => {
    expect(metas({ stars: 0, language: null })).toEqual([]);
  });
});

describe('modo lista: ícones do jogo', () => {
  const stacks = [{ name: 'AWS', description: 'nuvem', relic: 'aws' }];
  const contacts = [{ name: 'Email', handle: 'a@b.c', url: 'mailto:a@b.c', kind: 'scroll' }];
  const build = (deps) => {
    const root = globalThis.document.createElement('main');
    createListMode(root, { ...profile, stacks, contacts }, deps);
    return root;
  };

  it('cada stack e contato recebe o seu, sem mudar o texto lido', () => {
    const asked = [];
    const root = build({
      iconFor: (type, key) => {
        asked.push([type, key]);
        const node = globalThis.document.createElement('canvas');
        node.className = 'list-icon';
        return node;
      },
    });
    expect(asked).toEqual([
      ['stack', 'aws'],
      ['contact', 'scroll'],
    ]);
    expect(byClass(root, 'list-icon')).toHaveLength(2);
    expect(root.text).toBe(build().text);
    expect(root.text).toContain('AWS — nuvem');
    expect(root.text).toContain('Email — a@b.c');
  });
});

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

describe('modo lista: curto', () => {
  const own = Array.from({ length: 13 }, (_, i) => repo(`p${i}`, 'Java'));
  const forks = Array.from({ length: 4 }, (_, i) => repo(`f${i}`, 'C#', { fork: true }));
  const many = [...repos.slice(0, 2), ...own, ...forks];
  const one = (root, cls) => byClass(root, cls)[0];
  const cards = (root) => byClass(root, 'repo-card').map((c) => c.children[0].textContent);
  const filter = (root, key) =>
    byClass(root, 'lang-btn')
      .find((b) => b.dataset.lang === key)
      .click();

  it('mostra 6 projetos, o botão com quantos faltam e os forks num grupo fechado', () => {
    const { root } = setup(many);
    expect(one(root, 'list-more').textContent).toBe('Ver mais 7');
    const group = one(root, 'list-forks');
    expect(group.tagName).toBe('details');
    expect(group.open).toBeFalsy();
    expect(group.children[0].tagName).toBe('summary');
    expect(group.children[0].textContent).toBe('Estudos e forks (4)');
    expect(cards(group)).toEqual(['f0', 'f1', 'f2', 'f3']);
    expect(cards(root)).toHaveLength(10);
    expect(one(root, 'list-count').textContent).toBe('19 repositórios');
  });

  it('"Ver mais" mostra o resto, some e leva o foco ao primeiro projeto revelado', () => {
    const { root } = setup(many);
    one(root, 'list-more').click();
    expect(cards(root)).toHaveLength(17);
    expect(one(root, 'list-more')).toBeUndefined();
    const focused = globalThis.document.activeElement;
    expect(focused.textContent).toBe('p6');
    expect(focused.tabIndex).toBe(-1);
  });

  it('com filtro mostra tudo junto, sem botão nem grupo; ao limpar, volta como estava', () => {
    const { root } = setup(many);
    filter(root, 'Java');
    expect(cards(root)).toHaveLength(13);
    filter(root, 'C#');
    expect(cards(root)).toEqual(['f0', 'f1', 'f2', 'f3']);
    expect(one(root, 'list-more')).toBeUndefined();
    expect(one(root, 'list-forks')).toBeUndefined();
    filter(root, 'all');
    expect(one(root, 'list-more').textContent).toBe('Ver mais 7');
    expect(one(root, 'list-forks')).toBeDefined();
  });

  it('sem forks e com poucos projetos não há botão nem grupo', () => {
    const { root } = setup();
    expect(one(root, 'list-more')).toBeUndefined();
    expect(one(root, 'list-forks')).toBeUndefined();
  });

  it('fechada, o resumo dos forks também sai da ordem de Tab', () => {
    const { root, mode } = setup(many);
    const summary = root.querySelectorAll('summary')[0];
    expect(summary.tabIndex).toBe(-1);
    summary.setAttribute('tabindex', '-1');
    mode.open();
    expect(summary.getAttribute('tabindex')).toBeNull();
  });

  it('o topo tem só voltar e idioma, sem faixa de atalhos', () => {
    const { root } = setup(many);
    expect(root.querySelectorAll('nav')).toEqual([]);
    expect(root.children.map((n) => n.tagName)).toEqual([
      'div',
      'header',
      'section',
      'section',
      'section',
    ]);
    expect(root.children[0].children).toHaveLength(2);
  });

  it('o foco dentro dos projetos sobrevive quando a lista é redesenhada', () => {
    const { root, mode } = setup(many);
    const more = one(root, 'list-more');
    more.focus();
    let refocused = 0;
    more.focus = () => refocused++;
    mode.setRepos(many);
    expect(one(root, 'list-more')).toBe(more);
    expect(refocused).toBe(1);
  });
});
