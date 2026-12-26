import type Phaser from 'phaser';
import { applySmoothFilter } from '../../assets/AssetLoader';
import { atlasData } from '../../assets/atlasData';
import { CITY_ART, CITY_ATLASES, cityFiles } from '../../data/cityFiles';
import { detectArtScale } from '../../graphics/renderScaleDetect';

/**
 * El mapa de plastilina no se baja al abrir el juego: el menú lo va trayendo a
 * la memoria del navegador (assets/prefetch.ts), el mapa lo carga al abrirse y,
 * cuando empieza un nivel, se suelta (son varios MB de la placa de video).
 */
const KEYS: readonly string[] = [CITY_ART.base, ...CITY_ATLASES];

let scale = 0;
const artScale = (): number => (scale ||= detectArtScale([4, 6]));

/** Pone a bajar lo que falte. Va en el preload del mapa. */
export function queueCityArt(scene: Phaser.Scene): void {
  for (const key of KEYS) {
    if (scene.textures.exists(key)) continue;
    const { image, atlas } = cityFiles(key, artScale());
    if (atlas) scene.load.atlas(key, image, atlasData(atlas));
    else scene.load.image(key, image);
  }
}

/** ¿Está todo? De paso, les pone el filtro suave. */
export function cityArtReady(textures: Phaser.Textures.TextureManager): boolean {
  if (!KEYS.every((key) => textures.exists(key))) return false;
  // Los atlas traen su escala en el .json; la base es una imagen sola.
  textures.get(CITY_ART.base).customData = { meta: { displayScale: 1 / artScale(), smooth: true } };
  for (const key of KEYS) applySmoothFilter(textures.get(key));
  return true;
}

/** Los límites de los barrios (datos abiertos de la Ciudad). */
export const CITY_GEO = { key: 'caba-barrios', url: 'data/caba-barrios.geojson' } as const;

/** Todo lo que baja el mapa, para adelantarlo mientras se mira el menú. */
export const cityMapFiles = (): string[] => [CITY_GEO.url, ...KEYS.map((key) => cityFiles(key, artScale()).image)];

/** Libera el mapa (al empezar un nivel). */
export function dropCityArt(textures: Phaser.Textures.TextureManager): void {
  for (const key of KEYS) if (textures.exists(key)) textures.remove(key);
}
