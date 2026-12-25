/**
 * Los personajes que se juegan con dibujo de plastilina. Cada uno trae tres
 * hojas en public/assets/characters (zapatillas limpias, una sucia y las dos
 * sucias) con los nombres de cuadro del juego, y un retrato para elegirlo.
 *
 * Los retratos se bajan al abrir el juego; las hojas, sólo las del personaje
 * elegido (ver graphics/characterTextures.ts). A quien no esté en estas listas
 * lo dibuja el código (graphics/characterLooks.ts).
 */

/** Los que vienen de láminas dibujadas (scripts/sprites → npm run sprites). */
export const DRAWN_LOOKS: readonly string[] = ['pibe', 'piba', 'skater'];
/** Los que se modelan por programa (scripts/gente → npm run personajes). */
export const MODELED_LOOKS: readonly string[] = ['runner', 'portero', 'vieja', 'paseador', 'policia'];
export const PLAYER_LOOKS: readonly string[] = [...DRAWN_LOOKS, ...MODELED_LOOKS];
/** Los que tienen retrato: todos ellos y el vecino que todavía no se puede jugar. */
export const PORTRAIT_LOOKS: readonly string[] = [...PLAYER_LOOKS, 'neighbor'];

/** Cuántas zapatillas embarradas lleva cada hoja. */
export const DIRT_LEVELS = [0, 1, 2] as const;

export const playerSheetKey = (look: string, dirt: number): string => `char-${look}-${dirt}`;
/** Clave de la textura del retrato de un look. */
export const portraitKey = (look: string): string => `char-${look}-portrait`;

/** Los archivos de una hoja, en el detalle pedido (píxeles por unidad). */
export function playerSheetFiles(look: string, dirt: number, scale: number): { image: string; atlas: string } {
  const base = `assets/characters/${look}-${dirt}@${scale}`;
  return { image: `${base}.webp`, atlas: `${base}.json` };
}
