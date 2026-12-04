/**
 * Árboles animados de la vereda (npm run arboles, de art/source/arboles/).
 * Los de brisa se mecen siempre. Los de evento están quietos hasta que entran
 * en la pantalla: ahí asoma un pájaro, trepa un gato o se posa una paloma, y
 * al rato (si el dibujo lo pide) vuelve a pasar.
 *
 * Son sólo dibujo: el lugar del árbol y su colisión son los del nivel. Cada
 * nivel usa unos pocos (TREE_TUNING) y se bajan en segundo plano; hasta que
 * llegan, en su lugar queda el árbol quieto de siempre. Junto a ellos siguen
 * los árboles quietos cuyo dibujo no tiene brisa en ese nivel.
 */
import type { SfxName } from '../audio/sfx';
import treeData from './treeArt.json';

export type AnimatedTreeKind = 'brisa' | 'evento';

export interface AnimatedTreeArt {
  id: string;
  tipo: AnimatedTreeKind;
  /** Clave de la textura (atlas) en Phaser. */
  key: string;
  file: string;
  /** Los cuadros en el orden en que se ven (un mismo cuadro puede estar más de una vez). */
  frames: string[];
  /** Duración de cada cuadro (ms). */
  ms: number;
  /** Los de brisa se repiten sin parar; los eventos arrancan cuando el árbol entra en la pantalla. */
  loop: boolean;
  /** Eventos: segundos quieto en el último cuadro antes de volver a empezar (sin esto, pasa una sola vez). */
  repite?: number;
  /** Lienzo común de los cuadros (px): el pie está en el centro, así se pueden dar vuelta. */
  w: number;
  h: number;
  /** Píxeles del dibujo por unidad del juego. */
  ppu: number;
  foot: { x: number; y: number };
  /** Silueta de todos los cuadros juntos: franjas de 3 px [y, x izquierda, x derecha]. */
  rows: [number, number, number][];
  /** El árbol quieto de la vereda con el mismo dibujo (el de brisa lo reemplaza en el nivel). */
  gemelo?: string;
  /** Cuadro → sonido (en los eventos). */
  sonidos?: Record<string, SfxName>;
}

export const ANIMATED_TREES: Record<string, AnimatedTreeArt> = Object.fromEntries(
  (treeData.arboles as unknown as AnimatedTreeArt[]).map((t) => [t.id, t]),
);

/** Los que se mecen siempre. */
export const WIND_TREES = Object.values(ANIMATED_TREES).filter((t) => t.tipo === 'brisa').map((t) => t.id);
/** Los que muestran un pájaro o un gato cuando entran en la pantalla. */
export const EVENT_TREES = Object.values(ANIMATED_TREES).filter((t) => t.tipo === 'evento').map((t) => t.id);

export const TREE_TUNING = {
  /** Dibujos con brisa por nivel: cada uno ocupa de 2 a 4,5 MB de memoria de video y baja de 0,5 a 1,4 MB. */
  windPerLevel: 3,
  /** Dibujos con evento por nivel (de 2 a 3,5 MB de memoria y de 0,5 a 0,8 MB de bajada cada uno): se turnan a lo largo del nivel. */
  eventsPerLevel: 3,
  /** Cada cuánto hay un árbol con evento (u, entre uno y el siguiente): nunca dos a la vez en la pantalla. */
  eventEvery: [1200, 2000] as const,
  /** Dónde pueden estar (fracción del recorrido del nivel): el primero, ya fuera de las primeras pantallas. */
  eventSpan: [0.05, 0.95] as const,
  /** El evento arranca cuando el árbol ya entró en la pantalla: a esta distancia del borde derecho (u) o más (el 80 % de su media copa). */
  eventTriggerMargin: 70,
  /** Volumen de sus sonidos (0..1), más bajo cuanto más lejos del pibe. */
  eventVolume: 0.6,
  /** Distancia (u) a la que sus sonidos ya no se oyen. */
  eventHearing: 420,
};

export function treeArtUrl(art: AnimatedTreeArt): { png: string; json: string } {
  return { png: `assets/arboles/${art.file}.png`, json: `assets/arboles/${art.file}.json` };
}

/** Cuadro que se ve a los t segundos de haber arrancado: los de brisa se repiten; los eventos quedan en el último. */
export function treeFrameAt(art: AnimatedTreeArt, t: number): number {
  const n = art.frames.length;
  const i = Math.floor((Math.max(0, t) * 1000) / art.ms);
  return art.loop ? i % n : Math.min(n - 1, i);
}

/** Duración de una vuelta (los de brisa) o del evento entero (s). */
export function treeCycle(art: AnimatedTreeArt): number {
  return (art.frames.length * art.ms) / 1000;
}
