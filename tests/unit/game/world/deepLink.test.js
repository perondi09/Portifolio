import { describe, expect, it } from 'vitest';
import { profile } from '../../../../src/data/profile.ts';
import { nearestInteractable } from '../../../../src/engine/interactions.ts';
import { layoutWorld } from '../../../../src/engine/world.ts';
import { findByHash, standBeside } from '../../../../src/game/world/deepLink.js';
import { buildInteractables } from '../../../../src/game/world/interactables.js';

const repos = profile.featuredRepos.map((name) => ({ name, homepage: '', fork: false }));
const world = (featured) => {
  const layout = layoutWorld(featured.length);
  return { layout, items: buildInteractables(layout, profile, featured) };
};
const { items } = world(repos);
const idOf = (hash, list = items) => findByHash(hash, list)?.id ?? null;

describe('findByHash', () => {
  it.each([
    ['#beshuffle', 'repo-beshuffle'],
    ['#portifolio', 'repo-portifolio'],
    ['#react', 'relic-react'],
    ['#linkedin', 'contact-linkedin'],
    ['#sobre', 'about'],
    ['#about', 'about'],
    ['#fogueira', 'bonfire'],
    ['#bonfire', 'bonfire'],
    ['#projetos', 'more'],
    ['#projects', 'more'],
  ])('%s leva a %s', (hash, id) => expect(idOf(hash)).toBe(id));

  it('ignora maiúsculas e decodifica o endereço', () => {
    expect(idOf('#BeShuffle')).toBe('repo-beshuffle');
    expect(idOf('#%42eshuffle')).toBe('repo-beshuffle');
  });

  it.each(['', '#', '#%', '#%E0%A4%A', '#nada', '#repo-', '#constructor', undefined, null])(
    '%s não leva a lugar nenhum',
    (hash) => expect(findByHash(hash, items)).toBeNull(),
  );

  it('o túmulo só existe depois que os repositórios chegam', () => {
    expect(idOf('#beshuffle', world([]).items)).toBeNull();
  });
});

describe.each([
  ['sem destaques', []],
  ['com 2 destaques', repos],
])('standBeside, %s', (_, featured) => {
  const { layout, items: list } = world(featured);

  it.each(list.map((item) => [item.id, item]))('%s é o objeto ao alcance', (_id, item) => {
    const { x, facing } = standBeside(item, layout);
    expect(nearestInteractable(x, list)).toBe(item);
    expect(facing).toBe(Math.sign(item.x - x));
    expect(x).toBeGreaterThanOrEqual(layout.minX);
    expect(x).toBeLessThanOrEqual(layout.maxX);
  });
});

it('perto do começo do mundo, para à direita do objeto e olha para a esquerda', () => {
  expect(standBeside({ x: 30 }, { minX: 24, maxX: 900 })).toEqual({ x: 46, facing: -1 });
});
