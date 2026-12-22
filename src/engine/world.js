/**
 * Layout do mundo horizontal (função pura de repoCount).
 * Zonas lado a lado: ruinas | catacumbas (largura variável) | torre.
 * Tiles alternados são espelhados dentro da zona para as emendas ficarem contínuas.
 */
export const TILE_W = 320;
export const GROUND_Y = 168;
export const GATE_SPACING = 64;
export const GATE_PAD = 64;
export const SEAM_W = 56; // largura da névoa de transição sobre a fronteira entre zonas

export const CAMPFIRE_X = 160; // x da fogueira (ruínas); coincide com RUINAS_FIRE.x da arte
export const SPAWN_OFFSET = 34; // o cavaleiro nasce ao lado da fogueira, nunca sobre ela
export const RELIC_X = [32, 72, 112, 208, 248, 288]; // centros dentro do 2º tile das ruínas
export const CONTACT_X = [28, 66, 106, 146]; // centros dentro do tile da torre
export const TORRE_WALK_MAX = 158; // a encosta sobe a partir daqui

export function catacombTiles(repoCount) {
  return Math.max(1, Math.ceil((Math.max(0, repoCount) * GATE_SPACING + GATE_PAD * 2) / TILE_W));
}

/**
 * @returns {{width:number, zones:{id:string,x:number,width:number,tiles:number}[],
 *  tiles:{zone:string,x:number,mirror:boolean,variant:'a'|'b'}[], seams:number[], spawnX:number,
 *  minX:number, maxX:number, gateX:number[], gateStep:number}}
 */
export function layoutWorld(repoCount = 0) {
  const counts = [
    ['ruinas', 2],
    ['catacumbas', catacombTiles(repoCount)],
    ['torre', 1],
  ];
  const zones = [];
  const tiles = [];
  let x = 0;
  for (const [id, n] of counts) {
    zones.push({ id, x, width: n * TILE_W, tiles: n });
    for (let i = 0; i < n; i++) {
      // tiles ímpares são espelhados; nas ruínas o espelhado é a variante 'b' (sem lua nem fogueira)
      const odd = i % 2 === 1;
      tiles.push({ zone: id, x: x + i * TILE_W, mirror: odd, variant: id === 'ruinas' && odd ? 'b' : 'a' });
    }
    x += n * TILE_W;
  }
  const cat = zones[1];
  const usable = cat.width - GATE_PAD * 2;
  const step = repoCount > 0 ? Math.min(GATE_SPACING * 1.5, usable / repoCount) : 0;
  const gateX = Array.from({ length: repoCount }, (_, i) =>
    Math.round(cat.x + GATE_PAD + step * (i + 0.5)),
  );
  return {
    width: x,
    zones,
    tiles,
    seams: [zones[1].x, zones[2].x],
    spawnX: CAMPFIRE_X + SPAWN_OFFSET,
    minX: 24,
    maxX: zones[2].x + TORRE_WALK_MAX,
    gateX,
    gateStep: step,
  };
}

/** Zona em que a coordenada x está. */
export function zoneAt(layout, x) {
  for (let i = layout.zones.length - 1; i >= 0; i--)
    if (x >= layout.zones[i].x) return layout.zones[i];
  return layout.zones[0];
}

/** Tiles visíveis para a janela [camX, camX+viewW). */
export function visibleTiles(layout, camX, viewW) {
  return layout.tiles.filter((t) => t.x + TILE_W > camX && t.x < camX + viewW);
}
