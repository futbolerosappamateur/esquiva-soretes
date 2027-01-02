/**
 * Animales del barrio: los dibujos (generados por scripts/animales, npm run
 * animales), qué hace cada uno, cuántos hay en cada barrio y los números de
 * la persecución del perro. Todo lo que se ajusta está acá: el código de cada
 * especie (world/animals) no tiene números sueltos.
 */
import animalArtData from './animalArt.json';

// ---------------------------------------------------------------------------
// Dibujos
// ---------------------------------------------------------------------------

export type AnimalSpecies = 'gato' | 'perro' | 'paloma' | 'gorrion' | 'rata' | 'lagartija';

export interface AnimalAnimArt {
  /** Cuadros del atlas, en orden (pueden repetirse: ida y vuelta). */
  frames: string[];
  fps: number;
  loop: boolean;
  /** Velocidad (unidades por segundo) que acompaña al ciclo a sus fps: más rápido, las patas giran más rápido. */
  speed?: number;
}

export interface AnimalArt {
  id: string;
  especie: AnimalSpecies;
  nombre: string;
  /** Clave de la textura (atlas) en Phaser. */
  key: string;
  file: string;
  /** Lienzo común de todos los cuadros y su punto de apoyo (los pies), en píxeles del atlas. */
  canvas: { w: number; h: number };
  anchor: { x: number; y: number };
  /** Tamaño del cuadro de referencia, en unidades. */
  size: { w: number; h: number };
  anims: Record<string, AnimalAnimArt>;
}

/** Píxeles del atlas por unidad del juego (como los autos). */
export const ANIMAL_PPU: number = animalArtData.ppu;

export const ANIMAL_ART: Record<string, AnimalArt> = Object.fromEntries((animalArtData.variantes as unknown as AnimalArt[]).map((v) => [v.id, v]));

export function animalArtUrl(art: AnimalArt): { png: string; json: string } {
  return { png: `assets/animales/${art.file}.png`, json: `assets/animales/${art.file}.json` };
}

/** Duración (s) de una animación que no se repite. */
export function animDuration(variant: string, anim: string): number {
  const a = ANIMAL_ART[variant]?.anims[anim];
  return a ? a.frames.length / a.fps : 0;
}

// ---------------------------------------------------------------------------
// Qué hace cada uno
// ---------------------------------------------------------------------------

/**
 * Comportamiento según lo que el dibujo permite (cada animal hace sólo lo que
 * tiene animado; no se toman prestadas animaciones de otro, para que cada uno
 * conserve su aspecto):
 * - `paseador`: camina, se para, se da vuelta; reacciona al pibe según su carácter.
 * - `dormilon`: duerme, se despierta, se estira y se sienta a mirar; después vuelve a dormir.
 * - `juguetón`: el gatito agazapado que salta sobre los pájaros (y a veces hacia el pibe).
 * - `mirón`: sentado, mira para todos lados y parpadea; mira al que pasa.
 * - `escapista`: escondido detrás de algo, sale corriendo cuando alguien se acerca.
 * - `ladrador`: el perro chico de la puerta: le ladra al que pasa (y espanta palomas).
 * - `guardian`: el perro grande en guardia; algunos persiguen al pibe.
 * - `bandada`: palomas que caminan, picotean, se espantan, vuelan y aterrizan.
 * - `saltarin`: gorriones a los saltitos, rápidos, de vuelos cortos.
 * - `escurridiza`: la rata que se asoma, cruza rápido y se esconde.
 * - `trepadora`: la lagartija de las paredes.
 */
export type AnimalRole =
  | 'paseador'
  | 'dormilon'
  | 'jugueton'
  | 'miron'
  | 'escapista'
  | 'ladrador'
  | 'guardian'
  | 'bandada'
  | 'saltarin'
  | 'escurridiza'
  | 'trepadora';

/** Cómo reacciona al pibe (sorteado para cada animal: no todos igual). */
export type AnimalTemper = 'amistoso' | 'timido' | 'indiferente';

export interface AnimalVariantDef {
  id: string;
  species: AnimalSpecies;
  role: AnimalRole;
  /** Peso dentro de su especie (cuál sale más seguido). */
  weight: number;
  /** Probabilidades de carácter (suman 1). */
  temper?: Record<AnimalTemper, number>;
}

export const ANIMAL_VARIANTS: AnimalVariantDef[] = [
  { id: 'gato-gris', species: 'gato', role: 'paseador', weight: 1, temper: { amistoso: 0.3, timido: 0.35, indiferente: 0.35 } },
  { id: 'gato-negro', species: 'gato', role: 'paseador', weight: 1, temper: { amistoso: 0.2, timido: 0.45, indiferente: 0.35 } },
  { id: 'gato-naranja', species: 'gato', role: 'paseador', weight: 1, temper: { amistoso: 0.45, timido: 0.2, indiferente: 0.35 } },
  { id: 'gato-atigrado', species: 'gato', role: 'paseador', weight: 1, temper: { amistoso: 0.35, timido: 0.3, indiferente: 0.35 } },
  { id: 'gato-peludo', species: 'gato', role: 'dormilon', weight: 0.9 },
  { id: 'gatito', species: 'gato', role: 'jugueton', weight: 0.6 },
  { id: 'gato-tuxedo', species: 'gato', role: 'miron', weight: 0.8 },
  { id: 'gato-colorado', species: 'gato', role: 'escapista', weight: 0.6 },
  { id: 'perra-negra', species: 'perro', role: 'paseador', weight: 1.2, temper: { amistoso: 0.6, timido: 0.05, indiferente: 0.35 } },
  { id: 'perro-chico', species: 'perro', role: 'ladrador', weight: 1 },
  { id: 'perro-grande', species: 'perro', role: 'guardian', weight: 0.7 },
  { id: 'paloma', species: 'paloma', role: 'bandada', weight: 1 },
  { id: 'gorrion', species: 'gorrion', role: 'saltarin', weight: 1 },
  { id: 'rata', species: 'rata', role: 'escurridiza', weight: 1 },
  { id: 'lagartija', species: 'lagartija', role: 'trepadora', weight: 1 },
];

export const ANIMAL_VARIANT_BY_ID: Record<string, AnimalVariantDef> = Object.fromEntries(ANIMAL_VARIANTS.map((v) => [v.id, v]));

/** Lo que cada rol necesita del dibujo (las pruebas lo verifican). */
export const ROLE_ANIMS: Record<AnimalRole, string[]> = {
  paseador: ['caminar', 'quieto'],
  dormilon: ['dormir', 'despertar', 'estirarse', 'sentado', 'acostarse'],
  jugueton: ['agazapado', 'saltar', 'zarpazo', 'jugar'],
  miron: ['mirar', 'parpadear', 'mirarte'],
  escapista: ['correr', 'agazapado'],
  ladrador: ['quieto', 'ladrar'],
  guardian: ['alerta', 'correr'],
  bandada: ['caminar', 'quieto', 'picotear', 'volar', 'aterrizar'],
  saltarin: ['caminar', 'quieto', 'picotear', 'volar', 'aterrizar'],
  escurridiza: ['correr', 'olfatear', 'susto'],
  trepadora: ['reposo', 'huir', 'pared'],
};

// ---------------------------------------------------------------------------
// Números de cada especie
// ---------------------------------------------------------------------------

export interface SpeciesTuning {
  /** A qué distancia (unidades) nota al pibe. */
  notice: number;
  /** Huella en el piso (para no meterse en los árboles y para la sombra). */
  foot: { w: number; h: number };
  /** Velocidad al caminar y al escaparse (unidades por segundo). */
  walk: number;
  flee: number;
}

export const SPECIES_TUNING: Record<AnimalSpecies, SpeciesTuning> = {
  gato: { notice: 58, foot: { w: 9, h: 3 }, walk: 22, flee: 46 },
  perro: { notice: 80, foot: { w: 14, h: 4 }, walk: 34, flee: 60 },
  paloma: { notice: 50, foot: { w: 6, h: 2 }, walk: 14, flee: 70 },
  gorrion: { notice: 44, foot: { w: 4, h: 1.5 }, walk: 16, flee: 90 },
  rata: { notice: 48, foot: { w: 7, h: 2 }, walk: 70, flee: 96 },
  lagartija: { notice: 46, foot: { w: 6, h: 2 }, walk: 18, flee: 46 },
};

export const ANIMAL_TUNING = {
  /** Se actualizan los que están en pantalla o a esta distancia del borde (los demás esperan quietos). */
  activeMargin: 300,
  /** Los lugares de los animales se ocupan antes de entrar en la pantalla (ya están cuando llega el pibe). */
  spawnAhead: 240,
  /** Los que quedaron muy atrás se van (y su dibujo se reusa). */
  despawnBehind: 340,
  /** Como mucho, estos a la vez (y por especie). */
  maxActive: 24,
  maxPerSpecies: { gato: 6, perro: 3, paloma: 18, gorrion: 12, rata: 2, lagartija: 3 } as Record<AnimalSpecies, number>,
  /** Franja de piso donde caminan (de la pared al cordón). La de la pared queda fuera del alcance del pibe. */
  groundBand: [130, 210] as [number, number],
  wallBand: [130, 137] as [number, number],
  /** El pibe espanta más de lejos si viene corriendo: se suma esto por cada unidad por segundo. */
  speedReach: 0.25,
  /** Grupos: los de al lado se espantan con un pequeño retraso, no todos a la vez (segundos). */
  flockDelay: [0.05, 0.35] as [number, number],
  /** Un ladrido espanta pájaros y alerta gatos a esta distancia. */
  barkRadius: 70,
  /** Palomas que llegan volando: cada cuánto (segundos) puede aterrizar una nueva bandada. */
  arrivalEvery: [9, 20] as [number, number],
  /** Lagartijas: alto (unidades sobre la vereda) por el que andan en las paredes. */
  wallHeight: [6, 44] as [number, number],
  /** Sonidos: cada animal no repite antes de esto, y los de fuera de la pantalla no suenan. */
  soundCooldown: 2.2,
};

// ---------------------------------------------------------------------------
// La persecución del perro
// ---------------------------------------------------------------------------

/**
 * El perro grande que persigue al pibe: lo ve venir, le ladra un momento y
 * sale corriendo detrás. Se escapa corriendo (o con el poder del personaje),
 * alejándose, saltándolo o cruzando la calle; el perro se cansa y abandona.
 * Si lo alcanza, es como llevarse puesto a alguien: resta puntos y frena (no
 * quita vidas).
 */
export const CHASE_TUNING = {
  /** Distancia a la que lo descubre (por delante o por detrás). */
  detect: 105,
  /** Segundos de ladrido y alerta antes de arrancar. */
  alertTime: 0.85,
  /** Velocidad al empezar (un pique), la normal y cansado (unidades por segundo). */
  burstSpeed: 128,
  speed: 116,
  tiredSpeed: 88,
  burstTime: 1.1,
  /** Se cansa a los tantos segundos y abandona del todo a los tantos. */
  tireAfter: 3.6,
  maxTime: 6.5,
  /** Si el pibe le saca esta ventaja, abandona. */
  escapeDistance: 165,
  /** Alcance del mordisco (unidades entre la trompa y el pibe) y altura de salto que lo esquiva. */
  catchRadius: 9,
  dodgeHeight: 7,
  /** Puntos que resta (como chocar a alguien) y frenada. */
  penalty: 40,
  /** Probabilidad de que en el nivel haya un perro que persigue (por barrio en ANIMAL_MIX), y dónde. */
  window: [0.2, 0.8] as [number, number],
};

// ---------------------------------------------------------------------------
// Cuántos hay en cada barrio
// ---------------------------------------------------------------------------

export interface AnimalMix {
  /** Animales por cada 1000 unidades de vereda (en promedio; el sorteo los reparte). Las palomas del nivel ya vienen con él: acá van las que llegan volando. */
  per1000: Partial<Record<AnimalSpecies, number>>;
  /** Probabilidad de que en un nivel haya un perro que persigue. */
  chaseChance: number;
  /** De noche, multiplica (las ratas salen más; los pájaros, menos). */
  night: Partial<Record<AnimalSpecies, number>>;
  /** Pesos de las variantes en este barrio (si no, los de cada variante). */
  variants?: Partial<Record<string, number>>;
}

/** Barrios residenciales: muchos gatos y perros; el centro, más palomas y ratas. Los que no están usan DEFAULT_ANIMAL_MIX. */
export const ANIMAL_MIX: Record<string, AnimalMix> = {
  versalles: {
    per1000: { gato: 2.4, perro: 1.3, gorrion: 1.5, paloma: 0.35, rata: 0.22, lagartija: 0.6 },
    chaseChance: 0.45,
    night: { gorrion: 0, paloma: 0.3, lagartija: 0, rata: 2, gato: 1.2 },
  },
  'san-telmo': {
    per1000: { gato: 1.4, perro: 0.8, gorrion: 1, paloma: 0.6, rata: 0.4, lagartija: 0.25 },
    chaseChance: 0.25,
    night: { gorrion: 0, paloma: 0.3, lagartija: 0, rata: 2 },
  },
  monserrat: {
    per1000: { gato: 0.6, perro: 0.5, gorrion: 0.8, paloma: 1.1, rata: 0.6, lagartija: 0.08 },
    chaseChance: 0.12,
    night: { gorrion: 0, paloma: 0.4, lagartija: 0, rata: 2 },
    variants: { 'perro-grande': 0.3 },
  },
  // Gatos en los conventillos y ratas del puerto.
  'la-boca': {
    per1000: { gato: 2, perro: 1, gorrion: 0.8, paloma: 0.8, rata: 0.6, lagartija: 0.15 },
    chaseChance: 0.3,
    night: { gorrion: 0, paloma: 0.3, lagartija: 0, rata: 2, gato: 1.2 },
  },
  // Perros por todos lados, y palomas en las placitas.
  palermo: {
    per1000: { gato: 0.9, perro: 1.8, gorrion: 1.2, paloma: 1, rata: 0.2, lagartija: 0.2 },
    chaseChance: 0.2,
    night: { gorrion: 0, paloma: 0.3, lagartija: 0, rata: 2 },
  },
  // Perros sueltos con ganas de correr, gatos de monoblock y lagartijas en los paredones.
  'villa-lugano': {
    per1000: { gato: 1.2, perro: 1.8, gorrion: 1.2, paloma: 0.6, rata: 0.4, lagartija: 0.6 },
    chaseChance: 0.35,
    night: { gorrion: 0, paloma: 0.3, lagartija: 0, rata: 2, gato: 1.2 },
  },
  // Gatos en las puertas de los negocios, y palomas y gorriones de las Barrancas.
  belgrano: {
    per1000: { gato: 1.6, perro: 1.1, gorrion: 1.4, paloma: 1.1, rata: 0.3, lagartija: 0.15 },
    chaseChance: 0.2,
    night: { gorrion: 0, paloma: 0.3, lagartija: 0, rata: 2, gato: 1.2 },
  },
  // Las palomas del Obelisco y las ratas del centro; pocos gatos y perros.
  'san-nicolas': {
    per1000: { gato: 0.7, perro: 0.7, gorrion: 0.9, paloma: 1.8, rata: 0.6, lagartija: 0.05 },
    chaseChance: 0.15,
    night: { gorrion: 0, paloma: 0.4, lagartija: 0, rata: 2 },
  },
  // El barrio con más perros por cuadra, y los gatos que son dueños de los paredones.
  recoleta: {
    per1000: { gato: 1.7, perro: 2, gorrion: 1.2, paloma: 1, rata: 0.2, lagartija: 0.15 },
    chaseChance: 0.25,
    night: { gorrion: 0, paloma: 0.3, lagartija: 0, rata: 2, gato: 1.3 },
  },
  // El campo adentro de la ciudad: gorriones que van detrás de las migas y perros sueltos de la feria.
  mataderos: {
    per1000: { gato: 1.2, perro: 1.8, gorrion: 1.8, paloma: 1.2, rata: 0.4, lagartija: 0.4 },
    chaseChance: 0.35,
    night: { gorrion: 0, paloma: 0.3, lagartija: 0, rata: 2, gato: 1.3 },
  },
  // Al lado de la reserva: pájaros por todos lados y pocas ratas.
  'puerto-madero': {
    per1000: { gato: 1.1, perro: 1.3, gorrion: 1.9, paloma: 1.8, rata: 0.4, lagartija: 0.6 },
    chaseChance: 0.25,
    night: { gorrion: 0, paloma: 0.3, lagartija: 0, rata: 2, gato: 1.3 },
  },
  // La estación: palomas a montones y alguna rata de las vías.
  retiro: {
    per1000: { gato: 1, perro: 1.3, gorrion: 0.9, paloma: 2.8, rata: 1, lagartija: 0.4 },
    chaseChance: 0.3,
    night: { gorrion: 0, paloma: 0.3, lagartija: 0, rata: 2, gato: 1.4 },
  },
  // El Once: palomas entre la gente y los gatos de los depósitos.
  balvanera: {
    per1000: { gato: 1.6, perro: 1.2, gorrion: 0.8, paloma: 2.3, rata: 0.9, lagartija: 0.4 },
    chaseChance: 0.3,
    night: { gorrion: 0, paloma: 0.3, lagartija: 0, rata: 2, gato: 1.5 },
  },
  // La plaza de la estación: palomas por todos lados y perros que esperan una miga.
  constitucion: {
    per1000: { gato: 1.1, perro: 2.2, gorrion: 1.6, paloma: 2.8, rata: 0.8, lagartija: 0.3 },
    chaseChance: 0.45,
    night: { gorrion: 0, paloma: 0.3, lagartija: 0, rata: 2, gato: 1.8 },
  },
  // Galpones y adoquines: gatos de depósito, y gorriones por las migas de la fábrica.
  barracas: {
    per1000: { gato: 2, perro: 1.7, gorrion: 2.4, paloma: 1.8, rata: 0.8, lagartija: 0.4 },
    chaseChance: 0.4,
    night: { gorrion: 0, paloma: 0.3, lagartija: 0, rata: 2, gato: 1.8 },
  },
  // Mucho parque: gorriones, palomas y perros que salen a correr.
  'parque-patricios': {
    per1000: { gato: 1.5, perro: 2.2, gorrion: 2.8, paloma: 1.8, rata: 0.5, lagartija: 0.6 },
    chaseChance: 0.42,
    night: { gorrion: 0, paloma: 0.3, lagartija: 0, rata: 1.8, gato: 2 },
  },
  // Cafés con las mesas afuera: el gato de cada bar, y palomas a la pesca de miguitas.
  boedo: {
    per1000: { gato: 2.2, perro: 1.7, gorrion: 2.2, paloma: 2.4, rata: 0.6, lagartija: 0.4 },
    chaseChance: 0.35,
    night: { gorrion: 0, paloma: 0.3, lagartija: 0, rata: 1.8, gato: 2 },
  },
  // Los gatos que duermen en los sillones del mercado, y gorriones en las calles arboladas.
  colegiales: {
    per1000: { gato: 2.6, gorrion: 2.6, perro: 2.2, paloma: 1.6, rata: 0.6, lagartija: 0.6 },
    chaseChance: 0.35,
    night: { gorrion: 0, paloma: 0.3, lagartija: 0, rata: 1.6, gato: 3 },
  },
  // Cerca del río, gorriones y palomas; perros que vuelven de correr con sus dueños.
  nunez: {
    per1000: { gorrion: 3, paloma: 2.2, perro: 2.6, gato: 1.4, lagartija: 0.9, rata: 0.6 },
    chaseChance: 0.4,
    night: { gorrion: 0, paloma: 0.4, lagartija: 0, rata: 1.7, gato: 2.4 },
  },
  // El parque: pájaros por todos lados, perros sueltos y pocas ratas.
  saavedra: {
    per1000: { gorrion: 3.4, paloma: 1.8, perro: 2.8, gato: 1.5, lagartija: 1.1, rata: 0.5 },
    chaseChance: 0.42,
    night: { gorrion: 0, paloma: 0.3, lagartija: 0, rata: 1.5, gato: 2.6 },
  },
  // Jardines y calles tranquilas: gatos en las ventanas, pájaros y lagartijas al sol.
  coghlan: {
    per1000: { gorrion: 3, paloma: 1.3, perro: 1.8, gato: 2.9, lagartija: 1.5, rata: 0.4 },
    chaseChance: 0.34,
    night: { gorrion: 0, paloma: 0.2, lagartija: 0, rata: 1.2, gato: 3.8 },
  },
  // Plazas, heladerías y mucha gente sentada: palomas a la espera de un barquillo y perros de paseo.
  'villa-urquiza': {
    per1000: { paloma: 3, gorrion: 2.4, perro: 2.6, gato: 1.7, lagartija: 0.8, rata: 0.5 },
    chaseChance: 0.38,
    night: { gorrion: 0, paloma: 0.3, lagartija: 0, rata: 1.4, gato: 2.7 },
  },
  // Barrio de siesta: muchos gatos al sol, gorriones en los árboles y pocas palomas.
  // El barrio de los superhéroes: gatos en los árboles que esperan que los rescaten y palomas que planean de a dos.
  'villa-luro': {
    per1000: { paloma: 4, gorrion: 3, perro: 3.6, gato: 3.6, lagartija: 1, rata: 0.8 },
    chaseChance: 0.5,
    night: { gorrion: 0, paloma: 0.3, lagartija: 0, rata: 1.8, gato: 3.4 },
  },
  // El barrio de la banda: gatos que maúllan en los techos y palomas que se asustan con los platillos.
  'velez-sarsfield': {
    per1000: { paloma: 3.6, gorrion: 3, perro: 3.8, gato: 3.2, lagartija: 1, rata: 0.8 },
    chaseChance: 0.5,
    night: { gorrion: 0, paloma: 0.3, lagartija: 0, rata: 1.8, gato: 3.2 },
  },
  // El barrio de las olimpíadas: perros que corren todas las carreras y palomas que miran desde la tribuna.
  floresta: {
    per1000: { paloma: 3.4, gorrion: 3, perro: 4.4, gato: 2.4, lagartija: 1, rata: 0.8 },
    chaseChance: 0.5,
    night: { gorrion: 0, paloma: 0.3, lagartija: 0, rata: 1.8, gato: 2.8 },
  },
  // El barrio donde todo florece: gorriones por todos lados y lagartijas entre las macetas.
  flores: {
    per1000: { paloma: 2.6, gorrion: 5, perro: 3.4, gato: 2.8, lagartija: 2.6, rata: 0.8 },
    chaseChance: 0.4,
    night: { gorrion: 0, paloma: 0.3, lagartija: 0, rata: 1.6, gato: 3 },
  },
  // El barrio de los aparatos: gatos arriba de las heladeras tibias y palomas en los cables.
  'villa-soldati': {
    per1000: { paloma: 3.6, gorrion: 3, perro: 3.4, gato: 3.4, lagartija: 1.6, rata: 1.2 },
    chaseChance: 0.4,
    night: { gorrion: 0, paloma: 0.3, lagartija: 0, rata: 2, gato: 3 },
  },
  // El barrio de las carreras: liebres no hay, pero sobran los perros que corren autos.
  'villa-riachuelo': {
    per1000: { paloma: 2.8, gorrion: 3, perro: 4.6, gato: 2.2, lagartija: 1.8, rata: 1 },
    chaseChance: 0.5,
    night: { gorrion: 0, paloma: 0.3, lagartija: 0, rata: 2, gato: 3 },
  },
  // El parque de diversiones: gorriones atrás del pochoclo y muchos perros de paseo.
  'parque-avellaneda': {
    per1000: { paloma: 3.4, gorrion: 3.6, perro: 4, gato: 2, lagartija: 1.2, rata: 0.5 },
    chaseChance: 0.36,
    night: { gorrion: 0, paloma: 0.3, lagartija: 0, rata: 1.3, gato: 2.8 },
  },
  // El barrio de las herramientas: las palomas esperan las migas del almuerzo de la obra.
  liniers: {
    per1000: { paloma: 3.8, gorrion: 2.6, perro: 3.8, gato: 2.4, lagartija: 1, rata: 0.8 },
    chaseChance: 0.38,
    night: { gorrion: 0, paloma: 0.3, lagartija: 0, rata: 1.8, gato: 3 },
  },
  // El barrio que parece mentira: los gatos entran y salen de los cuadros.
  'villa-real': {
    per1000: { paloma: 3, gorrion: 2.6, perro: 3.2, gato: 3.4, lagartija: 1.2, rata: 0.6 },
    chaseChance: 0.34,
    night: { gorrion: 0, paloma: 0.3, lagartija: 0, rata: 1.4, gato: 4 },
  },
  // Barrio prehistórico: lagartijas por todos lados, que se creen de la familia.
  'monte-castro': {
    per1000: { paloma: 2.2, gorrion: 2.8, perro: 3.4, gato: 2.2, lagartija: 4, rata: 0.6 },
    chaseChance: 0.36,
    night: { gorrion: 0, paloma: 0.3, lagartija: 0, rata: 1.5, gato: 3 },
  },
  // Barrio nevado: gorriones inflados, gatos en las ventanas y ni una lagartija.
  'villa-devoto': {
    per1000: { paloma: 2.4, gorrion: 3.4, perro: 3.2, gato: 2.6, lagartija: 0, rata: 0.6 },
    chaseChance: 0.36,
    night: { gorrion: 0, paloma: 0.3, lagartija: 0, rata: 1.5, gato: 3 },
  },
  // Barrio de bichos: muchos pájaros y lagartijas, que andan atrás de los bichos.
  'villa-del-parque': {
    per1000: { paloma: 2.2, gorrion: 4, perro: 2.6, gato: 2.6, lagartija: 2.4, rata: 0.5 },
    chaseChance: 0.36,
    night: { gorrion: 0, paloma: 0.3, lagartija: 0, rata: 1.4, gato: 3 },
  },
  // Barrio de cumpleaños: palomas por las migas, y perros atentos a lo que se cae de la mesa.
  'villa-santa-rita': {
    per1000: { paloma: 3.4, gorrion: 2.8, perro: 2.8, gato: 2.4, lagartija: 1, rata: 0.6 },
    chaseChance: 0.36,
    night: { gorrion: 0, paloma: 0.4, lagartija: 0, rata: 1.6, gato: 2.8 },
  },
  // Barrio espacial: palomas en las antenas, y muchos perros que quieren ir a la Luna.
  'villa-gral-mitre': {
    per1000: { paloma: 3, gorrion: 2.4, perro: 3, gato: 2.2, lagartija: 1.1, rata: 0.7 },
    chaseChance: 0.38,
    night: { gorrion: 0, paloma: 0.4, lagartija: 0, rata: 1.8, gato: 2.8 },
  },
  // Barrio embrujado: el que más gatos tiene, y ratas de noche (los murciélagos son de adorno).
  'la-paternal': {
    per1000: { paloma: 2, gorrion: 2.2, perro: 2, gato: 4, lagartija: 1.1, rata: 0.9 },
    chaseChance: 0.34,
    night: { gorrion: 0, paloma: 0.3, lagartija: 0, rata: 2, gato: 5 },
  },
  // El reino de Chacarita: muchos perros (los caballos de la justa), gatos de torre y ratas de mazmorra.
  chacarita: {
    per1000: { paloma: 2.8, gorrion: 2.4, perro: 3, gato: 2.2, lagartija: 1.1, rata: 0.8 },
    chaseChance: 0.4,
    night: { gorrion: 0, paloma: 0.4, lagartija: 0, rata: 2, gato: 2.6 },
  },
  // Piratas sin mar: muchas palomas (que se creen gaviotas), gatos de barco y alguna rata de bodega.
  'villa-ortuzar': {
    per1000: { paloma: 3.4, gorrion: 2.2, perro: 2.2, gato: 2.4, lagartija: 1, rata: 0.7 },
    chaseChance: 0.36,
    night: { gorrion: 0, paloma: 0.4, lagartija: 0, rata: 1.8, gato: 2.6 },
  },
  // Calles que dan la vuelta: palomas desorientadas, gatos en los portones y algún perro paseando en redondo.
  'parque-chas': {
    per1000: { paloma: 2.6, gorrion: 2.8, perro: 2.4, gato: 2.2, lagartija: 1, rata: 0.5 },
    chaseChance: 0.36,
    night: { gorrion: 0, paloma: 0.3, lagartija: 0, rata: 1.5, gato: 2.6 },
  },
  // El campo adentro de la ciudad: muchos gorriones, perros sueltos y lagartijas al sol.
  agronomia: {
    per1000: { paloma: 1.6, gorrion: 4, perro: 2.8, gato: 1.4, lagartija: 1.8, rata: 0.6 },
    chaseChance: 0.4,
    night: { gorrion: 0, paloma: 0.2, lagartija: 0, rata: 1.8, gato: 2 },
  },
  'villa-pueyrredon': {
    per1000: { paloma: 2, gorrion: 3, perro: 2.3, gato: 2.6, lagartija: 1.2, rata: 0.4 },
    chaseChance: 0.36,
    night: { gorrion: 0, paloma: 0.2, lagartija: 0, rata: 1.2, gato: 3.2 },
  },
  // Los gatos de los talleres, que duermen arriba de los capós.
  'villa-crespo': {
    per1000: { gato: 2.8, paloma: 2.4, perro: 1.8, gorrion: 1.6, rata: 0.8, lagartija: 0.4 },
    chaseChance: 0.35,
    night: { gorrion: 0, paloma: 0.3, lagartija: 0, rata: 2, gato: 3 },
  },
  // Las palomas del frontón, y los perros que van atrás de la pelota.
  almagro: {
    per1000: { paloma: 2.8, perro: 2.4, gato: 1.8, gorrion: 1.6, rata: 0.6, lagartija: 0.4 },
    chaseChance: 0.4,
    night: { gorrion: 0, paloma: 0.3, lagartija: 0, rata: 1.8, gato: 2.6 },
  },
  // Casas con jardín y muchos gatos en las ventanas.
  caballito: {
    per1000: { gato: 2.8, perro: 2, gorrion: 2.2, paloma: 1.6, rata: 0.5, lagartija: 0.6 },
    chaseChance: 0.36,
    night: { gorrion: 0, paloma: 0.2, lagartija: 0, rata: 1.6, gato: 3 },
  },
  // Un parque enorme: perros de paseo, gorriones y muchas palomas.
  'parque-chacabuco': {
    per1000: { gato: 1.5, perro: 2.5, gorrion: 2.8, paloma: 2.4, rata: 0.5, lagartija: 0.7 },
    chaseChance: 0.42,
    night: { gorrion: 0, paloma: 0.3, lagartija: 0, rata: 1.8, gato: 2 },
  },
  // Cerca del río y con las puertas abiertas: el barrio de los pájaros.
  'nueva-pompeya': {
    per1000: { gato: 1.7, perro: 1.8, gorrion: 3, paloma: 2, rata: 0.8, lagartija: 0.5 },
    chaseChance: 0.4,
    night: { gorrion: 0, paloma: 0.3, lagartija: 0, rata: 2, gato: 2 },
  },
  // Zaguanes y talleres: el barrio de los gatos.
  'san-cristobal': {
    per1000: { gato: 2.2, perro: 1.5, gorrion: 1.4, paloma: 1.6, rata: 0.6, lagartija: 0.5 },
    chaseChance: 0.4,
    night: { gorrion: 0, paloma: 0.2, lagartija: 0, rata: 1.5, gato: 2 },
  },
};

export const DEFAULT_ANIMAL_MIX: AnimalMix = {
  per1000: { gato: 1.6, perro: 0.9, gorrion: 1.1, paloma: 0.5, rata: 0.3, lagartija: 0.3 },
  chaseChance: 0.25,
  night: { gorrion: 0, paloma: 0.3, lagartija: 0, rata: 2 },
};

export function animalMixFor(barrioId: string): AnimalMix {
  return ANIMAL_MIX[barrioId] ?? DEFAULT_ANIMAL_MIX;
}

/** Qué animales pide ?animal= para probar: una especie, una variante, "perseguidor" o "todos" (nada si no existe). */
export function forcedVariants(flag: string): string[] {
  const all = ANIMAL_VARIANTS.map((v) => v.id);
  if (flag === 'todos') return all;
  if (flag === 'perseguidor') return ['perro-grande'];
  if (ANIMAL_VARIANT_BY_ID[flag]) return [flag];
  return ANIMAL_VARIANTS.filter((v) => v.species === flag).map((v) => v.id);
}
