import type { StyleId, StyleVariation } from '../audio/styles';

/**
 * La música de cada barrio: el tema del juego en un género de la música
 * argentina (los géneros están en audio/styles.ts). Cuando un género se repite,
 * cada barrio lo toca en otro tono o a otro tempo, así ninguno suena igual a otro.
 *
 * Dos barrios seguidos en la campaña nunca comparten género (lo comprueban las
 * pruebas). Para cambiar la música de un barrio alcanza con cambiar su renglón.
 *
 * Donde hay un motivo, está anotado; los demás barrios tienen el género que
 * mejor les quedaba sin repetir el del vecino, y se pueden cambiar sin culpa.
 */
export interface BarrioMusic extends StyleVariation {
  style: StyleId;
}

export const BARRIO_MUSIC: Record<string, BarrioMusic> = {
  'san-telmo': { style: 'tango' }, // el barrio del tango
  monserrat: { style: 'candombe' }, // el viejo "barrio del Tambor"
  versalles: { style: 'milonga' }, // la original, tal como se compuso
  'san-nicolas': { style: 'tango', transpose: -2, bpm: 126 }, // Corrientes y el Obelisco, a paso de centro
  'puerto-madero': { style: 'electrotango' }, // el barrio nuevo
  retiro: { style: 'cuarteto' }, // de Retiro sale el tren a Córdoba
  recoleta: { style: 'vals' },
  balvanera: { style: 'rock' }, // La Perla del Once, donde se escribió "La balsa"
  'san-cristobal': { style: 'milonga', transpose: 2 },
  constitucion: { style: 'cumbia' }, // las bailantas de Constitución
  barracas: { style: 'candombe', transpose: -2, bpm: 106 },
  'la-boca': { style: 'murga' }, // carnaval y cancha
  'parque-patricios': { style: 'milonga', transpose: -2, bpm: 112 },
  'nueva-pompeya': { style: 'tango', transpose: 2, bpm: 114 }, // el barrio de "Sur"
  boedo: { style: 'murga', transpose: 2, bpm: 122 }, // el corso de Boedo
  'parque-chacabuco': { style: 'carnavalito', transpose: 2 },
  caballito: { style: 'rock', transpose: 2 },
  almagro: { style: 'milonga', transpose: 3, bpm: 122 }, // sus salones de baile
  'villa-crespo': { style: 'tango', transpose: -3, bpm: 122 }, // el barrio de Pugliese
  palermo: { style: 'cachengue' }, // los boliches
  colegiales: { style: 'vals', transpose: 2 },
  belgrano: { style: 'milonga', transpose: 3, bpm: 114 }, // la milonga de la glorieta de Barrancas
  nunez: { style: 'rock', transpose: -2, bpm: 138 }, // Obras, "el templo del rock"
  saavedra: { style: 'murga', transpose: -2 },
  coghlan: { style: 'vals', transpose: -2, bpm: 168 },
  'villa-urquiza': { style: 'milonga', transpose: -3 }, // el club Sunderland
  'villa-pueyrredon': { style: 'cuarteto', transpose: 2 },
  agronomia: { style: 'chacarera', transpose: -2 }, // el campo adentro de la ciudad
  'parque-chas': { style: 'vals', transpose: 3, bpm: 180 }, // calles que dan vueltas
  'villa-ortuzar': { style: 'tango', transpose: -2, bpm: 118 },
  chacarita: { style: 'chamame' }, // de Lacroze salían los trenes al Litoral
  'la-paternal': { style: 'rock', transpose: -3, bpm: 126 }, // el barrio de Pappo
  'villa-gral-mitre': { style: 'milonga', transpose: 2, bpm: 114 },
  'villa-santa-rita': { style: 'candombe', transpose: 2, bpm: 114 },
  'villa-del-parque': { style: 'chamame', transpose: 2 },
  'villa-devoto': { style: 'vals', transpose: -3 },
  'monte-castro': { style: 'cuarteto', transpose: -2, bpm: 146 },
  'villa-real': { style: 'milonga', transpose: -2, bpm: 122 },
  liniers: { style: 'carnavalito' }, // la colectividad boliviana
  mataderos: { style: 'chacarera' }, // la Feria de Mataderos
  'parque-avellaneda': { style: 'murga', transpose: 3, bpm: 114 },
  'villa-lugano': { style: 'cumbia', transpose: -2, bpm: 90 },
  'villa-riachuelo': { style: 'rock', transpose: 2, bpm: 140 }, // el autódromo
  'villa-soldati': { style: 'cachengue', transpose: -2 },
  flores: { style: 'tango', transpose: 2, bpm: 124 }, // "San José de Flores"
  floresta: { style: 'cumbia', transpose: 2, bpm: 98 },
  'velez-sarsfield': { style: 'rock', transpose: -2 }, // los recitales en la cancha
  'villa-luro': { style: 'vals', transpose: 2, bpm: 168 },
};

/** Un barrio que todavía no está en la lista suena con la milonga original. */
const DEFAULT_MUSIC: BarrioMusic = { style: 'milonga' };

export function barrioMusic(barrioId: string): BarrioMusic {
  return BARRIO_MUSIC[barrioId] ?? DEFAULT_MUSIC;
}
