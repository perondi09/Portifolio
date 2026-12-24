/**
 * Tipos comuns do projeto. O código continua em JavaScript: o TypeScript só confere, pelos comentários
 * JSDoc (`npm run typecheck`). Para usar um destes tipos num arquivo:
 *
 *   /** @import { Repo, Sprite } from '../types.js' *\/
 */
import type { PALETTE } from './art/palette.js';
import type { knight } from './art/sprites/knight.js';
import type { Knight } from './game/Knight.js';
import type { WorldReactions } from './game/WorldReactions.js';
import type { Interactable } from './game/entities/Interactable.js';
import type { pt } from './i18n/pt.js';

/* ---------- arte ---------- */

/** Letra de uma cor da paleta. */
export type Color = keyof typeof PALETTE;
/** 1 = direita, -1 = esquerda. */
export type Side = 1 | -1;

export interface Animation {
  /** Índices em `Sprite.frames`. */
  frames: number[];
  fps: number;
}

/** Desenho em grade: cada quadro é uma lista de linhas, com uma letra da paleta por pixel. */
export interface Sprite<A extends string = string> {
  name: string;
  label: string;
  width: number;
  height: number;
  frames: string[][];
  animations: Record<A, Animation>;
}

export type KnightAnim = keyof typeof knight.animations;
/** Chave CSS -> [sprite, quadro]. */
export type ArtMap = Readonly<Record<string, [sprite: Sprite, frame: number]>>;

/** O que a arte usa do contexto 2D: serve ao navegador e ao contexto mínimo de `scripts/canvas-shim.js`. */
export interface PixelCtx {
  fillStyle: string | CanvasGradient | CanvasPattern;
  globalAlpha: number;
  fillRect(x: number, y: number, w: number, h: number): void;
  save(): void;
  restore(): void;
  translate(x: number, y: number): void;
  scale(x: number, y: number): void;
}

/** Contexto 2D do navegador, na página ou fora da tela. */
export type Ctx2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** Desenho pintado uma vez e reaproveitado. */
export interface LayerCache {
  width: number;
  height: number;
  blit(ctx: PixelCtx, dx?: number, dy?: number): void;
}

export type LightName = 'moon' | 'fire' | 'storm' | 'bolt';
/** Cores da borda iluminada: a voltada para a fonte e a de cima. */
export interface Rim {
  side: Color;
  top: Color;
}
export interface Light {
  light: LightName;
  dir: Side;
}

/** Gerador de números de 0 a 1 (`mulberry32`): a mesma semente dá sempre a mesma arte. */
export type Rng = () => number;

/** Camadas de uma cena, de trás para a frente. */
export type LayerName = 'far' | 'mid' | 'near' | 'front';
export type PaintLayer = (ctx: PixelCtx, t: number) => void;

export interface Scene {
  id: string;
  name: string;
  seed: number;
  width: number;
  height: number;
  layers: Record<LayerName, PaintLayer>;
  vignette: PaintLayer;
  paintBackground: PaintLayer;
  paintForeground: PaintLayer;
  paint(ctx: PixelCtx, width?: number, height?: number, time?: number): void;
}

/** Raio ativo num instante: posição, idade e duração em segundos, e o ciclo a que pertence. */
export interface Bolt {
  x: number;
  age: number;
  dur: number;
  k: number;
  strong: boolean;
}

/* ---------- mundo ---------- */

export type ZoneId = 'ruinas' | 'catacumbas' | 'torre';

export interface Zone {
  id: ZoneId;
  x: number;
  width: number;
  tiles: number;
}

export interface Tile {
  zone: ZoneId;
  x: number;
  mirror: boolean;
  variant: 'a' | 'b';
}

export interface Door {
  x: number;
  seam: number;
}

/** Onde fica cada coisa no mundo, em px nativos. */
export interface Layout {
  width: number;
  /** Sempre três, da esquerda para a direita: ruínas, catacumbas e torre. */
  zones: Zone[];
  tiles: Tile[];
  seams: number[];
  spawnX: number;
  minX: number;
  maxX: number;
  gateX: number[];
  gateStep: number;
  cryptX: number;
  doors: Door[];
}

/** Caixa em px nativos: esquerda, direita, topo e base. */
export interface Box {
  l: number;
  r: number;
  t: number;
  b: number;
}

/** Tamanho do canvas e escala inteira do mundo dentro dele. */
export interface Viewport {
  pxW: number;
  pxH: number;
  dpr: number;
  scale: number;
  viewW: number;
  offsetY: number;
}

/** Quanto o jogo se mexe (ver `createMotion`). */
export type MotionMode = 'full' | 'calm' | 'still';

/** Direção pedida: esquerda, parado ou direita. */
export type Axis = -1 | 0 | 1;

/** Gravação local protegida; o que se lê pode ter qualquer forma, então quem lê confere. */
export interface Store {
  read(key: string, fallback?: unknown): unknown;
  write(key: string, value: unknown): void;
}

export interface DustPoint {
  x: number;
  up: number;
  size: number;
}

/** Tudo o que o renderizador precisa saber para desenhar um quadro. */
export interface FrameState {
  camX: number;
  t: number;
  layout: Layout;
  interactables: Interactable[];
  near: Interactable | null;
  knight: Knight;
  /** Vazio antes do primeiro quadro. */
  zoneId: ZoneId | '';
  dust: DustPoint[];
  reactions: WorldReactions;
  reposStatus: RepoStatus;
  reposMessage?: string;
  repoCount: number;
  featuredCount: number;
  doors: Door[];
  touch: boolean;
  panelOpen: boolean;
  motion: MotionMode;
  profile: Profile;
}

/* ---------- conteúdo ---------- */

export type Lang = 'pt' | 'en';
/** Chave de um texto da interface; as de pt.js valem para todos os idiomas. */
export type TextKey = keyof typeof pt;
type WithoutOne<K> = K extends `${infer Base}.one` ? Base : never;
/** Chave com plural: existe como `<chave>.one` e `<chave>.other`. */
export type PluralKey = WithoutOne<TextKey>;
export type TextParams = Record<string, string | number>;

export type RelicId = 'node' | 'typescript' | 'react' | 'csharp' | 'dotnet' | 'aws';

export interface Stack {
  id: string;
  relic: RelicId;
  name: string;
  description: string;
}

export type ContactKind = 'scroll' | 'banner' | 'crow' | 'gate';

export interface Contact {
  id: string;
  /** Objeto que representa o contato na torre. */
  kind: ContactKind;
  name: string;
  handle: string;
  url: string;
  cta: string;
}

export interface Profile {
  name: string;
  title: string;
  summary: string;
  siteTitle: string;
  description: string;
  stacks: readonly Stack[];
  contacts: readonly Contact[];
  featuredRepos: readonly string[];
  /** Texto da página de detalhes, pelo nome do repositório em minúsculas. */
  projects: Readonly<Record<string, string>>;
  zones: Readonly<Record<ZoneId, string>>;
}

/** Textos em inglês por cima do perfil em português: listas por `id`; o que faltar fica em português. */
export interface ProfileEn {
  title: string;
  summary: string;
  siteTitle: string;
  description: string;
  stacks: Record<string, Partial<Stack>>;
  contacts: Record<string, Partial<Contact>>;
  zones: Record<ZoneId, string>;
  projects: Record<string, string>;
  repoDescriptions: Record<string, string>;
}

/** Repositório como `github.js` o entrega (e guarda no cache). */
export interface GitHubRepo {
  name: string;
  description: string | null;
  language: string | null;
  stars: number;
  url: string;
  homepage: string | null;
  fork: boolean;
  topics: string[];
  /** Data ISO. */
  pushedAt: string | null;
}

/** Repositório dentro do jogo, já conferido por `normalizeRepos`: o que falta vira texto vazio. */
export interface Repo {
  name: string;
  description: string;
  language: string;
  stars: number;
  url: string;
  homepage: string;
  fork: boolean;
  topics: string[];
  pushedAt: string;
  /** Preenchido por `orderWithFeatured`. */
  featured?: boolean;
}

export type RepoStatus = 'loading' | 'ready' | 'error';
/** Texto do erro e o link de saída para o GitHub. */
export interface StatusDetail {
  readonly message: string;
  url: string;
}

export interface MoreInfo {
  status: RepoStatus;
  message?: string;
  remaining: number;
  total?: number;
  url?: string;
}

export interface StackRepos {
  repos: Repo[];
  /** Quantos usam a stack ao todo, contando os que não couberam. */
  total: number;
}

/* ---------- caixa de mensagem ---------- */

export type PanelKind = 'repo' | 'project' | 'relic' | 'contact' | 'more' | 'about' | 'rest';
export type ButtonVariant = 'primary' | 'secondary';

export interface PanelHeader {
  label: string;
  value: string;
  aria: string;
}

export interface LinkButton {
  label: string;
  /** Já passou por `safeUrl`. */
  url: string;
  variant: ButtonVariant;
  external: boolean;
  page?: undefined;
}

/** Vira a página dentro da mesma caixa. */
export interface PageButton {
  label: string;
  variant: ButtonVariant;
  page: () => PanelContent;
}

export interface TagLink {
  label: string;
  /** Já passou por `safeWebUrl`. */
  url: string;
}
export type PanelTag = string | TagLink;

/** Conteúdo de uma caixa: dados puros, montados em `panelContent.js` e desenhados em `panelView.js`. */
export interface PanelContent {
  kind: PanelKind;
  /** Texto pequeno à esquerda da faixa superior (ex.: linguagem), ou ''. */
  kicker: string;
  /** Par à direita da faixa superior ("Estrelas  3"), se houver. */
  header: PanelHeader | null;
  title: string;
  /** Texto, ou um parágrafo por item. */
  description: string | string[];
  /** Linha discreta sob a descrição, ou ''. */
  meta: string;
  tags: PanelTag[];
  /** Pergunta da faixa inferior ("Visitar projeto?"), ou ''. */
  prompt: string;
  buttons: (LinkButton | PageButton)[];
  /** Captura do projeto, acima da descrição. */
  image?: { sprite: Sprite; alt: string } | null;
  /** Objeto aberto, em pé sobre a laje. */
  emblem?: Sprite | null;
  /** `false`: Enter não aciona o botão principal, porque o foco abre em outro. */
  enterConfirms?: boolean;
}

/** O que um objeto do mundo recebe para montar a sua caixa. */
export interface PanelEnv {
  profile: Profile;
  moreInfo: () => MoreInfo;
  stackRepos: (stackId: string) => StackRepos;
}
export type PanelBuilder<P> = (payload: P, env: PanelEnv) => PanelContent;
