import CIRCUITOS_JSON from './circuitos.json' with { type: 'json' };

export interface Circuito {
  nombre: string;
  /** Lo que dura la pila, y lo que hay que bajar para que una vuelta valga una moneda (en segundos). */
  pila: number;
  rapida: number;
  /** Por dónde pasa la pista, que es cerrada (el arte sale de estos mismos puntos: scripts/pista). */
  puntos: [number, number][];
  /** Los soretes a cuerda que la cruzan: en qué parte de la vuelta (0 a 1) y cada cuánto van y vienen. */
  cuerdas: { en: number; cada: number }[];
}
export const CIRCUITOS = CIRCUITOS_JSON as Circuito[];

/** Los números de «La pista de autitos». En unidades de pantalla y segundos. */
export const PISTA = {
  vueltas: 4,
  /** Medio ancho de la pista. */
  ancho: 11,
  auto: {
    tope: 250,
    acelera: 210,
    /** Lo que frena al soltar: los autitos de pista clavan. */
    frena: 250,
    /** Cuánto agarra en las curvas, y qué tan rápido se va de cola (y vuelve) el que se pasa. */
    agarre: 480,
    cola: 3,
    vuelve: 2.6,
  },
  /** El sorete a cuerda: cuánto se aleja de la pista, qué tan de golpe cruza (más: espera más al costado) y a qué distancia se choca. */
  cuerda: { lejos: 31, apuro: 2, largo: 14, costado: 13 },
  /** Lo que tarda en volver el que se cae, y cuánto más atrás vuelve si chocó. */
  caida: 1.5,
  atras: 42,
  /** El descanso entre un circuito y otro. */
  fin: 2.2,
  vidas: 5,
  score: { win: 300, circuito: 100, rapida: 20, vida: 30 },
  /** Para las estrellas de más: cuántas caídas se perdonan y cuántas vueltas rápidas hacen falta. */
  stars: { caidas: 1, rapidas: 6 },
} as const;

/** Un punto de la pista: dónde está, para dónde va (radianes) y cuánto dobla (1/radio, con signo). */
export interface Punto {
  x: number;
  y: number;
  a: number;
  k: number;
}
export interface Trazado {
  largo: number;
  /** Un punto cada `paso` unidades. */
  puntos: Punto[];
  paso: number;
}

/** La curva cerrada que pasa por todos los puntos, medida parejo. */
export function trazar(puntos: readonly (readonly [number, number])[]): Trazado {
  const n = puntos.length;
  const fino: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [-1, 0, 1, 2].map((d) => puntos[(i + d + n) % n]);
    for (let j = 0; j < 40; j++) {
      const t = j / 40;
      const q = (c: 0 | 1) => 0.5 * (2 * p1[c] + (p2[c] - p0[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t * t + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * t * t * t);
      fino.push([q(0), q(1)]);
    }
  }
  const sumas = [0];
  for (let i = 0; i < fino.length; i++) {
    const [a, b] = [fino[i], fino[(i + 1) % fino.length]];
    sumas.push(sumas[i] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const largo = sumas[fino.length];
  const m = Math.round(largo / 2);
  const paso = largo / m;
  const xy: [number, number][] = [];
  for (let i = 0, j = 0; i < m; i++) {
    while (sumas[j + 1] < i * paso) j++;
    const t = (i * paso - sumas[j]) / (sumas[j + 1] - sumas[j]);
    const [a, b] = [fino[j], fino[(j + 1) % fino.length]];
    xy.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  const at = (i: number) => xy[(i + m) % m];
  const giro = (i: number, w: number) => Math.atan2(at(i + w)[1] - at(i - w)[1], at(i + w)[0] - at(i - w)[0]);
  // Cuánto dobla se mira en un tramo, no en un punto: así no hay tirones.
  const W = 7;
  return {
    largo,
    paso,
    puntos: xy.map(([x, y], i) => {
      let d = giro(i + W, 2) - giro(i - W, 2);
      d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2;
      return { x, y, a: giro(i, 2), k: d / (2 * W * paso) };
    }),
  };
}
export const TRAZADOS: readonly Trazado[] = CIRCUITOS.map((c) => trazar(c.puntos));

/** El punto de la pista a `s` unidades de la largada. */
export function puntoAt(t: Trazado, s: number): Punto {
  const m = t.puntos.length;
  const q = (((s / t.paso) % m) + m) % m;
  const i = Math.floor(q);
  const f = q - i;
  const [a, b] = [t.puntos[i % m], t.puntos[(i + 1) % m]];
  const d = Math.atan2(Math.sin(b.a - a.a), Math.cos(b.a - a.a));
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, a: a.a + d * f, k: a.k + (b.k - a.k) * f };
}

export const VUELTAS = CIRCUITOS.length * PISTA.vueltas;
export const MAX_COINS = VUELTAS;
export const MAX_POINTS = PISTA.score.win + CIRCUITOS.length * PISTA.score.circuito + VUELTAS * PISTA.score.rapida + PISTA.vidas * PISTA.score.vida;
/** Lo menos que se puede tardar: todo a fondo, como si no hubiera curvas. */
export const MIN_TIME = TRAZADOS.reduce((n, t) => n + (t.largo * PISTA.vueltas) / PISTA.auto.tope, 0) + (CIRCUITOS.length - 1) * PISTA.fin;
