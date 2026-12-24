import type Phaser from 'phaser';
import { DEPTH, LAYOUT } from '../../config/constants';
import { TEX } from '../../graphics/keys';
import { displayScaleOf, fitToTexture } from '../../graphics/renderScale';
import { groundPieces, STREET_LAP, type GroundSpan } from './groundMath';

/** Un pedazo de piso ya dibujado y de dónde a dónde llega (para esconderlo fuera de cámara). */
export interface GroundImage {
  img: Phaser.GameObjects.Image;
  x0: number;
  x1: number;
}

/**
 * La calle que cruza en una esquina. El dibujo de plastilina llega hasta la
 * calle principal, y arriba de todo trae lo que se ve a lo lejos; el
 * provisional empieza en `top` y tapa también un pedazo de la calle principal.
 */
export function addCornerStreet(scene: Phaser.Scene, key: string, x: number, top: number): Phaser.GameObjects.Image {
  const img = fitToTexture(scene.add.image(x, top, key)).setOrigin(0).setDepth(DEPTH.groundOverlay + 1);
  return displayScaleOf(img.texture) === 1 ? img : img.setY(LAYOUT.streetTop - img.displayHeight);
}

/**
 * Vereda, cordón y calle de plastilina (scripts/suelo/generar-suelo.mjs), con
 * las sombras ya dibujadas. Devuelve null si los dibujos no se cargaron: quien
 * llama usa el piso provisional.
 */
export function addClayGround(scene: Phaser.Scene, sidewalk: GroundSpan[], street: GroundSpan, tint = 0xffffff): GroundImage[] | null {
  if (!scene.textures.exists(TEX.claySidewalk) || !scene.textures.exists(TEX.clayStreet)) return null;
  const strip = (key: string, span: GroundSpan, y: number, depth: number): GroundImage[] => {
    const scale = displayScaleOf(scene.textures.get(key));
    return groundPieces(span).map(({ x, from, to }) => {
      const img = scene.add.image(x, y, key).setOrigin(0).setScale(scale).setDepth(depth);
      // El recorte va en píxeles del dibujo.
      img.setCrop(from / scale, 0, (to - from) / scale, img.height);
      if (tint !== 0xffffff) img.setTint(tint);
      return { img, x0: x + from, x1: x + to };
    });
  };
  return [
    // La calle, apenas más abajo que la vereda: el cordón le tapa las primeras unidades.
    ...strip(TEX.clayStreet, street, LAYOUT.streetTop - STREET_LAP, DEPTH.ground - 1),
    ...sidewalk.flatMap((span) => strip(TEX.claySidewalk, span, LAYOUT.sidewalkTop, DEPTH.ground)),
  ];
}
