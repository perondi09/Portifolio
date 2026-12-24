import { vi } from 'vitest';
import { profileFor } from '../../src/data/localize.ts';
import { layoutWorld } from '../../src/engine/world.ts';
import { FootDust } from '../../src/game/knight/FootDust.ts';
import { InteractionTimer } from '../../src/game/world/InteractionTimer.ts';
import { Knight } from '../../src/game/knight/Knight.ts';
import { RepoCatalog } from '../../src/game/projects/RepoCatalog.ts';
import { Rest } from '../../src/game/knight/Rest.ts';
import { WorldReactions } from '../../src/game/world/WorldReactions.ts';
import { buildInteractables } from '../../src/game/world/interactables.ts';

export const VIEW_W = 320;

/** Peça que abre e fecha, como a caixa e o modo lista. */
function openable(extra = {}) {
  let open = false;
  return {
    isOpen: () => open,
    open: vi.fn(() => (open = true)),
    close: vi.fn(() => (open = false)),
    ...extra,
  };
}

/** Jogo sem canvas nem DOM, já iniciado no endereço `hash`. */
export function fakeGame(Game: { prototype: object }, hash = '') {
  const g = Object.create(Game.prototype);
  const layout = layoutWorld(0);
  const profile = profileFor('pt');
  Object.assign(g, {
    pendingLink: hash,
    canvas: { setAttribute() {}, focus: vi.fn() },
    listRoot: { setAttribute() {} },
    gameRoot: {},
    store: { write() {} },
    profile,
    layout,
    interactables: buildInteractables(layout, profile, []),
    catalog: new RepoCatalog(),
    knight: new Knight(layout.spawnX),
    interaction: new InteractionTimer(),
    rest: new Rest(),
    dust: new FootDust(),
    reactions: new WorldReactions(layout),
    motion: { mode: 'full', reduced: false },
    t: 0,
    camX: 0,
    near: null,
    notice: null,
    zoneId: '',
    renderer: { viewport: { viewW: VIEW_W } },
    loop: { start: vi.fn(), setPaused() {} },
    sound: { step() {}, stone() {}, mute() {}, update() {} },
    hud: {
      showZone() {},
      renameZone() {},
      relabel() {},
      setNotice() {},
      setListOpen() {},
      listButton: { focus() {} },
    },
    panels: openable(),
    list: openable({ setRepos() {}, relabel() {} }),
    input: {
      enabled: true,
      dir: 0,
      asked: false,
      reset() {},
      axis() {
        return this.dir;
      },
      consumeInteract() {
        const asked = this.asked;
        this.asked = false;
        return asked;
      },
    },
    resize() {},
  });
  g.start();
  return g;
}
