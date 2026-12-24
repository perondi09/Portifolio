import { describe, expect, it } from 'vitest';
import { profile } from '../../../../src/data/profile.ts';
import { orderWithFeatured } from '../../../../src/game/projects/featured.ts';
import { normalizeRepos } from '../../../../src/data/normalizeRepos.ts';
import { MAX_STACK_REPOS, reposForStack } from '../../../../src/game/projects/stackRepos.ts';

// repositórios públicos reais (nome, linguagem, tópicos, fork), na ordem da API
const REAL = [
  ['Portifolio', 'JavaScript', 'game,javascript,pixel-art,portfolio,vite'],
  ['petfinder', 'TypeScript', 'express,nodejs,typescript'],
  ['gestao-de-eventos', 'JavaScript', 'express,javascript,nodejs,rest-api'],
  [
    'BeShuffle',
    'Java',
    'aws,docker,java,postgresql,react,spotify-api,spring-boot,terraform,typescript',
  ],
  ['SoundFy', 'Java', 'java,jpa,postgresql,rest-api,spring-boot'],
  ['qrcode.generator', 'Java', 'aws-s3,docker,java,qrcode,spring-boot,zxing'],
  ['Pokedex', 'CSS', 'css,html,javascript,pokeapi'],
  ['trilha-net-api-desafio', 'C#', 'csharp,dio,dotnet,entity-framework', true],
  ['ApiCatalogoJogos', 'C#', 'crud,csharp,dotnet,rest-api'],
  ['trilha-net-banco-de-dados-desafio', 'TSQL', 'dio,sql,sql-server,tsql', true],
  ['trilha-net-poo-desafio', 'C#', 'csharp,dio,dotnet,oop', true],
  ['trilha-net-explorando-desafio', 'C#', 'csharp,dio,dotnet', true],
].map(([name, language, topics, fork = false]) => ({
  name,
  language,
  topics: topics.split(','),
  fork,
  url: `https://github.com/perondi09/${name}`,
}));
const repos = orderWithFeatured(normalizeRepos(REAL), profile.featuredRepos);
const names = (id, list = repos, max) => reposForStack(id, list, max).repos.map((r) => r.name);

describe('reposForStack', () => {
  it.each([
    ['node', ['petfinder', 'gestao-de-eventos']],
    ['typescript', ['BeShuffle', 'petfinder']],
    ['react', ['BeShuffle']],
    ['aws', ['BeShuffle', 'qrcode.generator']],
  ])('%s: encontra os repositórios reais, destaques primeiro', (id, expected) => {
    expect(names(id)).toEqual(expected);
  });

  it.each(['csharp', 'dotnet'])('%s: projetos próprios antes dos forks', (id) => {
    expect(names(id)).toEqual([
      'ApiCatalogoJogos',
      'trilha-net-api-desafio',
      'trilha-net-poo-desafio',
      'trilha-net-explorando-desafio',
    ]);
  });

  it('toda stack do perfil tem regra e ao menos um projeto', () => {
    for (const { id } of profile.stacks) expect(names(id), id).not.toEqual([]);
  });

  it('limita a lista, mas informa o total', () => {
    const many = Array.from({ length: 9 }, (_, i) => ({ name: `r${i}`, topics: ['react'] }));
    expect(reposForStack('react', many)).toMatchObject({ total: 9 });
    expect(names('react', many)).toHaveLength(MAX_STACK_REPOS);
    expect(names('react', many, 2)).toEqual(['r0', 'r1']);
  });

  it('casa pela linguagem mesmo sem tópicos, sem diferenciar maiúsculas', () => {
    expect(names('csharp', [{ name: 'a', language: 'C#' }])).toEqual(['a']);
    expect(names('react', [{ name: 'b', topics: ['React'] }])).toEqual(['b']);
  });

  it('não confunde linguagem com tópico nem altera a lista recebida', () => {
    const before = [...repos];
    expect(names('dotnet', [{ name: 'a', language: 'C#', topics: [] }])).toEqual([]);
    reposForStack('csharp', repos);
    expect(repos).toEqual(before);
  });

  it('stack desconhecida ou lista vazia não tem projetos', () => {
    expect(reposForStack('cobol', repos)).toEqual({ repos: [], total: 0 });
    expect(reposForStack('node', [])).toEqual({ repos: [], total: 0 });
  });
});
