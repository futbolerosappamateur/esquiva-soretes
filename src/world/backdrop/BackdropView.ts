import Phaser from 'phaser';
import { DEPTH, GAME_WIDTH, LAYOUT } from '../../config/constants';
import type { BackdropDef, ParallaxFactors } from '../../data/backdrops';
import { backdropKey, groundTextureFor } from './backdropAssets';
import { canopySwayAngle, depthForFoot, groundScaleFor, layerTopY, parallaxCopies, swayAmplitudeFor, tileSpans, type BackdropSegment } from './backdropMath';

export type BackdropLayerId = 'sky' | 'city' | 'rearTrees' | 'facades' | 'ground' | 'trees';
export const BACKDROP_LAYERS: readonly BackdropLayerId[] = ['sky', 'city', 'rearTrees', 'facades', 'ground', 'trees'];
type ParallaxLayer = keyof ParallaxFactors;
const PARALLAX_LAYERS: readonly ParallaxLayer[] = ['sky', 'city', 'rearTrees'];

/**
 * Capas de dibujo. Las de atrás van entre el cielo y las fachadas de siempre;
 * las fachadas nuevas, apenas detrás de las provisionales (así las esquinas,
 * que todavía son las de siempre, tapan el corte del tramo); el suelo, encima
 * del provisional pero debajo de los cruces, las manchas y las sombras.
 */
export const BACKDROP_DEPTH = {
  sky: DEPTH.skyline + 5,
  city: DEPTH.skyline + 10,
  rearTrees: DEPTH.skyline + 20,
  facades: DEPTH.facades - 5,
  ground: DEPTH.groundOverlay + 0.5,
} as const;

/** Árbol suelto en coordenadas del mundo (pie en x, y). */
export interface BackdropTree {
  x: number;
  y: number;
  flip?: boolean;
}

export interface BackdropViewOptions {
  /** Unidades del juego por píxel del dibujo. */
  scale: number;
  /** Dónde van las fachadas y el suelo (coordenadas del mundo). */
  segments: BackdropSegment[];
  /** Scroll mínimo y máximo de la cámara (para que las capas de atrás cubran todo). */
  scrollMin: number;
  scrollMax: number;
  /** Ancho visible máximo (unidades). Por defecto, la pantalla del juego. */
  viewWidth?: number;
  parallax?: ParallaxFactors;
  /** Dibujar el cielo del paquete (de noche se deja el cielo de la ambientación). */
  sky?: boolean;
  /** Dibujar el piso del paquete (false: queda el de plastilina de los niveles, con la grilla de las baldosas flojas). */
  ground?: boolean;
  /** Tinte de la ambientación para el fondo y para los árboles. */
  tint?: number;
  treeTint?: number;
  /** Tinte extra de las copas (otoño, por ejemplo). */
  canopyTint?: number;
  /** Árboles del tramo: todos (escena de prueba), sólo los de detrás de la zona de juego (niveles) o ninguno. */
  tramoTrees?: 'all' | 'behind' | 'none';
  /** Árboles extra en coordenadas del mundo (los del nivel, por ejemplo). */
  trees?: BackdropTree[];
  /** La copa de los árboles se mece apenas. */
  sway?: boolean;
}

interface Piece {
  img: Phaser.GameObjects.Image;
  layer: BackdropLayerId;
  x0: number;
  x1: number;
  factor: number;
  /** Escala horizontal de la imagen (un poquito más que la del fondo si se encima con la copia siguiente). */
  scaleX: number;
}

/**
 * Cuánto se mete cada copia de una imagen repetida debajo de la siguiente
 * (unidades). Phaser redondea a píxeles sólo la esquina de cada imagen y el
 * ancho queda con decimales: dos copias justas pueden dejar una rayita de 1
 * píxel. Estirada 1 u (0,2 % en un tramo), la copia de la izquierda tapa ese
 * hueco y la de la derecha, que se dibuja encima, tapa lo estirado.
 */
const OVERLAP = 1;

/** Árbol armado: el tronco quieto y la copa, que se mece sobre la punta del tronco. */
export interface PlacedTree {
  x: number;
  y: number;
  fromTramo: boolean;
  trunk: Phaser.GameObjects.Image;
  canopy: Phaser.GameObjects.Image;
  phase: number;
}

/**
 * Dibuja un fondo por capas: capas de atrás con parallax, fachadas y suelo
 * en coordenadas del mundo, y árboles sueltos ordenados por profundidad.
 * No tiene lógica de juego (las colisiones de los árboles las pone quien los pide).
 */
export class BackdropView {
  readonly scale: number;
  /** Unidades por píxel de la imagen del suelo (un suelo propio no cambia con la escala de las fachadas). */
  readonly groundScale: number;
  readonly trees: PlacedTree[] = [];
  /** Comienzo de cada copia del tramo (para marcar los empalmes en la escena de prueba). */
  readonly tramoStarts: number[] = [];
  readonly tramoWidth: number;
  readonly groundKey: string;
  private pieces: Piece[] = [];
  private readonly hidden = new Set<BackdropLayerId>();
  private parallax: ParallaxFactors;
  private viewWidth: number;
  private sway: boolean;
  private clock = 0;
  private readonly swayAmplitude: number;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly def: BackdropDef,
    private readonly opts: BackdropViewOptions,
  ) {
    this.scale = opts.scale;
    this.parallax = { ...(opts.parallax ?? def.parallax) };
    this.viewWidth = opts.viewWidth ?? GAME_WIDTH;
    this.sway = opts.sway ?? true;
    this.tramoWidth = def.pack.layers.facades.width * this.scale;
    this.swayAmplitude = swayAmplitudeFor(def.pack.layers.tree.canopyBottom);
    this.groundScale = groundScaleFor(def.pack, this.scale);
    this.groundKey = groundTextureFor(scene.textures, def, this.scale);
    this.buildParallax();
    this.buildWorld();
    this.buildTrees();
  }

  // -------------------------------------------------------------------------
  // Armado
  // -------------------------------------------------------------------------

  /** Una imagen del fondo. Con `overlap`, se estira esas unidades para meterse debajo de la copia siguiente. */
  private image(layer: BackdropLayerId, x: number, y: number, key: string, factor: number, depth: number, tint?: number, overlap = 0, scale = this.scale): Phaser.GameObjects.Image {
    const img = this.scene.add.image(x, y, key).setOrigin(0, 0).setScrollFactor(factor, 1).setDepth(depth);
    const scaleX = scale * (1 + overlap / (img.width * scale));
    img.setScale(scaleX, scale);
    if (tint !== undefined && tint !== 0xffffff) img.setTint(tint);
    if (this.hidden.has(layer)) img.setVisible(false);
    this.pieces.push({ img, layer, x0: x, x1: x + img.width * scaleX, factor, scaleX });
    return img;
  }

  /** Cielo, ciudad y vegetación: copias repetidas que cubren todo el recorrido de la cámara. */
  private buildParallax(): void {
    const pack = this.def.pack;
    const first = this.opts.segments[0];
    const origin = first ? first.facadeX0 : 0;
    for (const layer of PARALLAX_LAYERS) {
      if (layer === 'sky' && this.opts.sky === false) continue;
      const info = pack.layers[layer];
      const factor = this.parallax[layer];
      const period = info.period * this.scale;
      // Alineada con el comienzo del primer tramo: cuando la cámara llega ahí, se ve como el dibujo original.
      const anchor = origin * factor + info.x * this.scale;
      const y = layerTopY(pack, this.scale, info);
      const xs = parallaxCopies({ anchor, period, factor, scrollMin: this.opts.scrollMin, scrollMax: this.opts.scrollMax, viewWidth: this.viewWidth });
      const tint = layer === 'sky' ? undefined : this.opts.tint;
      for (const x of xs) this.image(layer, x, y, backdropKey(this.def, layer), factor, BACKDROP_DEPTH[layer], tint, OVERLAP);
    }
  }

  /** Fachadas y suelo: en coordenadas del mundo (factor 1), cortados al final de cada tramo. */
  private buildWorld(): void {
    const pack = this.def.pack;
    const facadeKey = backdropKey(this.def, 'facades');
    const facadeY = layerTopY(pack, this.scale, pack.layers.facades);
    const groundPeriod = pack.layers.ground.period * this.groundScale;
    for (const seg of this.opts.segments) {
      const spans = tileSpans(seg.facadeX0, seg.facadeX1, this.tramoWidth);
      spans.forEach((span, i) => {
        // La última del tramo no se estira: termina justo donde empieza la esquina.
        const overlap = i < spans.length - 1 ? OVERLAP : 0;
        const img = this.image('facades', span.x, facadeY, facadeKey, 1, BACKDROP_DEPTH.facades, this.opts.tint, overlap);
        this.cropTo(img, span.width + overlap);
        this.tramoStarts.push(span.x);
      });
      if (this.opts.ground === false) continue;
      // El suelo trae sus propias columnas de más (GROUND_PAD), iguales a las primeras: no hace falta estirarlo.
      const ground = tileSpans(seg.groundX0, seg.groundX1, groundPeriod);
      ground.forEach((span, i) => {
        const img = this.image('ground', span.x, LAYOUT.sidewalkTop, this.groundKey, 1, BACKDROP_DEPTH.ground, this.opts.tint, 0, this.groundScale);
        this.cropTo(img, i < ground.length - 1 ? Infinity : span.width);
      });
    }
  }

  /** Corta la imagen (la última copia de un tramo) para que no pase de `visibleWidth` unidades. */
  private cropTo(img: Phaser.GameObjects.Image, visibleWidth: number): void {
    const piece = this.pieces[this.pieces.length - 1];
    const full = img.width * piece.scaleX;
    if (visibleWidth >= full - 1e-6) return;
    img.setCrop(0, 0, visibleWidth / piece.scaleX, img.height);
    piece.x1 = piece.x0 + visibleWidth;
  }

  private buildTrees(): void {
    const mode = this.opts.tramoTrees ?? 'all';
    if (mode !== 'none') {
      for (const seg of this.opts.segments) {
        for (const span of tileSpans(seg.facadeX0, seg.facadeX1, this.tramoWidth)) {
          for (const spot of this.def.trees) {
            const x = span.x + spot.x * this.scale;
            if (x > span.x + span.width - 4) continue;
            if (mode === 'behind' && spot.y >= LAYOUT.walkMinY) continue;
            this.addTree({ x, y: spot.y, flip: spot.flip }, true);
          }
        }
      }
    }
    for (const t of this.opts.trees ?? []) this.addTree(t, false);
  }

  /** Agrega un árbol suelto (el pie en x, y): se dibuja delante o detrás del pibe según su y. */
  addTree(t: BackdropTree, fromTramo = false): PlacedTree {
    const info = this.def.pack.layers.tree;
    const key = backdropKey(this.def, 'tree');
    const flip = t.flip === true;
    const footX = flip ? info.width - info.footX : info.footX;
    const pivotX = flip ? info.width - info.canopyPivotX : info.canopyPivotX;
    const depth = depthForFoot(t.y);
    const trunk = this.scene.add.image(t.x, t.y, key, 'trunk').setOrigin(footX / info.width, 1).setScale(this.scale).setFlipX(flip).setDepth(depth);
    // La copa apoya en la punta del tronco y se mece sobre ese punto.
    const trunkTop = t.y - (info.height - info.canopyBottom) * this.scale;
    const canopyX = t.x + (pivotX - footX) * this.scale;
    const canopy = this.scene.add.image(canopyX, trunkTop, key, 'canopy').setOrigin(pivotX / info.width, 1).setScale(this.scale).setFlipX(flip).setDepth(depth);
    const tint = this.opts.treeTint ?? this.opts.tint;
    if (tint !== undefined && tint !== 0xffffff) trunk.setTint(tint);
    const leaves = this.opts.canopyTint ?? tint;
    if (leaves !== undefined && leaves !== 0xffffff) canopy.setTint(leaves);
    const tree: PlacedTree = { x: t.x, y: t.y, fromTramo, trunk, canopy, phase: (t.x * 0.37) % (Math.PI * 2) };
    const halfW = (info.width * this.scale) / 2 + 4;
    for (const img of [trunk, canopy]) {
      if (this.hidden.has('trees')) img.setVisible(false);
      this.pieces.push({ img, layer: 'trees', x0: t.x - halfW * 1.2, x1: t.x + halfW * 1.2, factor: 1, scaleX: this.scale });
    }
    this.trees.push(tree);
    return tree;
  }

  // -------------------------------------------------------------------------
  // Ajustes (escena de prueba)
  // -------------------------------------------------------------------------

  get parallaxFactors(): Readonly<ParallaxFactors> {
    return this.parallax;
  }

  /** Cambia los factores de parallax (rearma las capas de atrás). */
  setParallax(p: ParallaxFactors): void {
    this.parallax = { ...p };
    this.pieces = this.pieces.filter((piece) => {
      if (!PARALLAX_LAYERS.includes(piece.layer as ParallaxLayer)) return true;
      piece.img.destroy();
      return false;
    });
    this.buildParallax();
  }

  /** Ancho visible (la escena de prueba se aleja): rearma las capas de atrás si hace falta cubrir más. */
  setViewWidth(width: number): void {
    if (width <= this.viewWidth) return;
    this.viewWidth = width;
    this.setParallax(this.parallax);
  }

  setLayerVisible(layer: BackdropLayerId, visible: boolean): void {
    if (visible) this.hidden.delete(layer);
    else this.hidden.add(layer);
    if (!visible) for (const p of this.pieces) if (p.layer === layer) p.img.setVisible(false);
  }

  isLayerVisible(layer: BackdropLayerId): boolean {
    return !this.hidden.has(layer);
  }

  setSway(on: boolean): void {
    this.sway = on;
    if (!on) for (const t of this.trees) t.canopy.setAngle(0);
  }

  get swaying(): boolean {
    return this.sway;
  }

  // -------------------------------------------------------------------------
  // Cada cuadro
  // -------------------------------------------------------------------------

  update(dt: number, scrollX: number, viewWidth = GAME_WIDTH): void {
    this.clock += dt;
    const margin = 8;
    for (const p of this.pieces) {
      if (this.hidden.has(p.layer)) continue;
      const left = p.x0 - scrollX * p.factor;
      const right = p.x1 - scrollX * p.factor;
      p.img.setVisible(right > -margin && left < viewWidth + margin);
    }
    if (!this.sway) return;
    for (const t of this.trees) {
      if (t.canopy.visible) t.canopy.setAngle(canopySwayAngle(this.clock, t.phase, this.swayAmplitude));
    }
  }

  destroy(): void {
    for (const p of this.pieces) p.img.destroy();
    this.pieces = [];
    this.trees.length = 0;
  }
}
