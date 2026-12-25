/**
 * Los archivos del mapa de plastilina (scripts/mapa → npm run mapa): la base (el
 * río y la provincia), los barrios repartidos en cinco hojas y los barquitos.
 */
export const CITY_ART = {
  base: 'mapa-base',
  barrios: ['mapa-barrios-1', 'mapa-barrios-2', 'mapa-barrios-3', 'mapa-barrios-4', 'mapa-barrios-5'],
  things: 'mapa-cosas',
} as const;

export const CITY_ATLASES: readonly string[] = [...CITY_ART.barrios, CITY_ART.things];

/** Todo lo que se baja de un dibujo, en un detalle (4 o 6). */
export function cityFiles(key: string, scale: number): { image: string; atlas?: string } {
  const path = `assets/mapa/${key.slice('mapa-'.length)}@${scale}`;
  return { image: `${path}.webp`, ...(CITY_ATLASES.includes(key) ? { atlas: `${path}.json` } : {}) };
}
