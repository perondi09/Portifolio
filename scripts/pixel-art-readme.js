import { PALETTE, PALETTE_NAMES } from '../src/art/palette.js';
import { SCENE_W, SCENE_H } from '../src/art/scenes/index.js';

/** @import { Color } from '../src/types.js' */
/** @typedef {{ name: string, count: number, fps: number | null }} FrameGroup */
/** @typedef {{ id: string, label: string, rel: string, width: number, height: number, frames: number, groups: FrameGroup[] }} SpriteEntry */
/** @typedef {{ id: string, name: string, rel: string, variants: { file: string, label: string }[] }} SceneEntry */
/**
 * O que `export-art.js` gravou, por seção do catálogo.
 * @typedef {{ knight: SpriteEntry, scenes: SceneEntry[] } & Record<'portraits' | 'props' | 'relics' | 'captures' | 'ui', SpriteEntry[]>} Manifest
 */

const PALETTE_KEYS = /** @type {Color[]} */ (Object.keys(PALETTE));

/** @param {SpriteEntry} a */
function animLine(a) {
  return a.groups
    .map(
      (g) =>
        `\`${g.name}\` (${g.count} frame${g.count > 1 ? 's' : ''}${g.fps ? `, ${g.fps} fps` : ''})`,
    )
    .join(', ');
}

/**
 * @param {SpriteEntry} a
 * @param {number} scale
 */
function spriteBlock(a, scale) {
  const main = a.groups[0].name;
  const lines = [
    `### ${a.label}`,
    '',
    `- Tamanho: ${a.width}×${a.height} px por frame`,
    `- Frames: ${a.frames}`,
    `- Animações: ${animLine(a)}`,
    `- Frames individuais (1x e @4x): [\`${a.rel}/\`](${a.rel}/)`,
    '',
  ];
  for (const g of a.groups) {
    lines.push(`![${a.label} - ${g.name}](${a.rel}/${g.name}/sheet@${scale}x.png)`, '');
  }
  if (a.groups.length === 1)
    lines.push(`<sub>Spritesheet: \`${a.rel}/${main}/sheet@${scale}x.png\`</sub>`, '');
  return lines.join('\n');
}

/**
 * Catálogo da pixel art (docs/pixel-art/README.md), a partir do que `export-art.js` gravou.
 * @param {Manifest} manifest
 * @param {number} scale
 */
export const pixelArtReadme = (manifest, scale) =>
  [
    '# Pixel art do portfólio',
    '',
    'Arte 8-bit original, em estilo dark fantasy, feita com código para o portfólio de Guilherme Perondi. Cada sprite é uma grade de caracteres com uma paleta fixa de 24 cores e cada cena é pintada proceduralmente em 320×180. Abaixo estão todos os frames, props, relíquias e cenas separados para você ver e reutilizar. Para cada animação há os frames individuais (`frame-N.png`, 1x e `frame-N@4x.png`) e um spritesheet horizontal (`sheet.png` e `sheet@4x.png`).',
    '',
    '## Cavaleiro',
    '',
    spriteBlock(manifest.knight, scale),
    '## Retrato',
    '',
    'Retrato frontal do cavaleiro (elmo com penacho), em 32×32 e em 16×16 (versão pequena, usada no favicon).',
    '',
    ...manifest.portraits.map((p) => spriteBlock(p, scale)),
    '## Props',
    '',
    ...manifest.props.map((p) => spriteBlock(p, scale)),
    '## Relíquias',
    '',
    ...manifest.relics.map((p) => spriteBlock(p, scale)),
    '## Capturas dos projetos',
    '',
    'Miniaturas em pixel art dos projetos em destaque, usadas na página de detalhes de cada um.',
    '',
    ...manifest.captures.map((p) => spriteBlock(p, scale)),
    '## Janela e botões',
    '',
    'Peças da janela de informação (túmulos, relíquias, contatos e grimório): moldura de pedra 9-slice (60×60, canto de 18 px), tile de pedra escura, botões de pedra e de brasa (24×16, com versão em foco), botão fechar, réguas gravadas, vela de 2 quadros (e apagada) e a gema dos tópicos. O jogo as aplica por `border-image` em escala inteira. No fim, a manopla do botão de ação e os ícones de som e de movimento.',
    '',
    ...manifest.ui.map((p) => spriteBlock(p, scale)),
    '## Cenas',
    '',
    'Cenas exportadas em 320×180 (1x) e 1280×720 (@4x), no instante `t = 0`.',
    '',
    ...manifest.scenes.flatMap((s) => [
      `### ${s.name}`,
      '',
      `- Tamanho: ${SCENE_W}×${SCENE_H} px (1x) e ${SCENE_W * scale}×${SCENE_H * scale} px (@4x)`,
      `- Arquivos: [\`${s.rel}.png\`](${s.rel}.png), [\`${s.rel}@${scale}x.png\`](${s.rel}@${scale}x.png)`,
      '',
      `![${s.name}](${s.rel}@${scale}x.png)`,
      '',
      ...s.variants.flatMap((v) => [`![${s.name} ${v.label}](scenes/${v.file}@${scale}x.png)`, '']),
    ]),
    '## Paleta',
    '',
    `${PALETTE_KEYS.length} cores. Arquivos: [\`palette.png\`](palette.png), [\`palette@${scale}x.png\`](palette@${scale}x.png), [\`palette.json\`](palette.json) e [\`palette.gpl\`](palette.gpl) (paleta do GIMP/Aseprite).`,
    '',
    `![Paleta](palette@${scale}x.png)`,
    '',
    '| Chave | Nome | Hex |',
    '| --- | --- | --- |',
    ...PALETTE_KEYS.map((k) => `| \`${k}\` | ${PALETTE_NAMES[k] ?? k} | \`${PALETTE[k]}\` |`),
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
