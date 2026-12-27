/** Los números del correo aéreo (medidas en unidades y segundos). */
export const CORREO = {
  /** Lo que se vuela hasta la pista del aeródromo. */
  length: 8600,
  start: 60,
  /** Velocidad para adelante: despacio, normal y a fondo; y lo que tarda en cambiar. */
  speed: { slow: 112, cruise: 142, fast: 186, accel: 130 },
  /** Altura sobre la calle, y lo rápido que sube y baja. */
  high: { min: 34, max: 196, rate: 112, accel: 420 },
  plane: { half: 17, tall: 8 },
  parcels: 20,
  /** Entre una encomienda y otra. */
  reload: 0.45,
  drop: {
    gravity: 260,
    /** Con el paracaídas abierto baja a esta velocidad, y el viento lo lleva. */
    fall: 72,
    open: 0.3,
    /** Si cae antes de esto, el paracaídas no llegó a frenarla y se pierde. */
    safe: 0.7,
    drift: 0.95,
    half: 5,
  },
  /** Los techos donde esperan: la altura, y el medio ancho de la marca (más alto, más chico). */
  targets: { count: 14, first: 640, every: 540, jitter: 60, half: [27, 25, 23, 21], high: [44, 66, 92, 118] },
  /** Un sector con su viento cada tantas unidades. El primero, sin viento. */
  wind: { every: 1080, max: 46 },
  /** Bandadas de palomas: cruzan volando para el otro lado. */
  flocks: { count: 9, speed: 36, reach: 15, sway: 16 },
  bump: { stun: 0.8, safe: 1.6 },
  /** Justo en el medio del techo. */
  bullseye: 7,
  coins: 24,
  /** Entregas para llegar a cada estrella. */
  stars: [7, 10, 12],
  points: { arrive: 1000, parcel: 150, bullseye: 60 },
  /** A las primeras entregas las ayuda una marca que muestra dónde caería. */
  guided: 3,
} as const;
