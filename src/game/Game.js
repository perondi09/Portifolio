import { relics } from '../art/sprites/index.js';
import { localizeRepo, profileFor } from '../data/localize.js';
import { cameraTarget, clampCamera, followCamera, startCamera } from '../engine/camera.js';
import { detectTouchDevice } from '../engine/environment.js';
import { InputManager } from '../engine/input.js';
import { nearestInteractable } from '../engine/interactions.js';
import { createLoop } from '../engine/loop.js';
import { createMotion } from '../engine/motion.js';
import { createSound, soundMix } from '../engine/sound.js';
import { createStore } from '../engine/storage.js';
import { WORLD_H } from '../engine/viewport.js';
import { layoutWorld, zoneAt } from '../engine/world.js';
import {
  LANG_KEY,
  detectLang,
  forgetLangParam,
  getLang,
  locale,
  otherLang,
  setLang,
  t,
} from '../i18n/index.js';
import { createPanels } from '../ui/panel/panels.js';
import { createHud } from '../ui/hud/hud.js';
import { createListMode } from '../ui/list/listMode.js';
import { spriteIcon } from '../ui/shared/spriteIcon.js';
import { FootDust } from './knight/FootDust.js';
import { InteractionTimer } from './world/InteractionTimer.js';
import { Knight } from './knight/Knight.js';
import { RepoCatalog } from './projects/RepoCatalog.js';
import { Rest } from './knight/Rest.js';
import { WorldReactions } from './world/WorldReactions.js';
import { findByHash, standBeside } from './world/deepLink.js';
import { contactClass } from './entities/index.js';
import { buildInteractables } from './world/interactables.js';
import { campfireX } from './rendering/lighting.js';
import { createRenderer } from './rendering/renderer.js';
import { worldDt } from './rendering/sceneTime.js';
import { reposForStack } from './projects/stackRepos.js';
import { padLimit } from './knight/walkLimit.js';

/** @import { Axis, Lang, Profile, RelicId, RepoStatus, StatusDetail, ZoneId } from '../types.js' */
/** @import { Interactable } from './entities/Interactable.js' */

const CAMERA_RATE = 6; // 1/s

/**
 * Orquestrador: liga entrada, física, câmera, renderização e interface. O estado de cada parte vive
 * em seu próprio módulo (`Knight`, `RepoCatalog`, `InteractionTimer`, objetos de `entities/`).
 * API pública: `setRepos(list)`, `setReposStatus(status)`, `setNotice(getText)`, `setLanguage(lang)`,
 * `start()`. O conteúdo no idioma atual está em `profile`, `localizedFeatured()` e `localizedRepos()`.
 */
export class Game {
  /**
   * @param {{canvas:HTMLCanvasElement, hudRoot:HTMLElement, listRoot:HTMLElement, panelRoot:HTMLElement, gameRoot:HTMLElement}} els
   */
  constructor({ canvas, hudRoot, listRoot, panelRoot, gameRoot }) {
    this.canvas = canvas;
    this.gameRoot = gameRoot;
    this.listRoot = listRoot;
    this.catalog = new RepoCatalog();
    this.interaction = new InteractionTimer();
    this.rest = new Rest();
    this.t = 0;

    this.store = createStore(window);
    setLang(detectLang(window, this.store));
    this.profile = profileFor(getLang());
    /** @type {(() => string) | null} */
    this.notice = null;
    this.labelPage();
    this.motion = createMotion(window, this.store);
    this.sound = createSound(this.store);
    this.touch = detectTouchDevice(window);

    this.layout = layoutWorld(0);
    /** @type {Interactable[]} */
    this.interactables = buildInteractables(this.layout, this.profile, []);
    this.knight = new Knight(this.layout.spawnX);
    this.dust = new FootDust();
    this.reactions = new WorldReactions(this.layout);
    this.camX = 0;
    this.padLimit = 0;
    /** @type {Interactable | null} */
    this.near = null;
    /** @type {ZoneId | ''} */
    this.zoneId = '';
    this.pendingLink = window.location.hash; // link direto ainda por resolver; '' = nenhum

    this.input = new InputManager(window);
    this.renderer = createRenderer(canvas);

    this.panels = this.createPanels(panelRoot);
    this.hud = this.createHud(hudRoot);
    this.list = this.createList(listRoot);
    // o CSS obedece ao mesmo estado (velas, transições)
    this.motion.subscribe((mode) => {
      document.documentElement.dataset.motion = mode;
      this.hud.setStill(mode === 'still');
    });
    this.input.onFirstInput = () => this.hud.dismissHint();

    this.loop = createLoop({
      update: (dt) => this.update(dt),
      render: () => this.render(),
    });
    this.listenToPage();
  }

  /**
   * Caixa de mensagem: aberta, o jogo não recebe teclas.
   * @param {HTMLElement} root
   */
  createPanels(root) {
    return createPanels(root, {
      background: [this.gameRoot, this.listRoot],
      restoreFocus: this.canvas,
      animate: () => !this.reducedMotion,
      onOpen: () => {
        this.input.enabled = false;
        this.input.reset();
      },
      onClose: () => {
        this.input.enabled = true;
      },
    });
  }

  /** @param {HTMLElement} root */
  createHud(root) {
    const hud = createHud(root, {
      input: this.input,
      onToggleList: () => this.toggleList(),
      onToggleMotion: () => this.motion.toggle(),
      onToggleLang: () => this.setLanguage(otherLang()),
      onToggleSound: this.sound.available
        ? () => {
            this.sound.toggle();
            hud.setSound(this.sound.on);
          }
        : null,
    });
    hud.setSound(this.sound.on);
    hud.setTouch(this.touch);
    return hud;
  }

  /** @param {HTMLElement} root */
  createList(root) {
    return createListMode(root, this.profile, {
      onClose: () => this.toggleList(false),
      onToggleLang: () => this.setLanguage(otherLang()),
      iconFor: (type, key) => {
        const sprite =
          type === 'stack' ? relics[/** @type {RelicId} */ (key)] : contactClass(key).sprite;
        return sprite ? spriteIcon(sprite, 'list-icon') : null;
      },
    });
  }

  /** Eventos da página: Esc no modo lista, liberação do som, aba oculta, endereço e tamanho. */
  listenToPage() {
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.list.isOpen()) this.toggleList(false);
    });
    for (const gesture of ['pointerup', 'keydown'])
      window.addEventListener(gesture, () => this.sound.unlock());
    document.addEventListener('visibilitychange', () => this.sound.mute('hidden', document.hidden));
    window.addEventListener('hashchange', () => this.onHashChange());
    window.addEventListener('resize', () => this.resize());
    if (typeof ResizeObserver !== 'undefined')
      new ResizeObserver(() => this.resize()).observe(this.canvas);
  }

  get reducedMotion() {
    return this.motion.reduced;
  }

  /**
   * Define os repositórios da API: só os de `profile.featuredRepos` viram túmulos; o modo lista mostra todos
   * (destaques primeiro) e o grimório informa quantos ficaram de fora.
   * @param {unknown} list resposta de `loadRepos`; `normalizeRepos` confere cada item
   */
  setRepos(list) {
    this.catalog.setRepos(list);
    this.relayout();
    if (!this.panels.isOpen() && !this.list.isOpen()) this.followLink();
    this.pendingLink = '';
    this.list.setRepos(this.localizedRepos(), 'ready');
  }

  /**
   * 'loading' | 'ready' | 'error' — mensagem exibida enquanto não há repositórios.
   * Em 'error', `detail` = { message, url }: o texto do vazio e o link de saída para o GitHub
   * (um objeto nas catacumbas e no modo lista).
   * @param {RepoStatus} status
   * @param {StatusDetail | null} [detail]
   */
  setReposStatus(status, detail = null) {
    this.catalog.setStatus(status, detail);
    this.list.setStatus(status, detail);
  }

  /**
   * Aviso pequeno e não bloqueante no HUD: função que devolve o texto no idioma atual; `null` limpa.
   * @param {(() => string) | null} getText
   */
  setNotice(getText) {
    this.notice = getText;
    this.hud.setNotice(getText?.() ?? null);
  }

  /** Repositórios em destaque com a descrição no idioma atual. */
  localizedFeatured() {
    return this.catalog.featured.map((repo) => localizeRepo(repo, getLang()));
  }

  /** Todos os repositórios, destaques primeiro, com a descrição no idioma atual. */
  localizedRepos() {
    return this.catalog.ordered().map((repo) => localizeRepo(repo, getLang()));
  }

  /**
   * Troca o idioma sem recarregar, salva a escolha e reescreve tudo o que tem texto.
   * @param {Lang} lang
   */
  setLanguage(lang) {
    if (lang === getLang()) return;
    setLang(lang);
    this.store.write(LANG_KEY, getLang());
    forgetLangParam(window);
    this.profile = profileFor(getLang());
    this.labelPage();
    this.rebuildInteractables();
    this.hud.relabel();
    if (this.zoneId) this.hud.renameZone(this.profile.zones[this.zoneId]);
    this.setNotice(this.notice);
    this.list.relabel(this.profile, this.localizedRepos());
  }

  /** Título, idioma e nomes acessíveis da página. */
  labelPage() {
    document.documentElement.lang = locale();
    document.title = this.profile.siteTitle;
    this.canvas.setAttribute('aria-label', t('page.canvas'));
    this.listRoot.setAttribute('aria-label', t('page.list'));
  }

  /** Refaz os objetos do mundo; quem guardava um objeto antigo passa a apontar para o novo. */
  rebuildInteractables() {
    this.interactables = buildInteractables(this.layout, this.profile, this.localizedFeatured());
    /** @type {(old: Interactable | null) => Interactable | null} */
    const renewed = (old) => old && (this.interactables.find((it) => it.id === old.id) ?? old);
    this.near = renewed(this.near);
    this.rest.target = renewed(this.rest.target);
    this.interaction.target = renewed(this.interaction.target);
  }

  relayout() {
    this.layout = layoutWorld(this.catalog.featured.length);
    this.reactions = new WorldReactions(this.layout);
    this.rebuildInteractables();
    this.knight.clampX(this.minX, this.layout.maxX);
    this.camX = clampCamera(this.camX, this.renderer.viewport.viewW, this.layout.width);
  }

  /**
   * Põe o cavaleiro diante do objeto de `pendingLink`, com a câmera já no lugar e sem abrir a caixa.
   * O link continua pendente até os repositórios chegarem: os túmulos nascem e o grimório muda de lugar.
   */
  followLink() {
    const item = findByHash(this.pendingLink, this.interactables);
    if (!item) return;
    const { x, facing } = standBeside(item, this.layout);
    this.knight.stop();
    this.knight.x = x;
    this.knight.facing = facing;
    this.snapCamera();
  }

  /** Endereço trocado com o jogo aberto: vai até o objeto; o desconhecido não faz nada. */
  onHashChange() {
    this.pendingLink = window.location.hash;
    if (findByHash(this.pendingLink, this.interactables)) {
      this.panels.close();
      this.toggleList(false);
      this.interaction = new InteractionTimer();
      this.rest = new Rest();
      this.followLink();
      this.canvas.focus({ preventScroll: true });
    }
    if (this.catalog.status === 'ready') this.pendingLink = '';
  }

  /** Até onde se anda à esquerda: o começo do mundo ou, com o celular deitado, a borda das setas. */
  get minX() {
    return Math.max(this.layout.minX, this.padLimit ?? 0);
  }

  /** Câmera direto no cavaleiro, sem deslizar. */
  snapCamera() {
    const { viewW } = this.renderer.viewport;
    this.camX = clampCamera(startCamera(this.knight.x, viewW), viewW, this.layout.width);
  }

  start() {
    this.resize();
    this.snapCamera();
    this.followLink();
    this.canvas.focus({ preventScroll: true });
    this.loop.start();
  }

  resize() {
    const vp = this.renderer.resize();
    // faixa do mundo na tela (px CSS): o HUD se posiciona por ela, sem cobrir o cavaleiro
    const top = vp.offsetY / vp.dpr;
    this.gameRoot.style.setProperty('--scene-top', `${top}px`);
    this.gameRoot.style.setProperty('--scene-bottom', `${top + (WORLD_H * vp.scale) / vp.dpr}px`);
    this.padLimit = padLimit(this.hud.touchPad(), vp);
    this.knight.clampX(this.minX, this.layout.maxX);
    this.camX = clampCamera(this.camX, vp.viewW, this.layout.width);
    this.render();
  }

  /** @param {boolean} [force] */
  toggleList(force) {
    const open = force ?? !this.list.isOpen();
    if (open === this.list.isOpen()) return;
    if (open) {
      this.pendingLink = '';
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
    this.sound.mute('list', open);
    this.hud.setListOpen(open);
  }

  /** @param {number} dt */
  update(dt) {
    this.t += worldDt(this.motion.mode, dt);
    const k = this.knight;
    const axis = this.input.axis();
    this.rest.wake(axis);

    k.move(this.walkDirection(axis), dt, this.minX, this.layout.maxX, !this.rest.active);
    this.updateZone();
    this.near = this.panels.isOpen() ? null : nearestInteractable(k.x, this.interactables);
    this.updateInteraction(dt);
    // quem já começou a jogar não é puxado de volta quando os repositórios chegam
    if (axis !== 0 || this.interaction.active || this.rest.active) this.pendingLink = '';
    const step = k.tick(dt);
    if (step) this.sound.step(this.zoneId === 'torre');
    this.reactions.tick(worldDt(this.motion.mode, dt), {
      x: k.x,
      vx: k.vx,
      step,
      calm: this.reducedMotion,
    });
    this.updateSound(dt);
    this.dust.tick(dt, {
      x: k.x,
      facing: k.facing,
      stepTime: this.reducedMotion ? 0 : k.stepTime,
    });
    this.updateCamera(dt);
  }

  /**
   * Direção em que o cavaleiro anda: a do descanso manda; no meio de uma interação, ele fica parado.
   * @param {Axis} axis
   */
  walkDirection(axis) {
    if (this.rest.active) return this.rest.axis();
    return this.interaction.active ? 0 : axis;
  }

  /** Mostra o banner quando o cavaleiro muda de zona. */
  updateZone() {
    const zone = zoneAt(this.layout, this.knight.x);
    if (zone.id === this.zoneId) return;
    this.zoneId = zone.id;
    this.hud.showZone(this.profile.zones[zone.id]);
  }

  /**
   * Leva adiante o descanso ou a interação em curso ou, sem nenhum, começa o que foi pedido.
   * @param {number} dt
   */
  updateInteraction(dt) {
    const asked = this.input.consumeInteract() && this.near !== null && !this.panels.isOpen();
    if (this.rest.active) {
      this.updateRest(dt, asked);
      return;
    }
    if (asked && !this.interaction.active)
      this.startInteraction(/** @type {Interactable} */ (this.near));
    if (this.rest.active) return;
    if (this.interaction.active) {
      const done = this.interaction.tick(dt);
      if (done) this.openPanel(done);
    } else {
      this.knight.setLocomotionAnim();
    }
  }

  /**
   * A caixa abre quando ele senta e, já sentado, a cada novo pedido.
   * @param {number} dt
   * @param {boolean} asked
   */
  updateRest(dt, asked) {
    const again = asked && this.rest.settled;
    if (this.rest.tick(dt, this.knight) || again)
      this.openPanel(/** @type {Interactable} */ (this.rest.target));
    if (!this.rest.seated) this.knight.setLocomotionAnim();
  }

  /** @param {Interactable} target */
  startInteraction(target) {
    if (target.restsKnight) {
      this.rest.start(target, this.knight);
      return;
    }
    this.interaction.start(target);
    this.knight.stop();
    this.knight.setAnim('interact');
  }

  /** @param {number} dt */
  updateSound(dt) {
    const [, , torre] = this.layout.zones;
    const place = {
      zoneId: this.zoneId,
      x: this.knight.x,
      fireX: campfireX(this.layout),
      torreX: torre.x,
    };
    this.sound.update(dt, soundMix(place));
  }

  /** @param {number} dt */
  updateCamera(dt) {
    const viewW = this.renderer.viewport.viewW;
    const target = cameraTarget(this.camX, this.knight.x, viewW);
    const rate = this.reducedMotion ? Infinity : CAMERA_RATE;
    this.camX = followCamera(this.camX, target, dt, rate, viewW, this.layout.width);
  }

  /** @param {Interactable} interactable */
  openPanel(interactable) {
    const content = interactable.panelContent({
      profile: this.profile,
      moreInfo: () => this.catalog.moreInfo(),
      stackRepos: (id) => reposForStack(id, this.localizedRepos()),
    });
    if (!content) return;
    this.panels.open({ ...content, emblem: interactable.emblem });
    this.sound.stone();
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
      reactions: this.reactions,
      reposStatus: status,
      reposMessage: detail?.message,
      repoCount: repos.length,
      featuredCount: featured.length,
      doors: this.layout.doors,
      touch: this.touch,
      panelOpen: this.panels.isOpen(),
      motion: this.motion.mode,
      profile: this.profile,
    });
  }
}
