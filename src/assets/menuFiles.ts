import { saveStore } from '../core/save';
import { ANIMAL_ART, animalArtUrl } from '../data/animals';
import { getCharacter } from '../data/characters';
import { houseFile, MENU_HOUSES } from '../data/houses';
import { PLAYER_LOOKS, playerSheetFiles } from '../data/playerArt';
import { urbanAtlasUrl } from '../data/urban';
import { detectArtScale } from '../graphics/renderScaleDetect';
import { ASSET_MANIFEST } from './manifest';

/**
 * Todo lo que baja el juego para abrir el menú, que después carga BootScene. No
 * depende de Phaser: lo pide start.ts mientras llega el motor. Lo que más pesa
 * va primero, para que no quede bajando solo al final.
 */
export function menuFiles(): string[] {
  const scale = detectArtScale([4, 6]);
  const look = getCharacter(saveStore.get().selectedCharacter).lookId;
  return [
    urbanAtlasUrl('urbanos').image,
    ...(PLAYER_LOOKS.includes(look) ? Object.values(playerSheetFiles(look, 0, scale)) : []),
    ...MENU_HOUSES.map((id) => houseFile(id, false, scale)),
    animalArtUrl(ANIMAL_ART.paloma).png,
    ...ASSET_MANIFEST.filter((e) => e.group === 'menu').map((e) => e.url),
  ];
}
