import { describe, expect, it } from 'vitest';
import {
  aboutContent,
  restContent,
  contactContent,
  helpHints,
  moreContent,
  relicContent,
  repoContent,
} from '../../../../src/ui/panel/panelContent.js';
import { profile } from '../../../../src/data/profile.ts';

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

const buttonLabels = (c) => c.buttons.map((b) => b.label);

describe('repoContent', () => {
  it('monta par do cabeçalho, mensagem e dois botões (Ver código + Acessar)', () => {
    const c = repoContent(repo);
    expect(c.title).toBe('BeShuffle');
    expect(c.header).toEqual({ label: 'Estrelas', value: '3', aria: '3 estrelas' });
    expect(c.kicker).toBe('TypeScript');
    expect(c.meta).toMatch(/^Atualizado em /);
    expect(c.tags).toEqual(['react', 'spotify']);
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
    expect(c.kicker).toBe('');
    expect(c.tags).toEqual([]);
    expect(c.meta).toBe('Fork');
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
    expect(repoContent({ ...repo, stars: 1 }).header.aria).toBe('1 estrela');
  });

  it('sem estrelas, a contagem não aparece', () => {
    expect(repoContent({ ...repo, stars: 0 }).header).toBeNull();
    expect(repoContent({ ...repo, stars: undefined }).header).toBeNull();
  });
});

describe('relicContent / aboutContent / restContent', () => {
  it('relíquia: cabeçalho Stack, nome como mensagem e sem botões', () => {
    const stack = profile.stacks.find((s) => s.id === 'aws');
    const c = relicContent(stack);
    expect(c.header.label).toBe('Stack');
    expect(c.title).toBe(stack.name);
    expect(c.buttons).toEqual([]);
  });

  it('lápide: descreve o portfólio, sem pergunta nem botão', () => {
    const c = aboutContent();
    expect(c.header.label).toBe('Projeto');
    expect(c.title).toBe('Sobre este portfólio');
    expect(c.description).toBe(
      'Este é o meu portfólio em forma de jogo. Ande pelo mundo e abra os objetos para conhecer minhas stacks, meus projetos e meus contatos.',
    );
    expect(c.prompt).toBe('');
    expect(c.buttons).toEqual([]);
  });

  it('fogueira: o resumo, o convite logo abaixo e o LinkedIn em nova aba', () => {
    const c = restContent(profile);
    expect(c.header.label).toBe('Fogueira');
    expect(c.title).toBe('Descanso na fogueira');
    expect(c.prompt).toBe('Ver o perfil?');
    expect(buttonLabels(c)).toEqual(['Abrir LinkedIn']);
    expect(c.buttons[0]).toMatchObject({ variant: 'primary', external: true });
    expect(c.buttons[0].url).toBe('https://www.linkedin.com/in/guilherme-perondi/');
    expect(c.description).toEqual([
      'Engenheiro de Software com 2 anos de experiência. Atuo com C#, .NET, AWS, Node.js, TypeScript e React.',
      'Quer me conhecer melhor? Estou no LinkedIn.',
    ]);
    expect(c.description[0]).toBe(profile.summary);
    expect(c.meta).toBe('');
    expect(c.tags).toEqual([]);
  });

  it('fogueira: sem link válido, sem botão e sem pergunta', () => {
    const unsafe = profile.contacts.map((x) => ({ ...x, url: 'javascript:alert(1)' }));
    for (const contacts of [unsafe, []]) {
      const c = restContent({ ...profile, contacts });
      expect(c.buttons).toEqual([]);
      expect(c.prompt).toBe('');
    }
  });
});

describe('contactContent', () => {
  it('um único botão primário com o CTA do contato', () => {
    const email = profile.contacts.find((x) => x.id === 'email');
    const c = contactContent(email);
    expect(c.header.label).toBe('Contato');
    expect(buttonLabels(c)).toEqual(['Enviar email']);
    expect(c.buttons[0].external).toBe(false);
    expect(c.buttons[0].url.startsWith('mailto:')).toBe(true);
  });

  it('links externos abrem em nova aba; URL insegura remove o botão', () => {
    const li = profile.contacts.find((x) => x.id === 'linkedin');
    expect(contactContent(li).buttons[0].external).toBe(true);
    expect(contactContent({ ...li, url: 'javascript:alert(1)' }).buttons).toEqual([]);
  });
});

describe('moreContent (grimório)', () => {
  it('sem nenhum projeto, diz que não encontrou', () => {
    const c = moreContent({ status: 'ready', remaining: 0, total: 0 });
    expect(c.description).toBe('Nenhum projeto encontrado');
    expect(c.header.value).toBe('0');
    expect(moreContent({ status: 'ready', remaining: 0, total: 2 }).description).toMatch(/já estão à mostra/);
  });

  it('mostra total de repositórios e o botão para o GitHub', () => {
    const c = moreContent({ status: 'ready', remaining: 17, total: 23 });
    expect(c.header).toMatchObject({ label: 'Repositórios', value: '23' });
    expect(c.meta).toMatch(/17/);
    expect(buttonLabels(c)).toEqual(['Ver todos no GitHub']);
  });

  it('sem total mantém só a contagem restante', () => {
    expect(moreContent({ status: 'ready', remaining: 2 }).header).toMatchObject({ label: 'Restantes', value: '+2' });
  });

  it('erro e carregamento não quebram e URL insegura some', () => {
    expect(moreContent({ status: 'loading', remaining: 0 }).description).toMatch(/Carregando/);
    expect(moreContent({ status: 'error', message: 'Falhou', remaining: 0 }).description).toMatch(/Falhou/);
    expect(moreContent({ status: 'ready', remaining: 1, url: 'javascript:x' }).buttons).toEqual([]);
  });
});

describe('helpHints', () => {
  it('indica confirmar quando há ação principal', () => {
    expect(helpHints(repoContent(repo))).toEqual({
      keys: 'Enter : Confirmar',
      touch: 'Toque para confirmar',
    });
  });

  it('sem ação principal só oferece fechar', () => {
    const h = helpHints(relicContent(profile.stacks[0]));
    expect(h.keys).toBe('Esc : Fechar');
  });
});
