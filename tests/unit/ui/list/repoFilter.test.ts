import { describe, expect, it } from 'vitest';
import {
  ALL_LANGUAGES,
  NO_LANGUAGE,
  filterByLanguage,
  languageOf,
  languageOptions,
  resultsLabel,
  splitFeatured,
} from '../../../../src/ui/list/repoFilter.ts';

const r = (name, language, featured = false) => ({ name, language, featured });
const repos = [
  r('A', 'TypeScript', true),
  r('B', 'Java'),
  r('C', 'Java'),
  r('D', 'C#'),
  r('E', null),
  r('F', 'TypeScript'),
  r('G', 'Java'),
];

describe('languageOptions', () => {
  it('começa em "Todas" com o total e ordena por quantidade, "Outras" por último', () => {
    expect(languageOptions(repos).map((o) => [o.label, o.count])).toEqual([
      ['Todas', 7],
      ['Java', 3],
      ['TypeScript', 2],
      ['C#', 1],
      ['Outras', 1],
    ]);
  });

  it('desempata em ordem alfabética e ignora linguagens ausentes', () => {
    const o = languageOptions([r('x', 'Rust'), r('y', 'Go')]);
    expect(o.map((x) => x.key)).toEqual([ALL_LANGUAGES, 'Go', 'Rust']);
  });

  it('lista vazia só tem "Todas" com 0', () => {
    expect(languageOptions([])).toEqual([{ key: ALL_LANGUAGES, label: 'Todas', count: 0 }]);
  });
});

describe('filterByLanguage', () => {
  it('"all" devolve tudo e uma linguagem filtra mantendo a ordem', () => {
    expect(filterByLanguage(repos)).toBe(repos);
    expect(filterByLanguage(repos, 'Java').map((x) => x.name)).toEqual(['B', 'C', 'G']);
  });

  it('repositório sem linguagem entra em "Outras"', () => {
    expect(languageOf(repos[4])).toBe(NO_LANGUAGE);
    expect(NO_LANGUAGE).toBe('other'); // a chave não depende do idioma
    expect(filterByLanguage(repos, NO_LANGUAGE).map((x) => x.name)).toEqual(['E']);
  });

  it('linguagem inexistente dá lista vazia', () => {
    expect(filterByLanguage(repos, 'Cobol')).toEqual([]);
  });
});

describe('splitFeatured / resultsLabel', () => {
  it('separa destaques dos demais', () => {
    const { featured, others } = splitFeatured(repos);
    expect(featured.map((x) => x.name)).toEqual(['A']);
    expect(others).toHaveLength(6);
  });

  it('singular e plural', () => {
    expect(resultsLabel(0)).toBe('0 repositórios');
    expect(resultsLabel(1)).toBe('1 repositório');
    expect(resultsLabel(19)).toBe('19 repositórios');
  });
});
