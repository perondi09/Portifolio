import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { profileFor } from '../../../../src/data/localize.js';
import { RepoCatalog } from '../../../../src/game/projects/RepoCatalog.js';
import { Relic } from '../../../../src/game/entities/index.js';
import { reposForStack } from '../../../../src/game/projects/stackRepos.js';
import { setLang } from '../../../../src/i18n/index.js';
import { installFakeDom } from '../../../helpers/fakeDom.js';

let relicContent;
let panelTag;
let Game;
beforeAll(async () => {
  installFakeDom();
  ({ relicContent } = await import('../../../../src/ui/panel/panelContent.js'));
  ({ panelTag } = await import('../../../../src/ui/panel/panelView.js'));
  ({ Game } = await import('../../../../src/game/Game.js'));
});
afterEach(() => setLang('pt'));

const stack = profileFor('pt').stacks.find((s) => s.id === 'react');
const repo = (name, extra) => ({
  name,
  topics: ['react'],
  url: `https://github.com/perondi09/${name}`,
  ...extra,
});
const found = (n) =>
  reposForStack(
    'react',
    Array.from({ length: n }, (_, i) => repo(`r${i}`)),
  );

describe('caixa da relíquia', () => {
  it('sem projetos (carregando ou erro da API) fica sem contagem nem etiquetas', () => {
    for (const c of [relicContent(stack), relicContent(stack, found(0))])
      expect(c).toMatchObject({ meta: '', tags: [], prompt: '', buttons: [] });
  });

  it('conta e liga cada projeto ao seu repositório', () => {
    const c = relicContent(stack, found(1));
    expect(c.meta).toBe('1 projeto com esta stack');
    expect(c.tags).toEqual([{ label: 'r0', url: 'https://github.com/perondi09/r0' }]);
    expect(relicContent(stack, found(3)).meta).toBe('3 projetos com esta stack');
  });

  it('acima do limite diz quantos aparecem', () => {
    const c = relicContent(stack, found(9));
    expect(c.tags).toHaveLength(4);
    expect(c.meta).toBe('4 de 9 projetos com esta stack');
  });

  it('escreve a contagem em inglês', () => {
    setLang('en');
    expect(relicContent(stack, found(1)).meta).toBe('1 project with this stack');
    expect(relicContent(stack, found(3)).meta).toBe('3 projects with this stack');
    expect(relicContent(stack, found(9)).meta).toBe('4 of 9 projects with this stack');
  });

  it('endereço inseguro vira texto simples', () => {
    const repos = [repo('mau', { url: 'javascript:alert(1)' })];
    expect(relicContent(stack, { repos, total: 1 }).tags).toEqual(['mau']);
  });
});

describe('etiqueta da caixa', () => {
  it('texto continua texto; projeto vira link seguro em nova aba', () => {
    const plain = panelTag('react');
    expect(plain.textContent).toBe('react');
    expect(plain.children).toHaveLength(0);
    const [a] = panelTag({ label: 'r0', url: 'https://x.dev/r0' }).children;
    expect(a).toMatchObject({
      tagName: 'a',
      className: 'panel-tag-link',
      textContent: 'r0',
      href: 'https://x.dev/r0',
      target: '_blank',
      rel: 'noopener noreferrer',
    });
  });
});

describe('no jogo', () => {
  /** Projetos que a relíquia recebe do jogo, pelo mesmo caminho de `openPanel`. */
  function open(setup) {
    const g = Object.create(Game.prototype);
    const catalog = new RepoCatalog();
    setup(catalog);
    Object.assign(g, {
      profile: profileFor('pt'),
      catalog,
      interactables: [],
      panels: { open: vi.fn() },
      sound: { stone() {} },
    });
    g.openPanel(
      new Relic({ id: 'relic-react', zone: 'ruinas', x: 0, label: 'React', payload: { stack } }),
    );
    return g.panels.open.mock.calls[0][0];
  }

  it('a relíquia recebe os projetos do catálogo, destaques primeiro', () => {
    const c = open((cat) => cat.setRepos([repo('outro'), repo('BeShuffle')]));
    expect(c.tags.map((tag) => tag.label)).toEqual(['BeShuffle', 'outro']);
  });

  it('enquanto carrega ou com erro, a caixa é a de sempre', () => {
    expect(open(() => {}).tags).toEqual([]);
    expect(open((cat) => cat.setStatus('error', { message: 'x' })).meta).toBe('');
  });
});
