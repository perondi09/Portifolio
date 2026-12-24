/**
 * Arte da janela de informação (túmulos, relíquias, contatos, grimório), feita no mesmo estilo dos sprites:
 * grades de caracteres com a paleta única, contorno de 1px, pedra em blocos, musgo e rebites de ferro.
 *
 * Tudo é um conjunto 9-slice / 3-slice desenhado em pixels reais. O DOM só aplica as imagens
 * (border-image / background, image-rendering: pixelated) em escala inteira, então as bordas e
 * texturas têm o mesmo tamanho de pixel da arte do jogo. Sem gradientes, sem desfoque.
 *
 * Fatias (use as mesmas em `panel.css` via `--px`):
 *   moldura   60x60, fatia 18 (cantoneira), borda opaca de 10 px, trecho repetido de 24 px
 *   botão     24x16, laterais 8 (quinas chanfradas), topo/base 5, miolo uniforme
 */
import { Grid, defineSprite } from '../builder.js';
import { mulberry32 } from '../render.js';

/** @import { Rng } from '../../types.js' */

export const FRAME_SIZE = 60;
export const FRAME_EDGE = 10; // espessura opaca da borda
export const FRAME_SLICE = 18; // fatia do 9-slice: a cantoneira avança sobre o miolo
export const FILL_SIZE = 32;
export const BTN_W = 24;
export const BTN_H = 16;
export const BTN_SLICE_X = 8;
export const BTN_SLICE_Y = 5;
export const CLOSE_SIZE = 15;
export const RULE_H = 7;
export const RULE_CENTER_W = 27;
export const RULE_MID_W = 8;
export const CANDLE_W = 7;
export const CANDLE_H = 14;
export const GEM_SIZE = 5;

/* ------------------------------ moldura de pedra ------------------------------ */
/**
 * Perfil da borda, de fora para dentro: laje lisa, sulco e filete de bronze.
 * @type {(depth: number, t: number, side: 'top' | 'bottom' | 'left' | 'right', rnd: Rng) => string}
 */
function edgeCell(depth, t, side, rnd) {
  const lit = side === 'top' || side === 'left';
  switch (depth) {
    case 0:
    case 6:
    case 9:
      return 'k';
    case 1:
      return lit ? 'g' : 'h';
    case 5:
      return 'd';
    case 7:
      return t % 8 === 3 ? 'o' : 't';
    case 8:
      return 'r';
    default: {
      const r = rnd();
      if (depth === 2 && lit) return 'h';
      return r < 0.05 ? 'h' : r < 0.12 ? 'd' : 'a';
    }
  }
}

/** Cantoneira (canto superior esquerdo): bloco de pedra com gema de brasa e pontas de bronze. */
const CORNER = [
  '..kkkkkkkkkkkkkkkk',
  '.kgggggggggggggkgg',
  'kgghhhhhhhhhhhakhh',
  'kghaaaaaaaaaaadkaa',
  'kghaaaakkaaaaadkaa',
  'kghaaakttkaaaadkdd',
  'kghaaktootkaaadkkk',
  'kghaktoyyotkaadktt',
  'kghaktoyyotkaadkrr',
  'kghaaktootkaaadkkk',
  'kghaaakttkaaaadk..',
  'kghaaaakkaaaaadktk',
  'kghaaaaaaaaaaadkk.',
  'kghaaaaaaaaaaadk..',
  'kadddddddddddddk..',
  'kkkkkkkkkkkkkkkttk',
  'kghaadktrk.k..ktok',
  'kghaadktrkktk..kk.',
];

function buildFrame() {
  const N = FRAME_SIZE;
  const C = FRAME_SLICE;
  const g = new Grid(N, N);
  const rnd = mulberry32(0x7a11);
  for (let i = C; i < N - C; i++) {
    for (let depth = 0; depth < FRAME_EDGE; depth++) {
      const t = i - C;
      g.set(i, depth, edgeCell(depth, t, 'top', rnd));
      g.set(i, N - 1 - depth, edgeCell(depth, t, 'bottom', rnd));
      g.set(depth, i, edgeCell(depth, t, 'left', rnd));
      g.set(N - 1 - depth, i, edgeCell(depth, t, 'right', rnd));
    }
  }
  CORNER.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      for (const px of [x, N - 1 - x]) for (const py of [y, N - 1 - y]) g.set(px, py, ch);
    }),
  );
  // desgaste: musgo no pé esquerdo e uma rachadura no alto direito
  /** @type {[number, number, string][]} */ ([[2, 6, 'm'], [2, 5, 'e'], [3, 4, 'e'], [2, 4, 'm'], [4, 3, 'm'], [3, 3, 'e'], [5, 3, 'e']])
    .forEach(([x, up, ch]) => g.set(x, N - up, ch));
  [[4, 3], [5, 4], [4, 5], [4, 6]].forEach(([x, y]) => g.set(N - x, y, 'k'));
  return g;
}

export const panelFrame = defineSprite({
  name: 'panel_frame',
  label: 'Janela: moldura de pedra (9-slice)',
  width: FRAME_SIZE,
  height: FRAME_SIZE,
  frames: [buildFrame()],
  animations: {},
});

/* ------------------------------ tile de pedra escura ------------------------------ */
// Face polida da laje: lisa de propósito (nada de juntas atrás do texto), só alguns grãos.
function buildFill() {
  const g = new Grid(FILL_SIZE, FILL_SIZE, 'd');
  const rnd = mulberry32(0x51de);
  for (let i = 0; i < 9; i++) {
    const x = Math.floor(rnd() * (FILL_SIZE - 2));
    const y = Math.floor(rnd() * FILL_SIZE);
    g.set(x, y, 'k');
    if (i % 3 === 0) g.set(x + 1, y, 'n');
  }
  return g;
}

export const panelFill = defineSprite({
  name: 'panel_fill',
  label: 'Janela: pedra escura (tile)',
  width: FILL_SIZE,
  height: FILL_SIZE,
  frames: [buildFill()],
  animations: {},
});

/* ------------------------------ botões (placas gravadas) ------------------------------ */
const BTN_VARIANTS = {
  // outline: contorno; hi/body/shade: face; inlay: filete gravado. Foco = contorno e filete em brasa.
  stone: { outline: 'k', hi: 'h', body: 'a', shade: 'd', inlay: 'd' },
  stoneHover: { outline: 'y', hi: 'h', body: 'a', shade: 'd', inlay: 'o' },
  ember: { outline: 'k', hi: 't', body: 'r', shade: 'd', inlay: 'o' },
  emberHover: { outline: 'f', hi: 'o', body: 'r', shade: 'd', inlay: 'y' },
};

/** @param {Record<'outline' | 'hi' | 'body' | 'shade' | 'inlay', string>} colors */
function buildButton({ outline, hi, body, shade, inlay }) {
  const g = new Grid(BTN_W, BTN_H);
  const R = BTN_W - 1;
  const B = BTN_H - 1;
  /**
   * Mesmo pixel nas quatro quinas.
   * @type {(x: number, y: number, ch: string) => void}
   */
  const corners = (x, y, ch) => {
    for (const px of [x, R - x]) for (const py of [y, B - y]) g.set(px, py, ch);
  };
  g.rect(0, 0, BTN_W, BTN_H, outline);
  g.rect(1, 1, BTN_W - 2, BTN_H - 2, body);
  g.rect(1, 1, BTN_W - 2, 1, hi);
  g.rect(1, B - 1, BTN_W - 2, 1, shade);
  // filete gravado, com as quinas recortadas para dentro
  g.rect(5, 3, BTN_W - 10, 1, inlay);
  g.rect(5, B - 3, BTN_W - 10, 1, inlay);
  g.rect(3, 5, 1, BTN_H - 10, inlay);
  g.rect(R - 3, 5, 1, BTN_H - 10, inlay);
  corners(4, 4, inlay);
  // quinas chanfradas em degrau
  corners(0, 0, '.');
  corners(1, 0, '.');
  corners(0, 1, '.');
  corners(1, 1, outline);
  return g;
}

/**
 * @param {keyof typeof BTN_VARIANTS} key
 * @param {string} label
 */
function makeButton(key, label) {
  return defineSprite({
    name: `panel_btn_${key}`,
    label,
    width: BTN_W,
    height: BTN_H,
    frames: [buildButton(BTN_VARIANTS[key])],
    animations: {},
  });
}

export const panelButtonStone = makeButton('stone', 'Janela: botão secundário (pedra)');
export const panelButtonStoneHover = makeButton('stoneHover', 'Janela: botão secundário em foco');
export const panelButtonEmber = makeButton('ember', 'Janela: botão principal (brasa)');
export const panelButtonEmberHover = makeButton('emberHover', 'Janela: botão principal em foco');

/* ------------------------------ botão fechar (X) ------------------------------ */
/** @param {boolean} active */
function buildClose(active) {
  const S = CLOSE_SIZE;
  const g = new Grid(S, S);
  g.rect(0, 0, S, S, active ? 'y' : 'k');
  g.rect(1, 1, S - 2, S - 2, 'a');
  g.rect(1, 1, S - 2, 1, 'h');
  g.rect(1, 1, 1, S - 2, 'h');
  g.rect(S - 2, 2, 1, S - 3, 'd');
  g.rect(2, S - 2, S - 3, 1, 'd');
  const ink = active ? 'f' : 'w';
  for (let i = 0; i < 7; i++) {
    g.set(4 + i, 4 + i, ink);
    g.set(10 - i, 4 + i, ink);
  }
  for (const [x, y] of [[0, 0], [S - 1, 0], [0, S - 1], [S - 1, S - 1]]) g.set(x, y, '.');
  return g;
}

export const panelClose = defineSprite({
  name: 'panel_close',
  label: 'Janela: botão fechar (repouso e foco)',
  width: CLOSE_SIZE,
  height: CLOSE_SIZE,
  frames: [buildClose(false), buildClose(true)],
  animations: { idle: { frames: [0], fps: 1 }, focus: { frames: [1], fps: 1 } },
});

/* ------------------------------ réguas gravadas ------------------------------ */
/** Florão central da régua: gema de brasa entre duas pontas de bronze (metade esquerda + eixo). */
const RULE_CENTER_HALF = [
  '.............k',
  '............kt',
  '....kkk....kto',
  'ttttttttkkktoy',
  'kkkkrrrkkkkkto',
  '....kkk.....kt',
  '.............k',
];

function buildRuleCenter() {
  const g = new Grid(RULE_CENTER_W, RULE_H);
  RULE_CENTER_HALF.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      g.set(x, y, ch);
      g.set(RULE_CENTER_W - 1 - x, y, ch);
    }),
  );
  return g;
}

function buildRuleMid() {
  const g = new Grid(RULE_MID_W, RULE_H);
  g.rect(0, 3, RULE_MID_W, 1, 't');
  g.rect(0, 4, RULE_MID_W, 1, 'k');
  return g;
}

export const panelRuleCenter = defineSprite({
  name: 'panel_rule_center',
  label: 'Janela: régua gravada, florão central',
  width: RULE_CENTER_W,
  height: RULE_H,
  frames: [buildRuleCenter()],
  animations: {},
});

export const panelRuleMid = defineSprite({
  name: 'panel_rule_mid',
  label: 'Janela: régua gravada, trecho repetido',
  width: RULE_MID_W,
  height: RULE_H,
  frames: [buildRuleMid()],
  animations: {},
});

/* ------------------------------ vela e gema rúnica ------------------------------ */
/** @param {number} i */
function buildCandle(i) {
  const g = new Grid(CANDLE_W, CANDLE_H);
  g.stamp(
    i
      ? ['....y..', '...fy..', '..yfy..', '...o...', '...k...']
      : ['...y...', '..yfy..', '..yfy..', '...o...', '...k...'],
    0,
    0,
  );
  for (let y = 5; y < 12; y++) g.stamp(['.kxxwk.'], 0, y);
  g.set(2, 8, 'w'); g.set(2, 9, 'w'); // pingo de cera
  g.stamp(['kghhhgk', '.kkkkk.'], 0, 12);
  g.set(0, 12, 'k'); g.set(6, 12, 'k');
  return g;
}

export const panelCandle = defineSprite({
  name: 'panel_candle',
  label: 'Janela: vela do altar (2 quadros)',
  width: CANDLE_W,
  height: CANDLE_H,
  frames: [buildCandle(0), buildCandle(1)],
  animations: { flicker: { frames: [0, 1], fps: 3 } },
});

/** A mesma vela antes de acender: pavio com um fio de fumaça. */
export const panelCandleOut = defineSprite({
  name: 'panel_candle_out',
  label: 'Janela: vela apagada',
  width: CANDLE_W,
  height: CANDLE_H,
  frames: [
    [
      '...h...',
      '..h....',
      '...h...',
      '.......',
      '...k...',
      ...panelCandle.frames[0].slice(5),
    ],
  ],
  animations: {},
});

export const panelGem = defineSprite({
  name: 'panel_gem',
  label: 'Janela: gema rúnica dos tópicos',
  width: GEM_SIZE,
  height: GEM_SIZE,
  frames: [['..r..', '.rtr.', 'rtyfr', '.rtr.', '..r..']],
  animations: {},
});

/** Tudo que o DOM precisa virar imagem: chave CSS -> [sprite, quadro]. */
export const PANEL_ART = Object.freeze({
  frame: [panelFrame, 0],
  fill: [panelFill, 0],
  btnStone: [panelButtonStone, 0],
  btnStoneHover: [panelButtonStoneHover, 0],
  btnEmber: [panelButtonEmber, 0],
  btnEmberHover: [panelButtonEmberHover, 0],
  close: [panelClose, 0],
  closeFocus: [panelClose, 1],
  ruleCenter: [panelRuleCenter, 0],
  ruleMid: [panelRuleMid, 0],
  candle0: [panelCandle, 0],
  candle1: [panelCandle, 1],
  candleOut: [panelCandleOut, 0],
  gem: [panelGem, 0],
});

export const panelSprites = [
  panelFrame,
  panelFill,
  panelButtonStone,
  panelButtonStoneHover,
  panelButtonEmber,
  panelButtonEmberHover,
  panelClose,
  panelRuleCenter,
  panelRuleMid,
  panelCandle,
  panelCandleOut,
  panelGem,
];

/**
 * Pares texto/fundo da janela (chaves da paleta). `panel.css` usa exatamente estas cores;
 * o teste confirma contraste mínimo de 4,5:1 (WCAG AA) com os valores hex da paleta.
 */
export const PANEL_TEXT_PAIRS = Object.freeze([
  { role: 'título', fg: 'f', bg: 'tile' },
  { role: 'descrição', fg: 'w', bg: 'tile' },
  { role: 'meta, linguagem e tópicos', fg: 'g', bg: 'tile' },
  { role: 'par do cabeçalho', fg: 'w', bg: 'tile' },
  { role: 'valor do cabeçalho', fg: 'f', bg: 'tile' },
  { role: 'dica', fg: 'y', bg: 'tile' },
  { role: 'botão secundário', fg: 'x', bg: 'a' },
  { role: 'botão principal', fg: 'f', bg: 'r' },
]);
