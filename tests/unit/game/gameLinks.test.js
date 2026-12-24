/* global window */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { clampCamera, startCamera } from '../../../src/engine/camera.ts';
import { setLang } from '../../../src/i18n/index.ts';
import { VIEW_W, fakeGame } from '../../helpers/fakeGame.js';

const DT = 1 / 60;
const REPOS = ['BeShuffle', 'Portifolio', 'outro'].map((name) => ({
  name,
  url: `https://github.com/x/${name}`,
}));

let Game;
beforeAll(async () => {
  ({ Game } = await import('../../../src/game/Game.ts'));
});
beforeEach(() => {
  vi.stubGlobal('document', { documentElement: { dataset: {} }, title: '' });
  vi.stubGlobal('window', {
    location: { href: 'https://x.dev/', hash: '' },
    history: { state: null, replaceState: vi.fn() },
  });
});
afterEach(() => {
  setLang('pt');
  vi.unstubAllGlobals();
});

const game = (hash) => fakeGame(Game, hash);
const byId = (g, id) => g.interactables.find((it) => it.id === id);
const goTo = (g, hash) => {
  window.location.hash = hash;
  g.onHashChange();
};
function press(g) {
  g.input.asked = true;
  g.update(DT);
}
function expectInFrontOf(g, id) {
  g.update(DT);
  expect(g.near).toBe(byId(g, id));
  expect(g.knight.facing).toBe(Math.sign(byId(g, id).x - g.knight.x));
  const cam = clampCamera(startCamera(g.knight.x, VIEW_W), VIEW_W, g.layout.width);
  expect(g.camX).toBeCloseTo(cam);
}

describe('link direto ao abrir o jogo', () => {
  it('começa diante do objeto, com a câmera no lugar e a caixa fechada', () => {
    const g = game('#react');
    expectInFrontOf(g, 'relic-react');
    for (let i = 0; i < 90; i++) g.update(DT);
    expect(g.panels.open).not.toHaveBeenCalled();
  });

  it('sem link, ou com link desconhecido, começa no lugar de sempre', () => {
    for (const hash of ['', '#nada', '#%E0%A4%A']) {
      const g = game(hash);
      g.setRepos(REPOS);
      expect(g.knight.x).toBe(g.layout.spawnX);
    }
  });

  it('o túmulo espera os repositórios', () => {
    const g = game('#beshuffle');
    expect(g.knight.x).toBe(g.layout.spawnX);
    g.setRepos(REPOS);
    expectInFrontOf(g, 'repo-beshuffle');
  });

  it('repositórios que chegam antes da partida também valem', () => {
    const g = game();
    g.pendingLink = '#beshuffle';
    g.setRepos(REPOS);
    g.start();
    expectInFrontOf(g, 'repo-beshuffle');
  });

  it('o cavaleiro acompanha o objeto que muda de lugar quando os túmulos chegam', () => {
    const g = game('#projetos');
    const before = byId(g, 'more').x;
    g.setRepos(REPOS);
    expect(byId(g, 'more').x).not.toBe(before);
    expectInFrontOf(g, 'more');
  });

  it('uma segunda carga de repositórios não move mais', () => {
    const g = game('#beshuffle');
    g.setRepos(REPOS);
    g.knight.x = g.layout.spawnX;
    g.setRepos(REPOS);
    expect(g.knight.x).toBe(g.layout.spawnX);
  });
});

describe('quem já começou a jogar não é puxado de volta', () => {
  const still = (g) => {
    const { x } = g.knight;
    g.setRepos(REPOS);
    expect(g.knight.x).toBe(x);
  };

  it('andou', () => {
    const g = game('#beshuffle');
    g.input.dir = 1;
    g.update(DT);
    still(g);
  });

  it('interagiu com o objeto do link', () => {
    const g = game('#projetos');
    g.update(DT);
    press(g);
    expect(g.interaction.active).toBe(true);
    still(g);
  });

  it('sentou na fogueira', () => {
    const g = game('#beshuffle');
    g.knight.x = byId(g, 'bonfire').x - 16;
    press(g);
    expect(g.rest.active).toBe(true);
    still(g);
  });

  it('abriu o modo lista, mesmo que já o tenha fechado', () => {
    const g = game('#beshuffle');
    g.toggleList(true);
    g.toggleList(false);
    still(g);
  });
});

describe('troca de idioma', () => {
  it('não move o cavaleiro de novo', () => {
    const g = game('#react');
    g.knight.x += 40;
    const { x } = g.knight;
    g.setLanguage('en');
    expect(g.knight.x).toBe(x);
  });

  it('mantém o link que ainda espera os repositórios', () => {
    const g = game('#beshuffle');
    g.setLanguage('en');
    g.setRepos(REPOS);
    expectInFrontOf(g, 'repo-beshuffle');
  });
});

describe('endereço trocado com o jogo aberto', () => {
  it('leva ao objeto mesmo depois de andar', () => {
    const g = game();
    g.setRepos(REPOS);
    g.input.dir = 1;
    g.update(DT);
    g.input.dir = 0;
    goTo(g, '#linkedin');
    expectInFrontOf(g, 'contact-linkedin');
  });

  it('fecha a caixa e o modo lista e devolve o foco ao jogo', () => {
    const g = game();
    g.setRepos(REPOS);
    g.panels.open();
    goTo(g, '#aws');
    expect(g.panels.isOpen()).toBe(false);
    expectInFrontOf(g, 'relic-aws');

    g.toggleList(true);
    g.canvas.focus.mockClear();
    goTo(g, '#github');
    expect(g.list.isOpen()).toBe(false);
    expect(g.canvas.focus).toHaveBeenCalledOnce();
    expectInFrontOf(g, 'contact-github');
  });

  it('cancela a interação e o descanso em andamento', () => {
    const g = game('#react');
    g.update(DT);
    press(g);
    goTo(g, '#fogueira');
    expect(g.interaction.active).toBe(false);
    expectInFrontOf(g, 'bonfire');
    press(g);
    expect(g.rest.active).toBe(true);
    goTo(g, '#react');
    expect(g.rest.active).toBe(false);
    for (let i = 0; i < 90; i++) g.update(DT);
    expect(g.panels.open).not.toHaveBeenCalled();
    expectInFrontOf(g, 'relic-react');
  });

  it('desconhecido não faz nada', () => {
    const g = game();
    g.setRepos(REPOS);
    const { x } = g.knight;
    g.panels.open();
    goTo(g, '#nada');
    expect(g.panels.isOpen()).toBe(true);
    expect(g.knight.x).toBe(x);
  });

  it('para um túmulo que ainda não chegou, espera os repositórios', () => {
    const g = game();
    goTo(g, '#portifolio');
    g.setRepos(REPOS);
    expectInFrontOf(g, 'repo-portifolio');
  });

  it('não move por trás de uma caixa aberta quando os repositórios chegam', () => {
    const g = game();
    g.panels.open();
    goTo(g, '#portifolio');
    const { x } = g.knight;
    g.setRepos(REPOS);
    expect(g.knight.x).toBe(x);
    expect(g.panels.isOpen()).toBe(true);
  });
});
