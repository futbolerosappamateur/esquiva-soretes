import type Phaser from 'phaser';
import { TEX } from '../../graphics/keys';
import type { BarrioVisual } from './barrioColors';
import type { CityView, MapPlacement } from './cityView';
import { rasterizeMap, scaleProjected, type ProjectedMap } from './geo';
import { MapRenderer } from './MapRenderer';

interface Level {
  zoom: number;
  key: string;
  renderer: MapRenderer;
}

/** Pasos de la animación de desbloqueo: repintar el mapa entero cuesta, no se hace en cada cuadro. */
const UNLOCK_STEPS = 8;

/**
 * El mapa pixelado, para cuando los dibujos de plastilina (o los datos
 * geográficos) no llegaron: una imagen por cada nivel de zoom, sin antialias.
 */
export class PixelCity implements CityView {
  private readonly image: Phaser.GameObjects.Image;
  private readonly outline: Phaser.GameObjects.Image;
  private readonly levels = new Map<number, Level>();
  private visuals: BarrioVisual[];
  private painted = '';
  private selected = 0;
  private at: MapPlacement;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly map: ProjectedMap,
    private readonly zooms: readonly number[],
  ) {
    this.visuals = map.barrios.map(() => ({ status: 'locked' }));
    this.at = { x: 0, y: 0, zoom: zooms[0] };
    this.image = scene.add.image(0, 0, '__WHITE').setOrigin(0, 0);
    this.outline = scene.add.image(0, 0, '__WHITE').setOrigin(0, 0).setVisible(false);
    scene.tweens.add({ targets: this.outline, alpha: 0.45, duration: 420, yoyo: true, repeat: -1 });
  }

  private level(zoom: number): Level {
    let lv = this.levels.get(zoom);
    if (!lv) {
      const map = scaleProjected(this.map, zoom);
      const key = `${TEX.mapBase}-z${this.zooms.indexOf(zoom)}`;
      lv = { zoom, key, renderer: new MapRenderer(this.scene.textures, key, map, rasterizeMap(map)) };
      this.levels.set(zoom, lv);
      this.compose(lv);
    }
    return lv;
  }

  private compose({ renderer, zoom }: Level): void {
    renderer.compose(this.visuals);
    if (this.map.provisional) return;
    const { width, height } = renderer.map;
    renderer.decorate([
      { text: 'RÍO DE LA PLATA', x: width - 110 * zoom, y: Math.round(height * 0.35), color: '#cfe3ff' },
      { text: 'PROVINCIA DE BUENOS AIRES', x: Math.round(110 * zoom), y: Math.round(height * 0.62), color: '#c9d6b8' },
    ]);
  }

  paint(visuals: BarrioVisual[]): void {
    this.visuals = visuals.map((v) => (v.unlockT === undefined ? v : { ...v, unlockT: Math.round(v.unlockT * UNLOCK_STEPS) / UNLOCK_STEPS }));
    const key = JSON.stringify(this.visuals);
    if (key === this.painted) return;
    this.painted = key;
    this.levels.forEach((lv) => this.compose(lv));
  }

  select(index: number): void {
    this.selected = index;
    this.place(this.at);
  }

  place(at: MapPlacement): void {
    this.at = at;
    // El nivel dibujado más parecido al zoom de ahora (mientras se acerca, se estira un poco).
    const lv = this.level(this.zooms.reduce((best, z) => (Math.abs(z - at.zoom) < Math.abs(best - at.zoom) ? z : best)));
    const k = at.zoom / lv.zoom;
    const [x, y] = [Math.round(at.x), Math.round(at.y)];
    this.image.setTexture(lv.key).setPosition(x, y).setScale(k);
    const spot = this.outlineOf(lv);
    this.outline.setVisible(spot !== null);
    if (spot) this.outline.setTexture(spot.key).setPosition(x + spot.x * k, y + spot.y * k).setScale(k);
  }

  private outlineOf(lv: Level): { key: string; x: number; y: number } | null {
    const key = `map-sel-${this.zooms.indexOf(lv.zoom)}-${this.selected}`;
    const { textures } = this.scene;
    if (!textures.exists(key)) {
      const out = lv.renderer.outlineCanvas(this.selected, '#ffd23f');
      const tex = out && textures.addCanvas(key, out.canvas);
      if (!out || !tex) return null;
      tex.customData = { x: out.x, y: out.y };
    }
    const { x, y } = textures.get(key).customData as { x: number; y: number };
    return { key, x, y };
  }
}
