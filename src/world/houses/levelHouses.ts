import { houseSetFor } from '../../data/houses';
import { billboardRoom } from '../ads/adPlan';
import { streetCover } from '../clayTrees';
import type { BuiltLevel } from '../levelBuilder';
import { generateMenuLayout } from '../LevelGenerator';
import type { LevelLayout } from '../LevelLayout';
import { THEMES } from '../themes';
import { planHouses, type PlacedHouse } from './housePlan';

/** Las casas de un nivel: siempre las mismas, y con lugar para las carteleras donde no las tape un árbol ni un farol. */
export function levelHouses({ layout, seed, theme }: BuiltLevel): PlacedHouse[] {
  return planHouses(layout, houseSetFor(theme.id), seed, billboardRoom(layout, streetCover(layout, seed)));
}

const MENU = { theme: 'san-telmo', seed: 20241116 };

/** La vereda que pasa por detrás del menú, con sus casas. */
export function menuStreet(): { layout: LevelLayout; houses: PlacedHouse[]; skyColor: number } {
  const theme = THEMES[MENU.theme];
  const layout = generateMenuLayout(theme, MENU.seed);
  return { layout, houses: planHouses(layout, houseSetFor(theme.id), MENU.seed), skyColor: theme.skyColor };
}
