/**
 * Carteleras del barrio y avisos de la casa.
 *
 * Reglas del juego para la publicidad (docs/PUBLICIDAD.md): va en el
 * escenario y nunca interrumpe, no se puede tocar, no depende de quién juega
 * y, como juegan chicos, un aviso pago lleva la chapita "PUBLICIDAD".
 */

/** Formatos de aviso: apaisado (2:1) y vertical (2:3). */
export type AdFormat = '2x1' | '2x3';
export type BillboardKind = 'cartelera' | 'afichera';

export interface BillboardDef {
  format: AdFormat;
  /** Tamaño del marco (unidades). Es el del dibujo: scripts/carteleras. */
  w: number;
  h: number;
  /** El papel, donde va el aviso, desde la esquina de arriba a la izquierda del marco. */
  panel: { x: number; y: number; w: number; h: number };
  /** A qué altura de la pantalla apoya. */
  base: number;
  /** Lamparitas que se prenden de noche (centro de cada foco, desde la misma esquina). */
  lamps: { x: number; y: number }[];
}

export const BILLBOARDS: Record<BillboardKind, BillboardDef> = {
  /** Sobre un paredón. */
  cartelera: { format: '2x1', w: 80, h: 50, panel: { x: 4, y: 10, w: 72, h: 36 }, base: 125, lamps: [{ x: 20, y: 7.3 }, { x: 56.6, y: 7.3 }] },
  /** De pie, contra las casas. */
  afichera: { format: '2x3', w: 40, h: 66, panel: { x: 4, y: 4, w: 32, h: 48 }, base: 132, lamps: [] },
};

/** ¿Una imagen de este tamaño entra en el papel sin deformarse? (Tolera un 2 % por el redondeo.) */
export function fitsPanel(width: number, height: number, format: AdFormat): boolean {
  const { panel } = Object.values(BILLBOARDS).find((b) => b.format === format)!;
  return width > 0 && height > 0 && Math.abs(width / height / (panel.w / panel.h) - 1) <= 0.02;
}

export const AD_TUNING = {
  /** Cuántas carteleras por cuadra y la distancia mínima entre dos (más que una pantalla: nunca hay dos enteras a la vista). */
  perBlock: 2,
  minGap: 540,
  /** Lugar libre al empezar el nivel, en las esquinas y al lado de las vecinas y de la misión (unidades). */
  clearStart: 320,
  clearCorner: 60,
  clearPeople: 55,
  /** Qué parte del aviso pueden tapar un árbol o un farol, y hasta cuánto se lo considera despejado (van primero). */
  maxCover: 0.25,
  clearCover: 0.06,
  /** Se cuenta una vista cuando al menos la mitad del aviso estuvo a la vista un segundo seguido. */
  viewFraction: 0.5,
  viewSeconds: 1,
  /** En cuántas carteleras de cada nivel puede salir un mismo aviso pago, como mucho (hay unas 10). */
  maxPerLevel: 4,
} as const;

/** De dónde sale el dibujo de un aviso: un cuadro de los de la casa o la dirección de una imagen. */
export type AdArt = { frame: string } | { url: string };

export interface Ad {
  id: string;
  /** Qué dice (para los informes y para probar). */
  label: string;
  /** De la casa: no lleva la chapita y ocupa los lugares que no se vendieron. */
  house: boolean;
  /** Los pagos: en cuántas carteleras de cada nivel sale. */
  perLevel: number;
  art: Partial<Record<AdFormat, AdArt>>;
  /** Sólo en estos barrios (sin esto, en todos). */
  barrios?: readonly string[];
}

const house = (id: string, label: string): Ad => ({ id, label, house: true, perLevel: 0, art: { '2x1': { frame: id }, '2x3': { frame: id } } });

/** Avisos de la casa (los dibuja scripts/carteleras/generar-carteleras.mjs, con el mismo id). */
export const HOUSE_ADS: readonly Ad[] = [
  house('casa-perro', 'LEVANTÁ LO DE TU PERRO'),
  house('casa-tienda', 'LA TIENDA DEL BARRIO'),
  house('casa-lavadero', 'LAVADERO DE ZAPATILLAS'),
  house('casa-toby', 'SE BUSCA: TOBY'),
  house('casa-ranking', '¿QUIÉN CORRE MÁS RÁPIDO? MIRÁ EL RANKING'),
  house('casa-tu-aviso', 'TU AVISO ACÁ'),
];
