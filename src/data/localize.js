/**
 * Conteúdo no idioma pedido: o perfil em português com os textos de `profile.en.js` por cima. Funções
 * puras, sem DOM.
 */
import { profile } from './profile.js';
import { profileEn } from './profile.en.js';

/** @import { Lang, Profile, Repo } from '../types.js' */

const { repoDescriptions, stacks, contacts, zones, projects, ...texts } = profileEn;

/**
 * @template {{ id: string }} T
 * @param {readonly T[]} list
 * @param {Record<string, Partial<T>>} overlay
 */
const translated = (list, overlay) =>
  Object.freeze(list.map((item) => ({ ...item, ...overlay[item.id] })));

/** @type {Readonly<Profile>} */
const english = Object.freeze({
  ...profile,
  ...texts,
  stacks: translated(profile.stacks, stacks),
  contacts: translated(profile.contacts, contacts),
  zones: Object.freeze({ ...profile.zones, ...zones }),
  projects: Object.freeze({ ...profile.projects, ...projects }),
});

/**
 * Perfil no idioma pedido; ids e destaques são sempre os mesmos.
 * @type {(lang: Lang) => Profile}
 */
export const profileFor = (lang) => (lang === 'en' ? english : profile);

/**
 * Texto de detalhes do repositório `name`, ou `null` se o perfil não os tiver.
 * @param {Pick<Profile, 'projects'>} profile
 * @param {string} name
 */
export function projectDetails({ projects }, name) {
  const key = name.toLowerCase();
  return Object.hasOwn(projects, key) ? projects[key] : null;
}

/**
 * Repositório com a descrição no idioma pedido, ou como veio do GitHub se não houver tradução.
 * @template {Pick<Repo, 'name' | 'description'>} R
 * @param {R} repo
 * @param {Lang} lang
 * @returns {R}
 */
export function localizeRepo(repo, lang) {
  const key = repo.name.toLowerCase();
  if (lang !== 'en' || !Object.hasOwn(repoDescriptions, key)) return repo;
  return { ...repo, description: repoDescriptions[key] };
}
