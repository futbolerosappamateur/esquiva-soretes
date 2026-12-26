/**
 * El nivel de la moto (?prueba=moto): todo lo ajustable. Las distancias van en
 * unidades del juego, los tiempos en segundos y las velocidades en unidades por
 * segundo. `y` es la profundidad en la calle, como en la vereda: más grande,
 * más cerca de quien mira.
 */
export const MOTO = {
  /** La calle: hasta dónde llegan las ruedas, y el centro de cada carril. */
  road: { minY: 170, maxY: 278 },
  lanes: [176, 209, 242, 274] as const,
  /** Velocidad de crucero al empezar y al final del recorrido. */
  cruise: [215, 375] as [number, number],
  /** Acelerar (→) y frenar (←) la multiplican por esto. */
  gas: 1.22,
  brake: 0.62,
  /** Cuánto cambia la velocidad por segundo, y de costado. */
  accel: 260,
  steer: 165,
  steerAccel: 1100,
  jump: { v: 235, gravity: 760 },
  /** La rampa la hace volar más. */
  ramp: { v: 345 },
  /** Largo y medio ancho de la moto para los choques (algo menos que el dibujo: perdona los roces). */
  body: { half: 17, ry: 5 },
  /** Con las ruedas a esta altura ya pasa por arriba de lo bajo. */
  clear: 5,
  crash: { down: 1.35, safe: 1.9, restart: 0.55 },
  slip: { time: 0.75, slow: 0.72, control: 0.35 },
  bump: { slow: 0.55 },
  /** Lo que tarda en enfriarse el pedido, y cuánto devuelve un fueguito. */
  heat: { total: 80, flame: 3 },
  /** Con este tiempo de sobra (o más) y a lo sumo un golpe: tres estrellas. */
  stars: { spare: 12, falls: 1 },
  /** Cuánto antes de que algo entre en la pantalla sale su cartel. */
  warn: 1.1,
  /** Dónde se ve la moto en la pantalla (unidades desde la izquierda). */
  screenX: 116,
} as const;
