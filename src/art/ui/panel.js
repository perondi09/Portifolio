/**
 * Arte da janela de informação (túmulos, relíquias, contatos, grimório), feita no mesmo estilo dos sprites:
 * grades de caracteres com a paleta única, contorno de 1px, pedra em blocos, musgo e rebites de ferro.
 *
 * Tudo é um conjunto 9-slice / 3-slice desenhado em pixels reais. O DOM só aplica as imagens
 * (border-image / background, image-rendering: pixelated) em escala inteira, então as bordas e
 * texturas têm o mesmo tamanho de pixel da arte do jogo. Sem gradientes, sem desfoque.
 *
 * Fatias (use as mesmas em `panel.css` via `--px`):
 *   moldura   44x44, canto 10, borda repetida de 24 px
 *   botão     24x16, laterais 8 (ponteiras de ferro), topo/base 5, miolo uniforme
 */
import { Grid, defineSprite } from '../builder.js';
import { mulberry32 } from '../render.js';

export const FRAME_SIZE = 44;
export const FRAME_EDGE = 10; // espessura da borda = tamanho do canto
export const FILL_SIZE = 16;
export const BTN_W = 24;
export const BTN_H = 16;
export const BTN_SLICE_X = 8;
export const BTN_SLICE_Y = 5;
export const CLOSE_SIZE = 15;
export const RULE_H = 7;
export const RULE_CAP_W = 11;
export const RULE_MID_W = 8;
export const CANDLE_W = 7;
export const CANDLE_H = 14;
export const GEM_SIZE = 5;

/* ------------------------------ moldura de pedra ------------------------------ */
// Juntas dos blocos (posição ao longo da borda, período 24): duas fiadas deslocadas.
const JOINTS_A = new Set([0, 9, 16]);
const JOINTS_B = new Set([5, 13, 20]);

function edgeCell(depth, t, side, rnd) {
  const r = rnd();
  if (depth === 0 || depth === FRAME_EDGE - 1) return 'k';
  if (depth === 1) return side === 'top' || side === 'left' ? 'g' : 'h';
  if (depth === 5) return r < 0.12 ? 'k' : 'd'; // junta horizontal entre as fiadas
  const inA = depth <= 4;
  const joints = inA ? JOINTS_A : JOINTS_B;
  if (joints.has(t)) return 'd';
  const first = depth === 2 || depth === 6;
  const last = depth === 4 || depth === 8;
  if (first) return r < 0.12 ? 'g' : 'h';
  if (last) return r < 0.3 ? 'd' : 'a';
  return r < 0.07 ? 'h' : r < 0.14 ? 'd' : 'a';
}

function cornerCell(lx, ly, side, rnd) {
  // lx, ly = distância local ao canto (0..9). Mesmo desenho nos quatro cantos.
  const d = Math.min(lx, ly);
  const r = rnd();
  if (d === 0 || d === FRAME_EDGE - 1) return 'k';
  if (d === 1) return side === 'top' || side === 'left' ? 'g' : 'h';
  if (d === 2) return 'h';
  if (d === FRAME_EDGE - 2) return 'd';
  return r < 0.08 ? 'h' : r < 0.16 ? 'd' : 'a';
}

function buildFrame() {
  const N = FRAME_SIZE;
  const E = FRAME_EDGE;
  const g = new Grid(N, N);
  const rnd = mulberry32(0x7a11);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const nearX = x < E ? 'left' : x >= N - E ? 'right' : null;
      const nearY = y < E ? 'top' : y >= N - E ? 'bottom' : null;
      if (!nearX && !nearY) continue; // miolo transparente (vira o tile de pedra no CSS)
      if (nearX && nearY) {
        const lx = nearX === 'left' ? x : N - 1 - x;
        const ly = nearY === 'top' ? y : N - 1 - y;
        const side = ly <= lx ? nearY : nearX;
        g.set(x, y, cornerCell(lx, ly, side, rnd));
      } else if (nearY) {
        const depth = nearY === 'top' ? y : N - 1 - y;
        g.set(x, y, edgeCell(depth, (x - E) % 24, nearY, rnd));
      } else {
        const depth = nearX === 'left' ? x : N - 1 - x;
        g.set(x, y, edgeCell(depth, (y - E) % 24, nearX, rnd));
      }
    }
  }
  // cantos: rebite de ferro, quina lascada e rachadura/musgo
  const corners = [
    [0, 0, 1, 1],
    [N - 1, 0, -1, 1],
    [0, N - 1, 1, -1],
    [N - 1, N - 1, -1, -1],
  ];
  for (const [ox, oy, sx, sy] of corners) {
    const at = (lx, ly, ch) => g.set(ox + sx * lx, oy + sy * ly, ch);
    for (let i = 3; i <= 6; i++) for (let j = 3; j <= 6; j++) at(i, j, 'k'); // buraco do rebite
    at(4, 4, 'g'); at(5, 4, 'g'); at(4, 5, 'g'); at(5, 5, 'h'); // cabeça do rebite
    at(0, 0, '.'); at(1, 0, '.'); at(0, 1, '.'); // quina chanfrada
    at(2, 0, 'k'); at(0, 2, 'k'); at(1, 1, 'k');
  }
  // canto superior direito: rachadura. canto inferior esquerdo: musgo pendurado.
  [[N - 8, 2], [N - 9, 3], [N - 8, 4], [N - 7, 5], [N - 8, 7]].forEach(([x, y]) => g.set(x, y, 'k'));
  [[2, N - 9, 'm'], [2, N - 8, 'e'], [3, N - 8, 'm'], [2, N - 7, 'e'], [8, N - 3, 'e'], [9, N - 3, 'm'], [10, N - 2, 'm'], [11, N - 3, 'e']]
    .forEach(([x, y, ch]) => g.set(x, y, ch));
  // musgo no alto da borda (uma tufa por ladrilho de 24)
  [[17, 1, 'e'], [18, 1, 'e'], [19, 1, 'm'], [17, 2, 'm'], [18, 2, 'm']].forEach(([x, y, ch]) => g.set(x, y, ch));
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
function buildFill() {
  const g = new Grid(FILL_SIZE, FILL_SIZE, 'd');
  const rnd = mulberry32(0x51de);
  for (let y = 0; y < FILL_SIZE; y++) {
    for (let x = 0; x < FILL_SIZE; x++) {
      const r = rnd();
      if (r < 0.09) g.set(x, y, 'n');
      else if (r < 0.115) g.set(x, y, 'k');
    }
  }
  // junta de bloco fina, sempre em 'n' (não atrapalha a leitura)
  for (let x = 0; x < FILL_SIZE; x++) if (x % 5 !== 3) g.set(x, 0, 'n');
  for (let y = 0; y < 8; y++) g.set(0, y, 'n');
  for (let y = 8; y < FILL_SIZE; y++) g.set(8, y, 'n');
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

/* ------------------------------ botões (placas de ferro) ------------------------------ */
const BTN_VARIANTS = {
  // outline: contorno; hi/body/shade: face. Hover/foco = contorno de brasa.
  stone: { outline: 'k', hi: 'u', body: 'b', shade: 'n' },
  stoneHover: { outline: 'y', hi: 'u', body: 'b', shade: 'n' },
  ember: { outline: 'k', hi: 'y', body: 'o', shade: 't' },
  emberHover: { outline: 'f', hi: 'f', body: 'y', shade: 'o' },
};

function buildButton({ outline, hi, body, shade }) {
  const g = new Grid(BTN_W, BTN_H);
  const capW = BTN_SLICE_X;
  for (let y = 0; y < BTN_H; y++) {
    for (let x = 0; x < BTN_W; x++) {
      const lx = x < capW ? x : x >= BTN_W - capW ? BTN_W - 1 - x : -1; // coluna da ponteira (0 = borda)
      const edge = y === 0 || y === BTN_H - 1;
      let ch;
      if (edge) ch = outline;
      else if (lx === 0) ch = outline;
      else if (lx >= 0) {
        // ponteira de ferro: bisel claro, corpo, sombra junto ao rosto da placa e risco que separa
        if (lx === 1) ch = 'g';
        else if (lx === capW - 1) ch = 'k';
        else if (lx === capW - 2) ch = 'a';
        else ch = y === 1 || y === 2 ? 'g' : y >= BTN_H - 3 ? 'a' : 'h';
      } else if (y === 1) ch = hi;
      else if (y >= BTN_H - 3) ch = shade;
      else ch = body;
      g.set(x, y, ch);
    }
  }
  // rebites (topo e base, dentro das fatias que não esticam): anel escuro + cabeça clara
  for (const cx of [3, BTN_W - 5]) {
    for (const cy of [2, BTN_H - 4]) {
      for (let j = -1; j <= 2; j++) for (let i = -1; i <= 2; i++) g.set(cx + i, cy + j, 'k');
      g.set(cx, cy, 'x');
      g.set(cx + 1, cy, 'g');
      g.set(cx, cy + 1, 'g');
      g.set(cx + 1, cy + 1, 'h');
    }
  }
  // quinas chanfradas
  for (const [x, y] of [[0, 0], [BTN_W - 1, 0], [0, BTN_H - 1], [BTN_W - 1, BTN_H - 1]]) g.set(x, y, '.');
  return g;
}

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

export const panelButtonStone = makeButton('stone', 'Janela: botão secundário (pedra e ferro)');
export const panelButtonStoneHover = makeButton('stoneHover', 'Janela: botão secundário em foco');
export const panelButtonEmber = makeButton('ember', 'Janela: botão principal (brasa)');
export const panelButtonEmberHover = makeButton('emberHover', 'Janela: botão principal em foco');

/* ------------------------------ botão fechar (X) ------------------------------ */
function buildClose(active) {
  const S = CLOSE_SIZE;
  const g = new Grid(S, S);
  g.rect(0, 0, S, S, active ? 'y' : 'k');
  g.rect(1, 1, S - 2, S - 2, 'a');
  g.rect(1, 1, S - 2, 1, 'g');
  g.rect(1, 1, 1, S - 2, 'g');
  g.rect(S - 2, 2, 1, S - 3, 'd');
  g.rect(2, S - 2, S - 3, 1, 'd');
  g.rect(2, 2, S - 4, S - 4, 'h');
  g.rect(3, 3, S - 6, S - 6, 'a');
  const ink = active ? 'f' : 'x';
  for (let i = 0; i < 7; i++) {
    g.set(4 + i, 4 + i, ink);
    g.set(5 + i, 4 + i, ink);
    g.set(10 - i, 4 + i, ink);
    g.set(9 - i, 4 + i, ink);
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
function buildRuleCap() {
  const g = new Grid(RULE_CAP_W, RULE_H);
  const rows = [
    '...k.......',
    '..kgk......',
    '.kgoogk....',
    'kgoyfogkkkk',
    '.kgoogk.hhh',
    '..kgk......',
    '...k.......',
  ];
  g.stamp(rows, 0, 0);
  return g;
}

function buildRuleMid() {
  const g = new Grid(RULE_MID_W, RULE_H);
  g.rect(0, 3, RULE_MID_W, 1, 'k');
  g.rect(0, 4, RULE_MID_W, 1, 'h');
  return g;
}

export const panelRuleCap = defineSprite({
  name: 'panel_rule_cap',
  label: 'Janela: régua gravada, ponta com losango',
  width: RULE_CAP_W,
  height: RULE_H,
  frames: [buildRuleCap()],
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
  label: 'Janela: vela do canto (2 quadros)',
  width: CANDLE_W,
  height: CANDLE_H,
  frames: [buildCandle(0), buildCandle(1)],
  animations: { flicker: { frames: [0, 1], fps: 3 } },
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
  ruleCap: [panelRuleCap, 0],
  ruleMid: [panelRuleMid, 0],
  candle0: [panelCandle, 0],
  candle1: [panelCandle, 1],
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
  panelRuleCap,
  panelRuleMid,
  panelCandle,
  panelGem,
];

/**
 * Pares texto/fundo da janela (chaves da paleta). `panel.css` usa exatamente estas cores;
 * o teste confirma contraste mínimo de 4,5:1 (WCAG AA) com os valores hex da paleta.
 */
export const PANEL_TEXT_PAIRS = Object.freeze([
  { role: 'título', fg: 'x', bg: 'tile' },
  { role: 'descrição', fg: 'w', bg: 'tile' },
  { role: 'meta, linguagem e tópicos', fg: 'g', bg: 'tile' },
  { role: 'par do cabeçalho', fg: 'w', bg: 'tile' },
  { role: 'valor do cabeçalho', fg: 'f', bg: 'tile' },
  { role: 'dica', fg: 'y', bg: 'tile' },
  { role: 'botão secundário', fg: 'x', bg: 'b' },
  { role: 'botão principal', fg: 'k', bg: 'o' },
  { role: 'botão principal em foco', fg: 'k', bg: 'y' },
]);
