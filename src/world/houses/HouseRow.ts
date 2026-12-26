import type Phaser from 'phaser';
import { DEPTH, LAYOUT } from '../../config/constants';
import { multiplyColor } from '../../graphics/color';
import { addHouse, dropOtherHouses, houseKey, queueHouses } from './houseArt';
import type { PlacedHouse } from './housePlan';

/** El dibujo de una casa en la lista de lo que se esconde fuera de cámara. */
interface Slot {
  obj: Phaser.GameObjects.Image;
}

export interface HouseRowOptions {
  night: boolean;
  /** Color de la hora (de noche los dibujos ya lo traen). */
  tint: number;
  /** Anota un dibujo para esconderlo cuando queda fuera de cámara. */
  track: (img: Phaser.GameObjects.Image, x0: number, x1: number) => Slot;
  /** Con cuánta anticipación se baja una casa (unidades). */
  ahead?: number;
}

/** Jugando: cinco pantallas, que se pueden recorrer corriendo. */
const AHEAD = 2400;
const FADE_MS = 180;

/**
 * La fila de casas de un nivel. Los dibujos se bajan de a poco, a medida que
 * se acercan; hasta que llega el suyo, cada casa es una pared lisa.
 */
export class HouseRow {
  private waiting: { house: PlacedHouse; key: string; depth: number; slot: Slot }[] = [];
  private readonly asked = new Set<string>();

  constructor(
    private readonly scene: Phaser.Scene,
    houses: readonly PlacedHouse[],
    private readonly opts: HouseRowOptions,
  ) {
    const { textures } = scene;
    dropOtherHouses(textures, new Set(houses.map((h) => houseKey(h.id, opts.night))));
    houses.forEach((house, i) => {
      const key = houseKey(house.id, opts.night);
      // Cada una se monta apenas sobre la anterior.
      const depth = DEPTH.facades + i * 0.001;
      const ready = textures.exists(key);
      const slot = opts.track(this.draw(house, depth, ready), house.x, house.x + house.width);
      if (!ready) this.waiting.push({ house, key, depth, slot });
    });
  }

  private draw(house: PlacedHouse, depth: number, ready: boolean): Phaser.GameObjects.Image {
    const { night, tint } = this.opts;
    const img = addHouse(this.scene, house.id, night, house.x, LAYOUT.facadeBaseY).setDepth(depth);
    if (!ready) return img.setTint(multiplyColor(img.tintTopLeft, tint));
    return night ? img : img.setTint(tint);
  }

  /** Pide las que se acercan y pone las que llegaron. */
  update(scrollX: number): void {
    if (this.waiting.length === 0) return;
    const { scene, opts } = this;
    const near: string[] = [];
    this.waiting = this.waiting.filter((w) => {
      if (scene.textures.exists(w.key)) {
        this.swap(w);
        return false;
      }
      if (!this.asked.has(w.key) && w.house.x < scrollX + (opts.ahead ?? AHEAD) && w.house.x + w.house.width > scrollX) {
        this.asked.add(w.key);
        near.push(w.house.id);
      }
      return true;
    });
    if (near.length && queueHouses(scene, near, opts.night) > 0 && !scene.load.isLoading()) scene.load.start();
  }

  private swap({ house, depth, slot }: (typeof this.waiting)[number]): void {
    const plain = slot.obj;
    const img = this.draw(house, depth, true).setVisible(plain.visible);
    slot.obj = img;
    if (!plain.visible) {
      plain.destroy();
      return;
    }
    // Se está viendo: aparece de a poco sobre la pared lisa.
    img.setAlpha(0);
    this.scene.tweens.add({ targets: img, alpha: 1, duration: FADE_MS, onComplete: () => plain.destroy() });
  }

  /** Cuántas esperan su dibujo (para las pruebas). */
  get pending(): number {
    return this.waiting.length;
  }
}
