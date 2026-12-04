/**
 * Objetos de la vereda de plastilina (árboles, faroles, tachos y soretes), de
 * la plantilla art/source/urbanos/graficos-1.png (npm run urbanos). Si el atlas
 * no está cargado, el juego sigue con los dibujos provisionales: la lógica
 * (colisiones, huellas, lugares) es la misma.
 */
import urbanData from './urbanArt.json';

export type UrbanKind = 'tree' | 'canopy' | 'lamp' | 'bin' | 'poop';

export interface UrbanArt {
  id: string;
  kind: UrbanKind;
  /** 'urbanos': la vereda (se carga antes del nivel) · 'frente': las copas de primer plano (después). */
  atlas: 'urbanos' | 'frente';
  frame: string;
  w: number;
  h: number;
  /** Píxeles del dibujo por unidad del juego. */
  ppu: number;
  /** Punto de apoyo (px): el centro de la base. */
  foot: { x: number; y: number };
  /** Faroles: dónde está la luz (px). */
  head?: { x: number; y: number };
  /** Árboles: silueta, franjas de 3 px [y, x izquierda, x derecha] (px) de lo opaco. */
  rows?: [number, number, number][];
}

export const URBAN_ART: Record<string, UrbanArt> = Object.fromEntries((urbanData.items as unknown as UrbanArt[]).map((i) => [i.id, i]));

/** Claves de textura de los dos atlas. */
export const URBAN_KEYS = { urbanos: 'urbanos', frente: 'urbanos-frente' } as const;

export function urbanAtlasUrl(name: 'urbanos' | 'frente'): { png: string; json: string } {
  return { png: `assets/urbanos/${name}.png`, json: `assets/urbanos/${name}.json` };
}

/** Árboles de la vereda (con tronco fino: la misma huella que los de siempre). */
export const CLAY_TREES = ['arbol-amarillo', 'arbol-verde', 'arbol-rosa', 'arbol-jacaranda'];
/** Copas para el primer plano: las de los árboles de la vereda, enteras, sin tronco y fuera de foco. */
export const CLAY_CANOPIES = ['copa-amarilla', 'copa-rosa', 'copa-verde', 'copa-jacaranda'];
export const CLAY_LAMPS = ['farol-colonial', 'farol-globo', 'farol-colonial-2', 'farol-globo-2'];
export const CLAY_BINS = ['tacho-naranja', 'tacho-malla'];

/**
 * Soretes de plastilina para cada tipo de obstáculo. Cada variante del tipo
 * conserva su huella (y su colisión); sólo elige entre dos dibujos parecidos,
 * así no se repite siempre el mismo.
 */
export const CLAY_POOPS: Record<'poop' | 'giant' | 'camo', string[][]> = {
  // pila (11×5), chorizo (13×4) y montoncitos (11×4)
  poop: [
    ['sorete-rulo', 'sorete-rulo-2'],
    ['sorete-chorizo', 'sorete-bollo'],
    ['sorete-par', 'sorete-monton'],
  ],
  giant: [['sorete-gigante', 'sorete-trio']],
  // los chiquitos, escondidos debajo de las hojas
  camo: [['sorete-mini', 'sorete-piedrita']],
};

/** Número estable a partir de una posición (para variar los dibujos sin tocar el nivel). */
export function spotHash(x: number, y = 0): number {
  let h = Math.imul(Math.round(x) ^ 0x9e3779b1, 0x85ebca6b) ^ Math.imul(Math.round(y) + 0x632be5ab, 0xc2b2ae35);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 12;
  return h >>> 0;
}

/** Dibujo de plastilina para un sorete (null si el tipo no tiene). */
export function clayPoopFor(type: string, variant: number, x: number, y: number): UrbanArt | null {
  const sets = CLAY_POOPS[type as keyof typeof CLAY_POOPS];
  if (!sets) return null;
  const options = sets[Math.abs(variant) % sets.length];
  return URBAN_ART[options[spotHash(x, y) % options.length]] ?? null;
}

/**
 * Árboles de primer plano: los que están entre la cámara y la calle. Se ven
 * sólo sus copas, colgando desde arriba de la pantalla (el tronco quedaría
 * cruzando la vereda y taparía los soretes): entran y salen con la cámara, más
 * rápido que el resto (parallax), y nunca tapan la vereda. Como están pegadas
 * al lente se ven fuera de foco (el dibujo ya viene desenfocado), más grandes
 * y a contraluz. Pocos, y sólo en los barrios arbolados.
 */
export const FOREGROUND_TREES = {
  /** Cada cuánto (unidades del recorrido) aparece uno, por barrio. */
  barrios: { versalles: [1400, 2400] } as Record<string, [number, number]>,
  parallax: 1.32,
  /** Cuánto más grandes que en la vereda (están más cerca de la cámara). */
  scale: 1.5,
  /** Fila (y) hasta donde baja la copa: tapa cielo y techos, nunca la vereda (que empieza en 128). */
  bottomY: 86,
  /** Más oscuras: están a contraluz, entre la cámara y la calle. */
  shade: 0x9aa1ae,
  /** Cuánto se corren las hojas de abajo al mecerse (unidades). */
  sway: 1.6,
  /** Lejos de las esquinas (no tapan los semáforos). */
  avoidCrossing: 420,
};
