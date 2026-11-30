/**
 * Medidas de un paquete de capas de fondo, tal como las escribe el conversor
 * (scripts/fondos/convert-tramo.mjs) en src/data/backdrops/<tramo>.json.
 *
 * Todas las medidas están en PÍXELES DEL DIBUJO original (el tramo completo,
 * por ejemplo 2172 × 724). El juego decide cuántas unidades mide cada píxel
 * (la escala: ver backdropMath.ts).
 */

/** Una capa recortada: dónde estaba dentro del dibujo original y cada cuánto se repite. */
export interface PackLayer {
  file: string;
  /** Posición del recorte dentro del dibujo original. */
  x: number;
  y: number;
  width: number;
  height: number;
  /** Ancho con el que se repite a lo ancho sin que se note la unión (las capas repetibles). */
  period?: number;
}

export interface PackSky extends PackLayer {
  period: number;
  /** Color de la fila de arriba (para el fondo de la cámara si queda algún hueco). */
  topColor: string;
}

export interface PackGround extends PackLayer {
  period: number;
  /** Franjas del suelo (filas [desde, hasta) dentro de la imagen del suelo). */
  bands: { sidewalk: [number, number]; curb: [number, number]; street: [number, number] };
  /**
   * Suelo propio, dibujado aparte y visto desde arriba, ya con las medidas del
   * juego: cuántos píxeles mide cada unidad (6 = ×6). Así no depende de la
   * escala de las fachadas y se usa tal cual. Sin este dato, el suelo es la
   * tira del dibujo (en píxeles del dibujo) y el juego la extiende (groundPlan).
   */
  pxPerUnit?: number;
}

export interface PackTree {
  file: string;
  width: number;
  height: number;
  /** Punto donde el tronco toca el piso (el pie). */
  footX: number;
  footY: number;
  /** Ancho del tronco en el pie. */
  trunkWidth: number;
  /** Fila donde termina la copa y empieza el tronco (la copa se mece; el tronco, no). */
  canopyBottom: number;
  /** Punto de la base de la copa sobre el que se mece (arriba del tronco). */
  canopyPivotX: number;
}

export interface BackdropPack {
  id: string;
  name: string;
  version: string;
  source: { width: number; height: number };
  /** Filas del dibujo donde apoyan las casas, empieza el cordón y empieza la calle. */
  lines: { facadeBase: number; curbTop: number; streetTop: number };
  /** Medida conocida (una puerta) para calcular la escala realista. */
  reference: { label: string; x: number; top: number; bottom: number; meters: number };
  layers: {
    facades: PackLayer;
    ground: PackGround;
    sky: PackSky;
    city: PackLayer & { period: number };
    rearTrees: PackLayer & { period: number };
    tree: PackTree;
  };
  notes: string[];
}
