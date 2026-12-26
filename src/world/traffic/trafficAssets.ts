import type Phaser from 'phaser';
import { atlasData } from '../../assets/atlasData';
import { URBAN_KEYS, urbanAtlasUrl } from '../../data/urban';

/**
 * Atlas de los objetos de plastilina de la vereda: 'urbanos' se pide en el
 * preload del nivel (los árboles, faroles y soretes se ven desde el primer
 * cuadro) y 'frente' (los árboles de primer plano) se baja después, sin frenar
 * el nivel. Devuelve si quedó algo para bajar.
 */
export function queueUrbanAtlas(scene: Phaser.Scene, name: 'urbanos' | 'frente'): boolean {
  const key = URBAN_KEYS[name];
  if (scene.textures.exists(key)) return false;
  const url = urbanAtlasUrl(name);
  scene.load.atlas(key, url.image, atlasData(url.atlas));
  return true;
}
