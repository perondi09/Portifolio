import { CAMPFIRE_X, TILE_W, RELIC_X, CONTACT_X } from '../../engine/world.ts';
import { t } from '../../i18n/index.ts';
import { Bonfire, Gravestone, Grimoire, Relic, Tomb, contactClass } from '../entities/index.ts';
import type { Layout, Profile, Repo } from '../../types.ts';
import type { Interactable } from '../entities/Interactable.ts';

/**
 * Posição da lápide com o nome, dentro do 1º tile das ruínas: logo à direita de quem nasce ao lado da
 * fogueira, com folga suficiente para o nome/cargo caberem inteiros na tela inicial (ver testes).
 */
export const GRAVESTONE_X = 232;

/**
 * Monta a lista de objetos interativos a partir do layout, do perfil e dos repositórios em destaque, com
 * os rótulos no idioma atual. Sem DOM: usada pelo jogo e testável em Node.
 */
export function buildInteractables(
  layout: Layout,
  profile: Profile,
  featured: Repo[] = [],
): Interactable[] {
  const [ruinas, , torre] = layout.zones;
  const list: Interactable[] = [
    new Gravestone({
      id: 'about',
      zone: 'ruinas',
      x: ruinas.x + GRAVESTONE_X,
      label: t('about.label'),
    }),
    new Bonfire({
      id: 'bonfire',
      zone: 'ruinas',
      x: ruinas.x + CAMPFIRE_X,
      label: t('world.bonfire'),
    }),
  ];

  profile.stacks.forEach((stack, i) => {
    list.push(
      new Relic({
        id: `relic-${stack.id}`,
        zone: 'ruinas',
        x: ruinas.x + TILE_W + RELIC_X[i],
        label: stack.name,
        payload: { stack },
      }),
    );
  });

  featured.forEach((repo, i) => {
    list.push(
      new Tomb({
        id: `repo-${repo.name.toLowerCase()}`, // pelo nome: não muda com a ordem
        zone: 'catacumbas',
        x: layout.gateX[i],
        label: repo.name,
        payload: { repo },
      }),
    );
  });

  // grimório no fim das catacumbas: leva ao restante dos projetos no GitHub (também se a API falhar)
  list.push(
    new Grimoire({
      id: 'more',
      zone: 'catacumbas',
      x: layout.cryptX,
      label: t('world.more'),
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
        payload: { contact },
      }),
    );
  });

  return list;
}
