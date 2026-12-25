import Phaser from 'phaser';
import { DEPTH, GAME_HEIGHT, GAME_WIDTH, LAYOUT, SCENES } from '../config/constants';
import { TRAFFIC_TUNING } from '../data/traffic';
import { UI_COLORS } from '../config/palette';
import { clamp } from '../core/math';
import { BACKDROPS, DEFAULT_BACKDROP, getBackdrop, type BackdropDef, type ParallaxFactors } from '../data/backdrops';
import { DEFAULT_CHARACTER_ID, getCharacter } from '../data/characters';
import { debugFlags } from '../debug/DebugOverlay';
import { Player } from '../entities/Player';
import { applyPlayerCharacter, queueCharacter } from '../graphics/characterTextures';
import { POOP_FRAMES, TEX } from '../graphics/keys';
import { onRenderScaleChange, renderScale } from '../graphics/renderScale';
import { InputController } from '../input/InputController';
import { uniqueKeyEvents } from '../input/keyEvents';
import { CameraController } from '../systems/CameraController';
import { footprintsOverlap, type Footprint } from '../systems/Collision';
import { addText } from '../ui/text';
import { addClayGround, addCornerStreet } from '../world/ground/groundView';
import { CROSS_STREET_WIDTH } from '../world/LevelGenerator';
import { HOUSES } from '../data/houses';
import { addHouse, queueHouses } from '../world/houses/houseArt';
import { backdropLoaded, prepareBackdrop, queueBackdrop } from '../world/backdrop/backdropAssets';
import {
  artPixelsPerUnit,
  impliedPibeMeters,
  PIBE_UNITS,
  playerInFront,
  presetScale,
  SCALE_PRESETS,
  UNITS_PER_METER,
  worldYOf,
  type BackdropSegment,
  type ScalePreset,
} from '../world/backdrop/backdropMath';
import { BACKDROP_LAYERS, BackdropView, type BackdropLayerId } from '../world/backdrop/BackdropView';

/** Vista normal (la del juego) y dos más alejadas, para ver varios tramos y los empalmes juntos. */
const ZOOMS = [1, 0.5, 0.3] as const;
/** Tramos de la primera cuadra y de la siguiente (después de la esquina). */
const TRAMOS_A = 4;
const TRAMOS_B = 2;
const START = { x: 70, y: 182 };
/** Las esquinas de plastilina que cierran la primera cuadra y abren la segunda. */
const CORNERS = { end: 'esquina-bazar', start: 'esquina-despensa' } as const;

const PARALLAX_PRESETS: { name: string; factors: ParallaxFactors | null }[] = [
  { name: 'DEL PAQUETE', factors: null },
  { name: 'SUAVE', factors: { sky: 0.03, city: 0.12, rearTrees: 0.3 } },
  { name: 'MARCADO', factors: { sky: 0.1, city: 0.3, rearTrees: 0.6 } },
  { name: 'SIN PARALLAX', factors: { sky: 1, city: 1, rearTrees: 1 } },
];

type CameraMode = 'juego' | 'suave' | 'libre';
const CAMERA_MODES: readonly CameraMode[] = ['juego', 'suave', 'libre'];
const CAMERA_LABELS: Record<CameraMode, string> = {
  juego: 'JUEGO (SÓLO AVANZA, DE A 1 U)',
  suave: 'SUAVE (SÓLO AVANZA, SIN REDONDEAR)',
  libre: 'LIBRE (SIGUE PARA LOS DOS LADOS)',
};
const CAMERA_SHORT: Record<CameraMode, string> = { juego: 'JUEGO', suave: 'SUAVE', libre: 'LIBRE' };

const LAYER_LABELS: Record<BackdropLayerId, string> = {
  sky: 'CIELO',
  city: 'CIUDAD',
  rearTrees: 'COPAS DE ATRÁS',
  facades: 'FACHADAS',
  ground: 'SUELO',
  trees: 'ÁRBOLES',
};

const PRESET_LABELS: Record<ScalePreset, string> = { realista: 'REALISTA', intermedia: 'INTERMEDIA', encuadre: 'ENCUADRE' };

/**
 * Líneas del suelo del juego (constants.ts) que se marcan con las guías. Las
 * etiquetas de las líneas muy juntas van corridas a la derecha (`slot`) para no pisarse.
 */
const GUIDE_LINES: { y: number; label: string; color: number; slot: number }[] = [
  { y: LAYOUT.facadeBaseY, label: 'BASE DE LAS CASAS', color: 0xff6a5a, slot: 0 },
  { y: LAYOUT.walkMinY, label: 'PIES: FONDO', color: 0x6ad8ff, slot: 1 },
  { y: LAYOUT.walkMaxY, label: 'PIES: CORDÓN', color: 0x6ad8ff, slot: 0 },
  { y: LAYOUT.curbTop, label: 'CORDÓN', color: 0xffd23f, slot: 1 },
  { y: LAYOUT.streetTop, label: 'CALLE', color: 0x7be07b, slot: 2 },
  { y: TRAFFIC_TUNING.lanes[0].baseY, label: 'RUEDAS (CARRIL DEL CORDÓN)', color: 0x7be07b, slot: 3 },
  { y: TRAFFIC_TUNING.lanes[1].baseY, label: 'RUEDAS (CARRIL DE ADELANTE)', color: 0x7be07b, slot: 0 },
];
const LABEL_SLOT_WIDTH = 96;

interface Solid {
  x: number;
  y: number;
  fp: Footprint;
}

const num = (v: number, digits = 2) => v.toFixed(digits).replace('.', ',');

/**
 * Escena de prueba de los fondos por capas (?prueba=fondo).
 *
 * Una calle de prueba con el tramo repetido (cuatro tramos, una esquina con su
 * calle transversal y dos tramos más), el pibe con su movimiento de siempre
 * (avance, profundidad y salto), la cámara del juego y herramientas para
 * evaluar: escala, parallax, capas, empalmes entre tramos y el orden de dibujo
 * de los árboles (el pibe pasa por delante o por detrás según la y de los pies).
 * No hay soretes que pisar ni vidas: es sólo para mirar.
 */
export class BackdropTestScene extends Phaser.Scene {
  private def!: BackdropDef;
  private view?: BackdropView;
  private player?: Player;
  private controls!: InputController;
  private cameraCtl?: CameraController;
  private cameraMode: CameraMode = 'juego';
  private freeScroll = 0;
  private zoomIndex = 0;
  /** Escala elegida de las de prueba (null = ajustada a mano con + y -). */
  private preset: ScalePreset | null = 'encuadre';
  private backdropScale = 0.25;
  private parallaxIndex = 0;
  private sway = true;
  private guides = true;
  /** Ayuda y detalle (con H); si no, sólo dos renglones arriba. */
  private help = false;
  private readonly hiddenLayers = new Set<BackdropLayerId>();
  private segments: BackdropSegment[] = [];
  private corners: { x: number; label: string }[] = [];
  private worldWidth = 0;
  private solids: Solid[] = [];
  private streetObjects: Phaser.GameObjects.GameObject[] = [];
  private g!: Phaser.GameObjects.Graphics;
  private labels: Phaser.GameObjects.BitmapText[] = [];
  private labelIndex = 0;
  private ui!: Phaser.GameObjects.Container;
  private uiBack!: Phaser.GameObjects.Graphics;
  private infoText!: Phaser.GameObjects.BitmapText;
  private helpText!: Phaser.GameObjects.BitmapText;
  private toastText!: Phaser.GameObjects.BitmapText;
  private toastTimer = 0;
  private offScale?: () => void;

  constructor() {
    super(SCENES.BACKDROP_TEST);
  }

  preload(): void {
    this.def = getBackdrop(debugFlags.backdrop) ?? BACKDROPS[DEFAULT_BACKDROP];
    queueBackdrop(this, this.def);
    queueHouses(this, Object.values(CORNERS), false);
    queueCharacter(this, DEFAULT_CHARACTER_ID);
  }

  create(): void {
    this.cameras.main.setBackgroundColor(this.def.pack.layers.sky.topColor);
    this.labels = [];
    this.streetObjects = [];
    if (!backdropLoaded(this.textures, this.def)) {
      addText(this, GAME_WIDTH / 2, GAME_HEIGHT / 2, 'NO SE PUDIERON CARGAR LAS IMÁGENES DEL FONDO', { origin: 0.5, color: UI_COLORS.red });
      return;
    }
    prepareBackdrop(this.textures, this.def);
    const character = getCharacter(DEFAULT_CHARACTER_ID);
    applyPlayerCharacter(this, character.id);
    this.preset = this.def.defaultScale;
    this.backdropScale = presetScale(this.def.pack, this.preset);
    this.controls = new InputController(this);
    this.g = this.add.graphics().setDepth(DEPTH.overlay);
    this.buildStreet();
    this.player = new Player(this, START.x, START.y, 0, {}, character.stats);
    this.resetCamera(0);
    this.buildUi();
    this.applyZoom();

    const onKey = uniqueKeyEvents((e) => this.onKey(e));
    this.input.keyboard?.on('keydown', onKey);
    this.offScale = onRenderScaleChange(() => this.applyZoom());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.keyboard?.off('keydown', onKey);
      this.offScale?.();
      this.view?.destroy();
      this.view = undefined;
      this.player?.destroy();
      this.player = undefined;
    });
    this.toast(`${this.def.name}: ${this.def.pack.version.toUpperCase()}`);
  }

  // -------------------------------------------------------------------------
  // Calle de prueba
  // -------------------------------------------------------------------------

  /** Arma (o rearma, al cambiar la escala) la calle: tramos, esquina, calle transversal y referencias. */
  private buildStreet(): void {
    this.view?.destroy();
    this.streetObjects.forEach((o) => o.destroy());
    this.streetObjects = [];
    const s = this.backdropScale;
    const tramo = this.def.pack.layers.facades.width * s;
    // Las esquinas y la calle transversal en unidades enteras, como en los niveles: el borde de
    // una imagen de pixel art y el de un tramo con decimales pueden dejar una rayita de 1 píxel.
    const endA = Math.round(TRAMOS_A * tramo);
    const crossX = endA + HOUSES[CORNERS.end].w;
    const startB = crossX + CROSS_STREET_WIDTH;
    const facadesB = startB + HOUSES[CORNERS.start].w;
    const endB = facadesB + Math.round(TRAMOS_B * tramo);
    this.worldWidth = endB;
    this.segments = [
      { blockIndex: 0, facadeX0: 0, facadeX1: endA, groundX0: -GAME_WIDTH, groundX1: crossX },
      { blockIndex: 1, facadeX0: facadesB, facadeX1: endB, groundX0: startB, groundX1: endB + GAME_WIDTH * 4 },
    ];
    const widest = GAME_WIDTH / ZOOMS[ZOOMS.length - 1];
    this.view = new BackdropView(this, this.def, {
      scale: s,
      segments: this.segments,
      scrollMin: -widest,
      scrollMax: this.worldWidth + widest,
      viewWidth: widest,
      parallax: this.parallaxFactors(),
      tramoTrees: 'all',
      sway: this.sway,
    });
    for (const layer of this.hiddenLayers) this.view.setLayerVisible(layer, false);

    // Fin de cuadra como en los niveles: esquina, calle transversal y la esquina de enfrente.
    const add = <T extends Phaser.GameObjects.GameObject>(o: T) => {
      this.streetObjects.push(o);
      return o;
    };
    add(addHouse(this, CORNERS.end, false, endA, LAYOUT.facadeBaseY).setDepth(DEPTH.facades));
    add(addCornerStreet(this, TEX.crossStreet, crossX, LAYOUT.facadeBaseY - 28));
    add(addHouse(this, CORNERS.start, false, startB, LAYOUT.facadeBaseY).setDepth(DEPTH.facades));
    // Debajo de la calle transversal, el piso de siempre (en los niveles cubre toda la pantalla).
    const corner = { anchor: 0, x0: crossX - 16, x1: startB + 16 };
    const clay = addClayGround(this, [corner], corner);
    if (clay) for (const p of clay) add(p.img);
    else {
      const floor = (y: number, h: number, key: string) => {
        const ts = add(this.add.tileSprite(corner.x0, y, corner.x1 - corner.x0, h, key).setOrigin(0, 0).setDepth(DEPTH.ground));
        ts.tilePositionX = corner.x0;
      };
      floor(LAYOUT.sidewalkTop, LAYOUT.sidewalkBottom - LAYOUT.sidewalkTop, TEX.sidewalk);
      floor(LAYOUT.curbTop, LAYOUT.curbHeight, TEX.curb);
      floor(LAYOUT.streetTop, GAME_HEIGHT - LAYOUT.streetTop, TEX.street);
    }
    this.corners = [
      { x: endA, label: 'ESQUINA' },
      { x: crossX, label: 'CALLE TRANSVERSAL' },
      { x: startB, label: 'ESQUINA' },
    ];

    // Referencias de escala y profundidad: soretes y un farol (los de siempre; en la calle no hay autos estacionados).
    const poop = (x: number, y: number, frame: string) => add(this.add.image(x, y, TEX.poops, frame).setOrigin(0.5, 0.85).setDepth(y));
    poop(190, 150, POOP_FRAMES.pile);
    poop(300, 196, POOP_FRAMES.giant);
    poop(tramo + 160, 170, POOP_FRAMES.log);
    add(this.add.image(560, LAYOUT.propFrontY, TEX.lamp).setOrigin(0.5, 1).setDepth(LAYOUT.propFrontY));

    // Los troncos son sólidos (del ancho del tronco dibujado), como los árboles de los niveles.
    const trunk = Math.max(4, this.def.pack.layers.tree.trunkWidth * s + 2);
    this.solids = this.view.trees.map((t) => ({ x: t.x, y: t.y, fp: { shape: 'rect', w: trunk, h: 4 } }));
  }

  private parallaxFactors(): ParallaxFactors {
    return PARALLAX_PRESETS[this.parallaxIndex].factors ?? this.def.parallax;
  }

  private setScale(scale: number, preset: ScalePreset | null): void {
    const before = this.def.pack.layers.facades.width * this.backdropScale;
    this.preset = preset;
    this.backdropScale = scale;
    const after = this.def.pack.layers.facades.width * scale;
    // El pibe queda en el mismo lugar del dibujo.
    const p = this.player;
    const x = p ? p.x * (after / before) : START.x;
    this.buildStreet();
    if (p) {
      p.placeAt(clamp(x, 10, this.worldWidth - 10), p.y);
      this.resetCamera(CameraController.followScroll(p.x));
    }
    const name = preset ? PRESET_LABELS[preset] : 'A MANO';
    this.toast(`ESCALA ${name}: EL PIBE MEDIRÍA ${num(impliedPibeMeters(this.def.pack, scale))} M`);
  }

  // -------------------------------------------------------------------------
  // Cámara
  // -------------------------------------------------------------------------

  private get zoom(): number {
    return ZOOMS[this.zoomIndex];
  }

  private get viewWidth(): number {
    return GAME_WIDTH / this.zoom;
  }

  /** Con la vista alejada, la calle queda centrada en la pantalla (la cámara se aleja desde arriba a la izquierda). */
  private get scrollY(): number {
    return this.zoom < 1 ? GAME_HEIGHT / 2 - GAME_HEIGHT / this.zoom / 2 : 0;
  }

  /** La cámara del juego (o la libre) desde un scroll dado. */
  private resetCamera(scroll: number): void {
    this.cameraCtl = new CameraController(this.cameras.main, this.worldWidth, scroll, this.cameraMode === 'suave');
    // Con roundPixels, Phaser lleva el scroll a unidades enteras en cada cuadro: las cámaras
    // suave y libre lo apagan (la del juego queda como en los niveles).
    this.cameras.main.roundPixels = this.cameraMode === 'juego';
    this.freeScroll = this.cameras.main.scrollX;
  }

  private applyZoom(): void {
    this.cameras.main.setZoom(renderScale() * this.zoom);
    this.ui?.setScale(1 / this.zoom);
    this.view?.setViewWidth(this.viewWidth);
  }

  private get freeCamera(): boolean {
    return this.cameraMode === 'libre' || this.zoom < 1;
  }

  private updateCamera(dt: number): void {
    const p = this.player;
    if (!p) return;
    if (this.freeCamera) {
      const anchor = this.zoom < 1 ? 0.5 : 0.36;
      const target = clamp(p.x - this.viewWidth * anchor, -this.viewWidth * 0.5, this.worldWidth - this.viewWidth * 0.5);
      this.freeScroll += (target - this.freeScroll) * Math.min(1, dt * 6);
      this.cameras.main.setScroll(this.freeScroll, this.scrollY);
    } else {
      this.cameraCtl?.update(dt, p.x);
      this.freeScroll = this.cameras.main.scrollX;
    }
  }

  private bounds() {
    const left = this.cameras.main.scrollX;
    const free = this.freeCamera;
    return {
      minX: free ? -GAME_WIDTH * 0.4 : left + 10,
      maxX: free ? this.worldWidth + GAME_WIDTH * 0.4 : Math.min(left + GAME_WIDTH - 14, this.worldWidth + GAME_WIDTH * 0.4),
      minY: LAYOUT.walkMinY,
      maxY: LAYOUT.walkMaxY,
    };
  }

  private readonly isBlocked = (x: number, y: number): boolean => {
    const p = this.player;
    if (!p) return false;
    for (const s of this.solids) {
      if (Math.abs(s.x - x) > 30) continue;
      if (footprintsOverlap(x, y, p.footprint, s.x, s.y, s.fp)) return true;
    }
    return false;
  };

  /** Lleva al pibe (y a la cámara) al próximo empalme entre tramos o a la esquina. */
  private jumpToSeam(dir: 1 | -1): void {
    const p = this.player;
    if (!p || !this.view) return;
    const spots = [...this.view.tramoStarts.filter((x) => x > 1), ...this.corners.map((c) => c.x)].sort((a, b) => a - b);
    const next = dir > 0 ? spots.find((x) => x > p.x + 45) : [...spots].reverse().find((x) => x < p.x - 30);
    if (next === undefined) return;
    p.placeAt(next - 40, p.y);
    const scroll = next - this.viewWidth / 2;
    this.resetCamera(scroll);
    this.freeScroll = scroll;
    this.cameras.main.setScroll(scroll, this.scrollY);
    const corner = this.corners.find((c) => Math.abs(c.x - next) < 1);
    this.toast(corner ? corner.label : 'EMPALME ENTRE TRAMOS');
  }

  // -------------------------------------------------------------------------
  // Teclas
  // -------------------------------------------------------------------------

  private onKey(e: KeyboardEvent): void {
    const code = e.code;
    const digit = /^(?:Digit|Numpad)([1-6])$/.exec(code);
    if (digit) {
      const layer = BACKDROP_LAYERS[Number(digit[1]) - 1];
      const hide = !this.hiddenLayers.has(layer);
      if (hide) this.hiddenLayers.add(layer);
      else this.hiddenLayers.delete(layer);
      this.view?.setLayerVisible(layer, !hide);
      this.toast(`${LAYER_LABELS[layer]}: ${hide ? 'OCULTA' : 'VISIBLE'}`);
      return;
    }
    switch (code) {
      case 'KeyB': {
        const i = this.preset ? SCALE_PRESETS.indexOf(this.preset) : -1;
        const next = SCALE_PRESETS[(i + 1) % SCALE_PRESETS.length];
        this.setScale(presetScale(this.def.pack, next), next);
        break;
      }
      case 'Equal':
      case 'NumpadAdd':
        this.setScale(this.backdropScale * 1.04, null);
        break;
      case 'Minus':
      case 'NumpadSubtract':
        this.setScale(this.backdropScale / 1.04, null);
        break;
      case 'KeyF':
        this.parallaxIndex = (this.parallaxIndex + 1) % PARALLAX_PRESETS.length;
        this.view?.setParallax(this.parallaxFactors());
        this.toast(`PARALLAX ${PARALLAX_PRESETS[this.parallaxIndex].name}`);
        break;
      case 'KeyC':
        this.cameraMode = CAMERA_MODES[(CAMERA_MODES.indexOf(this.cameraMode) + 1) % CAMERA_MODES.length];
        this.resetCamera(this.cameras.main.scrollX);
        this.toast(`CÁMARA ${CAMERA_LABELS[this.cameraMode]}`);
        break;
      case 'KeyV':
        this.zoomIndex = (this.zoomIndex + 1) % ZOOMS.length;
        this.applyZoom();
        if (this.zoom === 1) this.resetCamera(this.cameras.main.scrollX);
        this.toast(this.zoom === 1 ? 'VISTA DEL JUEGO' : `VISTA ALEJADA ×${num(this.zoom)}: EL RECUADRO ES LA PANTALLA`);
        break;
      case 'KeyT':
        this.jumpToSeam(e.shiftKey ? -1 : 1);
        break;
      case 'KeyO':
        this.sway = !this.sway;
        this.view?.setSway(this.sway);
        this.toast(this.sway ? 'LAS COPAS SE MECEN' : 'COPAS QUIETAS');
        break;
      case 'KeyL':
      case 'F2':
        this.guides = !this.guides;
        break;
      case 'KeyH':
        this.help = !this.help;
        this.refreshUi();
        break;
      case 'Escape':
        this.scene.start(SCENES.MENU);
        break;
      default:
        break;
    }
  }

  // -------------------------------------------------------------------------
  // Textos y guías
  // -------------------------------------------------------------------------

  private buildUi(): void {
    this.ui = this.add.container(0, 0).setScrollFactor(0).setDepth(DEPTH.overlay + 10);
    this.uiBack = this.add.graphics();
    this.infoText = addText(this, 4, 3, '', { color: UI_COLORS.cream });
    this.helpText = addText(this, 4, GAME_HEIGHT - 3, '', { color: UI_COLORS.yellow, origin: [0, 1] });
    this.toastText = addText(this, GAME_WIDTH / 2, GAME_HEIGHT - 44, '', { color: UI_COLORS.white, origin: 0.5 }).setVisible(false);
    this.ui.add([this.uiBack, this.infoText, this.helpText, this.toastText]);
    this.refreshUi();
  }

  private toast(text: string): void {
    if (!this.toastText) return;
    this.toastText.setText(text).setVisible(true);
    this.toastTimer = 2.4;
  }

  private refreshUi(): void {
    if (!this.ui) return;
    const pack = this.def.pack;
    const s = this.backdropScale;
    const k = renderScale();
    const density = artPixelsPerUnit(s);
    const stretch = k * s;
    const sharp = stretch <= 1.02 ? 'NÍTIDO' : `SE AGRANDA ×${num(stretch)}`;
    const preset = this.preset ? PRESET_LABELS[this.preset] : 'A MANO';
    const p = this.player;
    let where = '';
    let tree = '';
    if (p && this.view) {
      const tramoIndex = this.view.tramoStarts.filter((x) => x <= p.x + 0.01).length;
      where = `TRAMO ${Math.max(1, tramoIndex)} DE ${this.view.tramoStarts.length}`;
      const near = this.view.trees.filter((t) => Math.abs(t.x - p.x) < 34).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
      if (near) tree = `ÁRBOL CON EL PIE EN ${Math.round(near.y)}: EL PIBE (PIES EN ${Math.round(p.y)}) PASA ${playerInFront(p.y, near.y) ? 'POR DELANTE' : 'POR DETRÁS'}`;
    }
    const hidden = BACKDROP_LAYERS.filter((l) => this.hiddenLayers.has(l)).map((l) => LAYER_LABELS[l]);
    const f = this.parallaxFactors();
    const pibe = `EL PIBE MIDE ${num(impliedPibeMeters(pack, s))} M`;
    const lines = this.help
      ? [
          `ESCALA ${preset}: ${num(s, 3)} U/PX · 1 M = ${Math.round(UNITS_PER_METER)} U · ${pibe}`,
          `DIBUJO ${num(density, 1)} PX/U · PANTALLA ×${num(k, 1)}: ${sharp}`,
          `PARALLAX ${PARALLAX_PRESETS[this.parallaxIndex].name}: CIELO ${num(f.sky)} · CIUDAD ${num(f.city)} · COPAS ${num(f.rearTrees)}`,
          `CÁMARA ${CAMERA_LABELS[this.cameraMode]}${this.zoom < 1 ? ` · VISTA ×${num(this.zoom)}` : ''}`,
          p ? `PIBE X ${Math.round(p.x)} Y ${Math.round(p.y)} Z ${Math.round(p.z)} · ${where}` : '',
          hidden.length ? `OCULTAS: ${hidden.join(', ')}` : '',
          tree,
        ]
      : [
          `ESCALA ${preset} · ${pibe} · DIBUJO ${num(density, 1)} PX/U${stretch > 1.02 ? ` (×${num(stretch)})` : ''}`,
          `PARALLAX ${PARALLAX_PRESETS[this.parallaxIndex].name} · CÁMARA ${CAMERA_SHORT[this.cameraMode]}${this.zoom < 1 ? ` · VISTA ×${num(this.zoom)}` : ''} · ${where}`,
          tree,
        ];
    this.infoText.setText(lines.filter((l) => l !== '').join('\n'));
    this.helpText.setText(
      this.help
        ? 'FLECHAS O WASD CAMINAR · ESPACIO SALTAR · 1-6 CAPAS · B ESCALA (+ - FINO)\nF PARALLAX · C CÁMARA · V ALEJAR · T EMPALME (MAYÚS: ATRÁS) · O COPAS · L GUÍAS · ESC'
        : 'H: AYUDA',
    );
    const back = this.uiBack.clear().fillStyle(0x120c18, 0.55);
    back.fillRect(0, 0, Math.min(GAME_WIDTH, this.infoText.width + 8), this.infoText.height + 6);
    back.fillRect(0, GAME_HEIGHT - this.helpText.height - 6, Math.min(GAME_WIDTH, this.helpText.width + 8), this.helpText.height + 6);
  }

  /** Etiqueta de las guías (en el mundo, del mismo tamaño en pantalla con cualquier vista). */
  private label(x: number, y: number, text: string, color: number): void {
    let t = this.labels[this.labelIndex];
    if (!t) {
      t = addText(this, 0, 0, '', { depth: DEPTH.overlay + 1 });
      this.labels.push(t);
    }
    this.labelIndex++;
    t.setPosition(x, y).setText(text).setTint(color).setScale(1 / this.zoom).setVisible(true);
  }

  private drawGuides(): void {
    const g = this.g;
    g.clear();
    this.labelIndex = 0;
    const p = this.player;
    if (this.guides && p && this.view) {
      const z = this.zoom;
      const left = this.cameras.main.scrollX;
      const right = left + this.viewWidth;
      const lw = 0.6 / z;
      const s = this.backdropScale;
      // Con la vista alejada, sólo los carteles de los empalmes y las esquinas (los demás no entran).
      const detail = z === 1;
      // Líneas del suelo del juego (las etiquetas, debajo del panel de arriba).
      for (const line of GUIDE_LINES) {
        g.lineStyle(lw, line.color, 0.75).lineBetween(left, line.y, right, line.y);
        if (detail) this.label(left + 2 + line.slot * LABEL_SLOT_WIDTH, line.y - 10, `${line.label} ${line.y}`, line.color);
      }
      // Empalmes entre tramos (líneas de puntos) y esquinas.
      for (const x of this.view.tramoStarts) {
        if (x < left - 20 || x > right + 20 || x < 1) continue;
        if (this.segments.some((seg) => Math.abs(seg.facadeX0 - x) < 1)) continue;
        for (let y = -40; y < GAME_HEIGHT; y += 8) g.lineStyle(lw * 1.5, 0xff4fd8, 0.9).lineBetween(x, y, x, y + 4);
        this.label(x + 3 / z, 2 / z, 'EMPALME', 0xff4fd8);
      }
      for (const c of this.corners) {
        if (c.x < left - 20 || c.x > right + 20) continue;
        g.lineStyle(lw, 0xffffff, 0.6).lineBetween(c.x, 0, c.x, GAME_HEIGHT);
        this.label(c.x + 3 / z, 14 / z, c.label, 0xffffff);
      }
      // Regla de la puerta de referencia en cada tramo visible.
      const ref = this.def.pack.reference;
      const top = worldYOf(this.def.pack, s, ref.top);
      const bottom = worldYOf(this.def.pack, s, ref.bottom);
      for (const x0 of this.view.tramoStarts) {
        const x = x0 + ref.x * s;
        if (x < left - 10 || x > right + 10) continue;
        g.lineStyle(lw * 1.5, 0xff4fd8, 1).lineBetween(x, top, x, bottom);
        g.lineBetween(x - 3, top, x + 3, top).lineBetween(x - 3, bottom, x + 3, bottom);
        if (detail) this.label(x + 4, (top + bottom) / 2 - 5, `${ref.label.toUpperCase()} ${num(ref.meters, 1)} M = ${Math.round(bottom - top)} U`, 0xff4fd8);
      }
      // Árboles: huella del tronco y la y de su pie (verde: el pibe pasa por delante; naranja: por detrás).
      for (const t of this.view.trees) {
        if (t.x < left - 40 || t.x > right + 40) continue;
        const near = Math.abs(t.x - p.x) < 34;
        const color = near ? (playerInFront(p.y, t.y) ? UI_COLORS.green : UI_COLORS.orange) : 0xffffff;
        const fp = this.solids.find((sd) => sd.x === t.x && sd.y === t.y)?.fp;
        if (fp) g.lineStyle(lw, color, 1).strokeRect(t.x - fp.w / 2, t.y - fp.h / 2, fp.w, fp.h);
        if (detail) this.label(t.x + 5, t.y - 4, `PIE ${Math.round(t.y)}`, color);
      }
      // El pibe: su huella, la y de los pies y una regla de su altura.
      const pf = p.footprint;
      g.lineStyle(lw, UI_COLORS.green, 1).strokeRect(p.x - pf.w / 2, p.y - pf.h / 2, pf.w, pf.h);
      const rx = p.x + 13;
      g.lineStyle(lw, UI_COLORS.yellow, 1).lineBetween(rx, p.y, rx, p.y - PIBE_UNITS).lineBetween(rx - 2, p.y - PIBE_UNITS, rx + 2, p.y - PIBE_UNITS);
      if (detail) this.label(rx + 3, p.y - PIBE_UNITS, `${PIBE_UNITS} U`, UI_COLORS.yellow);
      // Vista alejada: la pantalla del juego (con la cámara de siempre) como recuadro.
      if (z < 1) {
        const camX = clamp(CameraController.followScroll(p.x), 0, Math.max(0, this.worldWidth - GAME_WIDTH));
        g.lineStyle(1.5 / z, UI_COLORS.yellow, 1).strokeRect(camX, 0, GAME_WIDTH, GAME_HEIGHT);
      }
    }
    for (let i = this.labelIndex; i < this.labels.length; i++) this.labels[i].setVisible(false);
  }

  // -------------------------------------------------------------------------
  // Cada cuadro
  // -------------------------------------------------------------------------

  update(_time: number, delta: number): void {
    const p = this.player;
    if (!p) return;
    const dt = Math.min(delta, 50) / 1000;
    this.controls.update(dt);
    // En esta escena no hay pausa ni poderes: se descartan los pedidos.
    this.controls.consumePause();
    this.controls.consumeSpecial();
    this.controls.consumeRestart();
    p.update(dt, this.controls, this.bounds(), this.isBlocked);
    // El pibe se dibuja en unidades enteras, como la cámara del juego. Con las cámaras que no
    // redondean, también se lo dibuja sin redondear: si no, temblaría contra la vereda.
    if (this.cameraMode !== 'juego' || this.zoom < 1) {
      p.sprite.setPosition(p.x, p.y - p.z);
      p.shadow.setPosition(p.x, p.y);
    }
    this.updateCamera(dt);
    this.view?.update(dt, this.cameras.main.scrollX, this.viewWidth);
    this.drawGuides();
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastText.setVisible(false);
    }
    this.refreshUi();
  }
}
