import { describe, expect, it } from 'vitest';
import { COLLAPSED_PROJECTS, listSections } from '../../../../src/ui/list/listSections.ts';
import { NO_LANGUAGE } from '../../../../src/ui/list/repoFilter.ts';

const make = (n, extra = {}, prefix = 'p') =>
  Array.from({ length: n }, (_, i) => ({ name: `${prefix}${i}`, language: 'Java', ...extra }));
const stars = make(2, { featured: true }, 'd');
const forks = make(4, { fork: true, language: 'C#' }, 'f');
const names = (list) => list.map((r) => r.name);

describe('listSections sem filtro', () => {
  it('mostra destaques, 6 projetos próprios e separa os forks', () => {
    const own = make(13);
    const s = listSections([...stars, ...own.slice(0, 3), ...forks, ...own.slice(3)]);
    expect(names(s.featured)).toEqual(['d0', 'd1']);
    expect(names(s.projects)).toEqual(names(own.slice(0, COLLAPSED_PROJECTS)));
    expect(s.hidden).toBe(7);
    expect(names(s.forks)).toEqual(['f0', 'f1', 'f2', 'f3']);
    expect(s.total).toBe(19);
  });

  it('expandida, mostra todos os próprios e mantém os forks à parte', () => {
    const s = listSections([...stars, ...make(13), ...forks], { expanded: true });
    expect(s.projects).toHaveLength(13);
    expect(s.hidden).toBe(0);
    expect(s.forks).toHaveLength(4);
  });

  it.each([
    [5, 5, 0],
    [6, 6, 0],
    [7, 7, 0],
    [8, 6, 2],
  ])('com %i projetos mostra %i e esconde %i (nunca só um)', (n, shown, hidden) => {
    const s = listSections(make(n));
    expect(s.projects).toHaveLength(shown);
    expect(s.hidden).toBe(hidden);
    expect(s.forks).toEqual([]);
  });

  it('um fork em destaque continua nos destaques', () => {
    const s = listSections([{ name: 'x', fork: true, featured: true }, ...make(1)]);
    expect(names(s.featured)).toEqual(['x']);
    expect(s.forks).toEqual([]);
  });

  it('só com forks, eles aparecem na lista em vez de um grupo fechado', () => {
    const s = listSections(forks);
    expect(s.projects).toEqual(forks);
    expect(s.forks).toEqual([]);
  });

  it('lista vazia', () => {
    expect(listSections([])).toEqual({
      featured: [],
      projects: [],
      hidden: 0,
      forks: [],
      total: 0,
    });
  });
});

describe('listSections com filtro', () => {
  it('mostra todos os resultados, forks incluídos, sem corte nem grupo', () => {
    const repos = [...stars, ...make(9), ...make(2, { fork: true }, 'j'), ...forks];
    const s = listSections(repos, { language: 'Java' });
    expect(names(s.featured)).toEqual(['d0', 'd1']);
    expect(names(s.projects)).toEqual([...names(make(9)), 'j0', 'j1']);
    expect(s.hidden).toBe(0);
    expect(s.forks).toEqual([]);
    expect(s.total).toBe(13);
  });

  it('aceita a chave de quem não tem linguagem', () => {
    const s = listSections([{ name: 'n', language: null }, ...forks], { language: NO_LANGUAGE });
    expect(names(s.projects)).toEqual(['n']);
  });
});
