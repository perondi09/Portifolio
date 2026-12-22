/**
 * Gera os ativos de SEO/compartilhamento em public/: favicons, ícones do manifest, og-image,
 * site.webmanifest, robots.txt e sitemap.xml. Determinístico, sem dependências além de node:*.
 * Uso: npm run build:meta
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PALETTE } from '../src/art/palette.js';
import { paintRows } from '../src/art/render.js';
import { portrait, portraitSmall } from '../src/art/sprites/portrait.js';
import { knight } from '../src/art/sprites/knight.js';
import { SCENE_W, SCENE_H, createRuinasScene } from '../src/art/scenes/index.js';
import { encodePNG, upscale } from './png.js';
import { createCtx } from './canvas-shim.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'public');
export const SITE_URL = 'https://perondi09.github.io/Portifolio/';
export const OG_W = 1200;
export const OG_H = 630;

mkdirSync(OUT, { recursive: true });
const written = [];
function save(name, data) {
  writeFileSync(join(OUT, name), data);
  written.push(name);
}

/** Ícone quadrado: ctx size x size, retrato em escala inteira centralizado sobre fundo opcional. */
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

/** SVG com um <rect> por corrida horizontal de mesma cor. */
function spriteSvg(sprite) {
  const rects = [];
  sprite.frames[0].forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      let end = x + 1;
      while (end < row.length && row[end] === ch) end++;
      if (PALETTE[ch]) rects.push(`<rect x="${x}" y="${y}" width="${end - x}" height="1" fill="${PALETTE[ch]}"/>`);
      x = end;
    }
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${sprite.width} ${sprite.height}" width="${sprite.width}" height="${sprite.height}" shape-rendering="crispEdges">\n${rects.join('\n')}\n</svg>\n`;
}

// ---------- fonte bitmap 5x7 (maiúsculas) ----------
const G = {
  A: '.###.#...##...#######...##...##...#', B: '####.#...##...#####.#...##...#####.',
  C: '.#####....#....#....#....#.....####', D: '####.#...##...##...##...##...#####.',
  E: '######....#....####.#....#....#####', F: '######....#....####.#....#....#....',
  G: '.#####....#....#.####...##...#.###.', H: '#...##...##...#######...##...##...#',
  I: '#####..#....#....#....#....#..#####', J: '..###...#....#....#....#.#..#..##..',
  K: '#...##..#.#.#..##...#.#..#..#.#...#', L: '#....#....#....#....#....#....#####',
  M: '#...###.###.#.##.#.##...##...##...#', N: '#...###..##.#.##..###...##...##...#',
  O: '.###.#...##...##...##...##...#.###.', P: '####.#...##...#####.#....#....#....',
  Q: '.###.#...##...##...##.#.##..#..##.#', R: '####.#...##...#####.#.#..#..#.#...#',
  S: '.#####....#.....###.....#....#####.', T: '#####..#....#....#....#....#....#..',
  U: '#...##...##...##...##...##...#.###.', V: '#...##...##...##...##...#.#.#...#..',
  W: '#...##...##...##.#.##.#.###.###...#', X: '#...##...#.#.#...#...#.#.#...##...#',
  Y: '#...##...#.#.#...#....#....#....#..', Z: '#####....#...#...#...#...#....#####',
  ' ': '.'.repeat(35), '·': `${'.'.repeat(15)}..#..${'.'.repeat(15)}`,
};
const ACCENTS = { Ó: 'O', Á: 'A' };

function drawText(ctx, text, x, y, scale, color) {
  ctx.fillStyle = PALETTE[color];
  let cx = x;
  for (const raw of text) {
    const accent = ACCENTS[raw];
    const glyph = G[accent ?? raw];
    if (!glyph) throw new Error(`glifo ausente: ${raw}`);
    for (let i = 0; i < 35; i++) {
      if (glyph[i] === '#') ctx.fillRect(cx + (i % 5) * scale, y + Math.floor(i / 5) * scale, scale, scale);
    }
    if (accent) {
      ctx.fillRect(cx + 3 * scale, y - 2 * scale, scale, scale);
      ctx.fillRect(cx + 2 * scale, y - scale, scale, scale);
    }
    cx += 6 * scale;
  }
  return cx;
}

// ---------- favicons e ícones ----------
save('favicon-16.png', iconPng(portraitSmall, 16));
save('favicon-32.png', iconPng(portrait, 32));
save('apple-touch-icon.png', iconPng(portrait, 180, 'd'));
save('favicon-192.png', iconPng(portrait, 192));
save('favicon-512.png', iconPng(portrait, 512));
save('favicon.svg', spriteSvg(portraitSmall));

// ---------- og-image 1200x630 ----------
function ogImage() {
  const scene = createRuinasScene(1101, { variant: 'a' });
  const sctx = createCtx(SCENE_W, SCENE_H);
  scene.paint(sctx, SCENE_W, SCENE_H, 0);
  const sc = 4;
  const big = upscale(SCENE_W, SCENE_H, sctx.data, sc); // 1280x720
  const ctx = createCtx(OG_W, OG_H);
  const cropX = (big.width - OG_W) / 2;
  const cropY = big.height - OG_H; // ancora no chão da cena
  for (let y = 0; y < OG_H; y++) {
    const s = ((y + cropY) * big.width + cropX) * 4;
    ctx.data.set(big.rgba.subarray(s, s + OG_W * 4), y * OG_W * 4);
  }
  // cavaleiro ao lado da fogueira (coordenadas de cena -> imagem)
  paintRows(ctx, knight.frames[0], 112 * sc - cropX, 126 * sc - cropY, sc, false);
  // painel escuro para o texto
  ctx.fillStyle = PALETTE.k;
  ctx.globalAlpha = 0.72;
  ctx.fillRect(0, 150, OG_W, 250);
  ctx.globalAlpha = 1;
  ctx.fillStyle = PALETTE.y;
  ctx.fillRect(0, 150, OG_W, 4);
  ctx.fillRect(0, 396, OG_W, 4);
  // avatar
  const px = 60;
  const py = 195;
  paintRows(ctx, portrait.frames[0], px, py, 5, false);
  // textos
  const tx = px + 160 + 50;
  drawText(ctx, 'GUILHERME PERONDI', tx + 6, 206 + 6, 8, 'k');
  drawText(ctx, 'GUILHERME PERONDI', tx, 206, 8, 'x');
  const sub = 'PORTFÓLIO JOGÁVEL · ENGENHEIRO DE SOFTWARE';
  drawText(ctx, sub, tx + 3, 312 + 3, 3, 'k');
  drawText(ctx, sub, tx, 312, 3, 'y');
  return encodePNG(OG_W, OG_H, ctx.data);
}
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
