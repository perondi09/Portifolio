/**
 * Exporta toda a pixel art (sprites, cenas e paleta) para docs/pixel-art/ como PNG.
 * Determinístico, sem dependências além de node:*. Uso: npm run export:art
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PALETTE, PALETTE_NAMES } from '../src/art/palette.js';
import { paintRows } from '../src/art/render.js';
import { captures } from '../src/art/captures.js';
import { knight } from '../src/art/sprites/knight.js';
import {
  campfire,
  torch,
  runeGate,
  pedestalSprite,
  crow,
  crowFlying,
  crowTakeoff,
  scrollSprite,
  gravestoneSprite,
  bannerSprite,
  skull,
  doorWall,
  heroTomb,
  soulWisp,
  grimoire,
} from '../src/art/sprites/props.js';
import { portrait, portraitSmall } from '../src/art/sprites/portrait.js';
import { relicList } from '../src/art/sprites/relics.js';
import { panelSprites } from '../src/art/ui/panel.js';
import { hudSprites } from '../src/art/ui/hud.js';
import {
  SCENE_W,
  SCENE_H,
  createRuinasScene,
  createCatacumbasScene,
  createTorreScene,
} from '../src/art/scenes/index.js';
import { lightningAt } from '../src/art/scenes/torre.js';
import { encodePNG, upscale, hexToRgb } from './png.js';
import { createCtx } from './canvas-shim.js';
import { pixelArtReadme } from './pixel-art-readme.js';

/** @import { Color, Scene, Sprite } from '../src/types.js' */
/** @import { Manifest, SpriteEntry } from './pixel-art-readme.js' */

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'docs', 'pixel-art');
const SCALE = 4;

let pngCount = 0;
/** @type {Omit<Manifest, 'knight'>} o cavaleiro entra ao ser exportado */
const manifest = {
  portraits: [],
  props: [],
  relics: [],
  captures: [],
  ui: [],
  scenes: [],
};

/**
 * @param {string} file
 * @param {number} width
 * @param {number} height
 * @param {Uint8Array} rgba
 */
function writePng(file, width, height, rgba) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, encodePNG(width, height, rgba));
  pngCount++;
}

/**
 * Salva 1x e @4x.
 * @param {string} base caminho sem extensão
 * @param {number} width
 * @param {number} height
 * @param {Uint8Array} rgba
 */
function writeBoth(base, width, height, rgba) {
  writePng(`${base}.png`, width, height, rgba);
  const big = upscale(width, height, rgba, SCALE);
  writePng(`${base}@${SCALE}x.png`, big.width, big.height, big.rgba);
}

/**
 * Quadros `indices` lado a lado.
 * @param {Sprite} sprite
 * @param {number[]} indices
 */
function sheetRgba(sprite, indices) {
  const w = sprite.width;
  const h = sprite.height;
  const ctx = createCtx(w * indices.length, h);
  indices.forEach((idx, n) => paintRows(ctx, sprite.frames[idx], n * w, 0, 1, false));
  return { width: w * indices.length, height: h, rgba: ctx.data };
}

/**
 * Exporta um sprite em <dir>/<anim>/frame-N(.png|@4x.png) + sheet.
 * @param {Sprite} sprite
 * @param {string} dir
 * @param {string} rel caminho a partir de docs/pixel-art
 * @returns {SpriteEntry} a descrição para o README
 */
function exportSprite(sprite, dir, rel) {
  const anims = Object.entries(sprite.animations);
  const used = new Set(anims.flatMap(([, a]) => a.frames));
  /** @type {{ name: string, indices: number[], fps: number | null }[]} */
  const groups = anims.map(([name, a]) => ({ name, indices: a.frames, fps: a.fps }));
  const rest = sprite.frames.map((_, i) => i).filter((i) => !used.has(i));
  if (rest.length)
    groups.push({ name: groups.length ? 'outros' : 'estatico', indices: rest, fps: null });

  for (const g of groups) {
    const gdir = join(dir, g.name);
    g.indices.forEach((idx, n) => {
      const frame = sheetRgba(sprite, [idx]);
      writeBoth(join(gdir, `frame-${n}`), frame.width, frame.height, frame.rgba);
    });
    const s = sheetRgba(sprite, g.indices);
    writeBoth(join(gdir, 'sheet'), s.width, s.height, s.rgba);
  }
  return {
    id: /** @type {string} */ (rel.split('/').pop()),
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
for (const d of ['knight', 'portrait', 'props', 'relics', 'captures', 'ui', 'scenes', 'palette'])
  rmSync(join(OUT, d), { recursive: true, force: true });

const knightEntry = exportSprite(knight, join(OUT, 'knight'), 'knight');

for (const p of [portrait, portraitSmall]) {
  manifest.portraits.push(exportSprite(p, join(OUT, 'portrait', p.name), `portrait/${p.name}`));
}

const props = [
  campfire,
  torch,
  runeGate,
  pedestalSprite,
  crow,
  crowFlying,
  crowTakeoff,
  scrollSprite,
  gravestoneSprite,
  bannerSprite,
  skull,
  doorWall,
  heroTomb,
  soulWisp,
  grimoire,
];
for (const p of props)
  manifest.props.push(exportSprite(p, join(OUT, 'props', p.name), `props/${p.name}`));

for (const r of relicList) {
  const id = r.name.replace(/^relic_/, '');
  manifest.relics.push(exportSprite(r, join(OUT, 'relics', id), `relics/${id}`));
}

for (const [id, c] of Object.entries(captures))
  manifest.captures.push(exportSprite(c, join(OUT, 'captures', id), `captures/${id}`));

for (const u of [...panelSprites, ...hudSprites])
  manifest.ui.push(exportSprite(u, join(OUT, 'ui', u.name), `ui/${u.name}`));

// ---------- cenas ----------
/**
 * @param {Scene} scene
 * @param {number} t
 */
function paintScene(scene, t) {
  const ctx = createCtx(SCENE_W, SCENE_H);
  scene.paint(ctx, SCENE_W, SCENE_H, t);
  return ctx.data;
}

/**
 * Procura, de forma determinística, um instante com o raio bem visível.
 * @param {number} seed
 */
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
  /** @type {Manifest['scenes'][number]} */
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
const keys = /** @type {Color[]} */ (Object.keys(PALETTE));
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
  `${JSON.stringify(
    keys.map((k) => ({ key: k, name: PALETTE_NAMES[k] ?? k, hex: PALETTE[k] })),
    null,
    2,
  )}\n`,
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
writeFileSync(join(OUT, 'README.md'), pixelArtReadme({ ...manifest, knight: knightEntry }, SCALE));

console.log(`${pngCount} PNGs em ${relative(ROOT, OUT)}`);
