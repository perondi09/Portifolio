/**
 * Layout do mundo horizontal (função pura do nº de portões em destaque).
 * Zonas lado a lado: ruinas | catacumbas (largura variável) | torre.
 * Tiles alternados são espelhados dentro da zona para as emendas ficarem contínuas.
 */
export const TILE_W = 320;
export const GROUND_Y = 168;
export const GATE_SPACING = 64;
export const GATE_FIRST = 80; // 1º portão, a partir do início das catacumbas
export const CRYPT_GAP = 80; // do último portão à porta selada "Mais projetos"
export const CRYPT_EMPTY = 160; // posição da porta selada quando não há portões
export const CRYPT_MARGIN = 70; // da porta selada ao fim da zona (rótulo + área da porta de saída)

// Uma porta aberta por emenda, num muro do chão ao topo da tela que esconde a junção das zonas.
export const DOOR_HALF = 36; // meia-largura do muro (sprite `doorWall`)
export const DOOR_REACH = 10; // a que distância do centro a porta é acionada (andando em direção a ela)
export const DOOR_KEEPOUT = 40; // faixa (±) em volta de cada emenda onde nenhum interagível pode ficar
export const DOOR_EXIT_WALK = 26; // quanto o cavaleiro anda ao sair da porta

export const CAMPFIRE_X = 160; // x da fogueira (ruínas); coincide com RUINAS_FIRE.x da arte
export const SPAWN_OFFSET = 34; // o cavaleiro nasce ao lado da fogueira, nunca sobre ela
// centros dentro do 2º tile das ruínas; a última relíquia (AWS) fica a 40px da porta
export const RELIC_X = [2, 46, 90, 134, 178, 222];
export const CONTACT_X = [58, 94, 130, 166]; // centros dentro do tile da torre
export const TORRE_WALK_MAX = 176; // a encosta (estrada) sobe a partir daqui

/** Posição (a partir do início das catacumbas) da porta selada, depois dos portões em destaque. */
export function cryptOffset(gateCount) {
  const n = Math.max(0, gateCount);
  return n > 0 ? GATE_FIRST + GATE_SPACING * (n - 1) + CRYPT_GAP : CRYPT_EMPTY;
}

export function catacombTiles(gateCount) {
  return Math.max(1, Math.ceil((cryptOffset(gateCount) + CRYPT_MARGIN) / TILE_W));
}

/**
 * @returns {{width:number, zones:{id:string,x:number,width:number,tiles:number}[],
 *  tiles:{zone:string,x:number,mirror:boolean,variant:'a'|'b'}[], seams:number[], spawnX:number,
 *  minX:number, maxX:number, gateX:number[], gateStep:number, cryptX:number,
 *  doors:{x:number, seam:number}[]}}
 */
export function layoutWorld(gateCount = 0) {
  const counts = [
    ['ruinas', 2],
    ['catacumbas', catacombTiles(gateCount)],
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
      tiles.push({
        zone: id,
        x: x + i * TILE_W,
        mirror: odd,
        variant: id === 'ruinas' && odd ? 'b' : 'a',
      });
    }
    x += n * TILE_W;
  }
  const cat = zones[1];
  const seams = [zones[1].x, zones[2].x];
  const gateX = Array.from({ length: gateCount }, (_, i) => cat.x + GATE_FIRST + GATE_SPACING * i);
  // uma porta em cada emenda: atravessá-la (nos dois sentidos) leva à zona vizinha
  const doors = seams.map((s, i) => ({ x: s, seam: i }));
  return {
    width: x,
    zones,
    tiles,
    seams,
    spawnX: CAMPFIRE_X + SPAWN_OFFSET,
    minX: 24,
    maxX: zones[2].x + TORRE_WALK_MAX,
    gateX,
    gateStep: GATE_SPACING,
    cryptX: cat.x + cryptOffset(gateCount),
    doors,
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
