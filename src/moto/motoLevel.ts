import { buildLevel } from '../world/levelBuilder';
import { levelHouses } from '../world/houses/levelHouses';
import type { PlacedHouse } from '../world/houses/housePlan';
import { buildCourse, type Course } from './motoCourse';

/** Por dónde va el reparto de prueba: las casas y las esquinas son las del primer nivel de Palermo. */
export const MOTO_LEVEL = { barrioId: 'palermo', levelIndex: 0, seed: 5120 };

export interface MotoLevel {
  course: Course;
  houses: PlacedHouse[];
  corners: { x0: number; x1: number; street?: string }[];
  /** Dónde está la puerta del cliente. */
  door: number;
}

export function motoLevel(seed = MOTO_LEVEL.seed): MotoLevel {
  const built = buildLevel(MOTO_LEVEL);
  const { layout } = built;
  const corners = layout.crossings.map(({ x0, x1, street }) => ({ x0, x1, street }));
  const door = layout.crossStreetX - 330;
  return { course: buildCourse(door - 60, corners, seed), houses: levelHouses(built), corners, door };
}
