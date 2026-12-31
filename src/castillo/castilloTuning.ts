/** Los números de la defensa del castillo. Las medidas van en unidades de pantalla; los tiempos, en segundos. */

export type Tipo = 'soldado' | 'corredor' | 'paraguas' | 'globo' | 'general' | 'vecina';

export const JUEGO = {
  /** De dónde sale la pompa, y el piso del campo. */
  boca: { x: 101, y: 76 },
  piso: 234,
  /** Dónde cae: con la carga en cero y con la carga llena. */
  cerca: 134,
  lejos: 470,
  /** Lo que tarda la carga en llenarse (después baja, y vuelve a subir). */
  carga: 1.15,
  /** Lo que vuela la pompa, y lo alto que sube. */
  vuelo: 0.8,
  arco: 90,
  /** Lo que tarda la catapulta en volver a su lugar. */
  recarga: 0.35,
  /** A quiénes alcanza la espuma al caer, y qué tan cerca hay que pasar de un globo. */
  espuma: 30,
  roce: 19,
  /** Por dónde aparecen, y dónde está la puerta. */
  desde: 496,
  puerta: 108,
  /** Los golpes que aguanta la puerta. */
  aguante: 5,
  /** Golpes a la puerta y vecinas mojadas, entre todo, para tres y dos estrellas. */
  stars: { three: 0, two: 2 },
  /** La dragona sopla una vez por oleada: hasta dónde llega. */
  dragona: { usos: 1, hasta: 340 },
  tipos: {
    soldado: { v: 20, hp: 1, alto: 0, golpe: 1 },
    corredor: { v: 40, hp: 1, alto: 0, golpe: 1 },
    paraguas: { v: 17, hp: 2, alto: 0, golpe: 1 },
    globo: { v: 25, hp: 1, alto: 116, golpe: 1 },
    general: { v: 11, hp: 4, alto: 0, golpe: 3 },
    vecina: { v: 30, hp: 1, alto: 0, golpe: 0 },
  } satisfies Record<Tipo, { v: number; hp: number; alto: number; golpe: number }>,
  /** Lo que retrocede quien aguanta un pompazo. */
  empuje: 26,
  oleadas: [
    { name: 'LA AVANZADA', gap: 2.4, gente: { soldado: 8, corredor: 2, paraguas: 0, globo: 0, general: 0, vecina: 1 } },
    { name: 'EL ASEDIO', gap: 1.95, gente: { soldado: 6, corredor: 3, paraguas: 3, globo: 3, general: 0, vecina: 2 } },
    { name: 'EL GRAN ATAQUE', gap: 1.6, gente: { soldado: 7, corredor: 4, paraguas: 3, globo: 4, general: 1, vecina: 3 } },
  ] satisfies { name: string; gap: number; gente: Record<Tipo, number> }[],
  rest: 2.6,
  /** Las monedas que traen los soretes de cada oleada. */
  coins: 4,
  score: { malo: 20, junto: 10, coin: 10, puerta: 50, vecina: 15 },
} as const;

const total = (o: (typeof JUEGO.oleadas)[number]) => Object.values(o.gente).reduce((a, b) => a + b, 0);
const MALOS = JUEGO.oleadas.reduce((n, o) => n + total(o) - o.gente.vecina, 0);
const VECINAS = JUEGO.oleadas.reduce((n, o) => n + o.gente.vecina, 0);
export const MAX_COINS = JUEGO.oleadas.length * JUEGO.coins;
export const MAX_POINTS = MALOS * (JUEGO.score.malo + JUEGO.score.junto) + MAX_COINS * JUEGO.score.coin + JUEGO.aguante * JUEGO.score.puerta + VECINAS * JUEGO.score.vecina;
/** Lo menos que se tarda: que aparezcan todos, y los descansos. */
export const MIN_TIME = (JUEGO.oleadas.length - 1) * JUEGO.rest + JUEGO.oleadas.reduce((t, o) => t + (total(o) - 1.3) * o.gap, 0);
