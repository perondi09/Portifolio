import { describe, expect, it } from 'vitest';
import {
  aboutContent,
  contactContent,
  helpHints,
  moreContent,
  relicContent,
  repoContent,
} from '../../src/ui/panels.js';
import { profile } from '../../src/data/profile.js';

const repo = {
  name: 'BeShuffle',
  description: 'Embaralhe suas playlists.',
  language: 'TypeScript',
  stars: 3,
  fork: false,
  topics: ['react', 'spotify'],
  pushedAt: '2026-01-30T12:00:00Z',
  url: 'https://github.com/perondi09/BeShuffle',
  homepage: 'https://example.com',
};

const labels = (c) => c.rows.map((r) => r.label);
const buttonLabels = (c) => c.buttons.map((b) => b.label);

describe('repoContent', () => {
  it('monta cabeçalho, linhas e dois botões (Ver código + Acessar)', () => {
    const c = repoContent(repo);
    expect(c.title).toBe('BeShuffle');
    expect(c.rating).toEqual({ text: '★ 3', label: '3 estrelas' });
    expect(labels(c)).toEqual(['Linguagem', 'Estrelas', 'Atualizado', 'Tópicos']);
    expect(c.rows.at(-1).tags).toEqual(['react', 'spotify']);
    expect(buttonLabels(c)).toEqual(['Ver código', 'Acessar']);
    expect(c.buttons.map((b) => b.variant)).toEqual(['secondary', 'primary']);
    expect(c.prompt).toBe('Visitar projeto?');
    expect(JSON.stringify(c)).not.toContain('Ver demo');
  });

  it('sem homepage mostra só "Ver código" como ação principal', () => {
    const c = repoContent({ ...repo, homepage: '' });
    expect(c.buttons).toHaveLength(1);
    expect(c.buttons[0]).toMatchObject({ label: 'Ver código', variant: 'primary' });
  });

  it('inclui Fork quando for fork e omite campos vazios', () => {
    const c = repoContent({ ...repo, fork: true, language: null, topics: [], pushedAt: null });
    expect(labels(c)).toEqual(['Estrelas', 'Fork']);
  });

  it('descarta URLs inseguras', () => {
    const c = repoContent({ ...repo, url: 'javascript:alert(1)', homepage: 'data:text/html,x' });
    expect(c.buttons).toEqual([]);
    expect(c.prompt).toBe('');
    const onlyCode = repoContent({ ...repo, homepage: 'javascript:alert(1)' });
    expect(buttonLabels(onlyCode)).toEqual(['Ver código']);
    for (const b of repoContent(repo).buttons) expect(b.url).toMatch(/^https:/);
  });

  it('usa singular para 1 estrela', () => {
    expect(repoContent({ ...repo, stars: 1 }).rating.label).toBe('1 estrela');
  });
});

describe('relicContent / aboutContent', () => {
  it('relíquia: linhas próprias, sem botões e com emblema da relíquia', () => {
    const stack = profile.stacks.find((s) => s.id === 'aws');
    const c = relicContent(stack);
    expect(c.rating.text).toBe('Stack');
    expect(labels(c)).toEqual(['Tipo', 'Tecnologia']);
    expect(c.buttons).toEqual([]);
    expect(c.emblem.sprite).toBeTruthy();
  });

  it('sobre mim: ofício e descrição', () => {
    const c = aboutContent(profile);
    expect(c.rows[0]).toEqual({ label: 'Ofício', value: profile.title });
    expect(c.description).toBe(profile.summary);
  });
});

describe('contactContent', () => {
  it('um único botão primário com o CTA do contato', () => {
    const email = profile.contacts.find((x) => x.id === 'email');
    const c = contactContent(email);
    expect(c.rating.text).toBe('Contato');
    expect(buttonLabels(c)).toEqual(['Enviar email']);
    expect(c.buttons[0].external).toBe(false);
    expect(c.buttons[0].url.startsWith('mailto:')).toBe(true);
  });

  it('links externos abrem em nova aba; URL insegura remove o botão', () => {
    const li = profile.contacts.find((x) => x.id === 'linkedin');
    expect(contactContent(li).buttons[0].external).toBe(true);
    expect(contactContent({ ...li, url: 'javascript:alert(1)' }).buttons).toEqual([]);
  });

  it('todos os tipos de contato têm emblema', () => {
    for (const contact of profile.contacts) expect(contactContent(contact).emblem.sprite).toBeTruthy();
  });
});

describe('moreContent (grimório)', () => {
  it('mostra total de repositórios e o botão para o GitHub', () => {
    const c = moreContent({ status: 'ready', remaining: 17, total: 23 });
    expect(c.rating.text).toBe('+17');
    expect(labels(c)).toEqual(['Total de repositórios', 'Fora dos portões']);
    expect(c.rows[0].value).toBe('23');
    expect(buttonLabels(c)).toEqual(['Ver todos no GitHub']);
  });

  it('sem total mantém só a contagem restante', () => {
    expect(labels(moreContent({ status: 'ready', remaining: 2 }))).toEqual(['Fora dos portões']);
  });

  it('erro e carregamento não quebram e URL insegura some', () => {
    expect(moreContent({ status: 'loading', remaining: 0 }).description).toMatch(/Carregando/);
    expect(moreContent({ status: 'error', message: 'Falhou', remaining: 0 }).description).toMatch(/Falhou/);
    expect(moreContent({ status: 'ready', remaining: 1, url: 'javascript:x' }).buttons).toEqual([]);
  });
});

describe('helpHints', () => {
  it('usa o rótulo da ação principal', () => {
    expect(helpHints(repoContent(repo))).toEqual({
      keys: 'Enter: Acessar · Esc: Fechar',
      touch: 'Toque para acessar',
    });
  });

  it('sem ação principal só oferece fechar', () => {
    const h = helpHints(relicContent(profile.stacks[0]));
    expect(h.keys).toBe('Esc: Fechar');
  });
});
