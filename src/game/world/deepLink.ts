import type { Side } from '../../types.ts';
import type { Interactable } from '../entities/Interactable.ts';

/** Nomes de link dos objetos que não são relíquia, túmulo nem contato (pt e en). */
const ALIASES = new Map([
  ['sobre', 'about'],
  ['about', 'about'],
  ['fogueira', 'bonfire'],
  ['bonfire', 'bonfire'],
  ['projetos', 'more'],
  ['projects', 'more'],
]);
const PREFIXES = ['relic-', 'contact-', 'repo-'];

/** Distância (px) entre o cavaleiro e o objeto do link; dentro do alcance de todos eles. */
const STAND_DISTANCE = 16;

function slugOf(hash: string) {
  try {
    return decodeURIComponent(String(hash ?? '').replace(/^#/, ''))
      .trim()
      .toLowerCase();
  } catch {
    return ''; // endereço malformado
  }
}

/**
 * Objeto apontado pelo endereço (`#beshuffle`, `#react`, `#linkedin`, `#fogueira`), ou `null`.
 * @param hash `location.hash`
 * @param items objetos que existem agora
 */
export function findByHash(hash: string, items: Interactable[]) {
  const slug = slugOf(hash);
  if (!slug) return null;
  const ids = ALIASES.has(slug) ? [ALIASES.get(slug)] : PREFIXES.map((prefix) => prefix + slug);
  for (const id of ids) {
    const item = items.find((it) => it.id === id);
    if (item) return item;
  }
  return null;
}

/** Onde o cavaleiro para diante do objeto, já virado para ele: à esquerda, ou à direita se não couber. */
export function standBeside(
  item: { x: number },
  { minX, maxX }: { minX: number; maxX: number },
): { x: number; facing: Side } {
  const left = item.x - STAND_DISTANCE;
  if (left >= minX) return { x: Math.min(left, maxX), facing: 1 };
  return { x: item.x + STAND_DISTANCE, facing: -1 };
}
