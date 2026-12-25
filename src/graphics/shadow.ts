import type Phaser from 'phaser';
import { DEPTH } from '../config/constants';
import { TEX } from './keys';
import { displayScaleOf } from './renderScale';

/**
 * Sombra redonda y suave en el piso, bajo los que están parados o caminando.
 * A tamaño 1 es la de un personaje (unas 16 × 6 unidades).
 */
export function addShadow(scene: Phaser.Scene, x: number, y: number, sizeX = 1, sizeY = sizeX): Phaser.GameObjects.Image {
  const img = scene.add.image(x, y, TEX.softShadow).setAlpha(0.3).setDepth(DEPTH.shadow);
  return img.setScale(sizeX * displayScaleOf(img.texture), sizeY * displayScaleOf(img.texture));
}
