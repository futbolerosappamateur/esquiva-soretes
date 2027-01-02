/**
 * Tránsito de la calle (la que corre a lo largo de la vereda): los autos que
 * circulan, sus ocupantes y los acontecimientos especiales. Todo lo ajustable
 * está acá: carriles, velocidades, cantidad de autos por barrio y la frecuencia
 * de los especiales.
 *
 * Los dibujos salen de scripts/vehiculos (npm run vehiculos), que genera
 * vehicleArt.json: medidas, ruedas y cuadros de los ocupantes de cada uno.
 * NO hay autos estacionados: todo lo que aparece en la calle está circulando.
 */
import { GAME_HEIGHT, LAYOUT } from '../config/constants';
import vehicleArtData from './vehicleArt.json';

// ---------------------------------------------------------------------------
// Dibujos (generados)
// ---------------------------------------------------------------------------

export interface WheelArt {
  /** Centro de la rueda en el dibujo de la carrocería (px del atlas). */
  x: number;
  y: number;
  /** Radio del neumático (px): con él se calcula cuánto gira según lo que avanza. */
  r: number;
  /** Radio del disco que gira (la llanta y un poco de goma). */
  rr: number;
  /** Llanta dibujada en perspectiva: elipse de este ancho relativo (el disco se gira "achatado"). */
  sx?: number;
}

export interface VehicleArt {
  id: string;
  /** Clave de la textura (atlas) y archivo en public/assets/vehiculos/. */
  key: string;
  file: string;
  /** Píxeles del atlas por unidad del juego. */
  ppu: number;
  /** Hacia dónde mira el dibujo: 1 derecha, -1 izquierda. */
  faces: 1 | -1;
  body: { w: number; h: number };
  /** Fila (px) donde las ruedas tocan el piso. */
  groundY: number;
  wheels?: WheelArt[];
  /** Hay una versión espejada con los carteles legibles ("body-m"). */
  mirrored?: boolean;
  /** Ocupantes por cuadro de la lámina: lo que cambia en la cabina (null: igual al base). */
  overlays?: ({ x: number; y: number } | null)[];
  /** Cuadros enteros (la aparición del DeLorean, el polvo del Mach 5), con su lugar respecto de la carrocería. */
  full?: { frame: number; x: number; y: number }[];
  /** Criaturas (el tiranosaurio): cantidad de cuadros de la animación. */
  frames?: number;
  lengthU: number;
  heightU: number;
}

export const VEHICLE_ART: Record<string, VehicleArt> = Object.fromEntries(
  (vehicleArtData.vehicles as unknown as VehicleArt[]).map((v) => [v.id, v]),
);

export function vehicleArtUrl(art: VehicleArt): { png: string; json: string } {
  return { png: `assets/vehiculos/${art.file}`, json: `assets/vehiculos/${art.file.replace(/\.png$/, '.json')}` };
}

// ---------------------------------------------------------------------------
// Modelos (qué es cada auto y quiénes van adentro)
// ---------------------------------------------------------------------------

/** Una "historia" de los ocupantes: cuadros de la lámina (0 a 7) que se pasan en orden. */
export interface OccupantBehavior {
  id: string;
  frames: number[];
  /** Cuadros por segundo. */
  fps: number;
}

export type VehicleKind = 'chico' | 'compacto' | 'sedan' | 'familiar' | 'combi' | 'camioneta' | 'taxi' | 'especial';

export interface TrafficModel {
  id: string;
  kind: VehicleKind;
  /** Quiénes van adentro (para la documentación y las pruebas). */
  occupants: string;
  /** Peso relativo en el tránsito normal (0: sólo en los acontecimientos especiales). */
  weight: number;
  /** Auto viejo: tiembla un poco más (sobre todo parado en el semáforo). */
  old?: boolean;
  /** Historias de los ocupantes (sólo los dibujos con cuadros animados). */
  behaviors?: OccupantBehavior[];
}

/** Velocidad base de cada tipo (multiplica TRAFFIC_TUNING.speed): poca diferencia, así ninguno queda a la par del pibe. */
export const KIND_SPEED: Record<VehicleKind, number> = {
  chico: 0.96,
  compacto: 0.97,
  sedan: 1,
  familiar: 0.96,
  combi: 0.92,
  camioneta: 0.94,
  taxi: 1.08,
  especial: 1,
};

const talk = (frames: number[], fps = 3.5, id = 'charla'): OccupantBehavior => ({ id, frames, fps });

export const TRAFFIC_MODELS: TrafficModel[] = [
  // Láminas con los ocupantes animados (cada aparición elige una historia).
  { id: 'fiat600-charla', kind: 'compacto', occupants: 'una pareja que charla', weight: 3, old: true, behaviors: [talk([0, 1, 2, 3, 2, 4, 5, 4, 6, 7])] },
  {
    id: 'fiat500-saludo',
    kind: 'chico',
    occupants: 'un conductor que saluda',
    weight: 3,
    old: true,
    behaviors: [talk([0, 2, 3, 4, 3, 4, 5, 6], 4, 'saluda'), talk([0, 1, 6, 7, 1], 2.5, 'maneja')],
  },
  {
    id: 'sedan-enojado',
    kind: 'sedan',
    occupants: 'un conductor enojado que saca el puño por la ventanilla',
    weight: 3,
    behaviors: [talk([0, 1, 3, 4, 5, 4, 5, 4, 6, 7], 4, 'puño'), talk([0, 1, 2, 3, 2, 1, 6, 7], 3, 'rezonga')],
  },
  { id: 'citroen-risas', kind: 'compacto', occupants: 'una pareja que se ríe', weight: 3, old: true, behaviors: [talk([0, 1, 2, 3, 4, 3, 2, 5, 6, 7], 3.5, 'risas')] },
  {
    id: 'combi-familia',
    kind: 'combi',
    occupants: 'una familia que saluda y conversa',
    weight: 2,
    old: true,
    behaviors: [talk([0, 4, 5, 4, 5, 4, 6, 7], 4, 'saludan'), talk([0, 1, 2, 3, 2, 1, 6, 7], 3)],
  },
  { id: 'mini-musica', kind: 'chico', occupants: 'un conductor con auriculares que canta', weight: 3, behaviors: [talk([0, 1, 2, 3, 4, 5, 6, 7], 5, 'canta')] },

  // Paquete "con conductores": algunos con familia o acompañantes.
  { id: 'fiat500-amarillo', kind: 'chico', occupants: 'una conductora', weight: 1.5, old: true },
  { id: 'sedan-familiar-turquesa', kind: 'sedan', occupants: 'un padre con dos chicos', weight: 1.5 },
  { id: 'combi-naranja', kind: 'combi', occupants: 'una familia con equipaje en el techo', weight: 1, old: true },
  { id: 'mini-bordo', kind: 'chico', occupants: 'una pareja', weight: 1.5 },
  { id: 'fiat600-celeste', kind: 'chico', occupants: 'una conductora', weight: 1.5, old: true },
  { id: 'sedan-rojo-familia', kind: 'sedan', occupants: 'un padre con dos chicos', weight: 1.5 },
  { id: 'combi-crema', kind: 'combi', occupants: 'una familia con equipaje en el techo', weight: 1, old: true },
  { id: 'fiat500-mostaza', kind: 'chico', occupants: 'una conductora', weight: 1.5, old: true },
  { id: 'compacto-celeste', kind: 'compacto', occupants: 'un conductor con su hija', weight: 1.5, old: true },
  { id: 'escarabajo-rojo', kind: 'compacto', occupants: 'una pareja', weight: 1.5, old: true },
  { id: 'sedan-turquesa', kind: 'sedan', occupants: 'un conductor con un chico y una pelota', weight: 1.5 },
  { id: 'sedan-naranja', kind: 'sedan', occupants: 'una pareja de abuelos', weight: 1.5, old: true },
  { id: 'dos-cv-crema', kind: 'compacto', occupants: 'un conductor con su perro', weight: 1.5, old: true },
  { id: 'rural-azul', kind: 'familiar', occupants: 'una familia con plantas en el techo', weight: 1.2 },
  { id: 'compacto-verde', kind: 'compacto', occupants: 'un abuelo con su nieto', weight: 1.5, old: true },
  { id: 'camioneta-carga', kind: 'camioneta', occupants: 'un conductor con la caja cargada', weight: 1 },
  { id: 'taxi-clasico', kind: 'taxi', occupants: 'un taxista con una pasajera', weight: 2.5 },

  // Paquete "sólo conductor".
  { id: 'autito-celeste', kind: 'chico', occupants: 'un conductor', weight: 1, old: true },
  { id: 'sedan-naranja-2', kind: 'sedan', occupants: 'un conductor', weight: 1 },
  { id: 'escarabajo-bordo', kind: 'compacto', occupants: 'un conductor', weight: 1, old: true },
  { id: 'citroen-crema', kind: 'compacto', occupants: 'una conductora', weight: 1, old: true },
  { id: 'sedan-turquesa-2', kind: 'sedan', occupants: 'un conductor', weight: 1 },
  { id: 'familiar-verde', kind: 'familiar', occupants: 'un conductor', weight: 1 },
  { id: 'taxi-negro', kind: 'taxi', occupants: 'un taxista', weight: 2.5 },
  { id: 'combi-turquesa', kind: 'combi', occupants: 'un conductor', weight: 0.8, old: true },
  { id: 'mini-rojo', kind: 'chico', occupants: 'una conductora', weight: 1 },
  { id: 'familiar-mostaza', kind: 'familiar', occupants: 'un conductor', weight: 1 },
  { id: 'coupe-azul', kind: 'sedan', occupants: 'un conductor', weight: 1, old: true },
  { id: 'camioneta-menta', kind: 'camioneta', occupants: 'un conductor', weight: 1 },

  // Sólo en los acontecimientos especiales.
  { id: 'kombi-amarilla', kind: 'especial', occupants: 'la familia viajera', weight: 0, old: true, behaviors: [talk([0, 3, 4, 3, 4, 1, 2], 4, 'festejo'), talk([0, 1, 2, 5, 6, 7], 3)] },
  { id: 'mach5', kind: 'especial', occupants: 'el piloto con la bufanda al viento', weight: 0, behaviors: [{ id: 'bufanda', frames: [0, 1], fps: 14 }] },
  { id: 'delorean', kind: 'especial', occupants: 'el inventor despeinado', weight: 0, behaviors: [{ id: 'inventor', frames: [7, 4, 7, 6, 6, 7], fps: 3 }] },
  { id: 'jeep-safari', kind: 'especial', occupants: 'turistas aterrados', weight: 0, behaviors: [{ id: 'panico', frames: [0, 1, 2, 3, 4, 5, 4, 5, 7, 1], fps: 7 }] },
];

export const TRAFFIC_MODEL_BY_ID: Record<string, TrafficModel> = Object.fromEntries(TRAFFIC_MODELS.map((m) => [m.id, m]));

/** Los del tránsito de todos los días (los especiales tienen peso 0). */
export const REGULAR_MODELS = TRAFFIC_MODELS.filter((m) => m.weight > 0);

// ---------------------------------------------------------------------------
// Carriles, velocidades y cantidad de autos
// ---------------------------------------------------------------------------

export interface LaneDef {
  id: 'lejano' | 'cercano';
  /** Línea donde las ruedas tocan el piso (y del mundo): es también su profundidad. */
  baseY: number;
  /** Sentido de circulación: 1 hacia la derecha, -1 hacia la izquierda. */
  dir: 1 | -1;
}

export const TRAFFIC_TUNING = {
  /**
   * Dos carriles con sentidos opuestos, dentro de la franja de la calle (220 a
   * 270). Se maneja por la derecha: mirando la vereda desde enfrente, el carril
   * pegado al cordón va hacia la izquierda y el de adelante, hacia la derecha.
   * Los dos se dibujan a la misma escala (el juego no achica lo que está más
   * lejos: el pibe tampoco cambia de tamaño cuando va hacia el fondo).
   */
  lanes: [
    { id: 'lejano', baseY: LAYOUT.streetTop + 34, dir: -1 },
    { id: 'cercano', baseY: GAME_HEIGHT - 2, dir: 1 },
  ] as LaneDef[],
  /** Los más altos (combis, el jeep) van por el carril de adelante: en el del cordón taparían la vereda. */
  maxFarLaneHeight: 50,
  /**
   * Velocidad de crucero (unidades por segundo; el pibe camina a 74 y corre a
   * 124). Con 118 a 172 había autos que iban a la par suya: ahora hasta el más
   * lento (una combi, a 179) le saca más de 50 por segundo al pibe corriendo y
   * cruza la pantalla en menos de 10 segundos. Con los tipos, de 179 a 265:
   * unos 21 a 31 km/h (31 unidades por metro), lo normal en una calle de barrio.
   */
  speed: [195, 245] as [number, number],
  accel: 90,
  /** Frenado normal y el máximo (si no le queda otra). */
  decel: 150,
  hardDecel: 320,
  /** Distancia mínima entre autos parados y tiempo de reacción del que viene atrás. */
  minGap: 12,
  headway: 0.85,
  /** Frenan con el paragolpes a esta distancia de la calle que cruza. */
  stopMargin: 6,
  /** Aparecen y desaparecen fuera de la pantalla, a esta distancia del borde. */
  spawnMargin: 150,
  despawnMargin: 230,
  /**
   * Autos por segundo y por carril (promedio, antes del ritmo). Subió con la
   * velocidad (era 0,3 a 118–172): así sigue habiendo casi los mismos autos en
   * la pantalla, que si no quedaban más separados.
   */
  baseRate: 0.42,
  /**
   * Ritmo: la calle alterna ratos tranquilos (casi nadie) y ratos con varios
   * autos seguidos, con duraciones al azar. Sumado a los semáforos, que juntan
   * a los autos en grupos, la circulación no es una repetición mecánica.
   */
  rhythm: {
    calm: { factor: 0.22, duration: [5, 14] as [number, number] },
    busy: { factor: 1.75, duration: [4, 10] as [number, number] },
  },
  /** Cantidad de autos por barrio (multiplica baseRate; también la ambientación: de noche, menos). Los que no están, 1. */
  barrio: { versalles: 0.75, 'san-telmo': 1, monserrat: 1.35, 'la-boca': 0.9, palermo: 1.15, 'villa-lugano': 0.85, belgrano: 1.1, 'san-nicolas': 1.35, recoleta: 1.15, mataderos: 0.9, 'puerto-madero': 1.05, retiro: 1.3, balvanera: 1.3, 'san-cristobal': 1.1, constitucion: 1.35, barracas: 1.15, 'parque-patricios': 1.05, 'nueva-pompeya': 1.15, boedo: 1.15, 'parque-chacabuco': 1.1, caballito: 1.2, almagro: 1.2, 'villa-crespo': 1.3, colegiales: 1.05, nunez: 1.15, saavedra: 0.95, coghlan: 0.8, 'villa-urquiza': 1.1, 'villa-pueyrredon': 0.95, agronomia: 0.8, 'parque-chas': 0.85, 'villa-ortuzar': 1, chacarita: 1.25, 'la-paternal': 1.2, 'villa-gral-mitre': 1.1, 'villa-santa-rita': 1, 'villa-del-parque': 1.1, 'villa-devoto': 1, 'monte-castro': 1.1, 'villa-real': 1.05, liniers: 1.25, 'parque-avellaneda': 1.1, 'villa-riachuelo': 1.35, 'villa-soldati': 1.15, flores: 1.2, floresta: 1.2, 'velez-sarsfield': 1.2, 'villa-luro': 1.2 } as Record<string, number>,
  /** Modelos distintos por nivel (se bajan sólo esos): los animados casi siempre están. */
  modelsPerLevel: 14,
  animatedPerLevel: 5,
  /** Movimiento de la carrocería (unidades y radianes): todo sutil. */
  bob: { amplitude: 0.22, oldAmplitude: 0.34, wavelength: 46, idleShake: 0.14 },
  pitch: { perAccel: 0.00009, max: 0.011, stiffness: 38, damping: 9 },
};

// ---------------------------------------------------------------------------
// Acontecimientos especiales
// ---------------------------------------------------------------------------

export type SpecialEventId = 'mach5' | 'delorean' | 'kombi' | 'jurassic';

export interface SpecialEventDef {
  id: SpecialEventId;
  label: string;
  /** Probabilidad de que pase en un nivel (no por segundo: así no se repite en una partida larga). */
  chancePerLevel: number;
  /** Raro: a lo sumo uno de estos por nivel. */
  rare: boolean;
  /** Carril por el que pasa. */
  lane: LaneDef['id'];
  /** Velocidad (unidades por segundo; el DeLorean, la de después de aparecer). */
  speed: number;
  /** Dibujos que necesita (se bajan sólo si el acontecimiento va a pasar). */
  art: string[];
}

export const SPECIAL_EVENTS: Record<SpecialEventId, SpecialEventDef> = {
  // El dibujo mira a la izquierda y lleva el "5": va siempre hacia la izquierda, sin espejarse.
  // Rapidísimo, pero que se vea qué es: cruza la pantalla en algo más de un segundo (a 1200 no se distinguía).
  mach5: { id: 'mach5', label: 'MACH 5', chancePerLevel: 0.05, rare: true, lane: 'lejano', speed: 400, art: ['mach5'] },
  delorean: { id: 'delorean', label: 'DELOREAN', chancePerLevel: 0.05, rare: true, lane: 'cercano', speed: 300, art: ['delorean'] },
  jurassic: { id: 'jurassic', label: 'JURASSIC', chancePerLevel: 0.06, rare: true, lane: 'cercano', speed: 300, art: ['jeep-safari', 'tiranosaurio'] },
  // La familia va tranquila (un poco más lenta que el resto, así se la ve), pero más rápido que el pibe corriendo.
  kombi: { id: 'kombi', label: 'KOMBI', chancePerLevel: 0.2, rare: false, lane: 'cercano', speed: 195, art: ['kombi-amarilla'] },
};

export const SPECIAL_TUNING = {
  /** Pasan entre el 15 % y el 85 % del recorrido del nivel. */
  window: [0.15, 0.85] as [number, number],
  /** Segundos mínimos entre dos acontecimientos del mismo nivel. */
  minGapSeconds: 25,
  /** Al reiniciar no se repite: el mismo no vuelve hasta dentro de estos niveles jugados... */
  cooldownPlays: 4,
  /** ...ni antes de estos minutos. */
  cooldownMinutes: 8,
  /**
   * Antes de cada acontecimiento se vacía su carril: dejan de entrar autos y
   * los que están se van (en los barrios con mucho tránsito, si no, casi nunca
   * quedaba libre). Si en este rato no se pudo, se suelta y se prueba más tarde.
   */
  clearMaxSeconds: 14,
  clearRetrySeconds: 6,
  /**
   * El DeLorean aparece andando: mientras se materializa va un poco más rápido
   * que la cámara (que sólo avanza), así la aparición entera queda en la
   * pantalla aunque el pibe camine o corra. Después acelera y se va.
   */
  delorean: {
    /** Dónde aparece el centro del auto: unidades desde el borde izquierdo de la pantalla (lejos del joystick), más una variación. */
    screenX: 150,
    screenJitter: 30,
    /** Segundos desde las primeras chispas hasta que el auto queda entero. */
    appearSeconds: 1.3,
    /** Mientras aparece: la velocidad de la cámara más esto, sin bajar del mínimo (las ruedas giran) ni pasar el máximo. */
    relSpeed: 50,
    minSpeed: 120,
    maxSpeed: 320,
  },
};
