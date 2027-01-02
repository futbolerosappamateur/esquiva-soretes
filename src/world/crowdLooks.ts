import type { LocalLook, WalkerLook } from '../data/people';
import type { CrowdPlacement, NpcKind, NpcPlacement } from './LevelLayout';

/**
 * Cómo se ve cada persona que camina por el barrio. Los que van mirando el
 * celular (no se corren) se distinguen a simple vista: siempre lo llevan en la
 * mano. Los demás se reparten para que la misma cara no se repita en una
 * pantalla. Sale de los datos de cada uno, sin sorteo: los niveles no cambian.
 */

/** Van con el celular: no ven al jugador. */
export const PHONE_LOOKS: readonly WalkerLook[] = ['celular', 'oficinista', 'selfie'];
/** Caminan a cualquier velocidad. */
const BRISK: readonly WalkerLook[] = ['vecina', 'mate', 'tourist', 'mozo', 'musico'];
/** Dan pasos cortos: sólo si van despacio (u/s). */
const CALM: readonly WalkerLook[] = ['lady', 'abuelo'];
const CALM_SPEED = 21;

/** Con quién arranca cada tipo de persona del nivel. Si hay varios, se turnan. */
type Own = Record<NpcKind, readonly WalkerLook[]>;
const OWN: Own = { walker: ['vecina'], lady: ['lady'], tourist: ['tourist'] };

/** Los propios de un barrio (caminan a cualquier velocidad) y a quiénes les toca primero ahí. */
const LA_BOCA: readonly LocalLook[] = ['hincha', 'turista-mapa', 'tanguera', 'pintor', 'tanguero', 'pescador'];
const PALERMO: readonly LocalLook[] = ['corredora', 'barbudo', 'upa', 'disenadora', 'yoga', 'plantas'];
const LUGANO: readonly LocalLook[] = ['mecanica', 'acordeonista', 'chipera', 'albanil', 'futbolera', 'aviadora'];
const BELGRANO: readonly LocalLook[] = ['cocinero', 'sombrilla', 'dragoncito', 'taichi', 'estudiante', 'ajedrecista', 'florista'];
const SAN_NICOLAS: readonly LocalLook[] = ['acomodador', 'pizzera', 'abogada', 'mago', 'bailarina', 'librera', 'estatua'];
const RECOLETA: readonly LocalLook[] = ['senorona', 'botones', 'artesana', 'titiritero', 'coleccionista', 'modista', 'copero'];
const MATADEROS: readonly LocalLook[] = ['gaucho', 'paisana', 'bombisto', 'asador', 'empanadera', 'talabartero'];
const PUERTO_MADERO: readonly LocalLook[] = ['capitan', 'marinera', 'gruista', 'remadora', 'pajarera', 'barquito'];
const RETIRO: readonly LocalLook[] = ['guarda', 'maquinista', 'viajera', 'mochilero', 'diariero', 'cafetera'];
const BALVANERA: readonly LocalLook[] = ['telera', 'rockera', 'globero', 'changarin', 'fileteador', 'calesitera'];
const CONSTITUCION: readonly LocalLook[] = ['cumbiera', 'guirero', 'tortillera', 'veraneante', 'colectivera', 'heladero'];
const BARRACAS: readonly LocalLook[] = ['galletitera', 'mosaiquista', 'mamavieja', 'escobero', 'arquera', 'ovejero'];
const PATRICIOS: readonly LocalLook[] = ['aeronauta', 'inventora', 'boxeadora', 'maestro', 'milonguero', 'patinadora'];
const BOEDO: readonly LocalLook[] = ['murguero', 'escritora', 'escultora', 'locutor', 'fotografo', 'billarista'];
const COLEGIALES: readonly LocalLook[] = ['pulguera', 'camarografo', 'directora', 'patero', 'mamushkera', 'sillero'];
const NUNEZ: readonly LocalLook[] = ['imanera', 'tablista', 'guitarrista', 'nadadora', 'maratonista', 'baterista'];
const SAAVEDRA: readonly LocalLook[] = ['pelotera', 'arbitro', 'malabarista', 'basquetbolista', 'chupetinero', 'radioescucha'];
const COGHLAN: readonly LocalLook[] = ['flippera', 'podador', 'cartero', 'flautista', 'apicultora', 'teista'];
const URQUIZA: readonly LocalLook[] = ['cucuruchera', 'bailarin', 'velera', 'gallinera', 'pantuflero', 'armadora'];
const LURO: readonly LocalLook[] = ['supervecina', 'capitan-rayo', 'doctor-puaj', 'nena-antifaz', 'nene-capa', 'cronista'];
const VELEZ: readonly LocalLook[] = ['cantante', 'bajista', 'trompetista', 'maraquera', 'nena-platillos', 'nene-pandereta'];
const FLORESTA: readonly LocalLook[] = ['entrenadora', 'abuela-clavadista', 'pesista', 'esgrimista', 'nene-medalla', 'judoca'];
const FLORES: readonly LocalLook[] = ['viverista', 'enamorado', 'nena-flor', 'nene-regadera', 'abuela-rosas', 'perfumista'];
const SOLDATI: readonly LocalLook[] = ['arreglatodo', 'aspiradorista', 'parlantero', 'nena-robot', 'nene-linterna', 'abuela-radio'];
const RIACHUELO: readonly LocalLook[] = ['autitera', 'banderillero', 'automovilista', 'gomera', 'cronometrista', 'nene-kart'];
const AVELLANEDA: readonly LocalLook[] = ['tacera', 'algodonero', 'forzudo', 'boletera', 'nena-molinillo', 'nene-peluche'];
const LINIERS: readonly LocalLook[] = ['ferretera', 'albanil-balde', 'electricista', 'carpintera', 'nene-casco', 'nena-cinta'];
const REAL: readonly LocalLook[] = ['pintora-cielos', 'senor-nube', 'nena-caleidoscopio', 'nene-bigote', 'senora-pez', 'espejero'];
const CASTRO: readonly LocalLook[] = ['cavernicola', 'nena-hueso', 'paleontologa', 'nene-dino', 'senora-huevo', 'inventor'];
const DEVOTO: readonly LocalLook[] = ['nena-pala', 'nene-bola', 'pinguinera', 'esquiador', 'bufandon', 'trineera'];
const PARQUE: readonly LocalLook[] = ['bichologa', 'cazamariposas', 'nena-vaquita', 'senor-abejorro', 'hojera', 'luciernaguero'];
const RITA: readonly LocalLook[] = ['cumpleanera', 'tortera', 'payasa', 'pinatero', 'cornetero', 'regalero'];
const MITRE: readonly LocalLook[] = ['astronauta', 'marciano', 'astronoma', 'robotito', 'saturnina', 'antenista'];
const PATERNAL: readonly LocalLook[] = ['bruja', 'fantasma', 'vampiro', 'momia', 'adivina', 'lobito'];
const CHACARITA: readonly LocalLook[] = ['caballera', 'rey', 'bufona', 'trovador', 'escudero', 'princesa'];
const ORTUZAR: readonly LocalLook[] = ['pirata', 'lorera', 'cofrera', 'catalejero', 'grumete', 'buscatesoros'];
const CHAS: readonly LocalLook[] = ['perdido', 'exploradora', 'arera', 'rosquillero', 'valijera', 'barredorista'];
const AGRONOMIA: readonly LocalLook[] = ['arriera', 'agronomo', 'tractorista', 'zanahoriera', 'huevero', 'sandiero'];
const PUEYRREDON: readonly LocalLook[] = ['metegolera', 'siestero', 'tejedora', 'matero', 'plumerero', 'panchera'];
const CRESPO: readonly LocalLook[] = ['tallerista', 'camperera', 'pianista', 'pepinera', 'yoyoista', 'gruera'];
const ALMAGRO: readonly LocalLook[] = ['paletera', 'tambera', 'trapecista', 'trompista', 'almohadonera', 'actor'];
const CABALLITO: readonly LocalLook[] = ['tranviaria', 'filatelista', 'frutera', 'relojera', 'violinista', 'gatero'];
const CHACABUCO: readonly LocalLook[] = ['jardinera', 'nadador', 'tenista', 'golfista', 'guardaparque', 'picniquera'];
const POMPEYA: readonly LocalLook[] = ['farolera', 'lechero', 'jilguera', 'marionetista', 'plomera', 'caramelero'];
const SAN_CRISTOBAL: readonly LocalLook[] = ['milonguera', 'bandoneonista', 'sodero', 'soldadora', 'bombera', 'pastero'];
const LOCAL: Record<string, { looks: readonly LocalLook[]; own: Partial<Own> }> = {
  'la-boca': { looks: LA_BOCA, own: { walker: LA_BOCA, lady: ['lady', 'vecina'], tourist: [...LA_BOCA, 'tourist'] } },
  palermo: { looks: PALERMO, own: { walker: PALERMO, lady: ['lady', 'vecina'], tourist: [...PALERMO, 'tourist'] } },
  'villa-lugano': { looks: LUGANO, own: { walker: LUGANO, lady: ['lady', 'vecina'], tourist: [...LUGANO, 'tourist'] } },
  belgrano: { looks: BELGRANO, own: { walker: BELGRANO, lady: ['lady', 'vecina'], tourist: [...BELGRANO, 'tourist'] } },
  'san-nicolas': { looks: SAN_NICOLAS, own: { walker: SAN_NICOLAS, lady: ['lady', 'vecina'], tourist: [...SAN_NICOLAS, 'tourist'] } },
  recoleta: { looks: RECOLETA, own: { walker: RECOLETA, lady: ['lady', 'vecina'], tourist: [...RECOLETA, 'tourist'] } },
  mataderos: { looks: MATADEROS, own: { walker: MATADEROS, lady: ['lady', 'vecina'], tourist: [...MATADEROS, 'tourist'] } },
  'puerto-madero': { looks: PUERTO_MADERO, own: { walker: PUERTO_MADERO, lady: ['lady', 'vecina'], tourist: [...PUERTO_MADERO, 'tourist'] } },
  retiro: { looks: RETIRO, own: { walker: RETIRO, lady: ['lady', 'vecina'], tourist: [...RETIRO, 'tourist'] } },
  balvanera: { looks: BALVANERA, own: { walker: BALVANERA, lady: ['lady', 'vecina'], tourist: [...BALVANERA, 'tourist'] } },
  constitucion: { looks: CONSTITUCION, own: { walker: CONSTITUCION, lady: ['lady', 'vecina'], tourist: [...CONSTITUCION, 'tourist'] } },
  barracas: { looks: BARRACAS, own: { walker: BARRACAS, lady: ['lady', 'vecina'], tourist: [...BARRACAS, 'tourist'] } },
  'parque-patricios': { looks: PATRICIOS, own: { walker: PATRICIOS, lady: ['lady', 'vecina'], tourist: [...PATRICIOS, 'tourist'] } },
  boedo: { looks: BOEDO, own: { walker: BOEDO, lady: ['lady', 'vecina'], tourist: [...BOEDO, 'tourist'] } },
  colegiales: { looks: COLEGIALES, own: { walker: COLEGIALES, lady: ['lady', 'vecina'], tourist: [...COLEGIALES, 'tourist'] } },
  nunez: { looks: NUNEZ, own: { walker: NUNEZ, lady: ['lady', 'vecina'], tourist: [...NUNEZ, 'tourist'] } },
  saavedra: { looks: SAAVEDRA, own: { walker: SAAVEDRA, lady: ['lady', 'vecina'], tourist: [...SAAVEDRA, 'tourist'] } },
  coghlan: { looks: COGHLAN, own: { walker: COGHLAN, lady: ['lady', 'vecina'], tourist: [...COGHLAN, 'tourist'] } },
  'villa-urquiza': { looks: URQUIZA, own: { walker: URQUIZA, lady: ['lady', 'vecina'], tourist: [...URQUIZA, 'tourist'] } },
  'villa-luro': { looks: LURO, own: { walker: LURO, lady: ['lady', 'vecina'], tourist: [...LURO, 'tourist'] } },
  'velez-sarsfield': { looks: VELEZ, own: { walker: VELEZ, lady: ['lady', 'vecina'], tourist: [...VELEZ, 'tourist'] } },
  floresta: { looks: FLORESTA, own: { walker: FLORESTA, lady: ['lady', 'vecina'], tourist: [...FLORESTA, 'tourist'] } },
  flores: { looks: FLORES, own: { walker: FLORES, lady: ['lady', 'vecina'], tourist: [...FLORES, 'tourist'] } },
  'villa-soldati': { looks: SOLDATI, own: { walker: SOLDATI, lady: ['lady', 'vecina'], tourist: [...SOLDATI, 'tourist'] } },
  'villa-riachuelo': { looks: RIACHUELO, own: { walker: RIACHUELO, lady: ['lady', 'vecina'], tourist: [...RIACHUELO, 'tourist'] } },
  'parque-avellaneda': { looks: AVELLANEDA, own: { walker: AVELLANEDA, lady: ['lady', 'vecina'], tourist: [...AVELLANEDA, 'tourist'] } },
  liniers: { looks: LINIERS, own: { walker: LINIERS, lady: ['lady', 'vecina'], tourist: [...LINIERS, 'tourist'] } },
  'villa-real': { looks: REAL, own: { walker: REAL, lady: ['lady', 'vecina'], tourist: [...REAL, 'tourist'] } },
  'monte-castro': { looks: CASTRO, own: { walker: CASTRO, lady: ['lady', 'vecina'], tourist: [...CASTRO, 'tourist'] } },
  'villa-devoto': { looks: DEVOTO, own: { walker: DEVOTO, lady: ['lady', 'vecina'], tourist: [...DEVOTO, 'tourist'] } },
  'villa-del-parque': { looks: PARQUE, own: { walker: PARQUE, lady: ['lady', 'vecina'], tourist: [...PARQUE, 'tourist'] } },
  'villa-santa-rita': { looks: RITA, own: { walker: RITA, lady: ['lady', 'vecina'], tourist: [...RITA, 'tourist'] } },
  'villa-gral-mitre': { looks: MITRE, own: { walker: MITRE, lady: ['lady', 'vecina'], tourist: [...MITRE, 'tourist'] } },
  'la-paternal': { looks: PATERNAL, own: { walker: PATERNAL, lady: ['lady', 'vecina'], tourist: [...PATERNAL, 'tourist'] } },
  chacarita: { looks: CHACARITA, own: { walker: CHACARITA, lady: ['lady', 'vecina'], tourist: [...CHACARITA, 'tourist'] } },
  'villa-ortuzar': { looks: ORTUZAR, own: { walker: ORTUZAR, lady: ['lady', 'vecina'], tourist: [...ORTUZAR, 'tourist'] } },
  'parque-chas': { looks: CHAS, own: { walker: CHAS, lady: ['lady', 'vecina'], tourist: [...CHAS, 'tourist'] } },
  agronomia: { looks: AGRONOMIA, own: { walker: AGRONOMIA, lady: ['lady', 'vecina'], tourist: [...AGRONOMIA, 'tourist'] } },
  'villa-pueyrredon': { looks: PUEYRREDON, own: { walker: PUEYRREDON, lady: ['lady', 'vecina'], tourist: [...PUEYRREDON, 'tourist'] } },
  'villa-crespo': { looks: CRESPO, own: { walker: CRESPO, lady: ['lady', 'vecina'], tourist: [...CRESPO, 'tourist'] } },
  almagro: { looks: ALMAGRO, own: { walker: ALMAGRO, lady: ['lady', 'vecina'], tourist: [...ALMAGRO, 'tourist'] } },
  caballito: { looks: CABALLITO, own: { walker: CABALLITO, lady: ['lady', 'vecina'], tourist: [...CABALLITO, 'tourist'] } },
  'parque-chacabuco': { looks: CHACABUCO, own: { walker: CHACABUCO, lady: ['lady', 'vecina'], tourist: [...CHACABUCO, 'tourist'] } },
  'nueva-pompeya': { looks: POMPEYA, own: { walker: POMPEYA, lady: ['lady', 'vecina'], tourist: [...POMPEYA, 'tourist'] } },
  'san-cristobal': { looks: SAN_CRISTOBAL, own: { walker: SAN_CRISTOBAL, lady: ['lady', 'vecina'], tourist: [...SAN_CRISTOBAL, 'tourist'] } },
};

const castOf = (barrioId = '') => {
  const local = LOCAL[barrioId];
  return { own: { ...OWN, ...local?.own }, brisk: [...(local?.looks ?? []), ...BRISK] };
};

/** Cuánto tarda en repetirse un dibujo si su tipo lo pide (u): algo más que una pantalla. */
const APART = 560;

/** Va eligiendo, de izquierda a derecha, el dibujo que hace más que no aparece. */
function dealer() {
  const last = new Map<WalkerLook, number>();
  const since = (look: WalkerLook, x: number) => x - (last.get(look) ?? -1e6);
  const oldest = (looks: readonly WalkerLook[], x: number) => looks.reduce((a, b) => (since(b, x) > since(a, x) ? b : a));
  return (x: number, own: readonly WalkerLook[], pool: readonly WalkerLook[]): WalkerLook => {
    const mine = own.filter((look) => pool.includes(look) && since(look, x) >= APART);
    const look = oldest(mine.length ? mine : pool, x);
    last.set(look, x);
    return look;
  };
}

/** En orden de x, con el lugar que tenía cada uno en la lista. */
const byX = <T extends { x: number }>(list: readonly T[]): [T, number][] => list.map((p, i): [T, number] => [p, i]).sort((a, b) => a[0].x - b[0].x || a[1] - b[1]);

/** El dibujo de cada persona de la vereda de juego, en el mismo orden que la lista. */
export function crowdLooks(crowd: readonly CrowdPlacement[], barrioId?: string): WalkerLook[] {
  const out: WalkerLook[] = [];
  const deal = dealer();
  const { own, brisk } = castOf(barrioId);
  const calmToo = [...CALM, ...brisk];
  for (const [p, i] of byX(crowd)) out[i] = p.distracted ? deal(p.x, [], PHONE_LOOKS) : deal(p.x, own[p.kind], p.speed <= CALM_SPEED ? calmToo : brisk);
  return out;
}

/** Los que van por atrás, contra las casas: el paseador siempre con sus perros; los demás se turnan (al revés que adelante, para no coincidir). */
export function sidewalkLooks(npcs: readonly NpcPlacement[], barrioId?: string): WalkerLook[] {
  const out: WalkerLook[] = [];
  const deal = dealer();
  const { own, brisk } = castOf(barrioId);
  const anyone = [...CALM, ...brisk];
  for (const [p, i] of byX(npcs)) out[i] = p.kind === 'walker' ? 'walker' : deal(p.x, [...own[p.kind]].reverse(), anyone);
  return out;
}
