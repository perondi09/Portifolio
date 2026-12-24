/**
 * Conteúdo no idioma pedido: o perfil em português com os textos de `profile.en.ts` por cima. Funções
 * puras, sem DOM.
 */
import { profile } from './profile.ts';
import { profileEn } from './profile.en.ts';
import type { Lang, Profile, Repo } from '../types.ts';

const { repoDescriptions, stacks, contacts, zones, projects, ...texts } = profileEn;

const translated = <T extends { id: string }>(
  list: readonly T[],
  overlay: Record<string, Partial<T>>,
) => Object.freeze(list.map((item) => ({ ...item, ...overlay[item.id] })));

const english: Readonly<Profile> = Object.freeze({
  ...profile,
  ...texts,
  stacks: translated(profile.stacks, stacks),
  contacts: translated(profile.contacts, contacts),
  zones: Object.freeze({ ...profile.zones, ...zones }),
  projects: Object.freeze({ ...profile.projects, ...projects }),
});

/** Perfil no idioma pedido; ids e destaques são sempre os mesmos. */
export const profileFor = (lang: Lang): Profile => (lang === 'en' ? english : profile);

/** Texto de detalhes do repositório `name`, ou `null` se o perfil não os tiver. */
export function projectDetails({ projects }: Pick<Profile, 'projects'>, name: string) {
  const key = name.toLowerCase();
  return Object.hasOwn(projects, key) ? projects[key] : null;
}

/** Repositório com a descrição no idioma pedido, ou como veio do GitHub se não houver tradução. */
export function localizeRepo<R extends Pick<Repo, 'name' | 'description'>>(repo: R, lang: Lang): R {
  const key = repo.name.toLowerCase();
  if (lang !== 'en' || !Object.hasOwn(repoDescriptions, key)) return repo;
  return { ...repo, description: repoDescriptions[key] };
}
