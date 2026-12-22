import { profile } from '../data/profile.js';
import {
  cameraTarget,
  centerOn,
  clampCamera,
  followCamera,
  startCamera,
} from '../engine/camera.js';
import { InputManager } from '../engine/input.js';
import { detectTouch } from '../engine/viewport.js';
import { nearestInteractable } from '../engine/interactions.js';
import { createLoop } from '../engine/loop.js';
import { KNIGHT_PHYSICS, stepBody } from '../engine/physics.js';
import { DOOR_EXIT_WALK, layoutWorld, zoneAt } from '../engine/world.js';
import {
  aboutContent,
  contactContent,
  createPanels,
  moreContent,
  relicContent,
  repoContent,
} from '../ui/panels.js';
import { createHud } from '../ui/hud.js';
import { createListMode } from '../ui/listMode.js';
import { buildInteractables, normalizeRepos } from './interactables.js';
import { createRenderer } from './renderer.js';
import { REPOS_URL } from './repoStatus.js';
import { orderWithFeatured, remainingCount, selectFeatured } from './featured.js';
import {
  beginTransition,
  fadeOf,
  idleTransition,
  isLocked,
  knightAlphaOf,
  knightAnimOf,
  knightXOf,
  stepTransition,
  triggerDoor,
} from './doorTransition.js';

const INTERACT_TIME = 0.35; // s da animação antes de abrir o painel
const CAMERA_RATE = 6; // 1/s
const WALK_THRESHOLD = 6; // px/s

/**
 * Orquestrador: liga entrada, física, câmera, renderização e interface.
 * API pública: `setRepos(list)`, `setReposStatus(status)`, `start()`.
 */
export class Game {
  /**
   * @param {{canvas:HTMLCanvasElement, hudRoot:HTMLElement, listRoot:HTMLElement, panelRoot:HTMLElement, gameRoot:HTMLElement}} els
   */
  constructor({ canvas, hudRoot, listRoot, panelRoot, gameRoot }) {
    this.canvas = canvas;
    this.gameRoot = gameRoot;
    this.listRoot = listRoot;
    this.repos = []; // todos os repositórios públicos da API
    this.featured = []; // os que viram portões (profile.featuredRepos)
    this.door = idleTransition();
    this.reposStatus = 'loading';
    this.reposDetail = null;
    this.t = 0;
    this.pendingInteract = null;
    this.interactTimer = 0;

    this.motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.reducedMotion = this.motionQuery.matches;
    this.motionQuery.addEventListener('change', (e) => {
      this.reducedMotion = e.matches;
    });
    const params = new URLSearchParams(window.location.search);
    this.touch = detectTouch({
      coarse: window.matchMedia('(pointer: coarse)').matches,
      hoverNone: window.matchMedia('(hover: none)').matches,
      maxTouchPoints: navigator.maxTouchPoints ?? 0,
      forced: params.has('touch'),
    });

    this.layout = layoutWorld(0);
    this.interactables = buildInteractables(this.layout, profile, []);
    this.knight = { x: this.layout.spawnX, vx: 0, facing: 1, anim: 'idle', animTime: 0 };
    this.camX = 0;
    this.near = null;
    this.zoneId = '';

    this.input = new InputManager(window);
    this.renderer = createRenderer(canvas);

    this.panels = createPanels(panelRoot, {
      background: [gameRoot, listRoot],
      restoreFocus: canvas,
      onOpen: () => {
        this.input.enabled = false;
        this.input.reset();
      },
      onClose: () => {
        this.input.enabled = true;
      },
    });

    this.hud = createHud(hudRoot, {
      input: this.input,
      onToggleList: () => this.toggleList(),
    });
    this.hud.setTouch(this.touch);
    this.input.onFirstInput = () => this.hud.dismissHint();

    this.list = createListMode(listRoot, profile, { onClose: () => this.toggleList(false) });

    this.loop = createLoop({
      update: (dt) => this.update(dt),
      render: () => this.render(),
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.list.isOpen()) this.toggleList(false);
    });
    window.addEventListener('resize', () => this.resize());
    if (typeof ResizeObserver !== 'undefined')
      new ResizeObserver(() => this.resize()).observe(canvas);
  }

  /**
   * Define os repositórios da API: só os de `profile.featuredRepos` viram portões; o modo lista mostra todos
   * (destaques primeiro) e a grimório informa quantos ficaram de fora.
   * @param {{name:string, description?:string, language?:string, stars?:number, url:string,
   *  homepage?:string, fork?:boolean, topics?:string[], pushedAt?:string}[]} list
   */
  setRepos(list) {
    this.repos = normalizeRepos(list);
    this.featured = selectFeatured(this.repos, profile.featuredRepos);
    this.reposStatus = 'ready';
    this.reposDetail = null;
    this.relayout();
    this.list.setRepos(orderWithFeatured(this.repos, profile.featuredRepos), 'ready');
  }

  /**
   * 'loading' | 'ready' | 'error' — mensagem exibida enquanto não há repositórios.
   * Em 'error', `detail` = { message, url }: o texto do vazio e o link de saída para o GitHub
   * (um objeto nas catacumbas e no modo lista).
   */
  setReposStatus(status, detail = null) {
    this.reposStatus = status;
    this.reposDetail = detail;
    this.list.setStatus(status, detail);
  }

  /** Aviso pequeno e não bloqueante no HUD; `null` limpa. */
  setNotice(text) {
    this.hud.setNotice(text);
  }

  /** Conteúdo do painel da grimório, conforme o estado dos repositórios. */
  moreInfo() {
    return {
      status: this.reposStatus,
      message: this.reposDetail?.message,
      remaining: remainingCount(this.repos.length, this.featured.length),
      url: this.reposDetail?.url ?? REPOS_URL,
    };
  }

  relayout() {
    this.layout = layoutWorld(this.featured.length);
    this.interactables = buildInteractables(this.layout, profile, this.featured);
    this.knight.x = Math.min(Math.max(this.knight.x, this.layout.minX), this.layout.maxX);
    this.camX = clampCamera(this.camX, this.renderer.viewport.viewW, this.layout.width);
  }

  start() {
    this.resize();
    this.camX = startCamera(this.knight.x, this.renderer.viewport.viewW);
    this.camX = clampCamera(this.camX, this.renderer.viewport.viewW, this.layout.width);
    this.canvas.focus({ preventScroll: true });
    this.loop.start();
  }

  resize() {
    const vp = this.renderer.resize();
    // faixa do mundo na tela (px CSS): o HUD se posiciona por ela, sem cobrir o cavaleiro
    const top = vp.offsetY / vp.dpr;
    this.gameRoot.style.setProperty('--scene-top', `${top}px`);
    this.gameRoot.style.setProperty('--scene-bottom', `${top + (180 * vp.scale) / vp.dpr}px`);
    this.camX = clampCamera(this.camX, vp.viewW, this.layout.width);
    this.render();
  }

  targetCam() {
    return cameraTarget(this.camX, this.knight.x, this.renderer.viewport.viewW);
  }

  toggleList(force) {
    const open = force ?? !this.list.isOpen();
    if (open === this.list.isOpen()) return;
    if (open) {
      this.panels.close(false);
      this.input.reset();
      this.input.enabled = false;
      this.list.open();
      this.gameRoot.inert = true;
      this.loop.setPaused(true);
    } else {
      this.list.close();
      this.gameRoot.inert = false;
      this.input.enabled = true;
      this.loop.setPaused(false);
      this.hud.listButton.focus({ preventScroll: true });
    }
    this.hud.setListOpen(open);
  }

  update(dt) {
    this.t += dt;
    const k = this.knight;
    if (isLocked(this.door)) {
      this.updateDoor(dt);
      return;
    }
    const locked = this.interactTimer > 0;
    const dir = locked ? 0 : this.input.axis();
    const next = stepBody(k, dir, dt, KNIGHT_PHYSICS, this.layout.minX, this.layout.maxX);
    k.x = next.x;
    k.vx = next.vx;
    if (dir !== 0) k.facing = dir;
    else if (Math.abs(k.vx) > 1) k.facing = Math.sign(k.vx);

    // andou até uma porta entre zonas: começa a travessia
    const door = this.panels.isOpen() || locked ? -1 : triggerDoor(this.layout, k.x, dir);
    if (door >= 0) {
      this.door = beginTransition(this.door, door, dir, k.x);
      k.vx = 0;
      k.facing = dir;
      this.near = null;
      this.input.consumeInteract();
      return;
    }

    // zona atual -> banner
    const zone = zoneAt(this.layout, k.x);
    if (zone.id !== this.zoneId) {
      this.zoneId = zone.id;
      this.hud.showZone(profile.zones[zone.id]);
    }

    this.near = this.panels.isOpen() ? null : nearestInteractable(k.x, this.interactables);

    // interação
    if (this.input.consumeInteract() && this.near && !locked && !this.panels.isOpen()) {
      this.pendingInteract = this.near;
      this.interactTimer = INTERACT_TIME;
      k.vx = 0;
      this.setAnim('interact');
    }
    if (this.interactTimer > 0) {
      this.interactTimer -= dt;
      if (this.interactTimer <= 0) {
        this.interactTimer = 0;
        this.openFor(this.pendingInteract);
        this.pendingInteract = null;
      }
    } else {
      this.setAnim(Math.abs(k.vx) > WALK_THRESHOLD ? 'walk' : 'idle');
    }
    k.animTime += dt;

    const rate = this.reducedMotion ? Infinity : CAMERA_RATE;
    this.camX = followCamera(
      this.camX,
      this.targetCam(),
      dt,
      rate,
      this.renderer.viewport.viewW,
      this.layout.width,
    );
  }

  /** Travessia de porta: entrada trava a entrada do jogador até o cavaleiro sair do outro lado. */
  updateDoor(dt) {
    const k = this.knight;
    const before = this.door;
    const { state, events } = stepTransition(before, dt, this.reducedMotion);
    this.door = state;
    this.near = null;
    this.input.consumeInteract();
    k.vx = 0;
    k.facing = before.dir;
    for (const ev of events) {
      const exit = this.layout.doors[ev.door];
      if (ev.type === 'cut') {
        k.x = exit.x;
        this.camX = clampCamera(
          centerOn(k.x, this.renderer.viewport.viewW),
          this.renderer.viewport.viewW,
          this.layout.width,
        );
      } else {
        k.x = exit.x + ev.dir * DOOR_EXIT_WALK;
        this.setAnim('idle');
      }
    }
    if (isLocked(state)) {
      k.x = knightXOf(state, this.layout);
      this.setAnim(knightAnimOf(state));
    }
    k.x = Math.min(Math.max(k.x, this.layout.minX), this.layout.maxX);
    k.animTime += dt;
    const rate = this.reducedMotion ? Infinity : CAMERA_RATE;
    this.camX = followCamera(
      this.camX,
      this.targetCam(),
      dt,
      rate,
      this.renderer.viewport.viewW,
      this.layout.width,
    );
  }

  setAnim(name) {
    if (this.knight.anim !== name) {
      this.knight.anim = name;
      this.knight.animTime = 0;
    }
  }

  openFor(it) {
    if (!it) return;
    const p = it.payload;
    if (p.type === 'about') this.panels.open(aboutContent(profile));
    else if (p.type === 'relic') this.panels.open(relicContent(p.stack));
    else if (p.type === 'repo') this.panels.open(repoContent(p.repo));
    else if (p.type === 'more') this.panels.open(moreContent(this.moreInfo()));
    else if (p.type === 'contact') this.panels.open(contactContent(p.contact));
  }

  render() {
    this.renderer.draw({
      camX: this.camX,
      t: this.t,
      layout: this.layout,
      interactables: this.interactables,
      near: this.near,
      knight: this.knight,
      reposStatus: this.reposStatus,
      reposMessage: this.reposDetail?.message,
      repoCount: this.repos.length,
      featuredCount: this.featured.length,
      doors: this.layout.doors,
      knightAlpha: knightAlphaOf(this.door),
      fade: fadeOf(this.door),
      touch: this.touch,
      panelOpen: this.panels.isOpen(),
      reducedMotion: this.reducedMotion,
      profile,
    });
  }
}
