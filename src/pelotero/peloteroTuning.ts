/** Los números de «El escarabajo pelotero». Los tiempos van en segundos. */
export const PELOTERO = {
  /** Lo que tarda en dar un paso, y en empujar una bola un lugar. */
  paso: 0.14,
  empuje: 0.2,
  /** Quieto este rato después de empujar, se fija si las bolas quedaron trabadas. */
  mira: 1.2,
  /** Cuántas veces ayuda la lupa en toda la vuelta. */
  lupas: 3,
  /** Entre un jardín y el que sigue. */
  rest: 2.2,
  /** Lo que falta para que se haga de noche. */
  time: 360,
  score: { win: 300, garden: 100, neat: 60, extra: 5, second: 2 },
  /** Empujones de más en toda la vuelta, como mucho, para tres y dos estrellas. */
  stars: { three: 10, two: 30 },
} as const;

/**
 * Los jardines, de más fácil a más difícil: # planta, o bola, x cueva, @ el
 * escarabajo y $ una moneda. `par`: los empujones de la solución más corta (lo
 * comprueba tests/pelotero.test.ts).
 */
export const JARDINES: readonly { name: string; par: number; rows: readonly string[] }[] = [
  { name: 'EL CANTERO', par: 6, rows: ['#######', '#x..$##', '##....#', '#$.o.@#', '#.##.$#', '#######'] },
  { name: 'LA PLAZOLETA', par: 11, rows: ['########', '#$.x..##', '#.o.o..#', '#.x##..#', '#$.##$@#', '########'] },
  { name: 'EL ROSEDAL', par: 18, rows: ['#########', '#@#....$#', '#x.##...#', '#.o..o.##', '#..#..#$#', '#$.#...x#', '#########'] },
  { name: 'EL JARDÍN DEL FONDO', par: 19, rows: ['#########', '#x.....$#', '#..x#@o##', '#...o.o.#', '#$.#...$#', '#x#....##', '#########'] },
];

export const MAX_COINS = JARDINES.reduce((n, j) => n + j.rows.join('').split('$').length - 1, 0);
/** Lo menos que se puede tardar: los descansos, y cada empujón. */
export const MIN_TIME = (JARDINES.length - 1) * PELOTERO.rest + JARDINES.reduce((n, j) => n + j.par, 0) * PELOTERO.empuje;
