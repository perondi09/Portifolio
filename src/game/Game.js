import { profile } from '../data/profile.js';
import { cameraTarget, clampCamera, followCamera, startCamera } from '../engine/camera.js';
import { detectTouchDevice, watchReducedMotion } from '../engine/environment.js';
import { InputManager } from '../engine/input.js';
import { nearestInteractable } from '../engine/interactions.js';
import { createLoop } from '../engine/loop.js';
import { WORLD_H } from '../engine/viewport.js';
import { layoutWorld, zoneAt } from '../engine/world.js';
import { createPanels } from '../ui/panels.js';
import { createHud } from '../ui/hud.js';
import { createListMode } from '../ui/listMode.js';
import { FootDust } from './FootDust.js';
import { InteractionTimer } from './InteractionTimer.js';
import { Knight } from './Knight.js';
import { RepoCatalog } from './RepoCatalog.js';
import { buildInteractables } from './interactables.js';
import { createRenderer } from './renderer.js';

const CAMERA_RATE = 6; // 1/s

/**
 * Orquestrador: liga entrada, física, câmera, renderização e interface. O estado de cada parte vive
 * em seu próprio módulo (`Knight`, `RepoCatalog`, `InteractionTimer`, objetos de `entities/`).
 * API pública: `setRepos(list)`, `setReposStatus(status)`, `setNotice(text)`, `start()`.
 */
export class Game {
  /**
   * @param {{canvas:HTMLCanvasElement, hudRoot:HTMLElement, listRoot:HTMLElement, panelRoot:HTMLElement, gameRoot:HTMLElement}} els
   */
  constructor({ canvas, hudRoot, listRoot, panelRoot, gameRoot }) {
    this.canvas = canvas;
    this.gameRoot = gameRoot;
    this.catalog = new RepoCatalog(profile);
    this.interaction = new InteractionTimer();
    this.t = 0;

    this.motion = watchReducedMotion(window);
    this.touch = detectTouchDevice(window);

    this.layout = layoutWorld(0);
    this.interactables = buildInteractables(this.layout, profile, []);
    this.knight = new Knight(this.layout.spawnX);
    this.dust = new FootDust();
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

  get reducedMotion() {
    return this.motion.reduced;
  }

  /**
   * Define os repositórios da API: só os de `profile.featuredRepos` viram túmulos; o modo lista mostra todos
   * (destaques primeiro) e a grimório informa quantos ficaram de fora.
   * @param {{name:string, description?:string, language?:string, stars?:number, url:string,
   *  homepage?:string, fork?:boolean, topics?:string[], pushedAt?:string}[]} list
   */
  setRepos(list) {
    this.catalog.setRepos(list);
    this.relayout();
    this.list.setRepos(this.catalog.ordered(), 'ready');
  }

  /**
   * 'loading' | 'ready' | 'error' — mensagem exibida enquanto não há repositórios.
   * Em 'error', `detail` = { message, url }: o texto do vazio e o link de saída para o GitHub
   * (um objeto nas catacumbas e no modo lista).
   */
  setReposStatus(status, detail = null) {
    this.catalog.setStatus(status, detail);
    this.list.setStatus(status, detail);
  }

  /** Aviso pequeno e não bloqueante no HUD; `null` limpa. */
  setNotice(text) {
    this.hud.setNotice(text);
  }

  relayout() {
    this.layout = layoutWorld(this.catalog.featured.length);
    this.interactables = buildInteractables(this.layout, profile, this.catalog.featured);
    this.knight.clampX(this.layout.minX, this.layout.maxX);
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
    this.gameRoot.style.setProperty('--scene-bottom', `${top + (WORLD_H * vp.scale) / vp.dpr}px`);
    this.camX = clampCamera(this.camX, vp.viewW, this.layout.width);
    this.render();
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
    const locked = this.interaction.active;

    k.move(locked ? 0 : this.input.axis(), dt, this.layout.minX, this.layout.maxX);
    this.updateZone();
    this.near = this.panels.isOpen() ? null : nearestInteractable(k.x, this.interactables);
    this.updateInteraction(dt, locked);
    k.tick(dt);
    this.dust.tick(dt, {
      x: k.x,
      facing: k.facing,
      walking: k.anim === 'walk' && !this.reducedMotion,
    });
    this.updateCamera(dt);
  }

  /** Mostra o banner quando o cavaleiro muda de zona. */
  updateZone() {
    const zone = zoneAt(this.layout, this.knight.x);
    if (zone.id === this.zoneId) return;
    this.zoneId = zone.id;
    this.hud.showZone(profile.zones[zone.id]);
  }

  /** Inicia a interação pedida e, ao fim da animação, abre o painel do objeto. */
  updateInteraction(dt, locked) {
    const k = this.knight;
    if (this.input.consumeInteract() && this.near && !locked && !this.panels.isOpen()) {
      this.interaction.start(this.near);
      k.stop();
      k.setAnim('interact');
    }
    if (this.interaction.active) {
      const done = this.interaction.tick(dt);
      if (done) this.openPanel(done);
    } else {
      k.setLocomotionAnim();
    }
  }

  updateCamera(dt) {
    const viewW = this.renderer.viewport.viewW;
    const target = cameraTarget(this.camX, this.knight.x, viewW);
    const rate = this.reducedMotion ? Infinity : CAMERA_RATE;
    this.camX = followCamera(this.camX, target, dt, rate, viewW, this.layout.width);
  }

  openPanel(interactable) {
    const content = interactable.panelContent({
      profile,
      moreInfo: () => this.catalog.moreInfo(),
    });
    if (content) this.panels.open({ ...content, emblem: interactable.emblem });
  }

  render() {
    const { repos, featured, status, detail } = this.catalog;
    this.renderer.draw({
      camX: this.camX,
      t: this.t,
      layout: this.layout,
      interactables: this.interactables,
      near: this.near,
      knight: this.knight,
      zoneId: this.zoneId,
      dust: this.dust.points(),
      reposStatus: status,
      reposMessage: detail?.message,
      repoCount: repos.length,
      featuredCount: featured.length,
      doors: this.layout.doors,
      touch: this.touch,
      panelOpen: this.panels.isOpen(),
      reducedMotion: this.reducedMotion,
      profile,
    });
  }
}
