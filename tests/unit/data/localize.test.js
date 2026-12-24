import { describe, expect, it } from 'vitest';
import { localizeRepo, profileFor, projectDetails } from '../../../src/data/localize.js';
import { profile } from '../../../src/data/profile.js';
import { profileEn } from '../../../src/data/profile.en.js';
import { safeUrl } from '../../../src/engine/interactions.js';
import { contactContent, restContent } from '../../../src/ui/panel/panelContent.js';

describe('profileFor', () => {
  it('português é o próprio perfil', () => {
    expect(profileFor('pt')).toBe(profile);
    expect(profileFor('xx')).toBe(profile);
  });

  it('inglês troca só os textos e o link do LinkedIn: ids, objetos e destaques são os mesmos', () => {
    const en = profileFor('en');
    expect(en.title).toBe('Software Engineer');
    expect(en.summary).not.toBe(profile.summary);
    expect(en.name).toBe(profile.name);
    expect(en.featuredRepos).toBe(profile.featuredRepos);
    const fixed = (p) => [
      p.stacks.map((s) => [s.id, s.relic, s.name]),
      p.contacts.map((c) => [c.id, c.kind, c.name, c.id === 'linkedin' || c.url]),
    ];
    expect(fixed(en)).toEqual(fixed(profile));
    expect(en).not.toHaveProperty('repoDescriptions');
  });

  it('em inglês o LinkedIn abre o perfil em inglês, na torre e na fogueira', () => {
    const url = 'https://www.linkedin.com/in/guilherme-perondi/';
    const linkedin = (p) => p.contacts.find((c) => c.id === 'linkedin');
    const [pt, en] = [profile, profileFor('en')];
    expect(linkedin(pt).url).toBe(url);
    expect(linkedin(en).url).toBe(`${url}?locale=en-US`);
    expect(linkedin(en).handle).toBe(linkedin(pt).handle);
    expect(safeUrl(linkedin(en).url)).toBe(linkedin(en).url);
    for (const p of [pt, en]) {
      expect(contactContent(linkedin(p)).buttons[0].url).toBe(linkedin(p).url);
      expect(restContent(p).buttons[0].url).toBe(linkedin(p).url);
    }
  });

  it('a tradução cobre todas as stacks, contatos e zonas, sem sobras', () => {
    const ids = (list) => list.map((x) => x.id).sort();
    expect(Object.keys(profileEn.stacks).sort()).toEqual(ids(profile.stacks));
    expect(Object.keys(profileEn.contacts).sort()).toEqual(ids(profile.contacts));
    expect(Object.keys(profileEn.zones).sort()).toEqual(Object.keys(profile.zones).sort());
    expect(Object.keys(profileEn.projects).sort()).toEqual(Object.keys(profile.projects).sort());
    const en = profileFor('en');
    en.stacks.forEach((s, i) => expect(s.description).not.toBe(profile.stacks[i].description));
    en.contacts.forEach((c, i) => expect(c.cta).not.toBe(profile.contacts[i].cta));
  });
});

describe('detalhes dos projetos', () => {
  it('todo destaque tem um texto em cada idioma', () => {
    for (const name of profile.featuredRepos) {
      const [pt, en] = [profile, profileFor('en')].map((p) => projectDetails(p, name));
      expect(pt).toMatch(/\S/);
      expect(en).toMatch(/\S/);
      expect(en).not.toBe(pt);
    }
  });
});

describe('localizeRepo', () => {
  const repo = { name: 'BeShuffle', description: 'Jukebox que sorteia', stars: 1 };

  it('em português fica como veio do GitHub', () => {
    expect(localizeRepo(repo, 'pt')).toBe(repo);
  });

  it('em inglês usa a descrição traduzida, sem diferenciar maiúsculas nem mudar o original', () => {
    const en = localizeRepo(repo, 'en');
    expect(en).toMatchObject({ name: 'BeShuffle', stars: 1 });
    expect(en.description).toMatch(/^Jukebox that/);
    expect(localizeRepo({ ...repo, name: 'beshuffle' }, 'en').description).toBe(en.description);
    expect(repo.description).toBe('Jukebox que sorteia');
  });

  it('repositório novo mantém o texto do GitHub', () => {
    const fresh = { name: 'toString', description: 'texto do GitHub' };
    expect(localizeRepo(fresh, 'en').description).toBe('texto do GitHub');
  });

  it('as chaves são nomes em minúsculas', () => {
    for (const key of Object.keys(profileEn.repoDescriptions)) expect(key).toBe(key.toLowerCase());
  });
});
