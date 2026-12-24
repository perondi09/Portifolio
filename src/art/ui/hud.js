/** Arte dos botões do HUD: manopla do toque e ícones de movimento e som. Mesma paleta dos sprites. */
import { defineSprite } from '../builder.js';

/** @import { ArtMap, Sprite } from '../../types.js' */

const ICON = 11;

/** @type {(name: string, label: string, rows: string[]) => Sprite} */
const icon = (name, label, rows) =>
  defineSprite({ name, label, width: ICON, height: ICON, frames: [rows], animations: {} });

/** Manopla de ferro aberta, com punho de couro. */
export const gauntlet = defineSprite({
  name: 'hud_gauntlet',
  label: 'HUD: manopla (interagir)',
  width: 16,
  height: 16,
  frames: [
    [
      '......kk.kk.....',
      '...kkkggkggkk...',
      '..kggkghkghkgk..',
      '..kghkghkghkghk.',
      '..kghkghkghkghk.',
      '..kaakaakaakghk.',
      '..kghkghkghkaak.',
      'kkkghhghhghhghk.',
      'kgkghhhhhhhhhhk.',
      'kghkhhhhhhhhhak.',
      '.kghhhggghhhhak.',
      '..khhhhhhhhhak..',
      '...kaaaaaaaak...',
      '...ktttyyttrk...',
      '...krrrrrrrdk...',
      '....kkkkkkkk....',
    ],
  ],
  animations: {},
});

const HINT_ARROW = 7;

/**
 * Setas que apontam para a direita; o CSS espelha a da esquerda.
 * @type {(name: string, label: string, rows: string[]) => Sprite}
 */
const arrow = (name, label, rows) =>
  defineSprite({
    name,
    label,
    width: HINT_ARROW,
    height: HINT_ARROW,
    frames: [rows],
    animations: {},
  });

export const iconArrow = arrow('hud_icon_arrow', 'HUD: seta da dica', [
  '...x...',
  '...xx..',
  'xxxxxx.',
  'xxxxxxx',
  'xxxxxx.',
  '...xx..',
  '...x...',
]);

export const iconWalk = arrow('hud_icon_walk', 'HUD: andar (toque)', [
  '.xx....',
  '.xxx...',
  '.xxxxx.',
  '.xxxxxx',
  '.xxxxx.',
  '.xxx...',
  '.xx....',
]);

export const iconPause = icon('hud_icon_pause', 'HUD: parar animações', [
  '...........',
  '.kkkk.kkkk.',
  '.kxwk.kxwk.',
  '.kxwk.kxwk.',
  '.kxwk.kxwk.',
  '.kxwk.kxwk.',
  '.kxwk.kxwk.',
  '.kxwk.kxwk.',
  '.kxwk.kxwk.',
  '.kkkk.kkkk.',
  '...........',
]);

export const iconPlay = icon('hud_icon_play', 'HUD: ligar animações', [
  '..kk.......',
  '..kykk.....',
  '..kyyykk...',
  '..kyyyyykk.',
  '..kyyyyyyyk',
  '..kyyyyyyok',
  '..kyyyyyok.',
  '..kyyyokk..',
  '..kyokk....',
  '..kkk......',
  '...........',
]);

export const iconSoundOff = icon('hud_icon_sound_off', 'HUD: som desligado', [
  '....kk.....',
  '...kgk.....',
  'kkkggk.....',
  'kgggakkk.kk',
  'kggaakokkok',
  'kggaak.kok.',
  'kggaakokkok',
  'kgggakkk.kk',
  'kkkggk.....',
  '...kgk.....',
  '....kk.....',
]);

export const iconSoundOn = icon('hud_icon_sound_on', 'HUD: som ligado', [
  '....kk..kk.',
  '...kxk.kyyk',
  'kkkxxk.kkyk',
  'kxxxwkkykyk',
  'kxxwwkykkyk',
  'kxxwwkykkyk',
  'kxxwwkykkyk',
  'kxxxwkkykyk',
  'kkkxxk.kkyk',
  '...kxk.kyyk',
  '....kk..kk.',
]);

/** Chave CSS -> [sprite, quadro], como em `PANEL_ART`. */
export const HUD_ART = Object.freeze({
  gauntlet: [gauntlet, 0],
  iconArrow: [iconArrow, 0],
  iconWalk: [iconWalk, 0],
  iconPause: [iconPause, 0],
  iconPlay: [iconPlay, 0],
  iconSoundOff: [iconSoundOff, 0],
  iconSoundOn: [iconSoundOn, 0],
});

export const hudSprites = [
  gauntlet,
  iconArrow,
  iconWalk,
  iconPause,
  iconPlay,
  iconSoundOff,
  iconSoundOn,
];
