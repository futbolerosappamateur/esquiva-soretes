/**
 * El nivel del paseaperros (?prueba=paseaperros): todo lo ajustable. Las
 * distancias van en unidades del juego, los tiempos en segundos y las
 * velocidades en unidades por segundo. `y` es la profundidad: más grande, más
 * cerca de quien mira.
 */
export const PASEO = {
  /** Hasta dónde se puede pisar. */
  plaza: { minX: 24, maxX: 636, minY: 168, maxY: 300 },
  /** Cuántos perros se soltaron, y cuántos andan por la plaza a la vez: al atar uno, aparece otro. */
  dogs: 18,
  loose: 3,
  time: 80,
  /** Los perros tiran: nunca se para, y con cada uno va más rápido. */
  speed: 84,
  perDog: 3,
  /** Para el fondo y para adelante se avanza menos: es la perspectiva. */
  depth: 0.74,
  /** Cuánto gira por segundo (radianes). */
  turn: 6.4,
  jump: { v: 150, gravity: 520 },
  /** A esta altura ya pasa por arriba de un sorete o de una correa. */
  clear: 5,
  /** El primero de la fila, y la distancia entre uno y otro (sobre el camino andado). */
  chain: { first: 24, gap: 16 },
  /** Lo que ocupa el paseador, y un perro para enredarse. */
  body: { rx: 6, ry: 3.5 },
  dog: { rx: 7, ry: 4 },
  /** Desde qué perro de la fila se puede enredar (los primeros van pegados a él). */
  tangleFrom: 2,
  /** A esta distancia engancha a un perro suelto. */
  reach: 17,
  /** Cuántos se escapan al enredarse, y al llevarse algo por delante. */
  fall: { down: 1, safe: 1.6, lose: 3, loseBump: 1 },
  slip: { time: 0.7, control: 0.2, boost: 1.2 },
  /** Los sueltos: pasean, y algunos disparan cuando se les acerca. */
  stray: { walk: 26, roam: 44, dash: 112, dashTime: 0.6, tired: 1.7, scare: 52, enter: 95, apart: 190 },
  /** Cada cuánto alguno de la fila hace lo suyo, y cuántos quedan a la vez. */
  poop: { every: [3.5, 6] as [number, number], max: 14 },
  /** El gato que pasa: a la jauría se le van los ojos (y las patas). */
  cat: { first: 11, every: [12, 17] as [number, number], speed: 132, near: 175, pull: 2.3, boost: 1.32, minDogs: 2 },
  coins: 18,
  /** Donde esperan los dueños. */
  exit: { x: 606, y: 206, reach: 24 },
  /** Tres estrellas: entregarlos con este resto y con estas caídas como mucho. */
  stars: { spare: 22, falls: 1 },
} as const;
