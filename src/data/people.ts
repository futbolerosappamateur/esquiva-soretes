import { NPC_ANIM, TEX } from '../graphics/keys';

/**
 * La gente del barrio y los perros de plastilina (scripts/gente → npm run gente):
 * qué archivo reemplaza a cada textura y con qué animaciones. Los cuadros y las
 * medidas de cada uno (dónde apoya los pies, cuánto avanza al caminar) vienen en
 * su .json: ver graphics/people.ts.
 */
export interface PeopleAtlas {
  key: string;
  /** Archivo en public/assets/gente, sin la escala ni la extensión. */
  file: string;
  /** Sólo anda por este barrio: se baja recién ahí. */
  barrio?: string;
  anims: { key: string; frames: string[]; frameRate: number; repeat?: number }[];
}

/** Una vuelta entera de caminar: 8 cuadros. A 8 por segundo dura uno; el juego la ajusta a la velocidad (paceWalk). */
export const WALK_FRAMES = Array.from({ length: 8 }, (_, i) => `walk${i}`);
export const WALK_RATE = WALK_FRAMES.length;

const walk = (key: string) => ({ key, frames: WALK_FRAMES, frameRate: WALK_RATE });
/** Respirar, parado. */
const breathe = (look: string) => ({ key: NPC_ANIM.idle(look), frames: ['idle', 'idle', 'idle1', 'idle1'], frameRate: 2.5 });
const times = (n: number, frames: string[]): string[] => Array.from({ length: n }, () => frames).flat();

const sweeper = (look: string): PeopleAtlas => ({
  key: TEX.npc(look),
  file: look,
  anims: [
    breathe(look),
    { key: NPC_ANIM.sweep(look), frames: ['sweep0', 'sweep1', 'sweep2', 'sweep3', 'sweep3', 'sweep4', 'sweep5'], frameRate: 6 },
    { key: NPC_ANIM.wave(look), frames: times(3, ['wave', 'wave1', 'wave2', 'wave1']), frameRate: 8, repeat: 0 },
  ],
});

/** Los que caminan por la vereda entre la gente (ver world/crowdLooks.ts) y los que van por atrás. */
export const WALKERS = ['walker', 'lady', 'tourist', 'vecina', 'abuelo', 'mate', 'mozo', 'musico', 'celular', 'oficinista', 'selfie'] as const;
/** Los que sólo se cruzan en su barrio, además de los de siempre. */
export const LOCAL_WALKERS = {
  'la-boca': ['hincha', 'pintor', 'tanguera', 'tanguero', 'pescador', 'turista-mapa'],
  palermo: ['corredora', 'barbudo', 'upa', 'disenadora', 'yoga', 'plantas'],
  'villa-lugano': ['mecanica', 'chipera', 'acordeonista', 'futbolera', 'albanil', 'aviadora'],
  belgrano: ['cocinero', 'sombrilla', 'dragoncito', 'taichi', 'estudiante', 'ajedrecista', 'florista'],
  'san-nicolas': ['acomodador', 'pizzera', 'abogada', 'mago', 'bailarina', 'librera', 'estatua'],
  recoleta: ['senorona', 'botones', 'artesana', 'titiritero', 'coleccionista', 'modista', 'copero'],
  mataderos: ['gaucho', 'paisana', 'bombisto', 'asador', 'empanadera', 'talabartero'],
  'puerto-madero': ['capitan', 'marinera', 'gruista', 'remadora', 'pajarera', 'barquito'],
  retiro: ['guarda', 'maquinista', 'viajera', 'mochilero', 'diariero', 'cafetera'],
  balvanera: ['telera', 'rockera', 'globero', 'changarin', 'fileteador', 'calesitera'],
  'san-cristobal': ['milonguera', 'bandoneonista', 'sodero', 'soldadora', 'bombera', 'pastero'],
  constitucion: ['cumbiera', 'guirero', 'tortillera', 'veraneante', 'colectivera', 'heladero'],
  barracas: ['galletitera', 'mosaiquista', 'mamavieja', 'escobero', 'arquera', 'ovejero'],
  'parque-patricios': ['aeronauta', 'inventora', 'boxeadora', 'maestro', 'milonguero', 'patinadora'],
  'nueva-pompeya': ['farolera', 'lechero', 'jilguera', 'marionetista', 'plomera', 'caramelero'],
  boedo: ['murguero', 'escritora', 'escultora', 'locutor', 'fotografo', 'billarista'],
  'villa-crespo': ['tallerista', 'camperera', 'pianista', 'pepinera', 'yoyoista', 'gruera'],
  colegiales: ['pulguera', 'camarografo', 'directora', 'patero', 'mamushkera', 'sillero'],
  nunez: ['imanera', 'tablista', 'guitarrista', 'nadadora', 'maratonista', 'baterista'],
  saavedra: ['pelotera', 'arbitro', 'malabarista', 'basquetbolista', 'chupetinero', 'radioescucha'],
  coghlan: ['flippera', 'podador', 'cartero', 'flautista', 'apicultora', 'teista'],
  'villa-urquiza': ['cucuruchera', 'bailarin', 'velera', 'gallinera', 'pantuflero', 'armadora'],
  'villa-luro': ['supervecina', 'capitan-rayo', 'doctor-puaj', 'nena-antifaz', 'nene-capa', 'cronista'],
  'velez-sarsfield': ['cantante', 'bajista', 'trompetista', 'maraquera', 'nena-platillos', 'nene-pandereta'],
  floresta: ['entrenadora', 'abuela-clavadista', 'pesista', 'esgrimista', 'nene-medalla', 'judoca'],
  flores: ['viverista', 'enamorado', 'nena-flor', 'nene-regadera', 'abuela-rosas', 'perfumista'],
  'villa-soldati': ['arreglatodo', 'aspiradorista', 'parlantero', 'nena-robot', 'nene-linterna', 'abuela-radio'],
  'villa-riachuelo': ['autitera', 'banderillero', 'automovilista', 'gomera', 'cronometrista', 'nene-kart'],
  'parque-avellaneda': ['tacera', 'algodonero', 'forzudo', 'boletera', 'nena-molinillo', 'nene-peluche'],
  liniers: ['ferretera', 'albanil-balde', 'electricista', 'carpintera', 'nene-casco', 'nena-cinta'],
  'villa-real': ['pintora-cielos', 'senor-nube', 'nena-caleidoscopio', 'nene-bigote', 'senora-pez', 'espejero'],
  'monte-castro': ['cavernicola', 'nena-hueso', 'paleontologa', 'nene-dino', 'senora-huevo', 'inventor'],
  'villa-devoto': ['nena-pala', 'nene-bola', 'pinguinera', 'esquiador', 'bufandon', 'trineera'],
  'villa-del-parque': ['bichologa', 'cazamariposas', 'nena-vaquita', 'senor-abejorro', 'hojera', 'luciernaguero'],
  'villa-santa-rita': ['cumpleanera', 'tortera', 'payasa', 'pinatero', 'cornetero', 'regalero'],
  'villa-gral-mitre': ['astronauta', 'marciano', 'astronoma', 'robotito', 'saturnina', 'antenista'],
  'la-paternal': ['bruja', 'fantasma', 'vampiro', 'momia', 'adivina', 'lobito'],
  chacarita: ['caballera', 'rey', 'bufona', 'trovador', 'escudero', 'princesa'],
  'villa-ortuzar': ['pirata', 'lorera', 'cofrera', 'catalejero', 'grumete', 'buscatesoros'],
  'parque-chas': ['perdido', 'exploradora', 'arera', 'rosquillero', 'valijera', 'barredorista'],
  agronomia: ['arriera', 'agronomo', 'tractorista', 'zanahoriera', 'huevero', 'sandiero'],
  'villa-pueyrredon': ['metegolera', 'siestero', 'tejedora', 'matero', 'plumerero', 'panchera'],
  almagro: ['paletera', 'tambera', 'trapecista', 'trompista', 'almohadonera', 'actor'],
  caballito: ['tranviaria', 'filatelista', 'frutera', 'relojera', 'violinista', 'gatero'],
  'parque-chacabuco': ['jardinera', 'nadador', 'tenista', 'golfista', 'guardaparque', 'picniquera'],
} as const;
export type LocalLook = (typeof LOCAL_WALKERS)[keyof typeof LOCAL_WALKERS][number];
export type WalkerLook = (typeof WALKERS)[number] | LocalLook;

/** Los perros, en el orden de DOG_KINDS. */
export const DOG_FILES = ['perro-chico', 'perro-mediano', 'perro-grande', 'perro-salchicha'];

export const PEOPLE_ATLASES: PeopleAtlas[] = [
  sweeper('portero'),
  sweeper('portero-alt'),
  {
    key: TEX.npc('senora'),
    file: 'senora',
    anims: [
      breathe('senora'),
      { key: NPC_ANIM.water('senora'), frames: ['water0', 'water1', 'water2', 'water1'], frameRate: 9 },
      { key: NPC_ANIM.wave('senora'), frames: ['wave', 'wave1'], frameRate: 6 },
    ],
  },
  {
    key: TEX.npc('duena'),
    file: 'duena',
    anims: [breathe('duena'), { key: NPC_ANIM.wave('duena'), frames: times(3, ['wave', 'wave1', 'wave2', 'wave1']), frameRate: 8, repeat: 0 }],
  },
  ...WALKERS.map((look) => ({ key: TEX.npc(look), file: look, anims: [walk(NPC_ANIM.walk(look))] })),
  ...Object.entries(LOCAL_WALKERS).flatMap(([barrio, looks]) => looks.map((look) => ({ key: TEX.npc(look), file: look, barrio, anims: [walk(NPC_ANIM.walk(look))] }))),
  ...DOG_FILES.map((file, i) => ({ key: TEX.npcDog(i), file, anims: [walk(NPC_ANIM.dog(i)), { key: NPC_ANIM.dogWag(i), frames: ['quieto0', 'quieto1', 'quieto2', 'quieto1'], frameRate: 7 }] })),
];
