import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeGame } from '../../helpers/fakeGame.js';

const DT = 1 / 60;
let Game;
beforeAll(async () => {
  ({ Game } = await import('../../../src/game/Game.js'));
});
beforeEach(() => {
  vi.stubGlobal('document', { documentElement: { dataset: {} }, title: '' });
  vi.stubGlobal('window', { location: { href: 'https://x.dev/', hash: '' } });
});
afterEach(() => vi.unstubAllGlobals());

const press = (g) => {
  g.input.asked = true;
  g.update(DT);
};
const run = (g, seconds) => {
  for (let i = 0; i < Math.round(seconds / DT); i++) g.update(DT);
};
/** Jogo com o cavaleiro indo sentar; o conteúdo da caixa não importa aqui. */
function resting() {
  const g = fakeGame(Game, '#fogueira');
  const bonfire = g.interactables.find((it) => it.kind === 'bonfire');
  bonfire.panelContent = () => ({ kind: 'rest' });
  g.update(DT);
  press(g);
  return g;
}

describe('descansar na fogueira', () => {
  it('a caixa abre uma vez, só depois de ele sentar e se acomodar', () => {
    const g = resting();
    for (let i = 0; i < 300 && !g.rest.seated; i++) g.update(DT);
    expect(g.rest.seated).toBe(true);
    press(g); // apertar antes da hora não abre duas vezes
    expect(g.panels.open).not.toHaveBeenCalled();
    run(g, 2);
    expect(g.panels.open).toHaveBeenCalledOnce();
    expect(g.panels.open.mock.calls[0][0]).toMatchObject({ kind: 'rest' });
  });

  it('fechada a caixa, ele continua sentado; interagir de novo a reabre', () => {
    const g = resting();
    run(g, 3);
    g.panels.close();
    run(g, 1);
    expect(g.rest.seated).toBe(true);
    expect(g.panels.open).toHaveBeenCalledOnce();
    press(g);
    expect(g.panels.open).toHaveBeenCalledTimes(2);
  });

  it('andar levanta o cavaleiro', () => {
    const g = resting();
    run(g, 3);
    g.panels.close();
    g.input.dir = 1;
    g.update(DT);
    expect(g.rest.active).toBe(false);
  });
});
