/**
 * El barrilete (?prueba=barrilete): todo lo ajustable. Las distancias van en
 * unidades del juego, los tiempos en segundos y las velocidades en unidades por
 * segundo. `h` es la altura desde el pasto: para arriba.
 */
export const BARRILETE = {
  /** Cuántos tramos hay hasta el Planetario, y cuánto se corre después del último. */
  legs: 36,
  tail: 300,
  /** A qué velocidad se corre: al largar y al llegar. */
  speed: [108, 150],
  /** El piolín tirante lo sube; flojo, baja. */
  kite: { r: 8, start: 95, up: 370, down: 300, maxUp: 128, maxDown: 118, min: 9, max: 186 },
  /** Los moños de la cola: cada golpe arranca uno, y sin ninguno se corta el piolín. */
  bows: { start: 3, max: 5, safe: 1.7, points: 100 },
  /** El hueco entre los árboles y las nubes: al principio y al final. */
  gap: [112, 88],
  /** Cuánto puede cambiar la altura del hueco de un tramo al otro. */
  climb: 54,
  leg: { arbol: 178, nube: 178, ambos: 190, palomas: 205, rafaga: 235, avion: 320 },
  arbol: { half: 27, round: 15, min: 46, max: 122 },
  nube: { half: 36, round: 12, min: 70, max: 150 },
  paloma: { r: 8, speed: 42, bob: 13, pace: 2.6 },
  /** El avión avisa en el borde de la pantalla y cruza a la altura que tenía el barrilete. */
  avion: { warn: 1.15, speed: 270, half: 30, tall: 9, from: 345 },
  rafaga: { half: 62, push: 250 },
  reach: 17,
  /** Tres estrellas: llegar con estos moños, y juntando esta parte de las monedas. */
  stars: { bows: 3, coins: 0.6 },
} as const;
