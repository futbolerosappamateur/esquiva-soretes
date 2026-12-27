/** Los números de la grúa del puerto (medidas en unidades del juego y segundos). */
export const GRUA = {
  /** Los contenedores que hay que cargar, y el tiempo hasta que zarpa la barcaza. */
  goal: 10,
  time: 105,
  /** El carro que corre por la viga, y el cable. */
  trolley: { y: 50, from: 44, to: 440, speed: 132, accel: 330, brake: 420 },
  cable: { length: 64, gravity: 460, damping: 0.42, max: 1.05 },
  box: { w: 42, h: 20 },
  /** De dónde se enganchan: arriba del camión. */
  truck: { x: 52, near: 9, grab: 0.55 },
  /** Más a la izquierda que esto es el muelle: el gancho no suelta. */
  dock: 142,
  fall: 520,
  /** La barcaza: el centro, el piso, las columnas y hasta dónde se aleja con las olas. */
  barge: { x: 300, deck: 216, pitch: 46, columns: 4, rows: 3, sway: [2, 8], swell: 0.85 },
  water: 236,
  /** Lo que se puede errar para que quede puesto, y para que quede perfecto. */
  land: { ok: 16, perfect: 5 },
  /** Cuánto peso de un lado se banca (el peso por lo lejos que está del centro). */
  balance: 3,
  /** Los pesados pesan el doble, y aparecen después de los primeros. */
  heavy: { from: 2, chance: 0.35, max: 4 },
  wind: { first: [16, 21], every: [11, 15], warn: 1, time: 1.5, push: 95 },
  pigeon: { first: [9, 12], every: [10, 14], speed: 78, y: 116, reach: [25, 15], kick: 1.5 },
  points: { win: 1000, perfect: 100, second: 25 },
  /** Puntos para dos y tres estrellas. */
  stars: [1600, 2150],
} as const;
/** Una moneda por contenedor y otra si quedó perfecto. */
export const MAX_COINS = GRUA.goal * 2;
/** Lo mínimo que puede tardar cada viaje: enganchar, ir hasta la primera columna, y volver. */
export const MIN_TIME = GRUA.goal * GRUA.truck.grab + ((2 * GRUA.goal - 1) * (GRUA.dock - GRUA.truck.x - GRUA.truck.near)) / GRUA.trolley.speed;
