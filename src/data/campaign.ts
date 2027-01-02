import type { BarrioTraits } from './barrioTraits';
import type { EnvironmentId } from './environments';

/**
 * Estructura de la campaña: CIUDAD → BARRIOS → NIVELES → CUADRAS.
 *
 * Todo es configuración: las cuadras no se programan a mano. Cada nivel
 * enumera sus calles (la dificultad sale de su lugar en la campaña) y el
 * generador arma veredas, obstáculos, cruces y decoración a partir de estos datos.
 */

/** Una cuadra: la calle que se recorre y las dos esquinas. */
export interface StreetBlock {
  street: string;
  from: string;
  to: string;
}

/** Patrón obligatorio en un punto de una cuadra (0 = comienzo, 1 = esquina). */
export interface ScriptedPattern {
  at: number;
  pattern: string;
}

export interface LevelDef {
  /** Identificador único y estable (se usa en el guardado). */
  id: string;
  /** 1, 2 o 3 dentro del barrio. */
  number: number;
  name: string;
  /** Ambientación (día, noche, otoño...). No queda atada al número de nivel. */
  environment: EnvironmentId;
  /** Las cuadras en orden (la cantidad sale de CAMPAIGN_TUNING.blocksPerLevel). */
  blocks: StreetBlock[];
  /**
   * Dificultad al comienzo y al final del nivel (0 = tranqui, 1 = campo
   * minado). Si no se indica, sale de la curva de la campaña
   * (DIFFICULTY_CURVE en config/balance.ts): sube de barrio en barrio.
   */
  difficulty?: [number, number];
  /** Multiplica la duración estimada del nivel (1 = valor de configuración). */
  durationScale?: number;
  /** Semilla fija (por defecto se deriva del id: el nivel es siempre igual). */
  seed?: number;
  /** Guiones de patrones por cuadra (índice de cuadra → patrones). */
  scripts?: Record<number, ScriptedPattern[]>;
  /** Puntajes para 2 y 3 estrellas (si no se indican, se calculan solos). */
  stars?: { two: number; three: number };
  /** Tránsito más o menos intenso que el normal (1 = normal). */
  traffic?: number;
  /** Cuadra (índice) donde aparece la misión del nivel. */
  missionBlock?: number;
  /** Misión del nivel (por defecto, la basura del portero). */
  missionId?: string;
  /** Cuadras (índices) donde una vecina riega la vereda. */
  waterBlocks?: number[];
  /** Tiempos (segundos) para el bonus de velocidad; si no se indican, se calculan solos. */
  timeTargets?: { excellent: number; good: number; ok: number };
}

export interface BarrioDef {
  id: string;
  name: string;
  /** Nombre tal como figura en los datos geográficos oficiales. */
  geoName: string;
  comuna: number;
  /** Tema visual de las veredas (ver world/themes.ts). */
  theme: string;
  /** Lo que hace distinto a este barrio al jugarlo (ver data/barrioTraits.ts). */
  traits?: Partial<BarrioTraits>;
  /** Niveles jugables. Vacío = "próximamente". */
  levels: LevelDef[];
  /** Si sus niveles son un recorrido provisional (se avisa en pantalla). */
  provisional?: boolean;
}

/** La primera cuadra del juego presenta cada obstáculo antes de combinarlos. */
const INTRO_SCRIPT: ScriptedPattern[] = [
  { at: 0.12, pattern: 'tiles' },
  { at: 0.3, pattern: 'leaves' },
  { at: 0.5, pattern: 'giant' },
  { at: 0.7, pattern: 'leaves' },
  { at: 0.88, pattern: 'giant' },
];

const route = (street: string, corners: string[]): StreetBlock[] =>
  corners.slice(0, -1).map((from, i) => ({ street, from, to: corners[i + 1] }));

const SAN_TELMO_SOUTH = ['INDEPENDENCIA', 'ESTADOS UNIDOS', 'CARLOS CALVO', 'HUMBERTO 1°', 'SAN JUAN', 'COCHABAMBA'];
const MONSERRAT_NORTH = ['INDEPENDENCIA', 'CHILE', 'MÉXICO', 'VENEZUELA', 'BELGRANO', 'MORENO'];

/*
 * Versalles: el barrio de prueba, donde se sacan las fotos para el arte
 * definitivo. Casas bajas, árboles, tranquilidad, perros, vecinas regando y
 * todos hinchas de Vélez. El recorrido son las cuadras que se fotografían: todo
 * el pasaje Aguaribay (3 cuadras) y dos de Madero. FALTAN LAS ESQUINAS: mientras
 * tanto el juego muestra sólo el nombre de la calle.
 */
const VERSALLES_ROUTE: StreetBlock[] = [
  { street: 'PASAJE AGUARIBAY', from: '', to: '' },
  { street: 'PASAJE AGUARIBAY', from: '', to: '' },
  { street: 'PASAJE AGUARIBAY', from: '', to: '' },
  { street: 'MADERO', from: '', to: '' },
  { street: 'MADERO', from: '', to: '' },
];

const VERSALLES: BarrioDef = {
  id: 'versalles',
  name: 'VERSALLES',
  geoName: 'Versalles',
  comuna: 10,
  theme: 'versalles',
  // Tranquilo de gente, pero lleno de perros (y de lo que dejan): nadie apurado por la
  // vereda, pocas palomas y muchos paseadores y vecinas.
  traits: { crowd: 0, pigeons: 0.6, brokenSidewalk: 0.2, background: { walker: 1.8, lady: 1.4, tourist: 0 } },
  provisional: true,
  levels: [
    {
      id: 'versalles-1',
      number: 1,
      name: 'LA SIESTA EN AGUARIBAY',
      environment: 'day',
      blocks: VERSALLES_ROUTE,
      traffic: 0.6,
      missionBlock: 2,
      missionId: 'lost-dog',
      waterBlocks: [1, 3],
    },
    {
      id: 'versalles-2',
      number: 2,
      name: 'AGUARIBAY DE NOCHE',
      environment: 'night',
      blocks: VERSALLES_ROUTE,
      traffic: 0.5,
      missionBlock: 1,
    },
    {
      id: 'versalles-3',
      number: 3,
      name: 'OTOÑO EN AGUARIBAY',
      environment: 'autumn',
      blocks: VERSALLES_ROUTE,
      traffic: 0.6,
      missionBlock: 3,
      missionId: 'lost-dog',
      waterBlocks: [1, 2, 4],
    },
  ],
};

const SAN_TELMO: BarrioDef = {
  id: 'san-telmo',
  name: 'SAN TELMO',
  geoName: 'San Telmo',
  comuna: 1,
  theme: 'san-telmo',
  levels: [
    {
      id: 'san-telmo-1',
      number: 1,
      name: 'DEFENSA A PLENO SOL',
      environment: 'day',
      blocks: route('DEFENSA', SAN_TELMO_SOUTH),
      scripts: { 0: INTRO_SCRIPT },
      missionBlock: 1,
      waterBlocks: [3],
    },
    {
      id: 'san-telmo-2',
      number: 2,
      name: 'BOLÍVAR DE NOCHE',
      environment: 'night',
      blocks: route('BOLÍVAR', [...SAN_TELMO_SOUTH].reverse()),
      traffic: 0.85,
      missionBlock: 2,
      missionId: 'lost-dog',
    },
    {
      id: 'san-telmo-3',
      number: 3,
      name: 'PERÚ EN OTOÑO',
      environment: 'autumn',
      blocks: route('PERÚ', SAN_TELMO_SOUTH),
      missionBlock: 1,
      waterBlocks: [2, 3],
    },
  ],
};

const MONSERRAT: BarrioDef = {
  id: 'monserrat',
  name: 'MONSERRAT',
  geoName: 'Monserrat',
  comuna: 1,
  theme: 'monserrat',
  // El centro: la vereda llena de gente apurada, palomas de la Plaza de Mayo y pocos árboles.
  traits: { crowd: 0.8, pigeons: 1.8, trees: 0.6, background: { walker: 0.6, lady: 1, tourist: 1.4 } },
  provisional: true,
  levels: [
    {
      id: 'monserrat-1',
      number: 1,
      name: 'DEFENSA RUMBO A LA PLAZA',
      environment: 'day',
      blocks: route('DEFENSA', MONSERRAT_NORTH),
      traffic: 1.15,
      missionBlock: 2,
      missionId: 'lost-dog',
      waterBlocks: [1, 3],
    },
    {
      id: 'monserrat-2',
      number: 2,
      name: 'PERÚ A LA NOCHE',
      environment: 'night',
      blocks: route('PERÚ', [...MONSERRAT_NORTH].reverse()),
      traffic: 1.0,
      missionBlock: 1,
    },
    {
      id: 'monserrat-3',
      number: 3,
      name: 'PIEDRAS EN OTOÑO',
      environment: 'autumn',
      blocks: route('PIEDRAS', MONSERRAT_NORTH),
      traffic: 1.2,
      missionBlock: 3,
      missionId: 'lost-dog',
      waterBlocks: [2, 4],
    },
  ],
};

/*
 * La Boca: conventillos de chapa de todos colores, cantinas, tango y turistas. La
 * vereda está rota, hay pocos árboles y mucha gente. Las esquinas son las de verdad.
 */
const LA_BOCA: BarrioDef = {
  id: 'la-boca',
  name: 'LA BOCA',
  geoName: 'La Boca',
  comuna: 4,
  theme: 'la-boca',
  traits: { crowd: 0.5, trees: 0.4, brokenSidewalk: 0.5, background: { walker: 0.6, lady: 0.8, tourist: 2.5 } },
  levels: [
    {
      id: 'la-boca-1',
      number: 1,
      name: 'DE CAMINITO A LA CANCHA',
      environment: 'day',
      blocks: route('DEL VALLE IBERLUCEA', ['MAGALLANES', 'LAMADRID', 'OLAVARRÍA', 'SUÁREZ', 'BRANDSEN', 'PINZÓN']),
      traffic: 0.9,
      missionBlock: 2,
      waterBlocks: [1, 3],
    },
    {
      id: 'la-boca-2',
      number: 2,
      name: 'CANTINAS DE NECOCHEA',
      environment: 'night',
      blocks: route('NECOCHEA', ['PINZÓN', 'BRANDSEN', 'SUÁREZ', 'OLAVARRÍA', 'LAMADRID', 'PEDRO DE MENDOZA']),
      traffic: 0.8,
      missionBlock: 1,
      missionId: 'lost-dog',
    },
    {
      id: 'la-boca-3',
      number: 3,
      name: 'OLAVARRÍA BAJO LA LLUVIA',
      environment: 'rain',
      blocks: route('OLAVARRÍA', ['DEL VALLE IBERLUCEA', 'PALOS', 'MARTÍN RODRÍGUEZ', 'ALTE. BROWN', 'NECOCHEA', 'MINISTRO BRIN']),
      missionBlock: 3,
      waterBlocks: [1, 2, 4],
    },
  ],
};

/** Muchos paseadores con perros, palomas y veredas casi sanas. */
const PALERMO: BarrioDef = {
  id: 'palermo',
  name: 'PALERMO',
  geoName: 'Palermo',
  comuna: 14,
  theme: 'palermo',
  traits: { crowd: 0.35, pigeons: 0.8, brokenSidewalk: 0.15, background: { walker: 2.5, lady: 1, tourist: 0.8 } },
  levels: [
    {
      id: 'palermo-1',
      number: 1,
      name: 'DE PASEO POR HONDURAS',
      environment: 'day',
      blocks: route('HONDURAS', ['THAMES', 'BORGES', 'GURRUCHAGA', 'ARMENIA', 'MALABIA', 'SCALABRINI ORTIZ']),
      missionBlock: 2,
      missionId: 'lost-dog',
      waterBlocks: [1, 3],
    },
    {
      id: 'palermo-2',
      number: 2,
      name: 'LA NOCHE DE THAMES',
      environment: 'night',
      blocks: route('THAMES', ['NICETO VEGA', 'CABRERA', 'GORRITI', 'HONDURAS', 'EL SALVADOR', 'COSTA RICA']),
      traffic: 1.1,
      missionBlock: 3,
    },
    {
      id: 'palermo-3',
      number: 3,
      name: 'OTOÑO EN EL BOTÁNICO',
      environment: 'autumn',
      blocks: route('REP. ÁRABE SIRIA', ['LAS HERAS', 'J. M. GUTIÉRREZ', 'CABELLO', 'CERVIÑO', 'J. F. SEGUÍ', 'DEL LIBERTADOR']),
      missionBlock: 1,
      waterBlocks: [2, 4],
    },
  ],
};

/** Veredas rotas de punta a punta, ni un árbol y perros sueltos. */
const LUGANO: BarrioDef = {
  id: 'villa-lugano',
  name: 'VILLA LUGANO',
  geoName: 'Villa Lugano',
  comuna: 8,
  theme: 'villa-lugano',
  traits: { crowd: 0.2, trees: 0, brokenSidewalk: 1, background: { walker: 1, lady: 1, tourist: 0 } },
  levels: [
    {
      id: 'villa-lugano-1',
      number: 1,
      name: 'SÁBADO EN MURGUIONDO',
      environment: 'day',
      blocks: route('MURGUIONDO', ['AQUINO', 'SOMELLERA', 'DELFÍN GALLO', 'RIESTRA', 'SAYOS', 'BATLLE Y ORDÓÑEZ']),
      missionBlock: 3,
      missionId: 'lost-dog',
      waterBlocks: [2, 4],
    },
    {
      id: 'villa-lugano-2',
      number: 2,
      name: 'CUMBIA EN CHILAVERT',
      environment: 'night',
      blocks: route('CHILAVERT', ['CAFAYATE', 'M. LEGUIZAMÓN', 'MURGUIONDO', 'OLIDEN', 'LARRAZÁBAL', 'LARRAYA']),
      traffic: 1.1,
      missionBlock: 2,
    },
    {
      id: 'villa-lugano-3',
      number: 3,
      name: 'INVIERNO EN LOS MONOBLOCKS',
      environment: 'winter',
      blocks: route('S. DE LA FRONTERA', ['GUERRICO', 'RACEDO', 'SAN CARLOS', 'COSTAMAGNA', 'C. RAMÍREZ', 'URIBURU']),
      missionBlock: 1,
      waterBlocks: [3],
    },
  ],
};

const BELGRANO: BarrioDef = {
  id: 'belgrano',
  name: 'BELGRANO',
  geoName: 'Belgrano',
  comuna: 13,
  theme: 'belgrano',
  traits: { crowd: 0.6, pigeons: 1.2, brokenSidewalk: 0.2, background: { walker: 1.2, lady: 1.2, tourist: 1.6 } },
  levels: [
    {
      id: 'belgrano-1',
      number: 1,
      name: 'DOMINGO EN ARRIBEÑOS',
      environment: 'day',
      blocks: route('ARRIBEÑOS', ['ECHEVERRÍA', 'JURAMENTO', 'MENDOZA', 'OLAZÁBAL', 'BLANCO ENCALADA', 'MONROE']),
      missionBlock: 2,
      missionId: 'lost-dog',
      waterBlocks: [1, 3],
    },
    {
      id: 'belgrano-2',
      number: 2,
      name: 'LA NOCHE DE JURAMENTO',
      environment: 'night',
      blocks: route('JURAMENTO', ['V. DE OBLIGADO', 'CUBA', 'ARCOS', "O'HIGGINS", '3 DE FEBRERO', '11 DE SEPTIEMBRE']),
      traffic: 1.15,
      missionBlock: 1,
    },
    {
      id: 'belgrano-3',
      number: 3,
      name: 'OTOÑO EN LAS BARRANCAS',
      environment: 'autumn',
      blocks: route('11 DE SEPTIEMBRE', ['JOSÉ HERNÁNDEZ', 'LA PAMPA', 'SUCRE', 'ECHEVERRÍA', 'JURAMENTO', 'MENDOZA']),
      missionBlock: 3,
      waterBlocks: [2],
    },
  ],
};

const SAN_NICOLAS: BarrioDef = {
  id: 'san-nicolas',
  name: 'SAN NICOLÁS',
  geoName: 'San Nicolas',
  comuna: 1,
  theme: 'san-nicolas',
  traits: { crowd: 0.7, pigeons: 1.5, brokenSidewalk: 0.3, background: { walker: 1.6, lady: 1.1, tourist: 1.4 } },
  levels: [
    {
      id: 'san-nicolas-1',
      number: 1,
      name: 'MEDIODÍA EN LA CITY',
      environment: 'day',
      blocks: route('SAN MARTÍN', ['BARTOLOMÉ MITRE', 'PERÓN', 'SARMIENTO', 'CORRIENTES', 'LAVALLE', 'TUCUMÁN']),
      missionBlock: 2,
      waterBlocks: [3],
    },
    {
      id: 'san-nicolas-2',
      number: 2,
      name: 'CORRIENTES NO DUERME',
      environment: 'night',
      blocks: route('CORRIENTES', ['CALLAO', 'RODRÍGUEZ PEÑA', 'MONTEVIDEO', 'PARANÁ', 'URUGUAY', 'TALCAHUANO']),
      traffic: 1.2,
      missionBlock: 1,
    },
    {
      id: 'san-nicolas-3',
      number: 3,
      name: 'OTOÑO EN TRIBUNALES',
      environment: 'autumn',
      blocks: route('TALCAHUANO', ['SARMIENTO', 'CORRIENTES', 'LAVALLE', 'TUCUMÁN', 'VIAMONTE', 'CÓRDOBA']),
      missionBlock: 3,
      missionId: 'lost-dog',
      waterBlocks: [2],
    },
  ],
};

/** Palacios, veredas cuidadas y más perros que en ningún otro lado. */
const RECOLETA: BarrioDef = {
  id: 'recoleta',
  name: 'RECOLETA',
  geoName: 'Recoleta',
  comuna: 2,
  theme: 'recoleta',
  traits: { crowd: 0.5, pigeons: 1, brokenSidewalk: 0.12, background: { walker: 2.4, lady: 1.3, tourist: 1.2 } },
  levels: [
    {
      id: 'recoleta-1',
      number: 1,
      name: 'PALACIOS Y PASEADORES',
      environment: 'day',
      blocks: route('ALVEAR', ['AYACUCHO', 'CALLAO', 'RODRÍGUEZ PEÑA', 'MONTEVIDEO', 'PARERA', 'LIBERTAD']),
      missionBlock: 2,
      missionId: 'lost-dog',
      waterBlocks: [1, 3],
    },
    {
      id: 'recoleta-2',
      number: 2,
      name: 'NOCHE DE GALA',
      environment: 'night',
      blocks: route('QUINTANA', ['AYACUCHO', 'CALLAO', 'RODRÍGUEZ PEÑA', 'MONTEVIDEO', 'PARERA', 'LIBERTAD']),
      traffic: 1.1,
      missionBlock: 3,
    },
    {
      id: 'recoleta-3',
      number: 3,
      name: 'OTOÑO EN LA FERIA',
      environment: 'autumn',
      blocks: route('JUNÍN', ['FRENCH', 'PEÑA', 'PACHECO DE MELO', 'LAS HERAS', 'VICENTE LÓPEZ', 'GUIDO']),
      missionBlock: 1,
      waterBlocks: [2, 4],
    },
  ],
};

/** La feria criolla: caballos, chacarera, humo de parrilla y veredas de barrio. */
const MATADEROS: BarrioDef = {
  id: 'mataderos',
  name: 'MATADEROS',
  geoName: 'Mataderos',
  comuna: 9,
  theme: 'mataderos',
  traits: { crowd: 0.5, pigeons: 1.1, brokenSidewalk: 0.3, background: { walker: 2.3, lady: 1.3, tourist: 0.9 } },
  levels: [
    {
      id: 'mataderos-1',
      number: 1,
      name: 'DOMINGO DE FERIA',
      environment: 'day',
      blocks: route('L. DE LA TORRE', ['RODÓ', 'DIRECTORIO', 'TANDIL', 'DE LOS CORRALES', 'GARZÓN', 'SAN PEDRO']),
      missionBlock: 2,
      waterBlocks: [1, 3],
    },
    {
      id: 'mataderos-2',
      number: 2,
      name: 'NOCHE DE PEÑA',
      environment: 'night',
      blocks: route('ALBERDI', ['CAFAYATE', 'LEGUIZAMÓN', 'MURGUIONDO', 'OLIDEN', 'PIERES', 'LARRAZÁBAL']),
      traffic: 1.15,
      missionBlock: 3,
      missionId: 'lost-dog',
    },
    {
      id: 'mataderos-3',
      number: 3,
      name: 'OTOÑO CRIOLLO',
      environment: 'autumn',
      blocks: route('MURGUIONDO', ['ALBERDI', 'BRAGADO', 'TAPALQUÉ', 'RODÓ', 'CHASCOMÚS', 'DIRECTORIO']),
      missionBlock: 1,
      waterBlocks: [2, 4],
    },
  ],
};

/** Los diques: docks de ladrillo, grúas, veleros, torres de vidrio y la reserva al lado. */
const PUERTO_MADERO: BarrioDef = {
  id: 'puerto-madero',
  name: 'PUERTO MADERO',
  geoName: 'Puerto Madero',
  comuna: 1,
  theme: 'puerto-madero',
  traits: { crowd: 0.5, pigeons: 1, brokenSidewalk: 0.06, background: { walker: 2.4, lady: 1, tourist: 1.6 } },
  // Las calles del barrio llevan nombres de mujeres.
  levels: [
    {
      id: 'puerto-madero-1',
      number: 1,
      name: 'LA VUELTA AL DIQUE',
      environment: 'day',
      blocks: route('JUANA MANSO', ['ENCARNACIÓN EZCURRA', 'PETRONA EYLE', 'MARTHA SALOTTI', 'AZUCENA VILLAFLOR', 'AZUCENA MAIZANI', 'MARTA LYNCH']),
      missionBlock: 2,
      waterBlocks: [1, 3],
    },
    {
      id: 'puerto-madero-2',
      number: 2,
      name: 'LUCES DEL PUERTO',
      environment: 'night',
      blocks: route('OLGA COSSETTINI', ['MARTA LYNCH', 'CAROLA LORENZINI', 'MANUELA SÁENZ', 'MACACHA GÜEMES', 'VICTORIA OCAMPO', 'EMMA DE LA BARRA']),
      traffic: 1.15,
      missionBlock: 3,
      missionId: 'lost-dog',
    },
    {
      id: 'puerto-madero-3',
      number: 3,
      name: 'VIENTO DEL RÍO',
      environment: 'rain',
      blocks: route('PIERINA DEALESSI', ['MANUELA SÁENZ', 'TRINIDAD GUEVARA', 'VICTORIA OCAMPO', 'EMMA DE LA BARRA', 'M. S. DE THOMPSON', 'CECILIA GRIERSON']),
      missionBlock: 1,
      waterBlocks: [2, 4],
    },
  ],
};

/** Trenes, micros y valijas: la estación, la barranca de la plaza y los bares de Reconquista. */
const RETIRO: BarrioDef = {
  id: 'retiro',
  name: 'RETIRO',
  geoName: 'Retiro',
  comuna: 1,
  theme: 'retiro',
  traits: { crowd: 0.9, pigeons: 1.6, brokenSidewalk: 0.1, background: { walker: 3, lady: 1, tourist: 1.4 } },
  levels: [
    {
      id: 'retiro-1',
      number: 1,
      name: 'SE VA EL TREN',
      environment: 'day',
      blocks: route('AV. DEL LIBERTADOR', ['AV. MAIPÚ', 'BASAVILBASO', 'ESMERALDA', 'SUIPACHA', 'CARLOS PELLEGRINI', 'CERRITO']),
      traffic: 1.1,
      missionBlock: 2,
      waterBlocks: [1, 3],
    },
    {
      id: 'retiro-2',
      number: 2,
      name: 'EL ÚLTIMO ANDÉN',
      environment: 'night',
      blocks: route('RECONQUISTA', ['AV. CÓRDOBA', 'TRES SARGENTOS', 'PARAGUAY', 'M. T. DE ALVEAR', 'DR. RICARDO ROJAS', 'AV. L. N. ALEM']),
      traffic: 1.15,
      missionBlock: 3,
      missionId: 'lost-dog',
    },
    {
      id: 'retiro-3',
      number: 3,
      name: 'ESCARCHA EN LA BARRANCA',
      environment: 'winter',
      blocks: route('ESMERALDA', ['PARAGUAY', 'M. T. DE ALVEAR', 'AV. SANTA FE', 'SARGENTO CABRAL', 'ARENALES', 'JUNCAL']),
      missionBlock: 1,
      waterBlocks: [2, 4],
    },
  ],
};

/** El Once y el Abasto: telas, botones y cotillón, el filete porteño y las canciones del bar de la esquina. */
const BALVANERA: BarrioDef = {
  id: 'balvanera',
  name: 'BALVANERA',
  geoName: 'Balvanera',
  comuna: 3,
  theme: 'balvanera',
  traits: { crowd: 1, pigeons: 1.4, brokenSidewalk: 0.16, background: { walker: 3.4, lady: 1.2, tourist: 0.8 } },
  levels: [
    {
      id: 'balvanera-1',
      number: 1,
      name: 'LIQUIDACIÓN TOTAL',
      environment: 'day',
      blocks: route('LAVALLE', ['AV. PUEYRREDÓN', 'PASO', 'LARREA', 'AZCUÉNAGA', 'PASTEUR', 'PTE. J. E. URIBURU']),
      traffic: 1.1,
      missionBlock: 2,
      waterBlocks: [1, 3],
    },
    {
      id: 'balvanera-2',
      // Con la semilla de siempre entraba una cartelera menos: las casas del Once tienen poca pared lisa.
      seed: 1304,
      number: 2,
      name: 'ROCK EN EL ABASTO',
      environment: 'night',
      blocks: route('AGÜERO', ['AV. CORRIENTES', 'HUMAHUACA', 'GUARDIA VIEJA', 'LAVALLE', 'ZELAYA', 'TUCUMÁN']),
      missionBlock: 3,
      missionId: 'lost-dog',
    },
    {
      id: 'balvanera-3',
      number: 3,
      name: 'OTOÑO EN EL CONGRESO',
      environment: 'autumn',
      blocks: route('HIPÓLITO YRIGOYEN', ['PICHINCHA', 'PASCO', 'RINCÓN', 'SARANDÍ', 'COMBATE DE LOS POZOS', 'AV. ENTRE RÍOS']),
      traffic: 1.1,
      missionBlock: 1,
      waterBlocks: [2, 4],
    },
  ],
};

/** Zaguanes, talleres y milongas: el barrio donde se baila hasta tarde y todavía pasa el sodero. */
const SAN_CRISTOBAL: BarrioDef = {
  id: 'san-cristobal',
  name: 'SAN CRISTÓBAL',
  geoName: 'San Cristobal',
  comuna: 3,
  theme: 'san-cristobal',
  traits: { crowd: 0.75, pigeons: 1.1, brokenSidewalk: 0.2, background: { walker: 3, lady: 1.6, tourist: 0.4 } },
  levels: [
    {
      id: 'san-cristobal-1',
      number: 1,
      name: 'PASA EL SODERO',
      environment: 'day',
      blocks: route('HUMBERTO PRIMO', ['AV. ENTRE RÍOS', 'COMBATE DE LOS POZOS', 'SARANDÍ', 'RINCÓN', 'PASCO', 'PICHINCHA']),
      missionBlock: 2,
      waterBlocks: [1, 3],
    },
    {
      id: 'san-cristobal-2',
      number: 2,
      name: 'LA ÚLTIMA MILONGA',
      environment: 'night',
      blocks: route('LA RIOJA', ['AV. INDEPENDENCIA', 'ESTADOS UNIDOS', 'CARLOS CALVO', 'HUMBERTO PRIMO', 'AV. SAN JUAN', 'COCHABAMBA']),
      missionBlock: 3,
      missionId: 'lost-dog',
    },
    {
      id: 'san-cristobal-3',
      number: 3,
      name: 'GOTERAS EN EL ZAGUÁN',
      environment: 'rain',
      blocks: route('CARLOS CALVO', ['AV. JUJUY', 'CATAMARCA', 'DEÁN FUNES', 'LA RIOJA', 'GRAL. URQUIZA', '24 DE NOVIEMBRE']),
      missionBlock: 1,
      waterBlocks: [2, 4],
    },
  ],
};

const CONSTITUCION: BarrioDef = {
  id: 'constitucion',
  name: 'CONSTITUCIÓN',
  geoName: 'Constitucion',
  comuna: 1,
  theme: 'constitucion',
  traits: { crowd: 0.8, pigeons: 1.4, brokenSidewalk: 0.24, background: { walker: 3.4, lady: 1, tourist: 0.4 } },
  levels: [
    {
      id: 'constitucion-1',
      number: 1,
      name: 'CORRÉ, QUE SALE EL TREN',
      environment: 'day',
      blocks: route('BRASIL', ['VIRREY CEVALLOS', 'L. SÁENZ PEÑA', 'SAN JOSÉ', 'SANTIAGO DEL ESTERO', 'SALTA', 'LIMA OESTE']),
      missionBlock: 2,
      waterBlocks: [1, 3],
    },
    {
      id: 'constitucion-2',
      // Con la semilla de siempre entraban dos carteleras menos.
      seed: 1504,
      number: 2,
      name: 'NOCHE DE BAILANTA',
      environment: 'night',
      blocks: route('SALTA', ['AV. SAN JUAN', 'COCHABAMBA', 'CONSTITUCIÓN', 'PAVÓN', 'AV. JUAN DE GARAY', 'BRASIL']),
      missionBlock: 3,
      missionId: 'lost-dog',
    },
    {
      id: 'constitucion-3',
      number: 3,
      name: 'HELADA EN LA PLATAFORMA',
      environment: 'winter',
      blocks: route('SANTIAGO DEL ESTERO', ['ESTADOS UNIDOS', 'CARLOS CALVO', 'HUMBERTO PRIMO', 'AV. SAN JUAN', 'COCHABAMBA', 'CONSTITUCIÓN']),
      missionBlock: 1,
      waterBlocks: [2, 4],
    },
  ],
};

const BARRACAS: BarrioDef = {
  id: 'barracas',
  name: 'BARRACAS',
  geoName: 'Barracas',
  comuna: 4,
  theme: 'barracas',
  traits: { crowd: 0.8, pigeons: 1.3, brokenSidewalk: 0.28, background: { walker: 3.2, lady: 1, tourist: 0.5 } },
  levels: [
    {
      id: 'barracas-1',
      number: 1,
      name: 'OLOR A GALLETITAS',
      environment: 'day',
      // Con esta semilla las casas dejan lugar para las carteleras.
      seed: 1606,
      blocks: route('MONTES DE OCA', ['BRANDSEN', 'AV. SUÁREZ', 'OLAVARRÍA', 'LAMADRID', 'MAGALLANES', 'ROCHA']),
      missionBlock: 2,
      waterBlocks: [1, 3],
    },
    {
      id: 'barracas-2',
      number: 2,
      name: 'NOCHE DE TAMBORES',
      environment: 'night',
      // Con esta semilla las casas dejan lugar para las carteleras.
      seed: 1618,
      blocks: route('AV. IRIARTE', ['VIEYTES', 'HERRERA', 'GRAL. HORNOS', 'MONTES DE OCA', 'ISABEL LA CATÓLICA', 'JOVELLANOS']),
      missionBlock: 3,
      missionId: 'lost-dog',
    },
    {
      id: 'barracas-3',
      number: 3,
      name: 'HOJAS EN EL ADOQUÍN',
      environment: 'autumn',
      blocks: route('CALIFORNIA', ['AV. VÉLEZ SARSFIELD', 'LUZURIAGA', 'RÍO LIMAY', 'PERDRIEL', 'SANTA ELENA', 'S. M. DEL BUEN AIRE']),
      missionBlock: 1,
      waterBlocks: [2, 4],
    },
  ],
};

const PARQUE_PATRICIOS: BarrioDef = {
  id: 'parque-patricios',
  name: 'PARQUE PATRICIOS',
  geoName: 'Parque Patricios',
  comuna: 4,
  theme: 'parque-patricios',
  traits: { crowd: 0.8, pigeons: 1.3, brokenSidewalk: 0.26, background: { walker: 3.2, lady: 1, tourist: 0.5 } },
  levels: [
    {
      id: 'parque-patricios-1',
      number: 1,
      name: 'GLOBOS SOBRE EL PARQUE',
      environment: 'day',
      blocks: route('AV. CASEROS', ['GRAL. URQUIZA', 'LA RIOJA', 'DEÁN FUNES', 'ESTEBAN DE LUCA', 'CATAMARCA', 'AV. JUJUY']),
      missionBlock: 2,
      waterBlocks: [1, 3],
    },
    {
      id: 'parque-patricios-2',
      number: 2,
      name: 'NOCHE DE MILONGA',
      environment: 'night',
      blocks: route('CÁTULO CASTILLO', ['ESTEBAN DE LUCA', 'CATAMARCA', 'AV. JUJUY', 'ALBERTI', 'MATHEU', 'PICHINCHA']),
      missionBlock: 3,
      missionId: 'lost-dog',
    },
    {
      id: 'parque-patricios-3',
      number: 3,
      name: 'HOJAS EN LOS PATOS',
      environment: 'autumn',
      blocks: route('LOS PATOS', ['LUNA', 'AV. COLONIA', 'MANUEL GARCÍA', 'MONASTERIO', 'SANTA CRUZ', 'J. C. GÓMEZ']),
      missionBlock: 1,
      waterBlocks: [2, 4],
    },
  ],
};

const NUEVA_POMPEYA: BarrioDef = {
  id: 'nueva-pompeya',
  name: 'NUEVA POMPEYA',
  geoName: 'Nueva Pompeya',
  comuna: 4,
  theme: 'nueva-pompeya',
  traits: { crowd: 0.8, pigeons: 1.4, brokenSidewalk: 0.3, background: { walker: 3.2, lady: 1, tourist: 0.5 } },
  levels: [
    {
      id: 'nueva-pompeya-1',
      number: 1,
      name: 'RUMBO AL PUENTE',
      environment: 'day',
      blocks: route('AV. SÁENZ', ['AV. PERITO MORENO', 'VENTANA', 'TRAFUL', 'LYNCH', 'VENTURA DE LA VEGA', 'BEAZLEY']),
      missionBlock: 2,
      waterBlocks: [1, 3],
    },
    {
      id: 'nueva-pompeya-2',
      number: 2,
      name: 'FAROL Y TANGO',
      environment: 'night',
      blocks: route('AV. CENTENERA', ['CORRALES', 'TABARÉ', 'ESQUIÚ', 'CÓNDOR', 'C. M. RAMÍREZ', 'SANTA CATALINA']),
      missionBlock: 3,
      missionId: 'lost-dog',
    },
    {
      id: 'nueva-pompeya-3',
      number: 3,
      name: 'SE VIENE LA CRECIENTE',
      environment: 'rain',
      blocks: route('TRAFUL', ['ROMERO', 'ENRIQUE OCHOA', 'ALBERTO EINSTEIN', 'CACHI', 'DIÓGENES TABORDA', 'PEPIRÍ']),
      missionBlock: 1,
      waterBlocks: [2, 4],
    },
  ],
};

const BOEDO: BarrioDef = {
  id: 'boedo',
  name: 'BOEDO',
  geoName: 'Boedo',
  comuna: 5,
  theme: 'boedo',
  traits: { crowd: 0.95, pigeons: 1.3, brokenSidewalk: 0.25, background: { walker: 3.4, lady: 1, tourist: 0.7 } },
  levels: [
    {
      id: 'boedo-1',
      number: 1,
      name: 'CAFÉ, LIBROS Y MURGA',
      environment: 'day',
      blocks: route('AV. BOEDO', ['ESTADOS UNIDOS', 'CARLOS CALVO', 'HUMBERTO I', 'AV. SAN JUAN', 'COCHABAMBA', 'CONSTITUCIÓN']),
      missionBlock: 2,
      waterBlocks: [1, 3],
    },
    {
      id: 'boedo-2',
      number: 2,
      name: 'NOCHE DE CORSO',
      environment: 'night',
      blocks: route('AV. SAN JUAN', ['VIRREY LINIERS', 'MAZA', 'AV. BOEDO', 'COLOMBRES', 'CASTRO BARROS', 'CASTRO']),
      missionBlock: 3,
      missionId: 'lost-dog',
    },
    {
      id: 'boedo-3',
      number: 3,
      name: 'HOJAS Y MÁS HOJAS',
      environment: 'autumn',
      blocks: route('COLOMBRES', ['TARIJA', 'AV. PAVÓN', 'AV. JUAN DE GARAY', 'INCLÁN', 'SALCEDO', 'LAS CASAS']),
      missionBlock: 1,
      waterBlocks: [2, 4],
    },
  ],
};

const ALMAGRO: BarrioDef = {
  id: 'almagro',
  name: 'ALMAGRO',
  geoName: 'Almagro',
  comuna: 5,
  theme: 'almagro',
  traits: { crowd: 1.15, pigeons: 1.5, brokenSidewalk: 0.22, background: { walker: 3.2, lady: 1.1, tourist: 0.7 } },
  levels: [
    {
      id: 'almagro-1',
      number: 1,
      name: 'LA VACA EN LA PUERTA',
      environment: 'day',
      blocks: route('AV. CORRIENTES', ['YATAY', 'PRINGLES', 'EST. DE PALESTINA', 'GASCÓN', 'ACUÑA DE FIGUEROA', 'AV. MEDRANO']),
      missionBlock: 2,
      waterBlocks: [1, 3],
    },
    {
      id: 'almagro-2',
      number: 2,
      name: 'NOCHE DE TEATRITO',
      environment: 'night',
      blocks: route('GUARDIA VIEJA', ['AV. MEDRANO', 'SALGUERO', 'BULNES', 'MARIO BRAVO', 'BILLINGHURST', 'S. DE BUSTAMANTE']),
      missionBlock: 3,
      missionId: 'lost-dog',
    },
    {
      id: 'almagro-3',
      number: 3,
      name: 'PELOTA CONTRA LA PARED',
      environment: 'winter',
      blocks: route('DON BOSCO', ['TREINTA Y TRES', 'QUINTINO BOCAYUVA', 'YAPEYÚ', 'AV. CASTRO BARROS', 'COLOMBRES', 'BOEDO']),
      missionBlock: 1,
      waterBlocks: [2, 4],
    },
  ],
};

const COLEGIALES: BarrioDef = {
  id: 'colegiales',
  name: 'COLEGIALES',
  geoName: 'Colegiales',
  comuna: 13,
  theme: 'colegiales',
  traits: { crowd: 1.05, pigeons: 1.1, brokenSidewalk: 0.3, background: { walker: 3, lady: 1.3, tourist: 1 } },
  levels: [
    {
      id: 'colegiales-1',
      number: 1,
      name: 'COSAS DE OTRA ÉPOCA',
      environment: 'day',
      blocks: route('TEODORO GARCÍA', ['AV. ÁLVAREZ THOMAS', 'DELGADO', 'MARTÍNEZ', 'CONDE', 'FREIRE', 'ZAPIOLA']),
      missionBlock: 2,
      waterBlocks: [1, 3],
    },
    {
      id: 'colegiales-2',
      number: 2,
      name: 'LUCES, CÁMARA, ¡PUAJ!',
      environment: 'night',
      blocks: route('CONDE', ['AV. FEDERICO LACROZE', 'OLLEROS', 'MAURE', 'JORGE NEWBERY', 'MATIENZO', 'SANTOS DUMONT']),
      missionBlock: 3,
      missionId: 'lost-dog',
    },
    {
      id: 'colegiales-3',
      number: 3,
      name: 'OTOÑO DE ADOQUINES',
      environment: 'autumn',
      blocks: route('ZAPIOLA', ['VIRREY LORETO', 'ZABALA', 'CÉSPEDES', 'PALPA', 'TEODORO GARCÍA', 'AV. FEDERICO LACROZE']),
      missionBlock: 1,
      waterBlocks: [2, 4],
    },
  ],
};

const NUNEZ: BarrioDef = {
  id: 'nunez',
  name: 'NÚÑEZ',
  geoName: 'Nuñez',
  comuna: 13,
  theme: 'nunez',
  traits: { crowd: 1.1, pigeons: 1.15, brokenSidewalk: 0.28, background: { walker: 3, lady: 1.2, tourist: 1.2 } },
  levels: [
    {
      id: 'nunez-1',
      number: 1,
      name: 'CON OJOTAS NO',
      environment: 'day',
      blocks: route('MANUELA PEDRAZA', ['ARCOS', "O'HIGGINS", 'GRECIA', '3 DE FEBRERO', '11 DE SEPTIEMBRE', 'ARRIBEÑOS']),
      missionBlock: 2,
      waterBlocks: [1, 3],
    },
    {
      id: 'nunez-2',
      number: 2,
      name: 'NOCHE DE RECITAL',
      environment: 'night',
      blocks: route('CUBA', ['C. LARRALDE', 'NÚÑEZ', 'JUANA AZURDUY', 'MANUELA PEDRAZA', 'CAMPOS SALLES', 'GUAYRA']),
      missionBlock: 3,
      missionId: 'lost-dog',
    },
    {
      id: 'nunez-3',
      number: 3,
      name: 'SUDESTADA EN LA COSTA',
      environment: 'rain',
      blocks: route('3 DE FEBRERO', ['PICO', 'DEHEZA', 'ARIAS', 'RAMALLO', 'CORREA', 'RUIZ HUIDOBRO']),
      missionBlock: 1,
      waterBlocks: [2, 4],
    },
  ],
};

const SAAVEDRA: BarrioDef = {
  id: 'saavedra',
  name: 'SAAVEDRA',
  geoName: 'Saavedra',
  comuna: 12,
  theme: 'saavedra',
  traits: { crowd: 1, pigeons: 1.2, brokenSidewalk: 0.32, background: { walker: 3, lady: 1.5, tourist: 0.6 } },
  levels: [
    {
      id: 'saavedra-1',
      number: 1,
      name: 'PELOTAZO EN EL PARQUE',
      environment: 'day',
      blocks: route('GARCÍA DEL RÍO', ['TRONADOR', 'ESTOMBA', 'RÓMULO NAÓN', 'WASHINGTON', 'AV. MELIÁN', 'ROQUE PÉREZ']),
      missionBlock: 1,
      waterBlocks: [2, 4],
    },
    {
      id: 'saavedra-2',
      number: 2,
      name: 'TOPOS EN LA VEREDA',
      environment: 'night',
      blocks: route('PLAZA', ['RAMALLO', 'CORREA', 'RUIZ HUIDOBRO', 'BESARES', 'VILELA', 'PAROISSIEN']),
      missionBlock: 2,
      missionId: 'lost-dog',
    },
    {
      id: 'saavedra-3',
      number: 3,
      name: 'MONTAÑAS DE HOJAS',
      environment: 'autumn',
      blocks: route('SUPERÍ', ['VEDIA', 'PICO', 'DEHEZA', 'ARIAS', 'RAMALLO', 'CORREA']),
      missionBlock: 3,
      waterBlocks: [1, 4],
    },
  ],
};

const COGHLAN: BarrioDef = {
  id: 'coghlan',
  name: 'COGHLAN',
  geoName: 'Coghlan',
  comuna: 12,
  theme: 'coghlan',
  traits: { crowd: 0.9, pigeons: 1, brokenSidewalk: 0.36, background: { walker: 3, lady: 2, tourist: 0.5 } },
  levels: [
    {
      id: 'coghlan-1',
      number: 1,
      name: 'A LA HORA DEL TÉ',
      environment: 'rain',
      blocks: route('PEDRO I. RIVERA', ['TRONADOR', 'ESTOMBA', 'RÓMULO NAÓN', 'WASHINGTON', 'AV. MELIÁN', 'ROQUE PÉREZ']),
      missionBlock: 1,
      waterBlocks: [2, 4],
    },
    {
      id: 'coghlan-2',
      number: 2,
      name: 'EL ÚLTIMO TREN',
      environment: 'night',
      blocks: route('WASHINGTON', ['MANUELA PEDRAZA', 'J. P. TAMBORINI', 'IBERÁ', 'QUESADA', 'AV. CONGRESO', 'MANUEL UGARTE']),
      missionBlock: 2,
      missionId: 'lost-dog',
    },
    {
      id: 'coghlan-3',
      number: 3,
      name: 'JARDINES DE OTOÑO',
      environment: 'autumn',
      blocks: route('ESTOMBA', ['NÚÑEZ', 'MANUELA PEDRAZA', 'VALDERRAMA', 'J. P. TAMBORINI', 'IBERÁ', 'QUESADA']),
      missionBlock: 3,
      waterBlocks: [1, 4],
    },
  ],
};

const VILLA_URQUIZA: BarrioDef = {
  id: 'villa-urquiza',
  name: 'VILLA URQUIZA',
  geoName: 'Villa Urquiza',
  comuna: 12,
  theme: 'villa-urquiza',
  traits: { crowd: 1.1, pigeons: 1.15, brokenSidewalk: 0.38, background: { walker: 3, lady: 2, tourist: 0.5 } },
  levels: [
    {
      id: 'villa-urquiza-1',
      // Con la semilla de siempre, una cuadra se quedaba sin el paredón de la cartelera: las casas son muy anchas.
      seed: 1801,
      number: 1,
      name: 'DOS BOCHAS Y CEREZA',
      environment: 'day',
      blocks: route('BAUNESS', ['PEDRO I. RIVERA', 'CULLEN', 'AV. F. D. ROOSEVELT', 'MONROE', 'BLANCO ENCALADA', 'AV. OLAZÁBAL']),
      missionBlock: 1,
      waterBlocks: [2, 4],
    },
    {
      id: 'villa-urquiza-2',
      number: 2,
      name: 'LA NOCHE DE LA PISTA',
      environment: 'night',
      blocks: route('AV. OLAZÁBAL', ['ANDONAEGUI', 'BUCARELLI', 'BAUNESS', 'ÁVALOS', 'AV. TRIUNVIRATO', 'PACHECO']),
      missionBlock: 2,
      missionId: 'lost-dog',
    },
    {
      id: 'villa-urquiza-3',
      number: 3,
      name: 'SOPA DE ZAPALLO',
      environment: 'winter',
      blocks: route('DÍAZ COLODRERO', ['IBERÁ', 'QUESADA', 'AV. CONGRESO', 'LE BRETON', 'NAHUEL HUAPI', 'PEDRO I. RIVERA']),
      missionBlock: 3,
      waterBlocks: [1, 4],
    },
  ],
};

const VILLA_PUEYRREDON: BarrioDef = {
  id: 'villa-pueyrredon',
  name: 'VILLA PUEYRREDÓN',
  geoName: 'Villa Pueyrredon',
  comuna: 12,
  theme: 'villa-pueyrredon',
  traits: { crowd: 1.05, pigeons: 1, brokenSidewalk: 0.42, background: { walker: 3, lady: 2.4, tourist: 0.3 } },
  levels: [
    {
      id: 'villa-pueyrredon-1',
      // Semillas elegidas: con las casas tan anchas, las de siempre dejaban una cuadra con una cartelera menos.
      seed: 2903,
      number: 1,
      name: 'SILENCIO, SIESTA',
      environment: 'day',
      blocks: route('GRIVEO', ['NAZCA', 'TERRADA', 'CONDARCO', 'BOLIVIA', 'GRAL. ARTIGAS', 'ZAMUDIO']),
      missionBlock: 1,
      waterBlocks: [2, 4],
    },
    {
      id: 'villa-pueyrredon-2',
      seed: 2901,
      number: 2,
      name: 'CONTANDO OVEJAS',
      environment: 'night',
      blocks: route('AV. MOSCONI', ['CONDARCO', 'BOLIVIA', 'GRAL. ARTIGAS', 'ZAMUDIO', 'CARACAS', 'GAVILÁN']),
      missionBlock: 2,
      missionId: 'lost-dog',
    },
    {
      id: 'villa-pueyrredon-3',
      seed: 2905,
      number: 3,
      name: 'EL PULÓVER GIGANTE',
      environment: 'autumn',
      blocks: route('ARGERICH', ['PAREJA', 'HABANA', 'JOSÉ CUBAS', 'ANDRÉS VALLEJOS', 'GABRIELA MISTRAL', 'AV. MOSCONI']),
      missionBlock: 3,
      waterBlocks: [1, 4],
    },
  ],
};

const AGRONOMIA: BarrioDef = {
  id: 'agronomia',
  name: 'AGRONOMÍA',
  geoName: 'Agronomia',
  comuna: 15,
  theme: 'agronomia',
  traits: { crowd: 1, pigeons: 0.9, brokenSidewalk: 0.44, background: { walker: 3, lady: 2, tourist: 0.4 } },
  levels: [
    {
      id: 'agronomia-1',
      number: 1,
      name: 'EL CAMPO EN LA CIUDAD',
      environment: 'day',
      blocks: route('JULIO CORTÁZAR', ['TINOGASTA', 'F. DE UZAL', 'BOLIVIA', 'ZALDÍVAR', 'GRAL. ARTIGAS', 'ZAMUDIO']),
      missionBlock: 2,
      waterBlocks: [1, 4],
    },
    {
      id: 'agronomia-2',
      number: 2,
      name: 'NOCHE DE GRILLOS',
      environment: 'night',
      blocks: route('AV. BEIRÓ', ['NAZCA', 'TERRADA', 'CONDARCO', 'GRAL. ARTIGAS', 'ZAMUDIO', 'CARACAS']),
      missionBlock: 1,
      missionId: 'lost-dog',
    },
    {
      id: 'agronomia-3',
      number: 3,
      name: 'LA GRAN COSECHA',
      environment: 'autumn',
      blocks: route('ASUNCIÓN', ['CUENCA', 'HELGUERA', 'ARGERICH', 'NAZCA', 'TERRADA', 'CONDARCO']),
      missionBlock: 3,
      waterBlocks: [2, 4],
    },
  ],
};

const PARQUE_CHAS: BarrioDef = {
  id: 'parque-chas',
  name: 'PARQUE CHAS',
  geoName: 'Parque Chas',
  comuna: 15,
  theme: 'parque-chas',
  traits: { crowd: 1.05, pigeons: 1, brokenSidewalk: 0.4, background: { walker: 3, lady: 2, tourist: 1.2 } },
  levels: [
    {
      id: 'parque-chas-1',
      number: 1,
      name: 'CALLES EN REDONDO',
      environment: 'day',
      blocks: route('GÁNDARA', ['BAUNESS', 'DUBLÍN', 'BERLÍN', 'LONDRES', 'GAMARRA', 'CÁDIZ']),
      missionBlock: 2,
      waterBlocks: [1, 4],
    },
    {
      id: 'parque-chas-2',
      number: 2,
      name: '¿YA PASAMOS POR ACÁ?',
      environment: 'night',
      blocks: route('AV. TRIUNVIRATO', ['LA PAMPA', 'VICTORICA', 'BERNA', 'GÁNDARA', 'GINEBRA', 'LA HAYA']),
      missionBlock: 1,
      missionId: 'lost-dog',
    },
    {
      id: 'parque-chas-3',
      number: 3,
      name: 'LA VUELTA AL MUNDO',
      environment: 'autumn',
      blocks: route('HAMBURGO', ['BARZANA', 'ANDONAEGUI', 'COPENHAGUE', 'BUCARELLI', 'BAUNESS', 'DUBLÍN']),
      missionBlock: 3,
      waterBlocks: [2, 4],
    },
  ],
};

const VILLA_ORTUZAR: BarrioDef = {
  id: 'villa-ortuzar',
  name: 'VILLA ORTÚZAR',
  geoName: 'Villa Ortuzar',
  comuna: 15,
  theme: 'villa-ortuzar',
  traits: { crowd: 1.05, pigeons: 1.15, brokenSidewalk: 0.45, background: { walker: 3, lady: 2, tourist: 1.2 } },
  levels: [
    {
      id: 'villa-ortuzar-1',
      number: 1,
      name: '¡AL ABORDAJE!',
      environment: 'day',
      blocks: route('CHARLONE', ['14 DE JULIO', 'HEREDIA', 'ESTOMBA', 'TRONADOR', 'PLAZA', 'HOLMBERG']),
      missionBlock: 2,
      waterBlocks: [1, 4],
    },
    {
      id: 'villa-ortuzar-2',
      number: 2,
      name: 'NOCHE DE PIRATAS',
      environment: 'night',
      blocks: route('AV. ÁLVAREZ THOMAS', ['AV. ELCANO', '14 DE JULIO', 'HEREDIA', 'ESTOMBA', 'TRONADOR', 'PLAZA']),
      missionBlock: 1,
      missionId: 'lost-dog',
    },
    {
      id: 'villa-ortuzar-3',
      number: 3,
      name: 'LA X MARCA EL LUGAR',
      environment: 'rain',
      blocks: route('HEREDIA', ['AV. ÁLVAREZ THOMAS', 'GIRIBONE', 'CHARLONE', 'ROSETI', 'FRAGA', 'GUEVARA']),
      missionBlock: 3,
      waterBlocks: [2, 4],
    },
  ],
};

const CHACARITA: BarrioDef = {
  id: 'chacarita',
  name: 'CHACARITA',
  geoName: 'Chacarita',
  comuna: 15,
  theme: 'chacarita',
  traits: { crowd: 1.15, pigeons: 1.05, brokenSidewalk: 0.5, background: { walker: 3, lady: 2, tourist: 1.2 } },
  levels: [
    {
      id: 'chacarita-1',
      number: 1,
      name: '¡BAJEN EL PUENTE!',
      environment: 'day',
      blocks: route('AV. F. LACROZE', ['AV. CORRIENTES', 'AV. FOREST', 'FRAGA', 'ROSETI', 'CHARLONE', 'AV. CÓRDOBA']),
      missionBlock: 2,
      waterBlocks: [1, 4],
    },
    {
      id: 'chacarita-2',
      number: 2,
      name: 'NOCHE DE DRAGONES',
      environment: 'night',
      blocks: route('AV. JORGE NEWBERY', ['GIRARDOT', 'CALDAS', 'ITURRI', 'OTERO', 'RODNEY', 'GUZMÁN']),
      missionBlock: 1,
      missionId: 'lost-dog',
    },
    {
      id: 'chacarita-3',
      number: 3,
      name: 'EL TORNEO DEL OTOÑO',
      environment: 'autumn',
      blocks: route('AV. DORREGO', ['AV. CORRIENTES', 'BONPLAND', 'GUEVARA', 'FRAGA', 'ROSETI', 'CHARLONE']),
      missionBlock: 3,
      waterBlocks: [2, 4],
    },
  ],
};

const LA_PATERNAL: BarrioDef = {
  id: 'la-paternal',
  name: 'LA PATERNAL',
  geoName: 'Paternal',
  comuna: 15,
  theme: 'la-paternal',
  traits: { crowd: 1.1, pigeons: 0.9, brokenSidewalk: 0.6, background: { walker: 3, lady: 2, tourist: 1.1 } },
  levels: [
    {
      id: 'la-paternal-1',
      number: 1,
      name: 'SE ESCAPÓ LA ESCOBA',
      environment: 'day',
      blocks: route('AV. SAN MARTÍN', ['LASCANO', 'BIARRITZ', 'LINNEO', 'PUNTA ARENAS', 'MIGUEL ÁNGEL', 'ÁLVAREZ JONTE']),
      missionBlock: 3,
      waterBlocks: [1, 4],
    },
    {
      id: 'la-paternal-2',
      number: 2,
      name: 'NOCHE DE BRUJAS',
      environment: 'night',
      blocks: route('ESPINOSA', ['BIARRITZ', 'LINNEO', 'PUNTA ARENAS', '12 DE OCTUBRE', 'ÁLVAREZ JONTE', 'AV. TRELLES']),
      missionBlock: 1,
      missionId: 'lost-dog',
    },
    {
      id: 'la-paternal-3',
      number: 3,
      name: 'EL AGUACERO EMBRUJADO',
      environment: 'rain',
      blocks: route('MATURÍN', ['AÑASCO', 'AV. DONATO ÁLVAREZ', 'JUAN A. GARCÍA', 'DR. A. DICKMAN', 'ALTE. F. J. SEGUÍ', 'NICASIO OROÑO']),
      missionBlock: 2,
      waterBlocks: [1, 4],
    },
  ],
};

const VILLA_GRAL_MITRE: BarrioDef = {
  id: 'villa-gral-mitre',
  name: 'VILLA GRAL. MITRE',
  geoName: 'Villa Gral. Mitre',
  comuna: 11,
  theme: 'villa-gral-mitre',
  traits: { crowd: 1.1, pigeons: 1.15, brokenSidewalk: 0.5, background: { walker: 3, lady: 2, tourist: 1.1 } },
  levels: [
    {
      id: 'villa-gral-mitre-1',
      number: 1,
      name: 'CUENTA REGRESIVA',
      environment: 'day',
      blocks: route('CAMARONES', ['BOLIVIA', 'GRAL. ARTIGAS', 'BUFANO', 'CARACAS', 'GAVILÁN', 'BOYACÁ']),
      missionBlock: 2,
      waterBlocks: [1, 4],
    },
    {
      id: 'villa-gral-mitre-2',
      number: 2,
      name: 'NOCHE DE MARCIANOS',
      environment: 'night',
      blocks: route('LUIS VIALE', ['GRAL. ARTIGAS', 'BUFANO', 'CARACAS', 'GAVILÁN', 'BOYACÁ', 'ANDRÉS LAMAS']),
      missionBlock: 1,
      missionId: 'lost-dog',
    },
    {
      id: 'villa-gral-mitre-3',
      number: 3,
      name: 'FRÍO DE OTRO PLANETA',
      environment: 'winter',
      blocks: route('TERRERO', ['JUAN A. GARCÍA', 'SAN BLAS', 'CAMARONES', 'MAGARIÑOS CERVANTES', 'GRAL. CÉSAR DÍAZ', 'AV. JUAN B. JUSTO']),
      missionBlock: 3,
      waterBlocks: [2, 4],
    },
  ],
};

const VILLA_SANTA_RITA: BarrioDef = {
  id: 'villa-santa-rita',
  name: 'VILLA SANTA RITA',
  geoName: 'Villa Santa Rita',
  comuna: 11,
  theme: 'villa-santa-rita',
  traits: { crowd: 1.15, pigeons: 1.1, brokenSidewalk: 0.45, background: { walker: 3, lady: 2, tourist: 1.1 } },
  levels: [
    {
      id: 'villa-santa-rita-1',
      number: 1,
      name: 'SANTA RITA, SANTA RITA',
      environment: 'day',
      blocks: route('CUENCA', ['EL DOMADOR', 'LOS ANDES', 'EL PEREGRINO', 'JUAN A. GARCÍA', 'SAN BLAS', 'CAMARONES']),
      missionBlock: 2,
      waterBlocks: [1, 4],
    },
    {
      id: 'villa-santa-rita-2',
      number: 2,
      name: 'LA TORTA DE MEDIANOCHE',
      environment: 'night',
      blocks: route('SAN BLAS', ['EMILIO LAMARCA', 'CONCORDIA', 'VILARDEBÓ', 'E. DE VEDIA', 'LLAVALLOL', 'CALINGASTA']),
      missionBlock: 1,
      missionId: 'lost-dog',
    },
    {
      id: 'villa-santa-rita-3',
      number: 3,
      name: 'LO QUE SE DA, SE JUNTA',
      environment: 'rain',
      blocks: route('GRAL. CÉSAR DÍAZ', ['J. V. GONZÁLEZ', 'SAN NICOLÁS', 'EMILIO LAMARCA', 'CONCORDIA', 'LLAVALLOL', 'CAMPANA']),
      missionBlock: 3,
      waterBlocks: [2, 4],
    },
  ],
};

const VILLA_DEL_PARQUE: BarrioDef = {
  id: 'villa-del-parque',
  name: 'VILLA DEL PARQUE',
  geoName: 'Villa Del Parque',
  comuna: 11,
  theme: 'villa-del-parque',
  traits: { crowd: 1.1, pigeons: 0.9, brokenSidewalk: 0.5, background: { walker: 3, lady: 2, tourist: 1.1 } },
  levels: [
    {
      id: 'villa-del-parque-1',
      number: 1,
      name: 'EL BARRIO DE LOS BICHOS',
      environment: 'day',
      blocks: route('NOGOYÁ', ['CONCORDIA', 'VILARDEBÓ', 'LLAVALLOL', 'CAMPANA', 'CUENCA', 'HELGUERA']),
      missionBlock: 2,
      waterBlocks: [1, 4],
    },
    {
      id: 'villa-del-parque-2',
      number: 2,
      name: 'NOCHE DE LUCIÉRNAGAS',
      environment: 'night',
      // Con esta semilla las casas dejan lugar para las carteleras.
      seed: 3703,
      blocks: route('PEDRO LOZANO', ['SAN NICOLÁS', 'EMILIO LAMARCA', 'CONCORDIA', 'VILARDEBÓ', 'LLAVALLOL', 'CAMPANA']),
      missionBlock: 1,
      missionId: 'lost-dog',
    },
    {
      id: 'villa-del-parque-3',
      number: 3,
      name: 'A PASO DE HORMIGA',
      environment: 'autumn',
      blocks: route('SANTO TOMÉ', ['LLAVALLOL', 'CAMPANA', 'CUENCA', 'HELGUERA', 'ARGERICH', 'AV. NAZCA']),
      missionBlock: 3,
      waterBlocks: [2, 4],
    },
  ],
};

const VILLA_DEVOTO: BarrioDef = {
  id: 'villa-devoto',
  name: 'VILLA DEVOTO',
  geoName: 'Villa Devoto',
  comuna: 11,
  theme: 'villa-devoto',
  traits: { crowd: 1.1, pigeons: 0.9, brokenSidewalk: 0.5, background: { walker: 3, lady: 2, tourist: 1.1 } },
  levels: [
    {
      id: 'villa-devoto-1',
      number: 1,
      name: 'EL DÍA QUE NEVÓ',
      environment: 'winter',
      blocks: route('NUEVA YORK', ['SANABRIA', 'GUALEGUAYCHÚ', 'MERCEDES', 'AV. CHIVILCOY', 'BAHÍA BLANCA', 'J. V. GONZÁLEZ']),
      missionBlock: 2,
      waterBlocks: [1, 4],
    },
    {
      id: 'villa-devoto-2',
      number: 2,
      name: 'NOCHE DE AURORA',
      environment: 'night',
      blocks: route('HABANA', ['MARCOS PAZ', 'SEGUROLA', 'SANABRIA', 'GUALEGUAYCHÚ', 'AV. LINCOLN', 'MERCEDES']),
      missionBlock: 1,
      missionId: 'lost-dog',
    },
    {
      id: 'villa-devoto-3',
      number: 3,
      name: 'LA NIEVE QUE QUEDÓ',
      environment: 'winter',
      blocks: route('JOSÉ CUBAS', ['ALLENDE', 'BENITO JUÁREZ', 'MARCOS PAZ', 'SEGUROLA', 'SANABRIA', 'AV. LINCOLN']),
      missionBlock: 3,
      waterBlocks: [2, 4],
    },
  ],
};

const MONTE_CASTRO: BarrioDef = {
  id: 'monte-castro',
  name: 'MONTE CASTRO',
  geoName: 'Monte Castro',
  comuna: 10,
  theme: 'monte-castro',
  traits: { crowd: 1.1, pigeons: 0.9, brokenSidewalk: 0.5, background: { walker: 3, lady: 2, tourist: 1.1 } },
  levels: [
    {
      id: 'monte-castro-1',
      number: 1,
      name: 'EL BARRIO MÁS ANTIGUO',
      environment: 'day',
      blocks: route('LASCANO', ['EDUARDO WILDE', 'SANABRIA', 'GUALEGUAYCHÚ', 'MERCEDES', 'CHIVILCOY', 'BAHÍA BLANCA']),
      missionBlock: 2,
      waterBlocks: [1, 4],
    },
    {
      id: 'monte-castro-2',
      number: 2,
      name: 'NOCHE DE FOGATAS',
      environment: 'night',
      blocks: route('MIRANDA', ['BERMÚDEZ', 'ALLENDE', 'BENITO JUÁREZ', 'MARCOS PAZ', 'BALTASAR DE UNQUERA', 'BERNALDES']),
      missionBlock: 1,
      missionId: 'lost-dog',
    },
    {
      id: 'monte-castro-3',
      number: 3,
      name: 'HUELLAS EN LAS HOJAS',
      environment: 'autumn',
      blocks: route('ARREGUI', ['IRIGOYEN', 'CORTINA', 'VÍCTOR HUGO', 'MOLIERE', 'VIRGILIO', 'AV. LOPE DE VEGA']),
      missionBlock: 3,
      waterBlocks: [2, 4],
    },
  ],
};

const VILLA_LURO: BarrioDef = {
  id: 'villa-luro',
  name: 'VILLA LURO',
  geoName: 'Villa Luro',
  comuna: 10,
  theme: 'villa-luro',
  traits: { crowd: 1.1, pigeons: 1.2, brokenSidewalk: 0.9, background: { walker: 3, lady: 1.6, tourist: 1 } },
  levels: [
    {
      id: 'villa-luro-1',
      number: 1,
      name: '¡AL RESCATE!',
      environment: 'day',
      blocks: route('VÍCTOR HUGO', ['YERBAL', 'BACACAY', 'CAMOATÍ', 'SARACHAGA', 'AV. JUAN B. JUSTO', 'MURATURE']),
      missionBlock: 2,
      waterBlocks: [1, 4],
    },
    {
      id: 'villa-luro-2',
      number: 2,
      name: 'LA NOCHE DEL ANTIFAZ',
      environment: 'night',
      blocks: route('MIRANDA', ['IRIGOYEN', 'CORTINA', 'PORTILLO', 'VÍCTOR HUGO', 'LAGRANGE', 'MOLIERE']),
      missionBlock: 1,
      missionId: 'lost-dog',
    },
    {
      id: 'villa-luro-3',
      number: 3,
      name: 'EL HÉROE SOS VOS',
      environment: 'autumn',
      blocks: route('ERCILLA', ['CORVALÁN', 'ARAUJO', 'BASUALDO', 'GUARDIA NACIONAL', 'ESCALADA', 'BYRON']),
      missionBlock: 3,
      waterBlocks: [2],
    },
  ],
};

const VELEZ_SARSFIELD: BarrioDef = {
  id: 'velez-sarsfield',
  name: 'VÉLEZ SARSFIELD',
  geoName: 'Velez Sarsfield',
  comuna: 10,
  theme: 'velez-sarsfield',
  traits: { crowd: 1.1, pigeons: 1.1, brokenSidewalk: 0.8, background: { walker: 3, lady: 1.6, tourist: 1 } },
  levels: [
    {
      id: 'velez-sarsfield-1',
      number: 1,
      name: 'UN, DOS, TRES, VA',
      environment: 'day',
      blocks: route('BERMÚDEZ', ['YERBAL', 'BACACAY', 'SARACHAGA', 'ARANGUREN', 'EL FUERTE', 'MORÓN']),
      missionBlock: 2,
      waterBlocks: [1, 4],
    },
    {
      id: 'velez-sarsfield-2',
      number: 2,
      name: 'LA ÚLTIMA Y NOS VAMOS',
      environment: 'night',
      blocks: route('YERBAL', ['CARDOSO', 'OLIVIERI', 'J. F. OLMOS', 'AV. CARRASCO', 'BELÉN', 'GOYA']),
      missionBlock: 1,
      missionId: 'lost-dog',
    },
    {
      id: 'velez-sarsfield-3',
      number: 3,
      name: 'HOJAS EN DO MAYOR',
      environment: 'autumn',
      blocks: route('S. DE LAS CARRERAS', ['ZELADA', 'CAJARAVILLA', 'CHECOSLOVAQUIA', 'RAFAELA', 'CNEL. FALCÓN', 'AV. RIVADAVIA']),
      missionBlock: 3,
      waterBlocks: [2, 4],
    },
  ],
};

const FLORESTA: BarrioDef = {
  id: 'floresta',
  name: 'FLORESTA',
  geoName: 'Floresta',
  comuna: 10,
  theme: 'floresta',
  traits: { crowd: 1.1, pigeons: 1.1, brokenSidewalk: 0.8, background: { walker: 3, lady: 1.6, tourist: 1 } },
  levels: [
    {
      id: 'floresta-1',
      number: 1,
      name: 'CAMPEONES DEL BARRIO',
      environment: 'day',
      blocks: route('MERCEDES', ['GRAL. V. FLORES', 'BACACAY', 'BOGOTÁ', 'AV. AVELLANEDA', 'ARANGUREN', 'MORÓN']),
      missionBlock: 2,
      waterBlocks: [1, 4],
    },
    {
      id: 'floresta-2',
      number: 2,
      name: 'LA ANTORCHA PRENDIDA',
      environment: 'night',
      blocks: route('FELIPE VALLESE', ['GUALEGUAYCHÚ', 'MERCEDES', 'CHIVILCOY', 'BAHÍA BLANCA', 'J. V. GONZÁLEZ', 'SAN NICOLÁS']),
      missionBlock: 1,
      missionId: 'lost-dog',
    },
    {
      id: 'floresta-3',
      number: 3,
      name: 'LA ÚLTIMA VUELTA',
      environment: 'rain',
      blocks: route('EMILIO LAMARCA', ['AV. RIVADAVIA', 'YERBAL', 'GRAL. V. FLORES', 'BACACAY', 'BOGOTÁ', 'AV. AVELLANEDA']),
      missionBlock: 3,
      waterBlocks: [2, 4],
    },
  ],
};

const FLORES: BarrioDef = {
  id: 'flores',
  name: 'FLORES',
  geoName: 'Flores',
  comuna: 7,
  theme: 'flores',
  traits: { crowd: 1.1, pigeons: 1, brokenSidewalk: 0.7, background: { walker: 3, lady: 2, tourist: 1.2 } },
  levels: [
    {
      id: 'flores-1',
      number: 1,
      name: 'FLORES EN FLORES',
      environment: 'day',
      blocks: route('CNEL. BONORINO', ['AV. RIVADAVIA', 'CNEL. R. L. FALCÓN', 'AV. ALBERDI', 'JOSÉ BONIFACIO', 'AV. DIRECTORIO', 'FRANCISCO BILBAO']),
      missionBlock: 2,
      waterBlocks: [1, 4],
    },
    {
      id: 'flores-2',
      number: 2,
      name: 'DAMA DE NOCHE',
      environment: 'night',
      blocks: route('BACACAY', ['AV. NAZCA', 'TERRADA', 'CONDARCO', 'BOLIVIA', 'GRAL. ARTIGAS', 'F. C. RODRÍGUEZ']),
      missionBlock: 1,
      missionId: 'lost-dog',
    },
    {
      id: 'flores-3',
      number: 3,
      name: 'HOJAS Y PÉTALOS',
      environment: 'autumn',
      blocks: route('CARACAS', ['YERBAL', 'BACACAY', 'BOGOTÁ', 'AV. AVELLANEDA', 'ARANGUREN', 'MÉNDEZ DE ANDES']),
      missionBlock: 3,
      waterBlocks: [2, 4],
    },
  ],
};

const VILLA_SOLDATI: BarrioDef = {
  id: 'villa-soldati',
  name: 'VILLA SOLDATI',
  geoName: 'Villa Soldati',
  comuna: 8,
  theme: 'villa-soldati',
  traits: { crowd: 1.1, pigeons: 1.1, brokenSidewalk: 0.9, background: { walker: 3, lady: 2, tourist: 1 } },
  levels: [
    {
      id: 'villa-soldati-1',
      number: 1,
      name: 'TODO ENCHUFADO',
      environment: 'day',
      blocks: route('PORTELA', ['AV. F. DE LA CRUZ', 'ITAQUI', 'RIVERA', 'R. DE TRIANA', 'CORRALES', 'TABARÉ']),
      missionBlock: 2,
      waterBlocks: [1, 4],
    },
    {
      id: 'villa-soldati-2',
      number: 2,
      name: 'NOCHE DE APAGÓN',
      environment: 'night',
      blocks: route('PEDERNERA', ['AV. RABANAL', 'C. M. RAMÍREZ', 'CÓNDOR', 'TABARÉ', 'MÉNDEZ', 'CORRALES']),
      missionBlock: 1,
      missionId: 'lost-dog',
    },
    {
      id: 'villa-soldati-3',
      number: 3,
      name: 'PILAS PARA EL INVIERNO',
      environment: 'winter',
      blocks: route('CÓNDOR', ['AV. LAFUENTE', 'SAN PEDRITO', 'CASTAÑÓN', 'CULPINA', 'AV. VARELA', 'PEDERNERA']),
      missionBlock: 3,
      waterBlocks: [2, 4],
    },
  ],
};

const VILLA_RIACHUELO: BarrioDef = {
  id: 'villa-riachuelo',
  name: 'VILLA RIACHUELO',
  geoName: 'Villa Riachuelo',
  comuna: 8,
  theme: 'villa-riachuelo',
  traits: { crowd: 1, pigeons: 1, brokenSidewalk: 0.8, background: { walker: 3, lady: 2, tourist: 1 } },
  levels: [
    {
      id: 'villa-riachuelo-1',
      number: 1,
      name: 'PRIMERA A FONDO',
      environment: 'day',
      blocks: route('MADARIAGA', ['AV. GRAL. PAZ', 'SALADILLO', 'J. L. SUÁREZ', 'MONTIEL', 'GUAMINÍ', 'AV. PIEDRA BUENA']),
      missionBlock: 2,
      waterBlocks: [1, 4],
    },
    {
      id: 'villa-riachuelo-2',
      number: 2,
      name: 'CARRERA NOCTURNA',
      environment: 'night',
      blocks: route('COSQUÍN', ['BARROS PAZOS', 'CHILAVERT', 'AV. F. DE LA CRUZ', 'ITAQUI', 'RIVERA', 'CORRALES']),
      missionBlock: 1,
      missionId: 'lost-dog',
    },
    {
      id: 'villa-riachuelo-3',
      number: 3,
      name: 'ÚLTIMA VUELTA DE OTOÑO',
      environment: 'autumn',
      blocks: route('GUAMINÍ', ['CORRALES', 'TABARÉ', 'MADARIAGA', 'BERÓN DE ASTRADA', 'FERRÉ', 'AV. ROCA']),
      missionBlock: 3,
      waterBlocks: [2, 4],
    },
  ],
};

const PARQUE_AVELLANEDA: BarrioDef = {
  id: 'parque-avellaneda',
  name: 'PARQUE AVELLANEDA',
  geoName: 'Parque Avellaneda',
  comuna: 9,
  theme: 'parque-avellaneda',
  traits: { crowd: 1.1, pigeons: 1.1, brokenSidewalk: 0.6, background: { walker: 3, lady: 2, tourist: 1.2 } },
  levels: [
    {
      id: 'parque-avellaneda-1',
      number: 1,
      name: 'UNA VUELTA MÁS',
      environment: 'day',
      blocks: route('LAGUNA', ['TANDIL', 'REMEDIOS', 'GARZÓN', 'SAN PEDRO', 'AV. BILBAO', 'LAFERRERE']),
      missionBlock: 2,
      waterBlocks: [1, 4],
    },
    {
      id: 'parque-avellaneda-2',
      number: 2,
      name: 'LAS LUCES DE LA KERMÉS',
      environment: 'night',
      blocks: route('MARTÍNEZ CASTRO', ['AV. ALBERDI', 'JOSÉ BONIFACIO', 'RODÓ', 'AV. DIRECTORIO', 'TANDIL', 'REMEDIOS']),
      missionBlock: 1,
      missionId: 'lost-dog',
    },
    {
      id: 'parque-avellaneda-3',
      number: 3,
      name: 'HOJAS EN LA CALESITA',
      environment: 'autumn',
      blocks: route('PRIMERA JUNTA', ['MORETO', 'AMEGHINO', 'MEDINA', 'LA FACULTAD', 'ZINNY', 'AV. BRUIX']),
      missionBlock: 3,
      waterBlocks: [2, 4],
    },
  ],
};

const LINIERS: BarrioDef = {
  id: 'liniers',
  name: 'LINIERS',
  geoName: 'Liniers',
  comuna: 9,
  theme: 'liniers',
  traits: { crowd: 1.15, pigeons: 1.2, brokenSidewalk: 0.7, background: { walker: 3, lady: 2, tourist: 1 } },
  levels: [
    {
      id: 'liniers-1',
      number: 1,
      name: 'MANOS A LA OBRA',
      environment: 'day',
      blocks: route('IBARROLA', ['CARHUÉ', 'COSQUÍN', 'TIMOTEO GORDILLO', 'LAS BASES', 'EL HORNERO', 'LISANDRO DE LA TORRE']),
      missionBlock: 2,
      waterBlocks: [1, 4],
    },
    {
      id: 'liniers-2',
      number: 2,
      name: 'EL TURNO NOCHE',
      environment: 'night',
      blocks: route('VENTURA BOSCH', ['MONTIEL', 'EL MIRASOL', 'CARHUÉ', 'VITO DUMAS', 'LOS RECUERDOS', 'EL RASTREADOR']),
      missionBlock: 1,
      missionId: 'lost-dog',
    },
    {
      id: 'liniers-3',
      number: 3,
      name: 'OTOÑO CON ASERRÍN',
      environment: 'autumn',
      blocks: route('CAAGUAZÚ', ['COSQUÍN', 'CAÑADA DE GÓMEZ', 'TIMOTEO GORDILLO', 'LISANDRO DE LA TORRE', 'PILAR', 'CAFAYATE']),
      missionBlock: 3,
      waterBlocks: [2, 4],
    },
  ],
};

const VILLA_REAL: BarrioDef = {
  id: 'villa-real',
  name: 'VILLA REAL',
  geoName: 'Villa Real',
  comuna: 10,
  theme: 'villa-real',
  traits: { crowd: 1, pigeons: 1, brokenSidewalk: 0.6, background: { walker: 3, lady: 2, tourist: 1.1 } },
  levels: [
    {
      id: 'villa-real-1',
      number: 1,
      name: '¿REAL O DE MENTIRA?',
      environment: 'day',
      blocks: route('NOGOYÁ', ['ROMA', 'IRIGOYEN', 'ALICANTE', 'CORTINA', 'EL NENE', 'VÍCTOR HUGO']),
      missionBlock: 2,
      waterBlocks: [1, 4],
    },
    {
      id: 'villa-real-2',
      number: 2,
      name: 'LA NOCHE DEL REVÉS',
      environment: 'night',
      blocks: route('TINOGASTA', ['BRUSELAS', 'IRIGOYEN', 'CORTINA', 'VÍCTOR HUGO', 'FRANCISCO BAUZÁ', 'MOLIERE']),
      missionBlock: 1,
      missionId: 'lost-dog',
    },
    {
      id: 'villa-real-3',
      number: 3,
      name: 'HOJAS QUE SUBEN',
      environment: 'autumn',
      blocks: route('JOSÉ PEDRO VARELA', ['CORTINA', 'ESPRONCEDA', 'VÍCTOR HUGO', 'FRANCISCO BAUZÁ', 'MOLIERE', 'VIRGILIO']),
      missionBlock: 3,
      waterBlocks: [2, 4],
    },
  ],
};

const VILLA_CRESPO: BarrioDef = {
  id: 'villa-crespo',
  name: 'VILLA CRESPO',
  geoName: 'Villa Crespo',
  comuna: 15,
  theme: 'villa-crespo',
  traits: { crowd: 1.15, pigeons: 1.3, brokenSidewalk: 0.25, background: { walker: 3.2, lady: 1.1, tourist: 0.8 } },
  levels: [
    {
      id: 'villa-crespo-1',
      number: 1,
      name: 'CAMPERAS Y MOTORES',
      environment: 'day',
      blocks: route('MURILLO', ['THAMES', 'SERRANO', 'GURRUCHAGA', 'ACEVEDO', 'MALABIA', 'AV. SCALABRINI ORTIZ']),
      missionBlock: 2,
      waterBlocks: [1, 3],
      // Con esta semilla las casas dejan lugar para las carteleras.
      seed: 1734,
    },
    {
      id: 'villa-crespo-2',
      number: 2,
      name: 'UN CLAVEL EN EL PIANO',
      environment: 'night',
      blocks: route('AV. CORRIENTES', ['AV. JUAN B. JUSTO', 'THAMES', 'SERRANO', 'GURRUCHAGA', 'ACEVEDO', 'MALABIA']),
      missionBlock: 3,
      missionId: 'lost-dog',
      // Con esta semilla las casas dejan lugar para las carteleras.
      seed: 1908,
    },
    {
      id: 'villa-crespo-3',
      number: 3,
      name: 'OTOÑO EN DOBLE FILA',
      environment: 'autumn',
      blocks: route('AGUIRRE', ['ARÁOZ', 'AV. SCALABRINI ORTIZ', 'MALABIA', 'ACEVEDO', 'GURRUCHAGA', 'SERRANO']),
      missionBlock: 1,
      waterBlocks: [2, 4],
      // Con esta semilla las casas dejan lugar para las carteleras.
      seed: 2157,
    },
  ],
};

const CABALLITO: BarrioDef = {
  id: 'caballito',
  name: 'CABALLITO',
  geoName: 'Caballito',
  comuna: 6,
  theme: 'caballito',
  traits: { crowd: 1.1, pigeons: 1.1, brokenSidewalk: 0.2, background: { walker: 3, lady: 1.2, tourist: 0.7 } },
  levels: [
    {
      id: 'caballito-1',
      number: 1,
      name: 'JUSTO EN EL MEDIO',
      environment: 'day',
      blocks: route('AV. RIVADAVIA', ['ROJAS', 'COLPAYO', 'PARRAL', 'HIDALGO', 'AV. ACOYTE', 'AMBROSETTI']),
      missionBlock: 2,
      waterBlocks: [1, 3],
    },
    {
      id: 'caballito-2',
      number: 2,
      name: 'GATOS EN LA VENTANA',
      environment: 'night',
      // Con esta semilla las casas dejan lugar para las carteleras.
      seed: 1612,
      blocks: route('AV. PEDRO GOYENA', ['AV. J. M. MORENO', 'BEAUCHEF', 'VIEL', 'DOBLAS', 'SENILLOSA', 'AV. LA PLATA']),
      missionBlock: 3,
      missionId: 'lost-dog',
    },
    {
      id: 'caballito-3',
      number: 3,
      name: 'EL TRANVÍA DE LAS HOJAS',
      environment: 'autumn',
      // Con esta semilla las casas dejan lugar para las carteleras.
      seed: 1623,
      blocks: route('EMILIO MITRE', ['AV. RIVADAVIA', 'AV. ALBERDI', 'VALLE', 'AV. PEDRO GOYENA', 'JOSÉ BONIFACIO', 'AV. DIRECTORIO']),
      missionBlock: 1,
      waterBlocks: [2, 4],
    },
  ],
};

const PARQUE_CHACABUCO: BarrioDef = {
  id: 'parque-chacabuco',
  name: 'PARQUE CHACABUCO',
  geoName: 'Parque Chacabuco',
  comuna: 7,
  theme: 'parque-chacabuco',
  traits: { crowd: 0.95, pigeons: 1.4, brokenSidewalk: 0.22, background: { walker: 3.4, lady: 1, tourist: 0.7 } },
  levels: [
    {
      id: 'parque-chacabuco-1',
      number: 1,
      name: 'UN DÍA DE PARQUE',
      environment: 'day',
      blocks: route('AV. ASAMBLEA', ['RIGLOS', 'AV. JOSÉ MARÍA MORENO', 'BEAUCHEF', 'VIEL', 'DOBLAS', 'SENILLOSA']),
      missionBlock: 2,
      waterBlocks: [1, 3],
    },
    {
      id: 'parque-chacabuco-2',
      number: 2,
      name: 'ABAJO DE LA AUTOPISTA',
      environment: 'night',
      blocks: route('AV. DIRECTORIO', ['PUAN', 'HORTIGUERA', 'EMILIO MITRE', 'CACHIMAYO', 'DEL BARCO CENTENERA', 'THOMPSON']),
      missionBlock: 3,
      missionId: 'lost-dog',
    },
    {
      id: 'parque-chacabuco-3',
      number: 3,
      name: 'PICNIC DE OTOÑO',
      environment: 'autumn',
      blocks: route('BEAUCHEF', ['AV. ASAMBLEA', 'SALAS', 'ESTRADA', 'TEJEDOR', 'ZUVIRÍA', 'AV. DIRECTORIO']),
      missionBlock: 1,
      waterBlocks: [2, 4],
    },
  ],
};

/**
 * Los 48 barrios en el orden de la campaña (cada uno se desbloquea al
 * completar el anterior). Se puede reordenar libremente.
 */
export const BARRIOS: BarrioDef[] = [
  SAN_TELMO,
  MONSERRAT,
  // El barrio de prueba del arte. Tercero para no cambiar el progreso guardado ni las
  // reglas del servidor (se prueba directo con ?level=versalles-1).
  VERSALLES,
  LA_BOCA,
  PALERMO,
  LUGANO,
  BELGRANO,
  SAN_NICOLAS,
  RECOLETA,
  MATADEROS,
  PUERTO_MADERO,
  RETIRO,
  BALVANERA,
  SAN_CRISTOBAL,
  CONSTITUCION,
  BARRACAS,
  PARQUE_PATRICIOS,
  NUEVA_POMPEYA,
  BOEDO,
  PARQUE_CHACABUCO,
  CABALLITO,
  ALMAGRO,
  VILLA_CRESPO,
  COLEGIALES,
  NUNEZ,
  SAAVEDRA,
  COGHLAN,
  VILLA_URQUIZA,
  VILLA_PUEYRREDON,
  AGRONOMIA,
  PARQUE_CHAS,
  VILLA_ORTUZAR,
  CHACARITA,
  LA_PATERNAL,
  VILLA_GRAL_MITRE,
  VILLA_SANTA_RITA,
  VILLA_DEL_PARQUE,
  VILLA_DEVOTO,
  MONTE_CASTRO,
  VILLA_REAL,
  LINIERS,
  PARQUE_AVELLANEDA,
  VILLA_RIACHUELO,
  VILLA_SOLDATI,
  FLORES,
  FLORESTA,
  VELEZ_SARSFIELD,
  VILLA_LURO,
];

export const CITY_NAME = 'BUENOS AIRES';
export const FIRST_BARRIO_ID = BARRIOS[0].id;

const BY_ID = new Map(BARRIOS.map((b) => [b.id, b]));

export function getBarrio(id: string): BarrioDef | undefined {
  return BY_ID.get(id);
}

export function barrioIndex(id: string): number {
  return BARRIOS.findIndex((b) => b.id === id);
}

/** Barrio siguiente en la campaña (o null si es el último). */
export function nextBarrio(id: string): BarrioDef | null {
  const i = barrioIndex(id);
  return i >= 0 && i + 1 < BARRIOS.length ? BARRIOS[i + 1] : null;
}

export function previousBarrio(id: string): BarrioDef | null {
  const i = barrioIndex(id);
  return i > 0 ? BARRIOS[i - 1] : null;
}

export interface LevelRef {
  barrioId: string;
  levelIndex: number;
}

export function getLevel(ref: LevelRef): { barrio: BarrioDef; level: LevelDef } | null {
  const barrio = getBarrio(ref.barrioId);
  const level = barrio?.levels[ref.levelIndex];
  return barrio && level ? { barrio, level } : null;
}

/** Normaliza nombres para comparar con los datos geográficos (sin tildes, mayúsculas). */
export function normalizeName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Semilla estable derivada de un texto (FNV-1a). */
export function seedFromString(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}
