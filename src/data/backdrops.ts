import type { BackdropPack } from '../world/backdrop/backdropPack';
import type { ScalePreset } from '../world/backdrop/backdropMath';
import aguaribay01 from './backdrops/aguaribay-01.json';

/**
 * Fondos por capas (dibujos de tramos de cuadra, ver art/README.md, "Fondos
 * por capas"). Cada uno sale de un paquete convertido con `npm run fondos`:
 * las imágenes van en public/assets/fondos/<tramo>/ y sus medidas, en
 * src/data/backdrops/<tramo>.json.
 *
 * Por ahora se ven en la escena de prueba (?prueba=fondo) y, para probarlos en
 * un nivel, con ?fondo=<id> (por ejemplo ?level=versalles-1&fondo=aguaribay).
 */

/** Factores de parallax de las capas de atrás (1 = se mueve con la calle, 0 = quieto). */
export interface ParallaxFactors {
  sky: number;
  city: number;
  rearTrees: number;
}

/** Árbol propio del tramo (el que está plantado delante de una casa, por ejemplo). */
export interface BackdropTreeSpot {
  /** Posición a lo largo del tramo, en píxeles del dibujo. */
  x: number;
  /** Profundidad del pie, en unidades del juego (128 = contra las casas, 209 = junto al cordón). */
  y: number;
  flip?: boolean;
}

export interface BackdropDef {
  id: string;
  name: string;
  pack: BackdropPack;
  /** Carpeta de las imágenes (dentro de public/). */
  dir: string;
  /** Calles que se dibujan con este fondo cuando se lo pide en un nivel. */
  streets: string[];
  parallax: ParallaxFactors;
  /** Escala con la que se juega (la escena de prueba muestra las otras con B). */
  defaultScale: ScalePreset;
  /**
   * Árboles del tramo. En la escena de prueba están todos; en los niveles sólo
   * los que quedan detrás de la zona donde se camina (los árboles del cordón
   * los sigue poniendo el nivel, con sus colisiones de siempre).
   */
  trees: BackdropTreeSpot[];
}

export const BACKDROPS: Record<string, BackdropDef> = {
  aguaribay: {
    id: 'aguaribay',
    name: 'PASAJE AGUARIBAY',
    // El JSON lo escribe el conversor (tests/backdrop.test.ts revisa que tenga la forma de BackdropPack).
    pack: aguaribay01 as unknown as BackdropPack,
    dir: 'assets/fondos/aguaribay-01/',
    streets: ['PASAJE AGUARIBAY'],
    // Los que propone el paquete (README_PARA_CLAUDE.md): cielo casi quieto, ciudad lenta, copas a mitad de camino.
    parallax: { sky: 0.05, city: 0.18, rearTrees: 0.4 },
    // Decidido el 29 de noviembre de 2026: la escala realista. Las puertas miden lo que
    // medirían al lado del pibe, así se ve como un chico de 1,35 m; casi no se ve el cielo.
    // (Con la de encuadre se veían las casas enteras, pero el pibe parecía de 1,83 m.)
    defaultScale: 'realista',
    trees: [
      // El de la maqueta del paquete: delante de la casa blanca, contra la fachada.
      { x: 430, y: 133 },
      // En el medio de la vereda: se puede pasar por delante o por detrás.
      { x: 1250, y: 176 },
      // Junto al cordón, donde los pone el nivel.
      { x: 1900, y: 209, flip: true },
    ],
  },
};

export const DEFAULT_BACKDROP = 'aguaribay';

/** Fondo pedido por nombre (o undefined si no existe). */
export function getBackdrop(id: string | null | undefined): BackdropDef | undefined {
  return id ? BACKDROPS[id] : undefined;
}
