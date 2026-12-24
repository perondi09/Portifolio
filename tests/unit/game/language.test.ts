/* global document, window */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { profileFor } from '../../../src/data/localize.ts';
import { layoutWorld } from '../../../src/engine/world.ts';
import { getLang, setLang } from '../../../src/i18n/index.ts';
import { InteractionTimer } from '../../../src/game/world/InteractionTimer.ts';
import { RepoCatalog } from '../../../src/game/projects/RepoCatalog.ts';
import { Rest } from '../../../src/game/knight/Rest.ts';
import { buildInteractables } from '../../../src/game/world/interactables.ts';
import { staleNotice } from '../../../src/game/projects/repoStatus.ts';
import { fakeStorage } from '../../helpers/fakeStorage.ts';
import { createStore } from '../../../src/engine/storage.ts';

let Game;
beforeAll(async () => {
  ({ Game } = await import('../../../src/game/Game.ts'));
});
beforeEach(() => {
  vi.stubGlobal('document', { documentElement: { dataset: {} }, title: '' });
  vi.stubGlobal('window', {
    location: { href: 'https://x.dev/?lang=pt' },
    history: { state: null, replaceState: vi.fn() },
  });
});
afterEach(() => {
  setLang('pt');
  vi.unstubAllGlobals();
});

const node = () => ({
  attrs: {},
  setAttribute(k, v) {
    this.attrs[k] = v;
  },
});
const REPOS = [
  { name: 'BeShuffle', description: 'Jukebox que sorteia', url: 'https://github.com/x/b' },
  { name: 'novo', description: 'texto do GitHub', url: 'https://github.com/x/n' },
];

/** Jogo sem canvas nem laço: só o que a troca de idioma toca. */
function game() {
  const g = Object.create(Game.prototype);
  const storage = fakeStorage();
  Object.assign(g, {
    storage,
    store: createStore({ localStorage: storage }),
    canvas: node(),
    listRoot: node(),
    profile: profileFor('pt'),
    catalog: new RepoCatalog(),
    rest: new Rest(),
    interaction: new InteractionTimer(),
    near: null,
    zoneId: 'torre',
    notice: null,
    hud: { setNotice: vi.fn(), relabel: vi.fn(), renameZone: vi.fn() },
    list: { relabel: vi.fn() },
  });
  g.catalog.setRepos(REPOS);
  g.layout = layoutWorld(g.catalog.featured.length);
  g.interactables = buildInteractables(g.layout, g.profile, g.catalog.featured);
  return g;
}
const byId = (g, id) => g.interactables.find((it) => it.id === id);

describe('troca de idioma no jogo', () => {
  it('refaz os objetos, a página, o HUD e o modo lista, e salva a escolha', () => {
    const g = game();
    g.setLanguage('en');
    expect(getLang()).toBe('en');
    expect(g.store.read('lang')).toBe('en');
    expect(window.history.replaceState).toHaveBeenCalledOnce();
    expect(g.profile).toEqual(profileFor('en'));
    expect(byId(g, 'bonfire').label).toBe('Bonfire');
    expect(byId(g, 'bonfire').verb).toBe('rest');
    expect(byId(g, 'more').label).toBe('More projects');
    expect(byId(g, 'repo-beshuffle').payload.repo.description).toMatch(/^Jukebox that/);
    expect(document.documentElement.lang).toBe('en-US');
    expect(document.title).toBe('Guilherme Perondi — Portfolio');
    expect(g.canvas.attrs['aria-label']).toMatch(/^Interactive pixel art world/);
    expect(g.listRoot.attrs['aria-label']).toBe('Portfolio content as text');
    expect(g.hud.relabel).toHaveBeenCalledOnce();
    expect(g.hud.renameZone).toHaveBeenCalledWith(profileFor('en').zones.torre);
    const [profile, repos] = g.list.relabel.mock.calls[0];
    expect(profile).toBe(g.profile);
    expect(repos.map((r) => [r.name, r.featured])).toEqual([
      ['BeShuffle', true],
      ['novo', false],
    ]);
    expect(repos[1].description).toBe('texto do GitHub');
  });

  it('voltar ao português devolve o texto do GitHub', () => {
    const g = game();
    g.setLanguage('en');
    g.setLanguage('pt');
    expect(document.documentElement.lang).toBe('pt-BR');
    expect(byId(g, 'repo-beshuffle').payload.repo.description).toBe('Jukebox que sorteia');
    expect(byId(g, 'bonfire').label).toBe('Fogueira');
    expect(byId(g, 'bonfire').verb).toBe('descansar');
  });

  it('descanso, interação e objeto ao alcance passam para o objeto novo', () => {
    const g = game();
    g.rest.target = byId(g, 'bonfire');
    g.rest.seated = true;
    g.interaction.start(byId(g, 'more'));
    g.near = byId(g, 'about');
    g.setLanguage('en');
    expect(g.rest.target).toBe(byId(g, 'bonfire'));
    expect(g.rest.seated).toBe(true);
    expect(g.interaction.target).toBe(byId(g, 'more'));
    expect(g.near).toBe(byId(g, 'about'));
  });

  it('o aviso de dados salvos muda junto; sem aviso, nada aparece', () => {
    const g = game();
    g.setNotice(staleNotice);
    expect(g.hud.setNotice).toHaveBeenLastCalledWith(
      'Mostrando dados salvos — GitHub indisponível',
    );
    g.setLanguage('en');
    expect(g.hud.setNotice).toHaveBeenLastCalledWith('Showing saved data — GitHub unavailable');
    g.setNotice(null);
    expect(g.hud.setNotice).toHaveBeenLastCalledWith(null);
  });

  it('o mesmo idioma não faz nada', () => {
    const g = game();
    g.setLanguage('pt');
    expect(g.hud.relabel).not.toHaveBeenCalled();
    expect(g.store.read('lang')).toBeNull();
  });
});
