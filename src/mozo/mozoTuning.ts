/**
 * El mozo que cruza Corrientes (?prueba=mozo): todo lo ajustable. Las distancias
 * van en unidades del juego, los tiempos en segundos y las velocidades en
 * unidades por segundo. `y` es la profundidad: más grande, más cerca de quien
 * mira. La inclinación de la torre va en radianes (positiva: hacia la derecha).
 */
export const MOZO = {
  /** Lo que falta para que se levante el telón. */
  time: 100,
  /** Cuántas cosas lleva la bandeja en cada pedido. */
  orders: [3, 4, 5, 6, 7],
  /** La senda (de costado) y de la puerta del teatro a la barra. */
  walk: { minX: 134, maxX: 366, minY: 139, maxY: 311 },
  street: { top: 164, bottom: 292 },
  walker: { vx: 74, vy: 50, empty: 1.35 },
  bar: { x: 250, y: 301, reach: 36 },
  /** En qué puerta espera cada uno. */
  doors: { y: 148, reach: 19, x: [250, 176, 324, 206, 296] },
  /** El semáforo, desde el que cruza: se puede, apurate, pasan los autos, están frenando. */
  light: { cruzar: 8.5, apurate: 2.6, autos: 6.5, frenan: 2.2 },
  /** Con qué arranca: el primer rojo llega enseguida. */
  first: 3.5,
  /** Corrientes es de una sola mano. `base`: dónde apoyan las ruedas; frenan con la trompa en `stop`. */
  cars: { base: [190, 222, 254, 287], stop: 122, speed: [120, 165] as [number, number], perOrder: 5, gap: [1.5, 3.4] as [number, number], accel: 130, decel: 260, room: 12, behind: 13, front: 4 },
  /** Los que cruzan: cuántos por semáforo (y uno más por pedido). */
  people: { count: 5, speed: [34, 44] as [number, number], near: 301, far: 155, dx: 10, dy: 6 },
  poops: 4,
  /** Monedas en la senda, por pedido. */
  coins: 4,
  tray: {
    /** Cuánto se acelera la caída: base, y por cada cosa que lleva. */
    grow: 0.7,
    growEach: 0.09,
    /** El vaivén de caminar, base y por cada cosa; quieto, esta parte. */
    sway: 0.2,
    swayEach: 0.03,
    still: 0.45,
    /** Caminar para donde se inclina la endereza; para el otro lado, la tumba un poco. */
    save: 1.3,
    drag: 0.15,
    /** Desde acá se empieza a caer lo de arriba de todo, una cosa por vez. */
    limit: 0.42,
    max: 0.6,
    firstDrop: 0.4,
    nextDrop: 0.55,
  },
  /** Cuánto la sacude un choque y un resbalón. */
  bump: 0.26,
  slip: 0.3,
  /** ESPACIO: quieto y con las dos manos. */
  steady: { time: 0.7, wait: 3.4, rate: 6 },
  /** Los pocillos servidos (de 25) para la segunda y la tercera estrella. */
  stars: { two: 17, three: 23 },
  points: { arrive: 800, item: 60, second: 15 },
} as const;

export const ALL_ITEMS = MOZO.orders.reduce((a, b) => a + b, 0);
