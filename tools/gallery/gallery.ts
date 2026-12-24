import '@fontsource/press-start-2p/latin-400.css';
import '../../src/styles/palette.css';
import '../../src/styles/panel.css';
import '../../src/styles/project.css';
import {
  knight,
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
  relicList,
  relics,
  doorWall,
  doorWallFrontLeft,
  doorWallFrontRight,
  heroTomb,
  soulWisp,
  grimoire,
} from '../../src/art/sprites/index.ts';
import { captures } from '../../src/art/captures.ts';
import { portrait, portraitSmall } from '../../src/art/sprites/portrait.ts';
import { relicContent, repoContent, moreContent, contactContent } from '../../src/ui/panel/panelContent.ts';
import { renderPanel } from '../../src/ui/panel/panelView.ts';
import { profile } from '../../src/data/profile.ts';
import { PALETTE, PALETTE_NAMES } from '../../src/art/palette.ts';
import { panelSprites } from '../../src/art/ui/panel.ts';
import { hudSprites } from '../../src/art/ui/hud.ts';
import { LIGHTS, litSprite } from '../../src/art/light.ts';
import { groundShadow } from '../../src/game/rendering/drawing.ts';
import { getSpriteCanvas, animFrame } from '../../src/art/render.ts';
import {
  createRuinasScene,
  createCatacumbasScene,
  createTorreScene,
  SCENE_W,
  SCENE_H,
} from '../../src/art/scenes/index.ts';
import type { Color, Ctx2D, KnightAnim, LightName, Sprite, Stack } from '../../src/types.ts';

type Draw = (ctx: Ctx2D, t: number) => void;

const app = document.getElementById('app') as HTMLElement;
const animated: { ctx: Ctx2D; w: number; h: number; draw: Draw }[] = [];

function section(title: string, note?: string) {
  const h = document.createElement('h2');
  h.textContent = title;
  app.append(h);
  if (note) {
    const p = document.createElement('p');
    p.className = 'note';
    p.textContent = note;
    app.append(p);
  }
  const row = document.createElement('div');
  row.className = 'row';
  app.append(row);
  return row;
}

function makeCanvas(w: number, h: number, scale: number) {
  const canvas = document.createElement('canvas');
  canvas.width = w * scale;
  canvas.height = h * scale;
  const ctx = canvas.getContext('2d') as Ctx2D;
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

function cell(row: HTMLElement, label: string, w: number, h: number, scale: number, draw: Draw) {
  const c = document.createElement('div');
  c.className = 'cell';
  const { canvas, ctx } = makeCanvas(w, h, scale);
  const small = document.createElement('small');
  small.textContent = label;
  c.append(canvas, small);
  row.append(c);
  animated.push({ ctx, w: w * scale, h: h * scale, draw });
}

const blit = <A extends string>(
  ctx: Ctx2D,
  sprite: Sprite<A>,
  anim: NoInfer<A>,
  t: number,
  x: number,
  y: number,
  scale: number,
  flip: boolean,
) =>
  ctx.drawImage(getSpriteCanvas(sprite, animFrame(sprite, anim, t), scale, flip), x, y);

/* ---- Cavaleiro ---- */
{
  const row = section(
    'Cavaleiro',
    'Protagonista 32x40. Idle (6 frames), caminhada (6), interagir (2) e descansar na fogueira (4). Direita e esquerda (flip).',
  );
  for (const name of Object.keys(knight.animations) as KnightAnim[]) {
    const n = knight.animations[name].frames.length;
    for (const flip of [false, true]) {
      cell(row, `${name} - ${n} frames ${flip ? '(esq)' : '(dir)'}`, 32, 40, 4, (ctx, t) =>
        blit(ctx, knight, name, t, 0, 0, 4, flip),
      );
    }
  }
}

/* ---- Luz sobre o cavaleiro ---- */
{
  const row = section(
    'Luz sobre o cavaleiro',
    'A borda da armadura recebe a luz de cada lugar: lua no santuário, chamas da fogueira e das tochas, céu de tempestade na torre e o clarão do relâmpago.',
  );
  const names = { moon: 'lua', fire: 'fogo', storm: 'tempestade', bolt: 'relâmpago' };
  for (const light of Object.keys(LIGHTS) as LightName[])
    for (const [dir, side] of [[-1, 'esq'], [1, 'dir']] as const)
      cell(row, `${names[light]} (${side})`, 32, 40, 4, (ctx, t) =>
        blit(ctx, litSprite(knight, light, dir), 'idle', t, 0, 0, 4, false),
      );
}

/* ---- Retrato ---- */
{
  const row = section(
    'Retrato',
    'Retrato frontal do cavaleiro: 32x32 e 16x16 (favicon), um frame cada.',
  );
  const S = 8;
  cell(row, 'retrato 32x32', 32, 32, S, (ctx) =>
    ctx.drawImage(getSpriteCanvas(portrait, 0, S, false), 0, 0),
  );
  cell(row, 'retrato pequeno 16x16', 16, 16, S, (ctx) =>
    ctx.drawImage(getSpriteCanvas(portraitSmall, 0, S, false), 0, 0),
  );
}

/* ---- Props ---- */
{
  const row = section(
    'Props',
    'Fogueira, tocha, portal rúnico (usado só no contato WhatsApp; dormente e ativo), corvo, carta, lápide, estandarte.',
  );
  const S = 4;
  cell(row, 'ponto de descanso (4f)', 24, 28, S, (ctx, t) =>
    blit(ctx, campfire, 'burn', t, 0, 0, S, false),
  );
  cell(row, 'tocha de parede (3f)', 16, 34, S, (ctx, t) =>
    blit(ctx, torch, 'burn', t, 0, 0, S, false),
  );
  cell(row, 'portal rúnico: dormente', 30, 38, S, (ctx, t) =>
    blit(ctx, runeGate, 'dormant', t, 0, 0, S, false),
  );
  cell(row, 'portal rúnico: ativo', 30, 38, S, (ctx, t) =>
    blit(ctx, runeGate, 'active', t, 0, 0, S, false),
  );
  cell(row, 'corvo parado (4 poses)', 18, 15, S, (ctx, t) => blit(ctx, crow, 'idle', t, 0, 0, S, false));
  cell(row, 'corvo em voo (2f)', 14, 10, S, (ctx, t) =>
    blit(ctx, crowFlying, 'fly', t, 0, 0, S, false),
  );
  cell(row, 'corvo levantando voo (3f)', 22, 18, S, (ctx, t) =>
    blit(ctx, crowTakeoff, 'fly', t, 0, 0, S, false),
  );
  cell(row, 'carta (2f)', 16, 12, S, (ctx, t) =>
    blit(ctx, scrollSprite, 'glow', t, 0, 0, S, false),
  );
  cell(row, 'lápide (nome)', 24, 30, S, (ctx, t) =>
    blit(ctx, gravestoneSprite, 'still', t, 0, 0, S, false),
  );
  cell(row, 'estandarte (2f)', 22, 38, S, (ctx, t) =>
    blit(ctx, bannerSprite, 'wave', t, 0, 0, S, false),
  );
  cell(row, 'caveira', 8, 8, S, (ctx, t) => blit(ctx, skull, 'still', t, 0, 0, S, false));
  cell(row, 'pedestal', 36, 14, S, (ctx, t) =>
    blit(ctx, pedestalSprite, 'still', t, 0, 0, S, false),
  );
}

/* ---- Portas, túmulos e grimório ---- */
{
  const row = section(
    'Portas',
    'Uma única porta aberta por emenda, num muro do chão ao topo da tela que esconde a junção das zonas. O cavaleiro a atravessa andando: a frente do muro passa por cima dele, que só aparece pelo vão da porta.',
  );
  cell(row, 'porta na parede (aberta)', 72, 180, 3, (ctx) =>
    ctx.drawImage(getSpriteCanvas(doorWall, 0, 3, false), 0, 0),
  );
  cell(row, 'frente do muro: viga esquerda', 72, 180, 3, (ctx) =>
    ctx.drawImage(getSpriteCanvas(doorWallFrontLeft, 0, 3, false), 0, 0),
  );
  cell(row, 'frente do muro: viga direita', 72, 180, 3, (ctx) =>
    ctx.drawImage(getSpriteCanvas(doorWallFrontRight, 0, 3, false), 0, 0),
  );
}

{
  const row = section(
    'Túmulos de herói e grimório',
    'Cada projeto em destaque é um túmulo num nicho; com demo publicada, velas acesas e um fogo-fátuo. O grimório ("Mais projetos") tem páginas que pulsam.',
  );
  const S = 4;
  cell(row, 'túmulo: velas apagadas', 44, 52, S, (ctx) =>
    ctx.drawImage(getSpriteCanvas(heroTomb, 0, S, false), 0, 0),
  );
  cell(row, 'túmulo: com demo (velas acesas)', 44, 52, S, (ctx, t) =>
    ctx.drawImage(getSpriteCanvas(heroTomb, 1 + (Math.floor(t * 5) % 2), S, false), 0, 0),
  );
  cell(row, 'fogo-fátuo (2f)', 7, 12, S, (ctx, t) =>
    blit(ctx, soulWisp, 'drift', t, 0, 0, S, false),
  );
  cell(row, 'grimório (2f)', 34, 44, S, (ctx, t) => blit(ctx, grimoire, 'glow', t, 0, 0, S, false));
}

/* ---- Capturas dos projetos ---- */
{
  const row = section(
    'Capturas dos projetos',
    'Miniaturas 96x60 dos projetos em destaque, para a página de detalhes de cada um.',
  );
  const S = 4;
  for (const sprite of Object.values(captures))
    cell(row, sprite.label.replace('Captura: ', ''), sprite.width, sprite.height, S, (ctx) =>
      ctx.drawImage(getSpriteCanvas(sprite, 0, S, false), 0, 0),
    );
}

/* ---- Janela (painel temático, o mesmo código do jogo) ---- */
{
  const h = document.createElement('h2');
  h.textContent = 'Janela';
  app.append(h);
  const p = document.createElement('p');
  p.className = 'note';
  p.textContent =
    'Janela do jogo (repositório, relíquia, contato e grimório), gerada por renderPanel() e panel.css. O objeto aberto fica em pé sobre a laje, entre duas velas. A moldura com filete de bronze e cantoneiras, a face lisa, a régua com florão e as placas gravadas dos botões são pixel art (src/art/ui/panel.ts) aplicada por border-image em escala inteira, no mesmo tamanho de pixel do jogo.';
  app.append(p);
  const row = document.createElement('div');
  row.className = 'row panel-demo';
  app.append(row);
  const samples = [
    { ...repoContent({
      name: 'BeShuffle',
      description: 'Embaralhe suas playlists com um clique.',
      language: 'TypeScript',
      stars: 3,
      fork: false,
      topics: ['react', 'spotify', 'playlist'],
      pushedAt: '2026-01-30T12:00:00Z',
      url: 'https://github.com/perondi09/BeShuffle',
      homepage: 'https://example.com',
    }), emblem: gravestoneSprite },
    { ...relicContent(profile.stacks.find((s) => s.id === 'aws') as Stack), emblem: relics.aws },
    { ...contactContent(profile.contacts[0]), emblem: scrollSprite },
    { ...moreContent({ status: 'ready', remaining: 17, total: 23 }), emblem: grimoire },
  ];
  samples.forEach((content, i) => {
    const wrap = document.createElement('div');
    wrap.className = 'panel-stage';
    const { dialog } = renderPanel(content, `demo-${i}`);
    dialog.removeAttribute('aria-modal'); // exibição estática: não é um diálogo aberto
    dialog.removeAttribute('role');
    wrap.append(dialog);
    row.append(wrap);
  });
}

/* ---- Peças da janela (9-slice) ---- */
{
  const row = section(
    'Peças da janela',
    'Moldura 9-slice 60x60 (cantoneira 18, borda 10 repetida), face de pedra 32x32, botões 24x16 (repouso e foco), fechar, régua, vela (acesa em 2 quadros e apagada) e gema dos tópicos. No fim, a manopla e os ícones dos botões do jogo.',
  );
  const S = 4;
  for (const sprite of [...panelSprites, ...hudSprites]) {
    for (let f = 0; f < sprite.frames.length; f++) {
      cell(row, `${sprite.label.replace('Janela: ', '')}${sprite.frames.length > 1 ? ` (${f + 1})` : ''}`, sprite.width, sprite.height, S, (ctx) =>
        ctx.drawImage(getSpriteCanvas(sprite, f, S, false), 0, 0),
      );
    }
  }
}

/* ---- Relíquias ---- */
{
  const row = section(
    'Relíquias da stack',
    'Seis relíquias 32x32 sobre pedestais, com frame de brilho.',
  );
  const S = 4;
  for (const relic of relicList) {
    cell(row, relic.label, 36, 48, S, (ctx, t) => {
      blit(ctx, pedestalSprite, 'still', t, 0, 34 * S, S, false);
      const bob = Math.round(Math.sin(t * 2.5) * 1) * S;
      ctx.drawImage(getSpriteCanvas(relic, Math.floor(t * 2) % 2, S, false), 2 * S, 2 * S + bob);
    });
  }
}

/* ---- Cenas ---- */
{
  const avail = Math.max(320, app.clientWidth);
  const SC = Math.max(1, Math.min(4, Math.floor(avail / SCENE_W))); // escala inteira
  const scenes = [createRuinasScene(), createCatacumbasScene(), createTorreScene()];
  const notes: Record<string, string> = {
    ruinas:
      'Arcos góticos em ruínas, castelo distante, lua, névoa e o ponto de descanso (fogueira).',
    catacumbas: 'Cofres subterrâneos, pilares, nichos com caveiras, urnas, teias e velas, lustre de ferro e tochas com luz tremeluzente.',
    torre: 'Torre alta num penhasco, corvos em voo, nuvens correndo, chuva, poças e relâmpagos.',
  };

  const lights: Record<string, LightName> = { ruinas: 'moon', catacumbas: 'fire', torre: 'storm' };
  const hd = document.createElement('h2');
  hd.textContent = `Cavaleiro nas três zonas (escala ${SC}x)`;
  app.append(hd);
  const pn = document.createElement('p');
  pn.className = 'note';
  pn.textContent =
    'Caminhada em loop sobre cada cena, com a luz do lugar: fundo, cavaleiro, depois névoa, chuva e vinheta em primeiro plano.';
  app.append(pn);
  for (const scene of scenes) {
    const { canvas, ctx } = makeCanvas(SCENE_W, SCENE_H, 1);
    canvas.style.width = `${SCENE_W * SC}px`;
    canvas.style.height = `${SCENE_H * SC}px`;
    canvas.className = 'scene';
    app.append(canvas);
    animated.push({
      ctx,
      w: SCENE_W,
      h: SCENE_H,
      draw: (c, t) => {
        scene.paintBackground(c, t);
        const x = ((t * 34) % (SCENE_W + 64)) - 32;
        const f = animFrame(knight, 'walk', t);
        groundShadow(c, x, scene.groundY + 1, 20);
        c.drawImage(getSpriteCanvas(litSprite(knight, lights[scene.id], 1), f, 1, false), Math.round(x) - 16, scene.groundY - 39);
        scene.paintForeground(c, t);
      },
    });
  }

  for (const scene of scenes) {
    const h2 = document.createElement('h2');
    h2.textContent = `Cena: ${scene.name} (escala ${SC}x)`;
    app.append(h2);
    const p = document.createElement('p');
    p.className = 'note';
    p.textContent = notes[scene.id];
    app.append(p);
    const { canvas, ctx } = makeCanvas(SCENE_W, SCENE_H, 1);
    canvas.style.width = `${SCENE_W * SC}px`;
    canvas.style.height = `${SCENE_H * SC}px`;
    app.append(canvas);
    animated.push({
      ctx,
      w: SCENE_W,
      h: SCENE_H,
      draw: (c, t) => scene.paint(c, SCENE_W, SCENE_H, t),
    });
  }
}

/* ---- Paleta ---- */
{
  const h = document.createElement('h2');
  h.textContent = `Paleta (${Object.keys(PALETTE).length} cores)`;
  app.append(h);
  const wrap = document.createElement('div');
  wrap.className = 'swatches';
  for (const [ch, hex] of Object.entries(PALETTE) as [Color, string][]) {
    const d = document.createElement('div');
    d.className = 'sw';
    d.innerHTML = `<i style="background:${hex}"></i><b>${ch}</b> ${hex}<br>${PALETTE_NAMES[ch] ?? ''}`;
    wrap.append(d);
  }
  app.append(wrap);
}

function loop(ms: number) {
  const t = ms / 1000;
  for (const a of animated) {
    a.ctx.clearRect(0, 0, a.w, a.h);
    a.draw(a.ctx, t);
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
