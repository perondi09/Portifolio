import { describe, it, expect } from 'vitest';
import {
  nearestInteractable,
  promptText,
  safeUrl,
  safeWebUrl,
  truncate,
} from '../../../src/engine/interactions.ts';
import { keyToAction, axisFromHeld } from '../../../src/engine/input.ts';
import { clampDt } from '../../../src/engine/loop.ts';
import { layoutWorld } from '../../../src/engine/world.ts';
import { profile } from '../../../src/data/profile.ts';
import { normalizeRepos } from '../../../src/data/normalizeRepos.ts';
import { buildInteractables } from '../../../src/game/world/interactables.js';

describe('nearestInteractable', () => {
  const list = [
    { id: 'a', x: 100, radius: 20 },
    { id: 'b', x: 130 },
    { id: 'c', x: 400, radius: 10 },
  ];
  it('retorna null fora de alcance', () => {
    expect(nearestInteractable(250, list)).toBeNull();
    expect(nearestInteractable(100, [])).toBeNull();
  });
  it('escolhe o mais próximo dentro do raio', () => {
    expect(nearestInteractable(105, list).id).toBe('a');
    expect(nearestInteractable(120, list).id).toBe('b');
  });
  it('respeita raio individual', () => {
    expect(nearestInteractable(415, list)).toBeNull();
    expect(nearestInteractable(405, list).id).toBe('c');
  });
});

describe('helpers de texto e URL', () => {
  it('promptText por dispositivo', () => {
    expect(promptText(false)).toBe('E: abrir');
    expect(promptText(true)).toBe('Abrir');
    expect(promptText(false, 'descansar')).toBe('E: descansar');
    expect(promptText(true, 'descansar')).toBe('Descansar');
  });
  it('truncate', () => {
    expect(truncate('abc', 5)).toBe('abc');
    expect(truncate('abcdefgh', 5)).toBe('abcd…');
  });
  it('safeUrl só aceita http(s) e mailto', () => {
    expect(safeUrl('https://github.com/perondi09')).toBe('https://github.com/perondi09');
    expect(safeUrl('mailto:a@b.com')).toBe('mailto:a@b.com');
    expect(safeUrl('javascript:alert(1)')).toBeNull();
    expect(safeUrl('data:text/html,x')).toBeNull();
    expect(safeUrl('')).toBeNull();
    expect(safeUrl(undefined)).toBeNull();
    expect(safeUrl('não é url')).toBeNull();
  });

  it('safeUrl rejeita variações maliciosas', () => {
    for (const bad of [
      'javascript:alert(1)',
      '  JavaScript:alert(1)',
      'JAVASCRIPT:alert(1)',
      '\tjava\nscript:alert(1)',
      'data:text/html;base64,PHNjcmlwdD4=',
      'vbscript:msgbox(1)',
      '//evil.example/x',
      'file:///etc/passwd',
      'ftp://x.io/f',
    ]) {
      expect(safeUrl(bad)).toBeNull();
    }
    expect(safeUrl('  HTTPS://Example.com/a  ')).toBe('https://example.com/a');
    expect(safeUrl('MAILTO:a@b.com')).toBe('mailto:a@b.com');
  });

  it('safeWebUrl (repositórios) aceita só http(s)', () => {
    expect(safeWebUrl('https://github.com/perondi09/x')).toBe('https://github.com/perondi09/x');
    expect(safeWebUrl(' http://x.io ')).toBe('http://x.io/');
    for (const bad of [
      'mailto:a@b.com',
      'javascript:alert(1)',
      'data:text/html,x',
      'vbscript:x',
      '//x.io',
      '',
      null,
      5,
    ]) {
      expect(safeWebUrl(bad)).toBeNull();
    }
  });

  it('normalizeRepos descarta url/homepage não http(s)', () => {
    const [r] = normalizeRepos([
      { name: 'a', url: 'javascript:alert(1)', homepage: 'mailto:a@b.com' },
    ]);
    expect(r.url).toBe('');
    expect(r.homepage).toBe('');
  });
});

describe('input', () => {
  it('mapeia teclas', () => {
    for (const k of ['ArrowLeft', 'a', 'A']) expect(keyToAction(k)).toBe('left');
    for (const k of ['ArrowRight', 'd', 'D']) expect(keyToAction(k)).toBe('right');
    for (const k of ['e', 'E', 'Enter', ' ']) expect(keyToAction(k)).toBe('interact');
    expect(keyToAction('Escape')).toBe('close');
    expect(keyToAction('x')).toBeNull();
  });
  it('eixo: ambos os lados se anulam', () => {
    expect(axisFromHeld({ left: true, right: false })).toBe(-1);
    expect(axisFromHeld({ left: false, right: true })).toBe(1);
    expect(axisFromHeld({ left: true, right: true })).toBe(0);
    expect(axisFromHeld({})).toBe(0);
  });
  it('clampDt limita saltos grandes', () => {
    expect(clampDt(16)).toBeCloseTo(0.016);
    expect(clampDt(5000)).toBe(0.05);
    expect(clampDt(-4)).toBe(0);
  });
});

describe('buildInteractables / normalizeRepos', () => {
  const repos = normalizeRepos([
    { name: 'a', url: 'https://x', stars: '5', topics: ['t', 3] },
    { name: '' },
    null,
    { name: 'b', description: 7 },
  ]);

  it('normaliza e descarta entradas inválidas', () => {
    expect(repos).toHaveLength(2);
    expect(repos[0]).toMatchObject({ name: 'a', stars: 5, topics: ['t'], fork: false });
    expect(repos[1].description).toBe('');
    expect(normalizeRepos(undefined)).toEqual([]);
  });

  it('cria lápide, 6 relíquias, portas por repo e 4 contatos, em ordem espacial por zona', () => {
    const layout = layoutWorld(repos.length);
    const list = buildInteractables(layout, profile, repos);
    const by = (kind) => list.filter((i) => i.kind === kind);
    expect(by('gravestone')).toHaveLength(1);
    expect(by('relic')).toHaveLength(6);
    expect(list.filter((i) => i.zone === 'catacumbas')).toHaveLength(repos.length + 1); // + o grimório
    expect(list.filter((i) => i.zone === 'torre')).toHaveLength(4);
    for (const it of list) {
      const z = layout.zones.find((zz) => zz.id === it.zone);
      expect(it.x).toBeGreaterThanOrEqual(z.x);
      expect(it.x).toBeLessThanOrEqual(z.x + z.width);
    }
  });

  it('contatos têm as URLs combinadas', () => {
    const urls = profile.contacts.map((c) => c.url);
    expect(urls).toContain('mailto:guilhermeperondi09@gmail.com');
    expect(urls).toContain('https://www.linkedin.com/in/guilherme-perondi/');
    expect(urls).toContain('https://github.com/perondi09');
    expect(urls).toContain('https://wa.me/5511932177405');
  });
});
