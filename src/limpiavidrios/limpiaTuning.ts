/**
 * El nivel del limpiavidrios (?prueba=limpiavidrios): todo lo ajustable. Las
 * distancias van en unidades del juego, los tiempos en segundos. `y` crece hacia
 * abajo: es cuánto se bajó desde la azotea. `z` es cuánto se separó de la pared.
 */
export const LIMPIA = {
  /** El edificio (las mismas medidas que scripts/limpiavidrios). */
  floor: 104,
  floors: 44,
  left: 32,
  width: 416,
  /** El centro de cada columna de ventanas. */
  columns: [80, 160, 240, 320, 400] as const,
  /** La ventana: medio ancho, medio alto y dónde está su centro en el piso. */
  window: { hw: 23, hh: 32, y: 50 },
  /** Hasta dónde se hamaca. */
  minX: 56,
  maxX: 424,
  /** Baja solo: velocidad al empezar y al llegar. */
  cruise: [58, 108] as [number, number],
  /** Con ↑ frena la soga y con ↓ la suelta. */
  brake: 0.5,
  drop: 1.45,
  accel: 260,
  /** De costado es un péndulo: tarda en arrancar y en frenar. */
  swing: 185,
  swingAccel: 620,
  /** La patada a la pared: se separa y, mientras, cae más rápido. */
  kick: { v: 165, gravity: 470, drop: 55 },
  /** Separado al menos esto, pasa por delante de lo que sobresale poco. */
  clear: 7,
  body: { rx: 11, ry: 9 },
  /** El secador: alcance y cuánto tarda en dejar limpia una ventana. */
  wipe: { rx: 30, ry: 34, time: 0.26 },
  /** Cuántas hebras tiene la soga, y lo que dura el mareo y la inmunidad del golpe. */
  rope: 4,
  hit: { time: 0.7, safe: 1.7 },
  /** Tres estrellas: llegar, dejar limpio casi todo y golpearse poco. */
  stars: { clean: 0.75, hits: 1 },
  /** Cuánto antes avisa el cartel lo que viene de afuera de la pantalla. */
  warn: 1.1,
  /** Dónde se lo ve en la pantalla (unidades desde arriba). */
  screenY: 92,
} as const;
