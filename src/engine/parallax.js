/**
 * Parallax por camadas (funções puras). Cada zona é uma faixa infinita de tiles de 320px que alternam
 * normal/espelhado (como já é no mundo), então far/mid nunca deixam vãos ao rolar.
 * Fatores: 1 = acompanha a câmera (mundo); menores rolam mais devagar.
 */
export const PARALLAX = Object.freeze({ far: 0.3, mid: 0.6, near: 1, front: 1 });
export const NO_PARALLAX = Object.freeze({ far: 1, mid: 1, near: 1, front: 1 });

/**
 * Fatores de cada camada; com movimento reduzido tudo acompanha a câmera (fator 1).
 * @param {boolean} reducedMotion
 */
export function parallaxFactors(reducedMotion) {
  return reducedMotion ? NO_PARALLAX : PARALLAX;
}

/**
 * x na tela (px nativos) da origem (u = 0) da faixa de uma zona.
 * Com fator 1 é `zoneX - camX` (mundo). Com fator f < 1 a camada desliza (1-f) vezes menos que a
 * câmera e fica alinhada ao mundo quando o centro da câmera está em `zoneX + anchor`.
 * @param {number} camX
 * @param {number} viewW
 * @param {number} zoneX
 * @param {number} anchor x local da zona em que a camada fica alinhada ao mundo
 * @param {number} factor
 */
export function layerOrigin(camX, viewW, zoneX, anchor, factor) {
  return zoneX - camX + (1 - factor) * (camX + viewW / 2 - zoneX - anchor);
}

/**
 * Tiles de largura `tileW` que cobrem [clipL, clipR) numa faixa cuja origem está em `origin`.
 * `k` pode ser negativo ou maior que a zona (a faixa repete); `mirror` alterna por paridade de k.
 * @returns {{k:number, x:number, mirror:boolean}[]}
 * @param {number} origin
 * @param {number} tileW
 * @param {number} clipL
 * @param {number} clipR
 */
export function stripTiles(origin, tileW, clipL, clipR) {
  const o = Math.round(origin);
  if (clipR <= clipL) return [];
  const first = Math.floor((clipL - o) / tileW);
  const last = Math.floor((clipR - 1 - o) / tileW);
  const tiles = [];
  for (let k = first; k <= last; k++) tiles.push({ k, x: o + k * tileW, mirror: ((k % 2) + 2) % 2 === 1 });
  return tiles;
}
