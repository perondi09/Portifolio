import { TILE_W, RELIC_X, CONTACT_X } from '../engine/world.js';
import { safeWebUrl } from '../engine/interactions.js';
import { Gravestone, Grimoire, Relic, Tomb, contactClass } from './entities/index.js';

/**
 * Posição da lápide com o nome, dentro do 1º tile das ruínas: logo à direita de quem nasce ao lado da
 * fogueira, com folga suficiente para o nome/cargo caberem inteiros na tela inicial (ver testes).
 */
export const GRAVESTONE_X = 232;

/**
 * Monta a lista de objetos interativos a partir do layout, do perfil e dos repositórios em destaque.
 * Função pura (sem DOM), usada pelo jogo e testável em Node.
 * @returns {import('./entities/Interactable.js').Interactable[]}
 */
export function buildInteractables(layout, profile, featured = []) {
  const [ruinas, , torre] = layout.zones;
  const list = [
    new Gravestone({
      id: 'about',
      zone: 'ruinas',
      x: ruinas.x + GRAVESTONE_X,
      label: profile.name,
      payload: { type: 'about' },
    }),
  ];

  profile.stacks.forEach((stack, i) => {
    list.push(
      new Relic({
        id: `relic-${stack.id}`,
        zone: 'ruinas',
        x: ruinas.x + TILE_W + RELIC_X[i],
        label: stack.name,
        payload: { type: 'relic', stack },
      }),
    );
  });

  featured.forEach((repo, i) => {
    list.push(
      new Tomb({
        id: `repo-${i}`,
        zone: 'catacumbas',
        x: layout.gateX[i],
        label: repo.name,
        payload: { type: 'repo', repo },
      }),
    );
  });

  // grimório no fim das catacumbas: leva ao restante dos projetos no GitHub (também se a API falhar)
  list.push(
    new Grimoire({
      id: 'more',
      zone: 'catacumbas',
      x: layout.cryptX,
      label: 'Mais projetos',
      payload: { type: 'more' },
    }),
  );

  profile.contacts.forEach((contact, i) => {
    const Kind = contactClass(contact.kind);
    list.push(
      new Kind({
        id: `contact-${contact.id}`,
        zone: 'torre',
        x: torre.x + CONTACT_X[i],
        label: contact.name,
        payload: { type: 'contact', contact },
      }),
    );
  });

  return list;
}

const STRING_FIELDS = ['name', 'description', 'language', 'url', 'homepage', 'pushedAt'];

/** Normaliza a lista vinda da API: descarta entradas inválidas e garante tipos simples. */
export function normalizeRepos(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((r) => r && typeof r === 'object' && typeof r.name === 'string' && r.name.trim() !== '')
    .map((r) => {
      const out = {
        stars: Number.isFinite(Number(r.stars)) ? Number(r.stars) : 0,
        fork: Boolean(r.fork),
        topics: Array.isArray(r.topics) ? r.topics.filter((t) => typeof t === 'string') : [],
      };
      for (const key of STRING_FIELDS) out[key] = typeof r[key] === 'string' ? r[key] : '';
      // links de repositório só podem ser http(s): vale também para o modo lista
      out.url = safeWebUrl(out.url) ?? '';
      out.homepage = safeWebUrl(out.homepage) ?? '';
      return out;
    });
}
