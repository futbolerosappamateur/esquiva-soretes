/** Los números del tranvía, en puntos de pantalla (480 × 270). La posición es la de la trompa. */
export const TRAM = {
  /** Lo que corre como mucho (u/s), y lo que acelera, frena y se frena solo (u/s²). */
  speed: 150,
  accel: 62,
  brake: 92,
  drag: 9,
  /** Con los rieles embarrados, el freno anda a medias un rato. */
  slip: { secs: 2, brake: 0.42 },
  /** Las paradas: cuántas, a qué distancia, y a cuánto de la marca hay que quedar. */
  stops: { count: 8, first: 520, gap: [560, 640], fine: 8, ok: 30, still: 2 },
  /** Lo que tarda en subir la gente. */
  board: 1.5,
  /** La campana: hasta dónde se oye, desde cuánto antes de tocarlos y cada cuánto se toca. */
  bell: { far: 230, near: 14, again: 0.35 },
  /** Frenada de golpe: lo que se queda quieto. */
  jolt: 0.9,
  /** El semáforo: verde, amarillo y rojo (s). */
  light: { green: 4.6, amber: 1.6, red: 4 },
  lives: 4,
  /** El horario (s). */
  time: 118,
  score: { win: 400, fine: 100, ok: 50, life: 80, second: 5 },
  coins: { fine: 3, ok: 1 },
  /** Con cuántas vidas perdidas, como mucho, y con cuántas paradas clavadas hay tres y dos estrellas. */
  stars: { three: { lost: 1, fine: 4 }, two: { lost: 2, fine: 2 } },
} as const;

/** Lo que hay en la vía. El gato dormilón necesita dos campanazos. */
export type AnimalKind = 'gato' | 'paloma' | 'dormilon';
export const RINGS: Record<AnimalKind, number> = { gato: 1, paloma: 1, dormilon: 2 };

export const MAX_COINS = TRAM.stops.count * TRAM.coins.fine;
export const MAX_STOP_POINTS = TRAM.stops.count * TRAM.score.fine;
/** Lo menos que se puede tardar: a fondo todo el recorrido, más lo que suben en cada parada. */
export const MIN_TIME = (TRAM.stops.first + (TRAM.stops.count - 1) * TRAM.stops.gap[0] - TRAM.stops.ok) / TRAM.speed + (TRAM.stops.count - 1) * TRAM.board;
