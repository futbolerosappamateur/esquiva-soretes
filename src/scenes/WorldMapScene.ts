import Phaser from 'phaser';
import { audio } from '../audio/AudioManager';
import { GAME_HEIGHT, GAME_WIDTH, SCENES } from '../config/constants';
import { fitToTexture, logicalPoint } from '../graphics/renderScale';
import { UI_COLORS } from '../config/palette';
import { TEXTS2 } from '../config/texts';
import {
  barrioProgressPercent,
  barrioStars,
  completedLevels,
  ensureBarrio,
  isBarrioCompleted,
  isBarrioUnlocked,
  markUnlockSeen,
  pendingUnlocks,
  unlockRequirement,
} from '../core/progress';
import { saveStore } from '../core/save';
import { BARRIOS, CITY_NAME, normalizeName, type BarrioDef } from '../data/campaign';
import { debugFlags } from '../debug/DebugOverlay';
import { ICON_FRAMES, TEX } from '../graphics/keys';
import { isTouchPrimary } from '../input/device';
import { Button } from '../ui/Button';
import { addText } from '../ui/text';
import { showSlowLoading } from '../ui/slowLoading';
import { pickColors, touchingBarrios, type BarrioVisual } from '../world/map/barrioColors';
import { CITY_GEO, cityArtReady, queueCityArt } from '../world/map/cityArt';
import { CityPath, type Stretch } from '../world/map/CityPath';
import type { CityView } from '../world/map/cityView';
import { ClayCity } from '../world/map/ClayCity';
import { parseBarriosGeoJson, projectCity, provisionalMap, rasterizeMap, scaleProjected, type MapRaster, type ProjectedMap } from '../world/map/geo';
import { PixelCity } from '../world/map/PixelCity';
import { uniqueKeyEvents } from '../input/keyEvents';
import { CHARACTERS, isPlayable } from '../data/characters';
import { addIcon } from '../graphics/textures/uiTextures';
import { formatThousands } from '../core/math';
import { applyArt, queueArt } from '../assets/AssetLoader';
import { especialProgress, isEspecialUnlocked } from '../core/especiales';
import { ESPECIALES, especialesOf } from '../data/especiales';
import { openShop } from './ShopScene';

/** Cuántas veces se agranda el mapa. En el más alejado, la ciudad entra entera en la pantalla. */
const ZOOMS = [0.82, 2, 3] as const;
const MIN_ZOOM = ZOOMS[0];
const MAX_ZOOM = ZOOMS[ZOOMS.length - 1];
/** Lo más chicos que se ven los íconos y la cabecita (veces su tamaño), con el mapa lejos. */
const MIN_ICON = 0.6;
/** Puntos por unidad de la grilla que dice qué barrio hay en cada lugar. */
const GRID = 2;
/** El dibujo del nivel especial: su alto y cuánto se corre de la medalla. */
const ESPECIAL_H = 26;
const ESPECIAL_AT = [{ dx: 24, dy: 0 }, { dx: -24, dy: 0 }, { dx: 0, dy: 24 }];
const TOP_BAR = 20;
const PANEL_H = 58;
const VIEW_CY = TOP_BAR + (GAME_HEIGHT - TOP_BAR - PANEL_H) / 2;

interface Point {
  x: number;
  y: number;
}

/** El mapa y su grilla, calculados una sola vez por sesión. */
let cached: { map: ProjectedMap; raster: MapRaster } | null = null;

/**
 * Mapa general de Buenos Aires: progresión por barrios al estilo de los
 * mapas de los arcades clásicos, con los límites reales de los 48 barrios.
 */
export class WorldMapScene extends Phaser.Scene {
  private map!: ProjectedMap;
  private raster!: MapRaster;
  /** El dibujo: de plastilina o, si no llegó, pixelado. */
  private city!: CityView;
  private zoom: number = ZOOMS[1];
  /** El zoom al que está yendo. */
  private zoomGoal: number = ZOOMS[1];
  /** El punto del mapa que está en el medio de la pantalla (unidades del mapa sin acercar). */
  private center: Point = { x: 0, y: 0 };
  /** Índice de cada barrio de la campaña dentro de los datos del mapa. */
  private geoIndex: number[] = [];
  private selected = 0;
  private path!: CityPath;
  private markers: Phaser.GameObjects.Image[] = [];
  /** La cabecita del personaje, parada en el barrio elegido. */
  private token!: Phaser.GameObjects.Container;
  private tokenBarrio = 0;
  /** Dónde está parada, en unidades del mapa. */
  private tokenAt: Point = { x: 0, y: 0 };
  private tokenTween?: Phaser.Tweens.Tween;
  private zoomTween?: Phaser.Tweens.Tween;
  private panelTitle!: Phaser.GameObjects.BitmapText;
  private panelLine!: Phaser.GameObjects.BitmapText;
  private panelNote!: Phaser.GameObjects.BitmapText;
  private panelStars: Phaser.GameObjects.Image[] = [];
  private enterButton!: Button;
  private coinText!: Phaser.GameObjects.BitmapText;
  private tooltip!: Phaser.GameObjects.BitmapText;
  private drag: { id: number; x: number; y: number; cx: number; cy: number; moved: boolean } | null = null;
  /** Pellizco: a qué distancia empezaron los dedos, con qué zoom, y dónde estaba el medio. */
  private pinch: { dist: number; zoom: number; mid: Point } | null = null;
  private animating = false;
  /** Ya está entrando a un barrio: los toques de más no vuelven a empezar el fundido. */
  private leaving = false;
  private pathProgress = new Map<number, number>();
  private focusId: string | null = null;
  /** El barrio recién destrabado, que todavía se muestra con candado: se abre delante del jugador. */
  private opening = -1;
  private provisional = false;

  constructor() {
    super(SCENES.WORLD_MAP);
  }

  init(data: { focus?: string }): void {
    this.focusId = data?.focus ?? null;
    // Los objetos de la visita anterior ya fueron destruidos al cerrar la escena.
    this.tokenTween = undefined;
    this.zoomTween = undefined;
    this.markers = [];
    this.panelStars = [];
    this.drag = null;
    this.pinch = null;
    this.animating = false;
    this.leaving = false;
    this.pathProgress = new Map();
    // (El primero de la campaña viene abierto desde siempre.)
    const pending = pendingUnlocks(saveStore.get());
    this.opening = BARRIOS.findIndex((b, i) => i > 0 && pending.includes(b.id));
  }

  preload(): void {
    if (!this.cache.json.exists(CITY_GEO.key)) this.load.json(CITY_GEO.key, CITY_GEO.url);
    // Si no se puede cargar, se usa el mapa provisional (claramente marcado).
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, () => undefined);
    queueCityArt(this);
    queueArt(this, 'especiales');
    showSlowLoading(this);
  }

  create(): void {
    applyArt(this, 'especiales');
    this.cameras.main.setBackgroundColor('#3a6fc4');
    if (debugFlags.unlockAll) {
      saveStore.update((s) => {
        BARRIOS.filter((b) => b.levels.length > 0).forEach((b) => (ensureBarrio(s, b.id).unlocked = true));
        // También los personajes que se ganan con desafíos (sólo para probar).
        for (const c of CHARACTERS) if (isPlayable(c) && !s.unlocks.characters.includes(c.id)) s.unlocks.characters.push(c.id);
      });
    }
    this.readMap();
    this.zoom = isTouchPrimary() ? ZOOMS[2] : ZOOMS[1];

    const save = saveStore.get();
    const current = BARRIOS.findIndex((b) => b.id === (this.focusId ?? save.currentBarrio));
    this.selected = Math.max(0, current);
    this.tokenBarrio = this.selected;
    this.tokenAt = this.labelPoint(this.selected);

    this.city = this.buildCity();
    this.path = new CityPath(this);
    const head = fitToTexture(this.add.image(0, 0, TEX.playerHead).setOrigin(0.5, 1));
    this.tweens.add({ targets: head, scaleY: head.scaleY * 0.9, duration: 360, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.token = this.add.container(0, 0, [head]).setDepth(6);
    this.tooltip = addText(this, 0, 0, '', { color: UI_COLORS.white, origin: [0.5, 1] }).setDepth(30).setVisible(false);

    this.buildUi();
    this.composeAll();
    this.centerOn(this.selected, false);
    this.select(this.selected, false);

    this.setupInput();
    audio.playMusic('menu');
    this.cameras.main.fadeIn(280, 18, 12, 24);

    // Animación de los barrios recién desbloqueados.
    if (this.opening >= 0) this.time.delayedCall(500, () => this.playUnlock(this.opening));
  }

  // -------------------------------------------------------------------------
  // Datos y dibujo
  // -------------------------------------------------------------------------

  private readMap(): void {
    if (!cached) {
      let map: ProjectedMap;
      try {
        map = projectCity(parseBarriosGeoJson(this.cache.json.get(CITY_GEO.key) as unknown));
      } catch {
        map = provisionalMap(BARRIOS.map((b) => b.name), 30);
      }
      cached = { map, raster: rasterizeMap(scaleProjected(map, GRID)) };
    }
    ({ map: this.map, raster: this.raster } = cached);
    this.provisional = this.map.provisional;
    const keys = this.map.barrios.map((b) => b.key);
    this.geoIndex = BARRIOS.map((b) => {
      const i = keys.indexOf(normalizeName(this.provisional ? b.name : b.geoName));
      return i >= 0 ? i : 0;
    });
  }

  private buildCity(): CityView {
    if (this.provisional || !cityArtReady(this.textures)) return new PixelCity(this, this.map, ZOOMS);
    const centers = this.map.barrios.map((_, i) => this.middleOf(i));
    return new ClayCity(this, this.map, centers, pickColors(this.geoIndex, touchingBarrios(this.raster)));
  }

  private visuals(unlocking?: { index: number; t: number }): BarrioVisual[] {
    const save = saveStore.get();
    const out: BarrioVisual[] = this.map.barrios.map(() => ({ status: 'locked' }));
    let nextShown = false;
    BARRIOS.forEach((b, i) => {
      const gi = this.geoIndex[i];
      if (i === this.opening) {
        out[gi] = { status: 'next' };
        nextShown = true;
      } else if (isBarrioCompleted(save, b.id)) out[gi] = { status: 'completed' };
      else if (isBarrioUnlocked(save, b.id)) out[gi] = { status: 'available' };
      else if (!nextShown) {
        out[gi] = { status: 'next' };
        nextShown = true;
      }
    });
    if (unlocking) out[this.geoIndex[unlocking.index]] = { status: 'next', unlockT: unlocking.t };
    return out;
  }

  private composeAll(): void {
    this.city.paint(this.visuals());
    this.refreshMarkers();
    this.drawPath();
  }

  /** El punto más adentro de un barrio (índice en los datos del mapa), en unidades del mapa. */
  private middleOf(index: number): Point {
    const { x, y } = this.raster.labels[index];
    return { x: (x + 0.5) / GRID, y: (y + 0.5) / GRID };
  }

  /** Lo mismo, para un barrio de la campaña. */
  private labelPoint(i: number): Point {
    return this.middleOf(this.geoIndex[i]);
  }

  private screenOf(p: Point): Point {
    return { x: GAME_WIDTH / 2 + (p.x - this.center.x) * this.zoom, y: VIEW_CY + (p.y - this.center.y) * this.zoom };
  }

  private refreshMarkers(): void {
    this.markers.forEach((m) => m.destroy());
    this.markers = [];
    const save = saveStore.get();
    BARRIOS.forEach((b, i) => {
      let frame: string | null = null;
      if (i === this.opening) frame = ICON_FRAMES.lock;
      else if (isBarrioCompleted(save, b.id)) frame = ICON_FRAMES.badge;
      else if (!isBarrioUnlocked(save, b.id) && (i === 0 || isBarrioUnlocked(save, BARRIOS[i - 1].id))) frame = ICON_FRAMES.lock;
      if (!frame) return;
      const m = addIcon(this, 0, 0, frame).setDepth(5);
      m.setData({ barrio: i, scale: m.scaleX });
      this.markers.push(m);
    });
    // El nivel especial, al lado de la medalla de su barrio (el segundo, del otro lado, y el tercero, abajo).
    if (this.textures.exists(TEX.especiales)) {
      for (const def of ESPECIALES) {
        if (!isEspecialUnlocked(save, def.id)) continue;
        const m = fitToTexture(this.add.image(0, 0, TEX.especiales, def.art)).setDepth(5);
        m.setScale((m.scaleX * ESPECIAL_H) / m.displayHeight);
        m.setData({ barrio: BARRIOS.findIndex((b) => b.id === def.barrioId), scale: m.scaleX, ...ESPECIAL_AT[especialesOf(def.barrioId).indexOf(def)] });
        this.markers.push(m);
      }
    }
    this.layoutWorldObjects();
  }

  // -------------------------------------------------------------------------
  // Vista (zoom y desplazamiento)
  // -------------------------------------------------------------------------

  private clampCenter(): void {
    const halfW = GAME_WIDTH / 2 / this.zoom;
    const halfH = (GAME_HEIGHT - TOP_BAR - PANEL_H) / 2 / this.zoom;
    const { width, height } = this.map;
    // Si el mapa entra entero, queda centrado; si no, no se puede alejar demasiado del borde.
    this.center.x = width <= halfW * 2 ? width / 2 : Phaser.Math.Clamp(this.center.x, halfW, width - halfW);
    this.center.y = height <= halfH * 2 ? height / 2 : Phaser.Math.Clamp(this.center.y, halfH, height - halfH);
  }

  private applyView(): void {
    this.clampCenter();
    const at = { ...this.screenOf({ x: 0, y: 0 }), zoom: this.zoom };
    this.city.place(at);
    this.path.place(at);
    this.layoutWorldObjects();
  }

  private layoutWorldObjects(): void {
    // Con la ciudad entera a la vista, los íconos y la cabecita se achican: si no, tapan los barrios.
    const size = Phaser.Math.Clamp(this.zoom / ZOOMS[1], MIN_ICON, 1);
    for (const m of this.markers) {
      const i = m.getData('barrio') as number;
      const s = this.screenOf(this.labelPoint(i));
      m.setPosition(Math.round(s.x + ((m.getData('dx') as number | undefined) ?? 0) * size), Math.round(s.y + ((m.getData('dy') as number | undefined) ?? 0) * size)).setScale((m.getData('scale') as number) * size);
    }
    this.token.setScale(size);
    this.placeToken();
  }

  private placeToken(): void {
    const { x, y } = this.screenOf(this.tokenAt);
    this.token.setPosition(x, y - 2);
  }

  private centerOn(i: number, smooth: boolean): void {
    const lp = this.labelPoint(i);
    if (!smooth) {
      this.center = { x: lp.x, y: lp.y };
      this.applyView();
      return;
    }
    this.tweens.add({
      targets: this.center,
      x: lp.x,
      y: lp.y,
      duration: 260,
      ease: 'Sine.easeOut',
      onUpdate: () => this.applyView(),
    });
  }

  /** Un paso más cerca (1) o más lejos (-1), dejando quieto el punto de la pantalla que se toca (o el medio). */
  private stepZoom(dir: 1 | -1, anchor: Point = { x: GAME_WIDTH / 2, y: VIEW_CY }): void {
    const from = this.zoomTween?.isPlaying() ? this.zoomGoal : this.zoom;
    const next = dir > 0 ? ZOOMS.find((z) => z > from + 0.05) : [...ZOOMS].reverse().find((z) => z < from - 0.05);
    if (next === undefined) return;
    audio.play('click');
    this.zoomGoal = next;
    this.zoomTween?.stop();
    const state = { zoom: this.zoom };
    this.zoomTween = this.tweens.add({
      targets: state,
      zoom: next,
      duration: 220,
      ease: 'Sine.easeInOut',
      onUpdate: () => this.zoomTo(state.zoom, anchor),
      onComplete: () => this.zoomTo(next, anchor),
    });
  }

  private zoomTo(zoom: number, anchor: Point): void {
    const next = Phaser.Math.Clamp(zoom, MIN_ZOOM, MAX_ZOOM);
    const k = 1 / this.zoom - 1 / next;
    this.center.x += (anchor.x - GAME_WIDTH / 2) * k;
    this.center.y += (anchor.y - VIEW_CY) * k;
    this.zoom = next;
    this.applyView();
  }

  /** El camino, hasta el último barrio destrabado y, apenas marcado, el tramo que sigue. */
  private drawPath(): void {
    const save = saveStore.get();
    const stretches: Stretch[] = [];
    for (let i = 0; i < BARRIOS.length - 1; i++) {
      if (i > 1 && !isBarrioUnlocked(save, BARRIOS[i].id)) break;
      const open = isBarrioUnlocked(save, BARRIOS[i + 1].id) && i + 1 !== this.opening;
      stretches.push({ from: this.labelPoint(i), to: this.labelPoint(i + 1), lit: this.pathProgress.get(i + 1) ?? (open ? 1 : 0) });
    }
    this.path.draw(stretches);
  }

  // -------------------------------------------------------------------------
  // Interfaz
  // -------------------------------------------------------------------------

  private buildUi(): void {
    const depth = 20;
    const bar = this.add.graphics().setDepth(depth);
    // La de arriba, opaca: transparente, los carteles claros del mapa (RÍO DE LA PLATA...) se leían a medias detrás de los botones.
    bar.fillStyle(0x120c18, 1).fillRect(0, 0, GAME_WIDTH, TOP_BAR);
    bar.fillStyle(0x120c18, 0.95).fillRect(0, GAME_HEIGHT - PANEL_H, GAME_WIDTH, PANEL_H);
    bar.fillStyle(0xffd23f, 1).fillRect(0, GAME_HEIGHT - PANEL_H, GAME_WIDTH, 1);

    const back = addIcon(this, 12, 10, ICON_FRAMES.back).setDepth(depth).setInteractive({ useHandCursor: true });
    back.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => this.toMenu());
    addText(this, 24, 6, TEXTS2.map.back, { color: UI_COLORS.cream, depth });
    addText(this, GAME_WIDTH / 2, 6, `${CITY_NAME}`, { color: UI_COLORS.yellow, origin: [0.5, 0], depth });
    addIcon(this, GAME_WIDTH - 92, 10, ICON_FRAMES.coin).setDepth(depth);
    this.coinText = addText(this, GAME_WIDTH - 84, 6, formatThousands(saveStore.get().wallet.coins), { color: UI_COLORS.yellow, depth });
    new Button(this, GAME_WIDTH - 146, 10, isTouchPrimary() ? TEXTS2.shop.openTouch : TEXTS2.shop.open, { width: 84, height: 16, onClick: () => this.toShop(), depth });
    const plus = addIcon(this, GAME_WIDTH - 12, 10, ICON_FRAMES.plus).setDepth(depth).setInteractive({ useHandCursor: true });
    const minus = addIcon(this, GAME_WIDTH - 32, 10, ICON_FRAMES.minus).setDepth(depth).setInteractive({ useHandCursor: true });
    plus.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => this.stepZoom(1));
    minus.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => this.stepZoom(-1));

    const py = GAME_HEIGHT - PANEL_H;
    this.panelTitle = addText(this, 10, py + 6, '', { scale: 2, color: UI_COLORS.yellow, depth });
    this.panelLine = addText(this, 10, py + 25, '', { color: UI_COLORS.cream, depth });
    this.panelNote = addText(this, 10, py + 34, '', { color: UI_COLORS.gray, depth, maxWidth: 300 });
    for (let k = 0; k < 9; k++) this.panelStars.push(addIcon(this, 0, py + 30, ICON_FRAMES.starSmall).setDepth(depth).setVisible(false));
    this.enterButton = new Button(this, GAME_WIDTH - 62, py + 20, TEXTS2.map.enter, { width: 100, height: 20, onClick: () => this.enterSelected(), depth });
    const hint = isTouchPrimary() ? TEXTS2.map.hintTouch : TEXTS2.map.hintKeys;
    addText(this, GAME_WIDTH - 4, GAME_HEIGHT - PANEL_H - 2, this.provisional ? TEXTS2.map.fallback : TEXTS2.map.attribution, {
      color: this.provisional ? UI_COLORS.orange : 0xdfe8ff,
      origin: [1, 1],
      depth,
    });
    addText(this, 6, GAME_HEIGHT - 1, hint, { outline: false, color: 0x8a7f96, origin: [0, 1], depth });
  }

  private select(i: number, sound = true): void {
    this.selected = Phaser.Math.Clamp(i, 0, BARRIOS.length - 1);
    if (sound) audio.play('click');
    const b = BARRIOS[this.selected];
    const save = saveStore.get();
    const unlocked = isBarrioUnlocked(save, b.id);
    this.panelTitle.setText(b.name);
    this.panelStars.forEach((s) => s.setVisible(false));
    let canEnter = false;
    if (b.levels.length === 0) {
      this.panelLine.setText(unlocked ? TEXTS2.map.soon : `${TEXTS2.map.locked} · ${TEXTS2.map.soon}`).setTint(UI_COLORS.orange);
      this.panelNote.setText(unlocked ? TEXTS2.map.soonDetail : unlockRequirement(b.id));
    } else if (!unlocked) {
      this.panelLine.setText(TEXTS2.map.locked).setTint(UI_COLORS.red);
      this.panelNote.setText(unlockRequirement(b.id));
    } else {
      canEnter = true;
      const done = isBarrioCompleted(save, b.id);
      const { stars, max } = barrioStars(save, b);
      const label = `${done ? TEXTS2.map.completed : TEXTS2.map.available} · ${completedLevels(save, b)}/${b.levels.length} · ${barrioProgressPercent(save, b)}%`;
      this.panelLine.setText(label).setTint(done ? UI_COLORS.green : UI_COLORS.cream);
      const x0 = 10 + this.panelLine.width + 8;
      for (let k = 0; k < max; k++) {
        this.panelStars[k].setFrame(k < stars ? ICON_FRAMES.starSmall : ICON_FRAMES.starSmallEmpty).setPosition(x0 + k * 9, GAME_HEIGHT - PANEL_H + 29).setVisible(true);
      }
      const waiting = especialesOf(b.id).find((e) => isEspecialUnlocked(save, e.id) && !especialProgress(save, e.id).won);
      this.panelNote.setText(waiting ? `${TEXTS2.especial.title}: ${waiting.name}` : b.provisional ? TEXTS2.map.provisional : '');
    }
    this.enterButton.setEnabled(canEnter);
    this.enterButton.container.setVisible(canEnter);
    if (unlocked && b.levels.length > 0) this.moveToken(this.selected);
    this.city.select(this.geoIndex[this.selected]);
  }

  private moveToken(i: number): void {
    if (i === this.tokenBarrio) return;
    this.tokenBarrio = i;
    this.tokenTween?.stop();
    this.tokenTween = this.tweens.add({ targets: this.tokenAt, ...this.labelPoint(i), duration: 240, ease: 'Quad.easeOut', onUpdate: () => this.placeToken() });
  }

  private enterSelected(): void {
    if (this.leaving) return;
    const b = BARRIOS[this.selected];
    if (!isBarrioUnlocked(saveStore.get(), b.id) || b.levels.length === 0 || this.animating) {
      audio.play('lifeLost');
      this.cameras.main.shake(120, 0.003);
      return;
    }
    this.leaving = true;
    audio.play('start');
    saveStore.update((s) => (s.currentBarrio = b.id));
    this.cameras.main.fadeOut(220, 18, 12, 24);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start(SCENES.BARRIO, { barrioId: b.id }));
  }

  private toShop(): void {
    if (this.animating) return;
    openShop(this, () => this.coinText.setText(formatThousands(saveStore.get().wallet.coins)));
  }

  private toMenu(): void {
    audio.play('click');
    this.scene.start(SCENES.MENU);
  }

  // -------------------------------------------------------------------------
  // Entrada: mouse, teclado y pantalla táctil
  // -------------------------------------------------------------------------

  private isOverUi(_x: number, y: number): boolean {
    return y < TOP_BAR || y > GAME_HEIGHT - PANEL_H;
  }

  /** Barrio de la campaña bajo un punto de la pantalla (o -1). */
  private barrioAt(sx: number, sy: number): number {
    const { width, height, ids } = this.raster;
    const x = Math.floor((this.center.x + (sx - GAME_WIDTH / 2) / this.zoom) * GRID);
    const y = Math.floor((this.center.y + (sy - VIEW_CY) / this.zoom) * GRID);
    if (x < 0 || y < 0 || x >= width || y >= height) return -1;
    const id = ids[y * width + x];
    if (id === 0) return -1;
    return this.geoIndex.indexOf(id - 1);
  }

  /** Dos dedos en la pantalla: a qué distancia están y dónde queda el medio. */
  private fingers(a: Point, b: Point): { dist: number; zoom: number; mid: Point } {
    return { dist: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), zoom: this.zoom, mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
  }

  private setupInput(): void {
    // Los punteros vienen en píxeles del lienzo (resolución de la pantalla): se pasan a unidades del juego.
    const L = (q: Phaser.Input.Pointer) => ({ ...logicalPoint(q), id: q.id, isDown: q.isDown, wasTouch: q.wasTouch });
    const downPointers = () => this.input.manager.pointers.filter((q) => q.isDown).map(L);
    this.input.on(Phaser.Input.Events.POINTER_DOWN, (raw: Phaser.Input.Pointer) => {
      const p = L(raw);
      if (this.isOverUi(p.x, p.y)) return;
      const active = downPointers();
      if (active.length >= 2) {
        this.pinch = this.fingers(active[0], active[1]);
        this.zoomTween?.stop();
        this.drag = null;
        return;
      }
      this.drag = { id: p.id, x: p.x, y: p.y, cx: this.center.x, cy: this.center.y, moved: false };
    });
    this.input.on(Phaser.Input.Events.POINTER_MOVE, (raw: Phaser.Input.Pointer) => {
      const p = L(raw);
      if (this.pinch) {
        const active = downPointers();
        if (active.length >= 2) {
          // El mapa sigue a los dedos: se acerca cuando se separan y se corre con el medio.
          const now = this.fingers(active[0], active[1]);
          const { dist, zoom, mid } = this.pinch;
          this.center.x -= (now.mid.x - mid.x) / this.zoom;
          this.center.y -= (now.mid.y - mid.y) / this.zoom;
          this.pinch.mid = now.mid;
          this.zoomTo((zoom * now.dist) / dist, now.mid);
        }
        return;
      }
      if (this.drag && p.id === this.drag.id && p.isDown) {
        const dx = p.x - this.drag.x;
        const dy = p.y - this.drag.y;
        if (!this.drag.moved && Math.hypot(dx, dy) > 5) this.drag.moved = true;
        if (this.drag.moved) {
          this.center.x = this.drag.cx - dx / this.zoom;
          this.center.y = this.drag.cy - dy / this.zoom;
          this.applyView();
        }
        return;
      }
      // Mouse sin apretar: nombre del barrio bajo el puntero.
      if (!p.wasTouch) {
        const i = this.isOverUi(p.x, p.y) ? -1 : this.barrioAt(p.x, p.y);
        this.tooltip.setVisible(i >= 0);
        if (i >= 0) this.tooltip.setText(BARRIOS[i].name).setPosition(Math.round(p.x), Math.round(p.y - 6));
      }
    });
    this.input.on(Phaser.Input.Events.POINTER_UP, (raw: Phaser.Input.Pointer) => {
      const p = L(raw);
      if (this.pinch) {
        if (downPointers().length < 2) this.pinch = null;
        return;
      }
      const drag = this.drag;
      this.drag = null;
      if (!drag || drag.moved || p.id !== drag.id || this.isOverUi(p.x, p.y) || this.animating) return;
      const i = this.barrioAt(p.x, p.y);
      if (i < 0) return;
      if (i === this.selected) this.enterSelected();
      else this.select(i);
    });
    this.input.on(Phaser.Input.Events.POINTER_WHEEL, (raw: Phaser.Input.Pointer, _o: unknown, _dx: number, dy: number) => {
      const p = L(raw);
      if (this.isOverUi(p.x, p.y)) return;
      this.stepZoom(dy < 0 ? 1 : -1, p);
    });

    const kb = this.input.keyboard;
    kb?.on('keydown', uniqueKeyEvents((e: KeyboardEvent) => {
      if (this.animating) return;
      switch (e.code) {
        case 'ArrowLeft':
        case 'KeyA':
          this.moveSelection(-1, 0);
          break;
        case 'ArrowRight':
        case 'KeyD':
          this.moveSelection(1, 0);
          break;
        case 'ArrowUp':
        case 'KeyW':
          this.moveSelection(0, -1);
          break;
        case 'ArrowDown':
        case 'KeyS':
          this.moveSelection(0, 1);
          break;
        case 'Enter':
        case 'NumpadEnter':
        case 'Space':
          this.enterSelected();
          break;
        case 'Equal':
        case 'NumpadAdd':
        case 'KeyE':
          this.stepZoom(1);
          break;
        case 'Minus':
        case 'NumpadSubtract':
        case 'KeyQ':
          this.stepZoom(-1);
          break;
        case 'KeyT':
          this.toShop();
          break;
        case 'Escape':
        case 'Backspace':
          this.toMenu();
          break;
        default:
          break;
      }
    }));
  }

  /** Navegación espacial: el barrio más cercano en la dirección pedida. */
  private moveSelection(dx: number, dy: number): void {
    const from = this.labelPoint(this.selected);
    let best = -1;
    let bestScore = Infinity;
    BARRIOS.forEach((_, i) => {
      if (i === this.selected) return;
      const p = this.labelPoint(i);
      const vx = p.x - from.x;
      const vy = p.y - from.y;
      const along = vx * dx + vy * dy;
      if (along <= 0) return;
      const across = Math.abs(vx * dy - vy * dx);
      if (across > along * 1.8) return;
      const score = along + across * 2;
      if (score < bestScore) {
        bestScore = score;
        best = i;
      }
    });
    if (best < 0) return;
    this.select(best);
    const s = this.screenOf(this.labelPoint(best));
    if (s.x < 40 || s.x > GAME_WIDTH - 40 || s.y < TOP_BAR + 20 || s.y > GAME_HEIGHT - PANEL_H - 16) this.centerOn(best, true);
  }

  // -------------------------------------------------------------------------
  // Desbloqueo animado
  // -------------------------------------------------------------------------

  /** Se destraba un barrio: el camino avanza desde el anterior, el mapa lo sigue y, al llegar, salta el candado. */
  private playUnlock(i: number): void {
    this.animating = true;
    this.select(i - 1, false);
    this.centerOn(i - 1, true);
    this.pathProgress.set(i, 0);
    const from = this.labelPoint(i - 1);
    const to = this.labelPoint(i);
    this.tweens.addCounter({
      from: 0,
      to: 1,
      delay: 450,
      duration: Phaser.Math.Clamp(700 + 4 * Math.hypot(to.x - from.x, to.y - from.y), 900, 1700),
      onUpdate: (tween) => {
        const t = tween.getValue() ?? 1;
        const eased = Phaser.Math.Easing.Sine.InOut(t);
        this.pathProgress.set(i, eased);
        this.drawPath();
        this.center = { x: Phaser.Math.Linear(from.x, to.x, eased), y: Phaser.Math.Linear(from.y, to.y, eased) };
        this.applyView();
      },
      onComplete: () => this.openBarrio(i),
    });
  }

  private openBarrio(i: number): void {
    audio.play('unlock');
    this.pathProgress.delete(i);
    this.opening = -1;
    this.select(i, false);
    const lock = this.markers.find((m) => m.getData('barrio') === i);
    if (lock) {
      this.markers.splice(this.markers.indexOf(lock), 1);
      this.tweens.add({ targets: lock, scale: lock.scaleX * 1.8, y: lock.y - 12, angle: 24, alpha: 0, duration: 420, ease: 'Quad.easeOut', onComplete: () => lock.destroy() });
    }
    this.tweens.addCounter({
      from: 0,
      to: 1,
      duration: 720,
      onUpdate: (tween) => this.city.paint(this.visuals({ index: i, t: tween.getValue() ?? 1 })),
      onComplete: () => {
        saveStore.update((s) => markUnlockSeen(s, BARRIOS[i].id));
        this.animating = false;
        this.composeAll();
      },
    });
    const { x, y } = this.screenOf(this.labelPoint(i));
    for (let k = 0; k < 10; k++) {
      const star = addIcon(this, x, y, ICON_FRAMES.starSmall).setDepth(8);
      const a = (k / 10) * Math.PI * 2;
      this.tweens.add({ targets: star, x: x + Math.cos(a) * 34, y: y + Math.sin(a) * 26, angle: 120, alpha: { from: 1, to: 0 }, duration: 800, ease: 'Cubic.easeOut', onComplete: () => star.destroy() });
    }
    const banner = addText(this, GAME_WIDTH / 2, TOP_BAR + 14, `${TEXTS2.map.unlocked}\n${BARRIOS[i].name}`, {
      scale: 1,
      color: UI_COLORS.yellow,
      origin: [0.5, 0],
      align: 'center',
      depth: 25,
    });
    this.tweens.add({ targets: banner, scale: { from: 0.5, to: 1 }, duration: 300, ease: 'Back.easeOut' });
    this.tweens.add({ targets: banner, alpha: 0, delay: 2600, duration: 400, onComplete: () => banner.destroy() });
  }

  /** Para pruebas automatizadas. */
  get selectedBarrio(): BarrioDef {
    return BARRIOS[this.selected];
  }
}
