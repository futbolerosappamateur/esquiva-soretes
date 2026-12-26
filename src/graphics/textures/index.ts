import Phaser from 'phaser';
import { generateCrossingTextures } from './crossingTextures';
import { generateEffectTextures } from './effectTextures';
import { generateEnvironmentTextures } from './environmentTextures';
import { generateEnvironmentVariants } from './environmentVariants';
import { generateFacadeTextures } from './facadeTextures';
import { generateHudTextures } from './hudTextures';
import { generateNpcActorTextures } from './npcActorTextures';
import { generateNpcTextures } from './npcTextures';
import { generateObstacleTextures } from './obstacleTextures';
import { generatePropTextures } from './propTextures';
import { generateUiTextures } from './uiTextures';

/**
 * Genera todos los gráficos provisionales del juego por código, menos el
 * personaje, que se arma recién si no llega su dibujo (applyPlayerCharacter).
 * Para pasar a sprites definitivos: declararlos en assets/manifest.ts (al
 * cargarse, reemplazan al provisional de la misma clave).
 */
export interface TextureStep {
  label: string;
  /** Las casas de antes: sólo hacen falta para comparar con ?casas=pixel (las de plastilina las pide cada escena, world/houses). */
  pixelHouses?: boolean;
  run: (t: Phaser.Textures.TextureManager) => void;
}

export const TEXTURE_STEPS: TextureStep[] = [
  { label: 'Soretes de todos los tamaños', run: generateObstacleTextures },
  { label: 'Baldosas flojas y adoquines', run: generateEnvironmentTextures },
  { label: 'Fachadas de San Telmo', pixelHouses: true, run: generateFacadeTextures },
  { label: 'Árboles, faroles y autos', run: generatePropTextures },
  { label: 'Semáforos, taxis y colectivos', run: generateCrossingTextures },
  { label: 'Prendiendo las luces de la noche', run: (t) => generateEnvironmentVariants(t) },
  { label: 'Vecinos y perros', run: generateNpcTextures },
  { label: 'El portero y su escoba', run: generateNpcActorTextures },
  { label: 'Moscas y olores', run: generateEffectTextures },
  { label: 'Botones y carteles', run: generateUiTextures },
  { label: 'Monedas y estrellitas', run: generateHudTextures },
];
