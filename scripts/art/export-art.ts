/**
 * Exporta toda a pixel art (sprites, cenas e paleta) para docs/pixel-art/ como PNG.
 * Determinístico, sem dependências além de node:*. Uso: npm run export:art
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PALETTE, PALETTE_NAMES } from '../../src/art/palette.ts';
import { paintRows } from '../../src/art/render.ts';
import { captures } from '../../src/art/captures.ts';
import { knight } from '../../src/art/sprites/knight.ts';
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
} from '../../src/art/sprites/props.ts';
import { portrait, portraitSmall } from '../../src/art/sprites/portrait.ts';
import { relicList } from '../../src/art/sprites/relics.ts';
import { panelSprites } from '../../src/art/ui/panel.ts';
import { hudSprites } from '../../src/art/ui/hud.ts';
import {
  SCENE_W,
  SCENE_H,
  createRuinasScene,
  createCatacumbasScene,
  createTorreScene,
} from '../../src/art/scenes/index.ts';
import { lightningAt } from '../../src/art/scenes/torre.ts';
import { encodePNG, upscale, hexToRgb } from './png.ts';
import { createCtx } from './canvas-shim.ts';
import { pixelArtReadme } from './pixel-art-readme.ts';
import type { Color, Scene, Sprite } from '../../src/types.ts';
import type { Manifest, SpriteEntry } from './pixel-art-readme.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'docs', 'pixel-art');
const SCALE = 4;

let pngCount = 0;
const manifest: Omit<Manifest, 'knight'> = {
  portraits: [],
  props: [],
  relics: [],
  captures: [],
  ui: [],
  scenes: [],
};

function writePng(file: string, width: number, height: number, rgba: Uint8Array) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, encodePNG(width, height, rgba));
  pngCount++;
}

/**
 * Salva 1x e @4x.
 * @param base caminho sem extensão
 */
function writeBoth(base: string, width: number, height: number, rgba: Uint8Array) {
  writePng(`${base}.png`, width, height, rgba);
  const big = upscale(width, height, rgba, SCALE);
  writePng(`${base}@${SCALE}x.png`, big.width, big.height, big.rgba);
}

/** Quadros `indices` lado a lado. */
function sheetRgba(sprite: Sprite, indices: number[]) {
  const w = sprite.width;
  const h = sprite.height;
  const ctx = createCtx(w * indices.length, h);
  indices.forEach((idx, n) => paintRows(ctx, sprite.frames[idx], n * w, 0, 1, false));
  return { width: w * indices.length, height: h, rgba: ctx.data };
}

/**
 * Exporta um sprite: uma folha com os quadros lado a lado por animação, em `<rel>.png`, ou em
 * `<rel>-<animação>.png` quando há mais de uma.
 * @param rel caminho a partir de docs/pixel-art, sem extensão
 * @returns a descrição para o README
 */
function exportSprite(sprite: Sprite, rel: string, fileOf?: (anim: string) => string): SpriteEntry {
  const anims = Object.entries(sprite.animations);
  const used = new Set(anims.flatMap(([, a]) => a.frames));
  const groups: { name: string; indices: number[]; fps: number | null }[] = anims.map(
    ([name, a]) => ({ name, indices: a.frames, fps: a.fps }),
  );
  const rest = sprite.frames.map((_, i) => i).filter((i) => !used.has(i));
  if (rest.length)
    groups.push({ name: groups.length ? 'outros' : 'estatico', indices: rest, fps: null });

  const nameOf = fileOf ?? ((anim) => (groups.length > 1 ? `${rel}-${anim}` : rel));
  return {
    label: sprite.label,
    width: sprite.width,
    height: sprite.height,
    frames: sprite.frames.length,
    groups: groups.map((g) => {
      const file = nameOf(g.name);
      const s = sheetRgba(sprite, g.indices);
      writeBoth(join(OUT, file), s.width, s.height, s.rgba);
      return { name: g.name, file, count: g.indices.length, fps: g.fps };
    }),
  };
}

// ---------- sprites ----------
mkdirSync(OUT, { recursive: true });
for (const d of ['knight', 'portrait', 'props', 'relics', 'captures', 'ui', 'scenes'])
  rmSync(join(OUT, d), { recursive: true, force: true });

const knightEntry = exportSprite(knight, 'knight', (anim) => `knight/${anim}`);

for (const p of [portrait, portraitSmall]) {
  manifest.portraits.push(exportSprite(p, `portrait/${p.name}`));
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
for (const p of props) manifest.props.push(exportSprite(p, `props/${p.name}`));

for (const r of relicList) {
  const id = r.name.replace(/^relic_/, '');
  manifest.relics.push(exportSprite(r, `relics/${id}`));
}

for (const [id, c] of Object.entries(captures))
  manifest.captures.push(exportSprite(c, `captures/${id}`));

for (const u of [...panelSprites, ...hudSprites]) manifest.ui.push(exportSprite(u, `ui/${u.name}`));

// ---------- cenas ----------
function paintScene(scene: Scene, t: number) {
  const ctx = createCtx(SCENE_W, SCENE_H);
  scene.paint(ctx, SCENE_W, SCENE_H, t);
  return ctx.data;
}

/** Procura, de forma determinística, um instante com o raio bem visível. */
function boltTime(seed: number) {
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
  const entry: Manifest['scenes'][number] = {
    id: scene.id,
    name: scene.name,
    rel: `scenes/${scene.id}`,
    variants: [],
  };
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
const keys = Object.keys(PALETTE) as Color[];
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
