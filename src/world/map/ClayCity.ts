import Phaser from 'phaser';
import { displayScaleOf } from '../../graphics/renderScale';
import { clayTint, type BarrioVisual } from './barrioColors';
import { CITY_ART } from '../../data/cityFiles';
import type { CityView, MapPlacement } from './cityView';
import { CITY_FRAME, type ProjectedMap } from './geo';

/** El barrio elegido se levanta, con su sombra y un borde amarillo que late (unidades de pantalla, a cualquier zoom). */
const LIFT = { up: 1.6, rim: [1.1, 1.7], shadow: { x: 1.4, y: 2.6, alpha: 0.42 } } as const;
const RIM_COPIES = 12;
const RIM_COLORS = { rest: 0xffd23f, bright: 0xfff0b0 } as const;
/** Cuánto se infla una pieza al destrabarse. */
const POP = 0.2;

/** Los barquitos: por dónde andan (medido desde la esquina de la ciudad), cuánto van y vienen, y en cuántos segundos. */
const BOATS = [
  { frame: 'lancha', x: 224, y: 92, range: 18, seconds: 24 },
  { frame: 'velero', x: 268, y: 146, range: 12, seconds: 32 },
  { frame: 'velero', x: 132, y: -8, range: 16, seconds: 28 },
  { frame: 'velero', x: 330, y: 20, range: 14, seconds: 36 },
] as const;
const BOAT_SIZE = 0.62;

interface Piece {
  image: Phaser.GameObjects.Image;
  x: number;
  y: number;
  /** Escala de su dibujo. */
  scale: number;
}

/**
 * El mapa de plastilina: abajo el río y la provincia, y encima cada barrio, una
 * pieza suelta casi blanca que acá se tiñe según su estado. Los cuadros de las
 * piezas ocupan el mapa entero (recortados), así que se ubican solos.
 */
export class ClayCity implements CityView {
  private readonly root: Phaser.GameObjects.Container;
  private readonly pieces: Piece[];
  private readonly shadow: Phaser.GameObjects.Image;
  private readonly rim: Phaser.GameObjects.Image[];
  private selected = -1;
  private zoom = 1;
  /** Lo que late el borde (0 a 1). */
  private pulse = 0;

  /** `centers`: el punto más adentro de cada barrio (desde ahí se infla). `colors`: el color de cada uno. */
  constructor(
    scene: Phaser.Scene,
    map: ProjectedMap,
    centers: readonly { x: number; y: number }[],
    private readonly colors: readonly string[],
  ) {
    const base = scene.add.image(0, 0, CITY_ART.base).setOrigin(0, 0);
    base.setScale(displayScaleOf(base.texture));
    const sheets = new Map<string, string>();
    for (const key of CITY_ART.barrios) for (const name of scene.textures.get(key).getFrameNames()) sheets.set(name, key);
    this.pieces = map.barrios.map((b, i) => {
      const { x, y } = centers[i];
      const image = scene.add.image(x, y, sheets.get(b.key) ?? CITY_ART.barrios[0], b.key).setOrigin(x / map.width, y / map.height);
      const scale = displayScaleOf(image.texture);
      return { image: image.setScale(scale), x, y, scale };
    });
    const silhouette = (color: number) => scene.add.image(0, 0, CITY_ART.barrios[0]).setTintFill(color).setVisible(false);
    this.shadow = silhouette(0x120c18).setAlpha(LIFT.shadow.alpha);
    this.rim = Array.from({ length: RIM_COPIES }, () => silhouette(RIM_COLORS.rest));
    this.root = scene.add.container(0, 0, [base, ...this.pieces.map((p) => p.image), ...BOATS.map((b) => this.launch(scene, b)), this.shadow, ...this.rim]);
    scene.tweens.addCounter({
      from: 0,
      to: 1,
      duration: 460,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
      onUpdate: (t) => {
        this.pulse = t.getValue() ?? 0;
        this.lift();
      },
    });
  }

  private launch(scene: Phaser.Scene, { frame, x, y, range, seconds }: (typeof BOATS)[number]): Phaser.GameObjects.Image {
    const boat = scene.add.image(CITY_FRAME.margin + x, CITY_FRAME.marginY + y, CITY_ART.things, frame);
    boat.setScale(BOAT_SIZE * displayScaleOf(boat.texture)).setAngle(-3);
    // Va y viene, dándose vuelta en cada punta, y cabecea con las olas.
    scene.tweens.add({ targets: boat, x: boat.x + range, duration: seconds * 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', onYoyo: () => boat.setFlipX(true), onRepeat: () => boat.setFlipX(false) });
    scene.tweens.add({ targets: boat, angle: 3, y: boat.y - 0.6, duration: 1300 + x * 2, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    return boat;
  }

  paint(visuals: BarrioVisual[]): void {
    visuals.forEach((v, i) => {
      const { image, scale } = this.pieces[i];
      image.setTint(clayTint(this.colors[i], v)).setScale(scale * (1 + POP * Math.sin(Math.PI * (v.unlockT ?? 0))));
    });
  }

  select(index: number): void {
    if (index === this.selected) return;
    const before = this.pieces[this.selected];
    before?.image.setPosition(before.x, before.y);
    this.selected = index;
    const { image } = this.pieces[index];
    for (const copy of [this.shadow, ...this.rim]) {
      copy.setTexture(image.texture.key, image.frame.name).setOrigin(image.originX, image.originY).setVisible(true);
      this.root.bringToTop(copy);
    }
    this.root.bringToTop(image);
    this.lift();
  }

  place({ x, y, zoom }: MapPlacement): void {
    this.root.setPosition(x, y).setScale(zoom);
    this.zoom = zoom;
    this.lift();
  }

  /** Acomoda la pieza elegida, su sombra y su borde. */
  private lift(): void {
    const piece = this.pieces[this.selected];
    if (!piece) return;
    const u = 1 / this.zoom;
    const { image, x } = piece;
    const y = piece.y - LIFT.up * u;
    image.setPosition(x, y);
    this.shadow.setPosition(x + LIFT.shadow.x * u, y + (LIFT.up + LIFT.shadow.y) * u).setScale(image.scaleX);
    const r = Phaser.Math.Linear(LIFT.rim[0], LIFT.rim[1], this.pulse) * u;
    const from = Phaser.Display.Color.ValueToColor(RIM_COLORS.rest);
    const to = Phaser.Display.Color.ValueToColor(RIM_COLORS.bright);
    const c = Phaser.Display.Color.Interpolate.ColorWithColor(from, to, 100, this.pulse * 100);
    const color = Phaser.Display.Color.GetColor(c.r, c.g, c.b);
    this.rim.forEach((copy, k) => {
      const a = (k / RIM_COPIES) * Math.PI * 2;
      copy.setPosition(x + Math.cos(a) * r, y + Math.sin(a) * r).setScale(image.scaleX).setTintFill(color);
    });
  }
}
