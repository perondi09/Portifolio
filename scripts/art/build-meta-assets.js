/**
 * Gera os ativos de SEO/compartilhamento em public/: favicons, ícones do manifest, og-image,
 * site.webmanifest, robots.txt e sitemap.xml. Determinístico, sem dependências além de node:*.
 * Uso: npm run build:meta
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PALETTE } from '../../src/art/palette.js';
import { paintRows } from '../../src/art/render.js';
import { portrait, portraitSmall } from '../../src/art/sprites/portrait.js';
import { createCtx } from './canvas-shim.js';
import { ogImage } from './og-image.js';
import { encodePNG } from './png.js';

/** @import { Color, Sprite } from '../../src/types.ts' */

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'public');
const SITE_URL = 'https://perondi09.github.io/Portifolio/';

mkdirSync(OUT, { recursive: true });
/** @type {string[]} */
const written = [];

/**
 * @param {string} name
 * @param {string | Uint8Array} data
 */
function save(name, data) {
  writeFileSync(join(OUT, name), data);
  written.push(name);
}

/**
 * Ícone quadrado: ctx size x size, retrato em escala inteira centralizado sobre fundo opcional.
 * @param {Sprite} sprite
 * @param {number} size
 * @param {Color} [bg]
 */
function iconPng(sprite, size, bg) {
  const ctx = createCtx(size, size);
  if (bg) {
    ctx.fillStyle = PALETTE[bg];
    ctx.fillRect(0, 0, size, size);
  }
  const k = Math.floor(size / sprite.width);
  const off = Math.floor((size - sprite.width * k) / 2);
  paintRows(ctx, sprite.frames[0], off, off, k, false);
  return encodePNG(size, size, ctx.data);
}

/**
 * SVG com um <rect> por corrida horizontal de mesma cor.
 * @param {Sprite} sprite
 */
function spriteSvg(sprite) {
  /** @type {string[]} */
  const rects = [];
  sprite.frames[0].forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      let end = x + 1;
      while (end < row.length && row[end] === ch) end++;
      const color = PALETTE[/** @type {Color} */ (ch)];
      if (color) rects.push(`<rect x="${x}" y="${y}" width="${end - x}" height="1" fill="${color}"/>`);
      x = end;
    }
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${sprite.width} ${sprite.height}" width="${sprite.width}" height="${sprite.height}" shape-rendering="crispEdges">\n${rects.join('\n')}\n</svg>\n`;
}

// ---------- favicons e ícones ----------
save('favicon-16.png', iconPng(portraitSmall, 16));
save('favicon-32.png', iconPng(portrait, 32));
save('apple-touch-icon.png', iconPng(portrait, 180, 'd'));
save('favicon-192.png', iconPng(portrait, 192));
save('favicon-512.png', iconPng(portrait, 512));
save('favicon.svg', spriteSvg(portraitSmall));

// ---------- imagem de compartilhamento ----------
save('og-image.png', ogImage());

// ---------- manifest, robots, sitemap ----------
save(
  'site.webmanifest',
  `${JSON.stringify(
    {
      name: 'Guilherme Perondi — Portfólio',
      short_name: 'Perondi',
      description: 'Portfólio jogável de Guilherme Perondi, Engenheiro de Software.',
      lang: 'pt-BR',
      start_url: '/Portifolio/',
      scope: '/Portifolio/',
      display: 'standalone',
      theme_color: PALETTE.k,
      background_color: PALETTE.d,
      icons: [
        { src: 'favicon-192.png', sizes: '192x192', type: 'image/png' },
        { src: 'favicon-512.png', sizes: '512x512', type: 'image/png' },
        { src: 'apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
      ],
    },
    null,
    2,
  )}\n`,
);
save('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}sitemap.xml\n`);
save(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>${SITE_URL}</loc>\n  </url>\n</urlset>\n`,
);

console.log(`${written.length} arquivos em ${relative(ROOT, OUT)}: ${written.join(', ')}`);
