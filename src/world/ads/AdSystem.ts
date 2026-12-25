import Phaser from 'phaser';
import { DEPTH, GAME_WIDTH } from '../../config/constants';
import { RNG } from '../../core/rng';
import { BILLBOARDS, fitsPanel, type Ad, type AdArt } from '../../data/ads';
import type { EnvironmentDef } from '../../data/environments';
import { multiplyColor } from '../../graphics/color';
import { TEX } from '../../graphics/keys';
import { fitToTexture } from '../../graphics/renderScale';
import type { BillboardSpot } from './adPlan';
import { assignAds, type AdSlot } from './adRotation';
import { AdViewMeter } from './adViews';

interface Board {
  spot: BillboardSpot;
  slot: AdSlot;
  /** El aviso que se está mostrando (el de la casa hasta que llega la imagen del pago). */
  ad: Ad;
  image: Phaser.GameObjects.Image;
  tag: Phaser.GameObjects.Image | null;
  parts: Phaser.GameObjects.Image[];
  visible: boolean;
}

export interface AdSystemOptions {
  spots: readonly BillboardSpot[];
  ads: readonly Ad[];
  barrioId: string;
  env: EnvironmentDef;
  seed: number;
  /** Se completó una vista de este aviso. */
  onView: (ad: Ad) => void;
}

/** ¿Están los dibujos de las carteleras? (Si no se cargaron, no se ponen.) */
export const billboardsReady = (textures: Phaser.Textures.TextureManager): boolean => [TEX.adFrames, TEX.ads('2x1'), TEX.ads('2x3')].every((k) => textures.exists(k));

/**
 * Las carteleras de un nivel: el marco, el aviso y su brillo. De noche están
 * iluminadas. No se tocan ni chocan: son parte del fondo.
 */
export class AdSystem {
  private readonly boards: Board[];
  private readonly meter: AdViewMeter;
  private readonly lightsOn: boolean;
  /** Tinte del marco y del aviso según la hora. */
  private readonly frameTint: number;
  private readonly adTint: number;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly opts: AdSystemOptions,
  ) {
    this.lightsOn = opts.env.lampsLit;
    this.frameTint = opts.env.worldTint === 0xffffff ? 0xffffff : multiplyColor(opts.env.worldTint, 0xffffff, 0.8);
    this.adTint = this.lightsOn ? 0xf4ecdc : this.frameTint;
    const slots = assignAds(opts.spots, opts.ads, opts.barrioId, new RNG(opts.seed));
    this.boards = opts.spots.map((spot, i) => this.build(spot, slots[i]));
    this.meter = new AdViewMeter(opts.spots);
    this.loadImages();
  }

  private build(spot: BillboardSpot, slot: AdSlot): Board {
    const { scene } = this;
    const def = BILLBOARDS[spot.kind];
    const depth = spot.kind === 'cartelera' ? DEPTH.facades + 1 : spot.y;
    const x0 = spot.x - def.w / 2;
    const y0 = spot.y - def.h;
    const add = (x: number, y: number, texture: string, frame: string, lift: number) =>
      fitToTexture(scene.add.image(x, y, texture, frame)).setOrigin(0).setDepth(depth + lift);
    const frame = add(x0, y0, TEX.adFrames, spot.kind, 0).setTint(this.frameTint);
    const image = scene.add.image(spot.panel.x0, spot.panel.y0, TEX.ads(def.format)).setOrigin(0).setDepth(depth + 0.01);
    const shade = add(spot.panel.x0, spot.panel.y0, TEX.adFrames, `brillo-${def.format}`, 0.02);
    const tag = slot.ad.house ? null : add(spot.x - 11, spot.panel.y1 - 0.4, TEX.adFrames, 'etiqueta', 0.03).setTint(this.frameTint).setVisible(false);
    const parts = [frame, image, shade];
    if (this.lightsOn) {
      const glow = (x: number, y: number, w: number, h: number, alpha: number) => {
        const g = scene.add.image(x, y, TEX.glow).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffe2a8).setAlpha(alpha).setDepth(depth + 0.04);
        parts.push(g.setDisplaySize(w, h));
      };
      glow((spot.panel.x0 + spot.panel.x1) / 2, (spot.panel.y0 + spot.panel.y1) / 2, def.w * 1.5, def.h * 1.35, 0.32);
      for (const l of def.lamps) glow(x0 + l.x, y0 + l.y, 16, 14, 0.9);
    }
    const board: Board = { spot, slot, ad: slot.backup, image, tag, parts, visible: true };
    this.show(board, slot.ad.house ? slot.ad : slot.backup);
    return board;
  }

  /** Pone un aviso en su papel, del tamaño justo. */
  private show(b: Board, ad: Ad): void {
    const { format } = BILLBOARDS[b.spot.kind];
    const art = ad.art[format];
    if (!art) return;
    if ('frame' in art) b.image.setTexture(TEX.ads(format), art.frame);
    else {
      b.image.setTexture(imageKey(art));
      // Las que vienen de afuera no traen el filtro suave de los dibujos del juego.
      b.image.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    }
    b.image.setDisplaySize(b.spot.panel.x1 - b.spot.panel.x0, b.spot.panel.y1 - b.spot.panel.y0).setTint(this.adTint);
    b.ad = ad;
    b.tag?.setVisible(!ad.house && b.visible);
  }

  /** Baja las imágenes de los avisos pagos; mientras tanto (o si falla) queda el de la casa. */
  private loadImages(): void {
    const { load, textures } = this.scene;
    const wanted = new Map<string, string>();
    for (const b of this.boards) {
      const art = b.slot.ad.art[BILLBOARDS[b.spot.kind].format];
      if (art && 'url' in art && !textures.exists(imageKey(art))) wanted.set(imageKey(art), art.url);
    }
    if (wanted.size === 0) return;
    load.setCORS('anonymous');
    for (const [key, url] of wanted) load.image(key, url);
    if (!load.isLoading()) load.start();
  }

  /** ¿Llegó la imagen del aviso pago, con la forma del papel? (Los dibujos no se deforman: si no, queda el de la casa.) */
  private arrived(b: Board): boolean {
    const def = BILLBOARDS[b.spot.kind];
    const art = b.slot.ad.art[def.format];
    if (!art || !('url' in art) || !this.scene.textures.exists(imageKey(art))) return false;
    const { width, height } = this.scene.textures.get(imageKey(art)).getSourceImage();
    return fitsPanel(width, height, def.format);
  }

  update(dt: number, scrollX: number): void {
    const right = scrollX + GAME_WIDTH;
    for (const b of this.boards) {
      const half = BILLBOARDS[b.spot.kind].w;
      const visible = b.spot.x + half > scrollX && b.spot.x - half < right;
      if (visible !== b.visible) {
        b.visible = visible;
        b.parts.forEach((p) => p.setVisible(visible));
        b.tag?.setVisible(visible && !b.ad.house);
      }
      // El aviso pago entra recién cuando la cartelera no se ve: nunca cambia delante de quien juega.
      if (!visible && b.ad !== b.slot.ad && this.arrived(b)) this.show(b, b.slot.ad);
    }
    for (const i of this.meter.update(dt, scrollX, right)) this.opts.onView(this.boards[i].ad);
  }

  /** Qué hay en cada cartelera (para pruebas). */
  get info(): { id: string; kind: string; x: number; cover: number }[] {
    return this.boards.map((b) => ({ id: b.ad.id, kind: b.spot.kind, x: b.spot.x, cover: b.spot.cover }));
  }

  destroy(): void {
    for (const b of this.boards) {
      b.parts.forEach((p) => p.destroy());
      b.tag?.destroy();
    }
    this.boards.length = 0;
  }
}

/** Clave de la textura de una imagen de afuera. */
function imageKey(art: Extract<AdArt, { url: string }>): string {
  return `aviso:${art.url}`;
}
