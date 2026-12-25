import Phaser from 'phaser';
import { HOUSES, HOUSE_HEIGHT } from '../../data/houses';
import { displayScaleOf } from '../../graphics/renderScale';
import { detectArtScale } from '../../graphics/renderScaleDetect';

/**
 * Los dibujos de las casas de plastilina. No se bajan al abrir el juego: cada
 * escena pide las suyas, y las de noche son otras imágenes (con las luces
 * prendidas).
 */
const PREFIX = 'casa-';

export const houseKey = (id: string, night: boolean): string => `${PREFIX}${id}${night ? '-noche' : ''}`;

let scale = 0;
const artScale = (): number => (scale ||= detectArtScale([4, 6]));

/** Pone a bajar las casas que todavía no están. Devuelve cuántas. */
export function queueHouses(scene: Phaser.Scene, ids: Iterable<string>, night: boolean): number {
  let n = 0;
  for (const id of new Set(ids)) {
    const key = houseKey(id, night);
    if (scene.textures.exists(key)) continue;
    scene.load.image(key, `assets/fachadas/${id}${night ? '-noche' : ''}@${artScale()}.webp`);
    n++;
  }
  return n;
}

/**
 * Una casa apoyada en la vereda, con su borde izquierdo en x. Si el dibujo
 * todavía no llegó, es una pared lisa de su color y su alto.
 */
export function addHouse(scene: Phaser.Scene, id: string, night: boolean, x: number, baseY: number): Phaser.GameObjects.Image {
  const key = houseKey(id, night);
  const art = HOUSES[id];
  if (!scene.textures.exists(key)) {
    const color = Phaser.Display.Color.HexStringToColor(art.wall).color;
    return scene.add.image(x, baseY, '__WHITE').setOrigin(0, 1).setDisplaySize(art.w, art.top).setTint(color);
  }
  const texture = scene.textures.get(key);
  if (displayScaleOf(texture) === 1) {
    // Recién llegada: filtro suave y cuántos píxeles tiene por unidad.
    texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    texture.customData = { meta: { displayScale: HOUSE_HEIGHT / texture.getSourceImage().height, smooth: true } };
  }
  return scene.add.image(x, baseY, key).setOrigin(0, 1).setScale(displayScaleOf(texture));
}

/** Libera las casas que no están en la lista: las de otro barrio o las de otra hora (son varios MB de memoria). */
export function dropOtherHouses(textures: Phaser.Textures.TextureManager, keep: ReadonlySet<string>): void {
  for (const key of textures.getTextureKeys()) if (key.startsWith(PREFIX) && !keep.has(key)) textures.remove(key);
}
