/**
 * Exporta toda a pixel art (sprites, cenas e paleta) para docs/pixel-art/ como PNG.
 * Determinístico, sem dependências além de node:*. Uso: npm run export:art
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PALETTE, PALETTE_NAMES } from '../src/art/palette.js';
import { paintRows } from '../src/art/render.js';
import { knight } from '../src/art/sprites/knight.js';
import {
  campfire, torch, runeGate, pedestalSprite, crow, crowFlying,
  scrollSprite, gravestoneSprite, bannerSprite, skull,
} from '../src/art/sprites/props.js';
import { relicList } from '../src/art/sprites/relics.js';
import {
  SCENE_W, SCENE_H, createRuinasScene, createCatacumbasScene, createTorreScene,
} from '../src/art/scenes/index.js';
import { lightningAt } from '../src/art/scenes/torre.js';
import { encodePNG, upscale, hexToRgb } from './png.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'docs', 'pixel-art');
const SCALE = 4;

let pngCount = 0;
const manifest = { knight: null, props: [], relics: [], scenes: [] };

function writePng(file, width, height, rgba) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, encodePNG(width, height, rgba));
  pngCount++;
}

/** Salva 1x e @4x. `base` sem extensão. */
function writeBoth(base, width, height, rgba) {
  writePng(`${base}.png`, width, height, rgba);
  const big = upscale(width, height, rgba, SCALE);
  writePng(`${base}@${SCALE}x.png`, big.width, big.height, big.rgba);
}

/** Contexto 2D mínimo sobre buffer RGBA: fillStyle/fillRect/globalAlpha/save/restore/translate/scale. */
function createCtx(width, height) {
  const data = new Uint8Array(width * height * 4);
  const stack = [];
  let tx = 0, ty = 0, sx = 1, sy = 1;
  const ctx = {
    data,
    fillStyle: '#000000',
    globalAlpha: 1,
    save() { stack.push([tx, ty, sx, sy, ctx.globalAlpha]); },
    restore() { [tx, ty, sx, sy, ctx.globalAlpha] = stack.pop(); },
    translate(x, y) { tx += x * sx; ty += y * sy; },
    scale(x, y) { sx *= x; sy *= y; },
    fillRect(x, y, w, h) {
      const [r, g, b] = hexToRgb(ctx.fillStyle);
      const a = ctx.globalAlpha;
      const x0 = Math.max(0, Math.round(tx + x * sx));
      const y0 = Math.max(0, Math.round(ty + y * sy));
      const x1 = Math.min(width, Math.round(tx + (x + w) * sx));
      const y1 = Math.min(height, Math.round(ty + (y + h) * sy));
      for (let j = y0; j < y1; j++) {
        for (let i = x0; i < x1; i++) {
          const o = (j * width + i) * 4;
          if (a >= 1) {
            data[o] = r; data[o + 1] = g; data[o + 2] = b; data[o + 3] = 255;
          } else {
            data[o] = Math.round(data[o] * (1 - a) + r * a);
            data[o + 1] = Math.round(data[o + 1] * (1 - a) + g * a);
            data[o + 2] = Math.round(data[o + 2] * (1 - a) + b * a);
            data[o + 3] = 255;
          }
        }
      }
    },
  };
  return ctx;
}

function frameRgba(sprite, rows, ctxW = sprite.width, ctxH = sprite.height) {
  const ctx = createCtx(ctxW, ctxH);
  paintRows(ctx, rows, 0, 0, 1, false);
  return ctx.data;
}

function sheetRgba(sprite, indices) {
  const w = sprite.width;
  const h = sprite.height;
  const ctx = createCtx(w * indices.length, h);
  indices.forEach((idx, n) => paintRows(ctx, sprite.frames[idx], n * w, 0, 1, false));
  return { width: w * indices.length, height: h, rgba: ctx.data };
}

/** Exporta um sprite em <dir>/<anim>/frame-N(.png|@4x.png) + sheet. Retorna a descrição para o README. */
function exportSprite(sprite, dir, rel) {
  const anims = Object.entries(sprite.animations);
  const used = new Set(anims.flatMap(([, a]) => a.frames));
  const groups = anims.map(([name, a]) => ({ name, indices: a.frames, fps: a.fps }));
  const rest = sprite.frames.map((_, i) => i).filter((i) => !used.has(i));
  if (rest.length) groups.push({ name: groups.length ? 'outros' : 'estatico', indices: rest, fps: null });

  for (const g of groups) {
    const gdir = join(dir, g.name);
    g.indices.forEach((idx, n) => {
      writeBoth(join(gdir, `frame-${n}`), sprite.width, sprite.height, frameRgba(sprite, sprite.frames[idx]));
    });
    const s = sheetRgba(sprite, g.indices);
    writeBoth(join(gdir, 'sheet'), s.width, s.height, s.rgba);
  }
  return {
    id: rel.split('/').pop(),
    label: sprite.label,
    rel,
    width: sprite.width,
    height: sprite.height,
    frames: sprite.frames.length,
    groups: groups.map((g) => ({ name: g.name, count: g.indices.length, fps: g.fps })),
  };
}

// ---------- sprites ----------
mkdirSync(OUT, { recursive: true });
for (const d of ['knight', 'props', 'relics', 'scenes', 'palette']) rmSync(join(OUT, d), { recursive: true, force: true });

manifest.knight = exportSprite(knight, join(OUT, 'knight'), 'knight');

const props = [campfire, torch, runeGate, pedestalSprite, crow, crowFlying, scrollSprite, gravestoneSprite, bannerSprite, skull];
for (const p of props) manifest.props.push(exportSprite(p, join(OUT, 'props', p.name), `props/${p.name}`));

for (const r of relicList) {
  const id = r.name.replace(/^relic_/, '');
  manifest.relics.push(exportSprite(r, join(OUT, 'relics', id), `relics/${id}`));
}

// ---------- cenas ----------
function paintScene(scene, t) {
  const ctx = createCtx(SCENE_W, SCENE_H);
  scene.paint(ctx, SCENE_W, SCENE_H, t);
  return ctx.data;
}

/** Procura, de forma determinística, um instante com o raio bem visível. */
function boltTime(seed) {
  for (let t = 0; t < 60; t += 0.01) {
    const b = lightningAt(t, seed);
    if (b && b.strong && b.age > 0.04) return Math.round(t * 100) / 100;
  }
  return null;
}

const scenes = [createRuinasScene(), createCatacumbasScene(), createTorreScene()];
for (const scene of scenes) {
  const base = join(OUT, 'scenes', scene.id);
  writeBoth(base, SCENE_W, SCENE_H, paintScene(scene, 0));
  const entry = { id: scene.id, name: scene.name, rel: `scenes/${scene.id}`, variants: [] };
  if (scene.id === 'torre') {
    const t = boltTime(scene.seed);
    if (t !== null) {
      writeBoth(`${base}-raio`, SCENE_W, SCENE_H, paintScene(scene, t));
      entry.variants.push({ file: `${scene.id}-raio`, label: 'com relâmpago' });
    }
  }
  manifest.scenes.push(entry);
}

// ---------- paleta ----------
const keys = Object.keys(PALETTE);
const COLS = 5;
const CELL = 16;
const rowsN = Math.ceil(keys.length / COLS);
const pctx = createCtx(COLS * CELL, rowsN * CELL);
keys.forEach((k, i) => {
  pctx.fillStyle = PALETTE[k];
  pctx.fillRect((i % COLS) * CELL, Math.floor(i / COLS) * CELL, CELL, CELL);
});
writeBoth(join(OUT, 'palette'), COLS * CELL, rowsN * CELL, pctx.data);
writeFileSync(
  join(OUT, 'palette.json'),
  `${JSON.stringify(keys.map((k) => ({ key: k, name: PALETTE_NAMES[k] ?? k, hex: PALETTE[k] })), null, 2)}\n`,
);
writeFileSync(
  join(OUT, 'palette.gpl'),
  `GIMP Palette\nName: Portfolio Dark Fantasy 8-bit\nColumns: ${COLS}\n#\n${keys
    .map((k) => {
      const [r, g, b] = hexToRgb(PALETTE[k]);
      return `${String(r).padStart(3)} ${String(g).padStart(3)} ${String(b).padStart(3)}\t${PALETTE_NAMES[k] ?? k} ${PALETTE[k]}`;
    })
    .join('\n')}\n`,
);

// ---------- README ----------
function animLine(a) {
  return a.groups.map((g) => `\`${g.name}\` (${g.count} frame${g.count > 1 ? 's' : ''}${g.fps ? `, ${g.fps} fps` : ''})`).join(', ');
}
function spriteBlock(a, level = '###') {
  const main = a.groups[0].name;
  const lines = [
    `${level} ${a.label}`,
    '',
    `- Tamanho: ${a.width}×${a.height} px por frame`,
    `- Frames: ${a.frames}`,
    `- Animações: ${animLine(a)}`,
    `- Frames individuais (1x e @4x): [\`${a.rel}/\`](${a.rel}/)`,
    '',
  ];
  for (const g of a.groups) {
    lines.push(`![${a.label} - ${g.name}](${a.rel}/${g.name}/sheet@${SCALE}x.png)`, '');
  }
  if (a.groups.length === 1) lines.push(`<sub>Spritesheet: \`${a.rel}/${main}/sheet@${SCALE}x.png\`</sub>`, '');
  return lines.join('\n');
}

const readme = [
  '# Pixel art do portfólio',
  '',
  'Arte 8-bit original, em estilo dark fantasy, feita com código para o portfólio de Guilherme Perondi. Cada sprite é uma grade de caracteres com uma paleta fixa de 25 cores e cada cena é pintada proceduralmente em 320×180. Abaixo estão todos os frames, props, relíquias e cenas separados para você ver e reutilizar. Para cada animação há os frames individuais (`frame-N.png`, 1x e `frame-N@4x.png`) e um spritesheet horizontal (`sheet.png` e `sheet@4x.png`).',
  '',
  '## Cavaleiro',
  '',
  spriteBlock(manifest.knight, '###'),
  '## Props',
  '',
  ...manifest.props.map((p) => spriteBlock(p)),
  '## Relíquias',
  '',
  ...manifest.relics.map((p) => spriteBlock(p)),
  '## Cenas',
  '',
  'Cenas exportadas em 320×180 (1x) e 1280×720 (@4x), no instante `t = 0`.',
  '',
  ...manifest.scenes.flatMap((s) => [
    `### ${s.name}`,
    '',
    `- Tamanho: ${SCENE_W}×${SCENE_H} px (1x) e ${SCENE_W * SCALE}×${SCENE_H * SCALE} px (@4x)`,
    `- Arquivos: [\`${s.rel}.png\`](${s.rel}.png), [\`${s.rel}@${SCALE}x.png\`](${s.rel}@${SCALE}x.png)`,
    '',
    `![${s.name}](${s.rel}@${SCALE}x.png)`,
    '',
    ...s.variants.flatMap((v) => [`![${s.name} ${v.label}](scenes/${v.file}@${SCALE}x.png)`, '']),
  ]),
  '## Paleta',
  '',
  `${keys.length} cores. Arquivos: [\`palette.png\`](palette.png), [\`palette@${SCALE}x.png\`](palette@${SCALE}x.png), [\`palette.json\`](palette.json) e [\`palette.gpl\`](palette.gpl) (paleta do GIMP/Aseprite).`,
  '',
  `![Paleta](palette@${SCALE}x.png)`,
  '',
  '| Chave | Nome | Hex |',
  '| --- | --- | --- |',
  ...keys.map((k) => `| \`${k}\` | ${PALETTE_NAMES[k] ?? k} | \`${PALETTE[k]}\` |`),
  '',
  '## Regenerar',
  '',
  'Os arquivos desta pasta são gerados a partir do código em `src/art`. Para recriá-los:',
  '',
  '```bash',
  'npm run export:art',
  '```',
  '',
  'Pixel art por Guilherme Perondi, livre para reutilizar com crédito ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)).',
  '',
].join('\n');
writeFileSync(join(OUT, 'README.md'), readme);

console.log(`${pngCount} PNGs em ${relative(ROOT, OUT)}`);
