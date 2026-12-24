import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { inflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { PALETTE } from '../../../src/art/palette.js';
import { portrait, portraitSmall } from '../../../src/art/sprites/portrait.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const pub = (f) => join(ROOT, 'public', f);
const SITE = 'https://perondi09.github.io/Portifolio/';

function pngSize(file) {
  const b = readFileSync(pub(file));
  expect([...b.subarray(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  expect(b.subarray(12, 16).toString('ascii')).toBe('IHDR');
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}

/** Pixels RGB de um PNG gerado por scripts/art/png.js (RGBA, um IDAT, filtro 0), como inteiros. */
function pngPixels(file) {
  const b = readFileSync(pub(file));
  const [w, h] = pngSize(file);
  const at = b.indexOf('IDAT');
  const raw = inflateSync(b.subarray(at + 4, at + 4 + b.readUInt32BE(at - 4)));
  return { w, h, get: (x, y) => raw.readUIntBE(y * (w * 4 + 1) + 1 + x * 4, 3) };
}

describe('retrato do cavaleiro', () => {
  it.each([
    [portrait, 32],
    [portraitSmall, 16],
  ])('$name tem $1x$1 e usa só caracteres da paleta', (sprite, size) => {
    expect(sprite.width).toBe(size);
    expect(sprite.height).toBe(size);
    expect(sprite.frames).toHaveLength(1);
    const rows = sprite.frames[0];
    expect(rows).toHaveLength(size);
    for (const row of rows) {
      expect(row).toHaveLength(size);
      for (const ch of row) expect(ch === '.' || ch in PALETTE).toBe(true);
    }
  });
});

describe('ativos de SEO em public/', () => {
  it.each([
    ['favicon-16.png', 16, 16],
    ['favicon-32.png', 32, 32],
    ['apple-touch-icon.png', 180, 180],
    ['favicon-192.png', 192, 192],
    ['favicon-512.png', 512, 512],
    ['og-image.png', 1200, 630],
  ])('%s tem %ix%i', (file, w, h) => {
    expect(pngSize(file)).toEqual([w, h]);
  });

  it('og-image.png usa só a paleta e pixels inteiros de 4x4', () => {
    const { w, h, get } = pngPixels('og-image.png');
    const palette = new Set(Object.values(PALETTE).map((hex) => parseInt(hex.slice(1), 16)));
    const offPalette = new Set();
    let offGrid = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const color = get(x, y);
        if (!palette.has(color)) offPalette.add(color.toString(16));
        if (color !== get(x - (x % 4), y - (y % 4))) offGrid++;
      }
    }
    expect([...offPalette]).toEqual([]);
    expect(offGrid).toBe(0);
  });

  it('favicon.svg é feito de <rect> com crispEdges', () => {
    const svg = readFileSync(pub('favicon.svg'), 'utf8');
    expect(svg).toContain('shape-rendering="crispEdges"');
    expect(svg).toContain('<rect ');
  });

  it('site.webmanifest é JSON válido e aponta ícones existentes', () => {
    const m = JSON.parse(readFileSync(pub('site.webmanifest'), 'utf8'));
    expect(m.start_url).toBe('/Portifolio/');
    expect(m.display).toBe('standalone');
    expect(Object.values(PALETTE)).toContain(m.theme_color);
    expect(Object.values(PALETTE)).toContain(m.background_color);
    const sizes = m.icons.map((i) => i.sizes);
    expect(sizes).toEqual(expect.arrayContaining(['192x192', '512x512']));
    for (const i of m.icons) expect(existsSync(pub(i.src))).toBe(true);
  });

  it('robots.txt e sitemap.xml apontam para a URL pública', () => {
    const robots = readFileSync(pub('robots.txt'), 'utf8');
    expect(robots).toMatch(/User-agent: \*\nAllow: \//);
    expect(robots).toContain(`Sitemap: ${SITE}sitemap.xml`);
    const sitemap = readFileSync(pub('sitemap.xml'), 'utf8');
    expect(sitemap).toContain(`<loc>${SITE}</loc>`);
    expect(sitemap.match(/<url>/g)).toHaveLength(1);
  });
});

describe('index.html', () => {
  const html = readFileSync(join(ROOT, 'index.html'), 'utf8');

  it.each([
    'rel="canonical"',
    'rel="icon" type="image/svg+xml"',
    'rel="apple-touch-icon"',
    'rel="manifest"',
    'name="theme-color"',
    'property="og:type" content="website"',
    'property="og:title" content="Guilherme Perondi — Portfólio"',
    'property="og:description"',
    `property="og:url" content="${SITE}"`,
    `property="og:image" content="${SITE}og-image.png"`,
    'property="og:image:width" content="1200"',
    'property="og:image:height" content="630"',
    'property="og:locale" content="pt_BR"',
    'name="twitter:card" content="summary_large_image"',
  ])('contém %s', (frag) => {
    expect(html).toContain(frag);
  });

  it('tem JSON-LD Person válido', () => {
    const m = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    const ld = JSON.parse(m[1]);
    expect(ld['@type']).toBe('Person');
    expect(ld.jobTitle).toBe('Engenheiro de Software');
    expect(ld.sameAs).toEqual([
      'https://www.linkedin.com/in/guilherme-perondi/',
      'https://github.com/perondi09',
    ]);
  });
});
