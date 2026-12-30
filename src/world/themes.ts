import { CORNER_SPECS, FACADE_SPECS, VERSALLES_SPECS } from '../graphics/facadeSpecs';

/**
 * Un barrio define la estética de sus cuadras. Para sumar un barrio nuevo
 * (Palermo, La Boca, Almagro...) se agrega una entrada con sus fachadas,
 * árboles y autos, sin tocar el motor del juego.
 */
export interface NeighborhoodTheme {
  id: string;
  name: string;
  facadeIds: string[];
  facadeWidths: Record<string, number>;
  cornerStartId: string;
  cornerEndId: string;
  /** Texturas de árboles disponibles con su peso de aparición. */
  trees: { variant: number; weight: number }[];
  skyColor: number;
}

const widths: Record<string, number> = {};
for (const spec of [...FACADE_SPECS, ...CORNER_SPECS, ...VERSALLES_SPECS]) widths[spec.id] = spec.width;

export const THEMES: Record<string, NeighborhoodTheme> = {
  // Casas bajas (de una planta y algunas de dos), muchos árboles y vecinos hinchas de Vélez.
  versalles: {
    id: 'versalles',
    name: 'VERSALLES',
    facadeIds: [...VERSALLES_SPECS.map((s) => s.id), 'casa-rosa', 'casa-ocre', 'casa-bordo'],
    facadeWidths: widths,
    cornerStartId: 'esquina-inicio',
    cornerEndId: 'esquina-final',
    trees: [
      { variant: 0, weight: 4 },
      { variant: 1, weight: 3 },
      { variant: 2, weight: 1 },
    ],
    skyColor: 0x8fd0f2,
  },
  'san-telmo': {
    id: 'san-telmo',
    name: 'SAN TELMO',
    facadeIds: FACADE_SPECS.map((s) => s.id),
    facadeWidths: widths,
    cornerStartId: 'esquina-inicio',
    cornerEndId: 'esquina-final',
    trees: [
      { variant: 0, weight: 3 },
      { variant: 1, weight: 3 },
      { variant: 2, weight: 2 },
    ],
    skyColor: 0x8fd0f2,
  },
  // Provisional: reutiliza las fachadas de San Telmo con otra mezcla de árboles.
  monserrat: {
    id: 'monserrat',
    name: 'MONSERRAT',
    facadeIds: FACADE_SPECS.filter((s) => s.floors >= 1).map((s) => s.id),
    facadeWidths: widths,
    cornerStartId: 'esquina-inicio',
    cornerEndId: 'esquina-final',
    trees: [
      { variant: 0, weight: 4 },
      { variant: 1, weight: 4 },
      { variant: 2, weight: 1 },
    ],
    skyColor: 0x8fd0f2,
  },
  // Sus casas de chapa están en data/houses.ts; las fachadas provisorias son las de San Telmo.
  'la-boca': {
    id: 'la-boca',
    name: 'LA BOCA',
    facadeIds: FACADE_SPECS.map((s) => s.id),
    facadeWidths: widths,
    cornerStartId: 'esquina-inicio',
    cornerEndId: 'esquina-final',
    trees: [
      { variant: 0, weight: 2 },
      { variant: 1, weight: 3 },
      { variant: 2, weight: 2 },
    ],
    skyColor: 0x8fd0f2,
  },
  palermo: {
    id: 'palermo',
    name: 'PALERMO',
    facadeIds: FACADE_SPECS.map((s) => s.id),
    facadeWidths: widths,
    cornerStartId: 'esquina-inicio',
    cornerEndId: 'esquina-final',
    trees: [
      { variant: 0, weight: 3 },
      { variant: 1, weight: 2 },
      { variant: 2, weight: 3 },
    ],
    skyColor: 0x8fd0f2,
  },
  // Los árboles los apaga el barrio (traits.trees): acá la vereda es toda sol.
  'villa-lugano': {
    id: 'villa-lugano',
    name: 'VILLA LUGANO',
    facadeIds: FACADE_SPECS.map((s) => s.id),
    facadeWidths: widths,
    cornerStartId: 'esquina-inicio',
    cornerEndId: 'esquina-final',
    trees: [
      { variant: 0, weight: 3 },
      { variant: 1, weight: 2 },
      { variant: 2, weight: 3 },
    ],
    skyColor: 0x8fd0f2,
  },
  belgrano: {
    id: 'belgrano',
    name: 'BELGRANO',
    facadeIds: FACADE_SPECS.map((s) => s.id),
    facadeWidths: widths,
    cornerStartId: 'esquina-inicio',
    cornerEndId: 'esquina-final',
    trees: [
      { variant: 0, weight: 3 },
      { variant: 1, weight: 2 },
      { variant: 2, weight: 3 },
    ],
    skyColor: 0x8fd0f2,
  },
  'san-nicolas': {
    id: 'san-nicolas',
    name: 'SAN NICOLÁS',
    facadeIds: FACADE_SPECS.map((s) => s.id),
    facadeWidths: widths,
    cornerStartId: 'esquina-inicio',
    cornerEndId: 'esquina-final',
    trees: [
      { variant: 0, weight: 2 },
      { variant: 1, weight: 1 },
      { variant: 2, weight: 2 },
    ],
    skyColor: 0x8fd0f2,
  },
  recoleta: {
    id: 'recoleta',
    name: 'RECOLETA',
    facadeIds: FACADE_SPECS.map((s) => s.id),
    facadeWidths: widths,
    cornerStartId: 'esquina-inicio',
    cornerEndId: 'esquina-final',
    trees: [
      { variant: 0, weight: 2 },
      { variant: 1, weight: 1 },
      { variant: 2, weight: 2 },
    ],
    skyColor: 0x8fd0f2,
  },
  retiro: {
    id: 'retiro',
    name: 'RETIRO',
    facadeIds: FACADE_SPECS.map((s) => s.id),
    facadeWidths: widths,
    cornerStartId: 'esquina-inicio',
    cornerEndId: 'esquina-final',
    trees: [
      { variant: 0, weight: 2 },
      { variant: 1, weight: 1 },
      { variant: 2, weight: 1 },
    ],
    skyColor: 0x8fd0f2,
  },
  balvanera: {
    id: 'balvanera',
    name: 'BALVANERA',
    facadeIds: FACADE_SPECS.map((s) => s.id),
    facadeWidths: widths,
    cornerStartId: 'esquina-inicio',
    cornerEndId: 'esquina-final',
    trees: [
      { variant: 0, weight: 2 },
      { variant: 1, weight: 1 },
      { variant: 2, weight: 1 },
    ],
    skyColor: 0x8fd0f2,
  },
  'san-cristobal': {
    id: 'san-cristobal',
    name: 'SAN CRISTÓBAL',
    facadeIds: FACADE_SPECS.map((s) => s.id),
    facadeWidths: widths,
    cornerStartId: 'esquina-inicio',
    cornerEndId: 'esquina-final',
    trees: [
      { variant: 0, weight: 3 },
      { variant: 1, weight: 1 },
      { variant: 2, weight: 1 },
    ],
    skyColor: 0x8fd0f2,
  },
  constitucion: {
    id: 'constitucion',
    name: 'CONSTITUCIÓN',
    facadeIds: FACADE_SPECS.map((s) => s.id),
    facadeWidths: widths,
    cornerStartId: 'esquina-inicio',
    cornerEndId: 'esquina-final',
    trees: [
      { variant: 0, weight: 3 },
      { variant: 1, weight: 1 },
      { variant: 2, weight: 1 },
    ],
    skyColor: 0x8fd0f2,
  },
  barracas: {
    id: 'barracas',
    name: 'BARRACAS',
    facadeIds: FACADE_SPECS.map((s) => s.id),
    facadeWidths: widths,
    cornerStartId: 'esquina-inicio',
    cornerEndId: 'esquina-final',
    trees: [
      { variant: 0, weight: 3 },
      { variant: 1, weight: 1 },
      { variant: 2, weight: 1 },
    ],
    skyColor: 0x8fd0f2,
  },
  'parque-patricios': {
    id: 'parque-patricios',
    name: 'PARQUE PATRICIOS',
    facadeIds: FACADE_SPECS.map((s) => s.id),
    facadeWidths: widths,
    cornerStartId: 'esquina-inicio',
    cornerEndId: 'esquina-final',
    trees: [
      { variant: 0, weight: 3 },
      { variant: 1, weight: 1 },
      { variant: 2, weight: 1 },
    ],
    skyColor: 0x8fd0f2,
  },
  'nueva-pompeya': {
    id: 'nueva-pompeya',
    name: 'NUEVA POMPEYA',
    facadeIds: FACADE_SPECS.map((s) => s.id),
    facadeWidths: widths,
    cornerStartId: 'esquina-inicio',
    cornerEndId: 'esquina-final',
    trees: [
      { variant: 0, weight: 3 },
      { variant: 1, weight: 1 },
      { variant: 2, weight: 1 },
    ],
    skyColor: 0x8fd0f2,
  },
  boedo: {
    id: 'boedo',
    name: 'BOEDO',
    facadeIds: FACADE_SPECS.map((s) => s.id),
    facadeWidths: widths,
    cornerStartId: 'esquina-inicio',
    cornerEndId: 'esquina-final',
    trees: [
      { variant: 0, weight: 3 },
      { variant: 1, weight: 1 },
      { variant: 2, weight: 1 },
    ],
    skyColor: 0x8fd0f2,
  },
  'parque-chacabuco': {
    id: 'parque-chacabuco',
    name: 'PARQUE CHACABUCO',
    facadeIds: FACADE_SPECS.map((s) => s.id),
    facadeWidths: widths,
    cornerStartId: 'esquina-inicio',
    cornerEndId: 'esquina-final',
    trees: [
      { variant: 0, weight: 3 },
      { variant: 1, weight: 1 },
      { variant: 2, weight: 1 },
    ],
    skyColor: 0x8fd0f2,
  },
  colegiales: {
    id: 'colegiales',
    name: 'COLEGIALES',
    facadeIds: FACADE_SPECS.map((s) => s.id),
    facadeWidths: widths,
    cornerStartId: 'esquina-inicio',
    cornerEndId: 'esquina-final',
    trees: [
      { variant: 0, weight: 2 },
      { variant: 1, weight: 1 },
      { variant: 2, weight: 2 },
    ],
    skyColor: 0x8ccaf2,
  },
  nunez: {
    id: 'nunez',
    name: 'NÚÑEZ',
    facadeIds: FACADE_SPECS.map((s) => s.id),
    facadeWidths: widths,
    cornerStartId: 'esquina-inicio',
    cornerEndId: 'esquina-final',
    trees: [
      { variant: 0, weight: 2 },
      { variant: 1, weight: 1 },
      { variant: 2, weight: 2 },
    ],
    skyColor: 0x86cdf4,
  },
  saavedra: {
    id: 'saavedra',
    name: 'SAAVEDRA',
    facadeIds: FACADE_SPECS.map((s) => s.id),
    facadeWidths: widths,
    cornerStartId: 'esquina-inicio',
    cornerEndId: 'esquina-final',
    trees: [
      { variant: 0, weight: 2 },
      { variant: 1, weight: 1 },
      { variant: 2, weight: 2 },
    ],
    skyColor: 0x8fd0f2,
  },
  coghlan: {
    id: 'coghlan',
    name: 'COGHLAN',
    facadeIds: FACADE_SPECS.map((s) => s.id),
    facadeWidths: widths,
    cornerStartId: 'esquina-inicio',
    cornerEndId: 'esquina-final',
    trees: [
      { variant: 0, weight: 2 },
      { variant: 1, weight: 1 },
      { variant: 2, weight: 2 },
    ],
    skyColor: 0x98d4ee,
  },
  'villa-crespo': {
    id: 'villa-crespo',
    name: 'VILLA CRESPO',
    facadeIds: FACADE_SPECS.map((s) => s.id),
    facadeWidths: widths,
    cornerStartId: 'esquina-inicio',
    cornerEndId: 'esquina-final',
    trees: [
      { variant: 0, weight: 2 },
      { variant: 1, weight: 1 },
      { variant: 2, weight: 2 },
    ],
    skyColor: 0x90ccf0,
  },
  almagro: {
    id: 'almagro',
    name: 'ALMAGRO',
    facadeIds: FACADE_SPECS.map((s) => s.id),
    facadeWidths: widths,
    cornerStartId: 'esquina-inicio',
    cornerEndId: 'esquina-final',
    trees: [
      { variant: 0, weight: 2 },
      { variant: 1, weight: 2 },
      { variant: 2, weight: 1 },
    ],
    skyColor: 0x8fd0f2,
  },
  caballito: {
    id: 'caballito',
    name: 'CABALLITO',
    facadeIds: FACADE_SPECS.map((s) => s.id),
    facadeWidths: widths,
    cornerStartId: 'esquina-inicio',
    cornerEndId: 'esquina-final',
    trees: [
      { variant: 0, weight: 3 },
      { variant: 1, weight: 1 },
      { variant: 2, weight: 1 },
    ],
    skyColor: 0x8fd0f2,
  },
  'puerto-madero': {
    id: 'puerto-madero',
    name: 'PUERTO MADERO',
    facadeIds: FACADE_SPECS.map((s) => s.id),
    facadeWidths: widths,
    cornerStartId: 'esquina-inicio',
    cornerEndId: 'esquina-final',
    trees: [
      { variant: 0, weight: 1 },
      { variant: 1, weight: 2 },
      { variant: 2, weight: 2 },
    ],
    skyColor: 0x8fd0f2,
  },
  mataderos: {
    id: 'mataderos',
    name: 'MATADEROS',
    facadeIds: FACADE_SPECS.map((s) => s.id),
    facadeWidths: widths,
    cornerStartId: 'esquina-inicio',
    cornerEndId: 'esquina-final',
    trees: [
      { variant: 0, weight: 2 },
      { variant: 1, weight: 1 },
      { variant: 2, weight: 2 },
    ],
    skyColor: 0x8fd0f2,
  },
};
