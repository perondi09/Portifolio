/**
 * Paleta única da arte 8-bit (fonte única de verdade).
 * Cada sprite/cena usa APENAS estes caracteres. '.' = transparente.
 *
 * 20 cores de cenário (cinzas de cinza, azuis frios, osso, ferrugem, brasa, musgo)
 * + 5 cores de acento exclusivas dos relicários (Node, TS, React, C#/.NET).
 */
export const TRANSPARENT = '.';

export const PALETTE = Object.freeze({
  // contorno e noites
  k: '#0d0b12', // contorno / preto quente
  d: '#1b1826', // noite profunda
  n: '#2c2745', // roxo noturno
  s: '#453e6b', // crepúsculo roxo
  // azuis-acinzentados frios
  b: '#3d4a6b', // azul-cinza escuro
  u: '#6a7ba0', // azul-cinza
  l: '#9fb0cc', // azul-cinza claro (névoa, chuva)
  // cinzas de cinza (pedra e ferro)
  a: '#3b3b44', // cinza escuro
  h: '#6c6c76', // cinza médio
  g: '#a6a6ae', // cinza claro
  // osso
  w: '#d8d0b8', // osso
  x: '#f2ecd6', // osso claro
  // ferrugem e brasa
  r: '#7a3a22', // ferrugem escura
  t: '#b0622f', // ferrugem
  o: '#e0782a', // brasa laranja
  y: '#f7b83c', // âmbar
  f: '#ffe9a0', // chama pálida
  // musgo
  m: '#2d4a2b', // musgo escuro
  e: '#5c8a3a', // musgo
  // acentos de relíquias
  v: '#8bb04a', // verde Node claro
  p: '#5b3a8a', // roxo C# / .NET
  q: '#9a6fd0', // roxo claro
  c: '#35c4d8', // ciano React
  i: '#1f6fd1', // azul TypeScript
});

/** Nomes pt-BR para a fileira de amostras do preview. */
export const PALETTE_NAMES = Object.freeze({
  k: 'contorno', d: 'noite', n: 'roxo noturno', s: 'crepúsculo',
  b: 'azul escuro', u: 'azul frio', l: 'névoa',
  a: 'ferro', h: 'pedra', g: 'pedra clara',
  w: 'osso', x: 'osso claro',
  r: 'ferrugem', t: 'cobre', o: 'brasa', y: 'âmbar', f: 'chama',
  m: 'musgo escuro', e: 'musgo',
  v: 'verde node', p: 'roxo', q: 'roxo claro', c: 'ciano', i: 'azul ts',
});

export const PALETTE_CHARS = Object.freeze(Object.keys(PALETTE));
