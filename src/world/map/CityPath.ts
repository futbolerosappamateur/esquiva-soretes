import type Phaser from 'phaser';
import { displayScaleOf } from '../../graphics/renderScale';
import { hiResTexture } from '../../graphics/textures/uiTextures';
import type { MapPlacement } from './cityView';

/** Cada cuántas unidades del mapa va una bolita, y su radio. */
const BEAD = { every: 2.75, r: 0.6 } as const;
/** Con el mapa lejos no se achican más que esto (su radio, en unidades de pantalla). */
const MIN_RADIUS = 0.72;
/** El radio con el que se dibujan en su textura: el más grande al que se ven (unidades de pantalla). */
const DRAWN = 1.8;
const KEYS = { bead: 'map-bead', hole: 'map-hole' } as const;

interface Point {
  x: number;
  y: number;
}

/** El tramo entre dos barrios. */
export interface Stretch {
  from: Point;
  to: Point;
  /** Hasta dónde llegan las bolitas (0 a 1). Lo que falta son agujeritos. */
  lit: number;
}

/**
 * El camino entre los barrios: bolitas amarillas hasta donde se llegó y, hacia
 * el próximo, agujeritos marcados en la plastilina.
 *
 * Son imágenes a propósito. Phaser vuelve a calcular en cada cuadro los
 * círculos que se dibujan con Graphics, y en un celular eso costaba varias
 * veces más que todo el resto del mapa.
 */
export class CityPath {
  private readonly root: Phaser.GameObjects.Container;
  private readonly dots: Phaser.GameObjects.Image[] = [];
  private scale = 1;

  constructor(private readonly scene: Phaser.Scene) {
    drawTextures(scene.textures);
    this.root = scene.add.container(0, 0);
  }

  /** Los tramos, en orden y uno a continuación del otro. */
  draw(stretches: readonly Stretch[]): void {
    let n = 0;
    for (const { from, to, lit } of stretches) {
      const steps = Math.max(1, Math.round(Math.hypot(to.x - from.x, to.y - from.y) / BEAD.every));
      // El primer punto de cada tramo es el último del anterior.
      for (let k = n > 0 ? 1 : 0; k <= steps; k++) {
        const t = k / steps;
        const dot = this.dots[n] ?? this.addDot();
        dot.setTexture(lit > 0 && t <= lit ? KEYS.bead : KEYS.hole).setPosition(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t).setVisible(true);
        n++;
      }
    }
    for (const dot of this.dots.slice(n)) dot.setVisible(false);
  }

  place({ x, y, zoom }: MapPlacement): void {
    this.root.setPosition(x, y).setScale(zoom);
    const scale = (Math.max(BEAD.r, MIN_RADIUS / zoom) / DRAWN) * displayScaleOf(this.scene.textures.get(KEYS.bead));
    if (scale === this.scale) return;
    this.scale = scale;
    for (const dot of this.dots) dot.setScale(scale);
  }

  private addDot(): Phaser.GameObjects.Image {
    const dot = this.scene.add.image(0, 0, KEYS.bead).setScale(this.scale);
    this.dots.push(dot);
    this.root.add(dot);
    return dot;
  }
}

/** La bolita, con su sombra y su brillo, y el agujerito. */
function drawTextures(textures: Phaser.Textures.TextureManager): void {
  if (textures.exists(KEYS.bead)) return;
  const size = DRAWN * 4;
  const c = size / 2;
  const disc = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string | CanvasGradient) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  hiResTexture(textures, KEYS.bead, size, size, (ctx) => {
    disc(ctx, c + 0.7, c + 0.9, DRAWN * 1.3, 'rgba(42, 24, 56, 0.55)');
    const clay = ctx.createRadialGradient(c - 0.6, c - 0.7, 0.2, c, c, DRAWN);
    clay.addColorStop(0, '#ffdf6b');
    clay.addColorStop(0.6, '#ffc931');
    clay.addColorStop(1, '#e0a11f');
    disc(ctx, c, c, DRAWN, clay);
    disc(ctx, c - DRAWN * 0.3, c - DRAWN * 0.35, DRAWN * 0.36, '#fff3b8');
  });
  hiResTexture(textures, KEYS.hole, size, size, (ctx) => {
    disc(ctx, c + 0.4, c + 0.55, DRAWN * 0.72, 'rgba(255, 255, 255, 0.22)');
    disc(ctx, c, c, DRAWN * 0.66, 'rgba(42, 24, 56, 0.45)');
  });
}
