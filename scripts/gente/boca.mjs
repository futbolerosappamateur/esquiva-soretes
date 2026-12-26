// La gente que sólo anda por La Boca. Todos inventados: ni camisetas ni escudos de nadie.
import { hash, mixColor, smooth } from '../plastilina/plastilina.mjs';
import { cordon, mochila, palma } from './cosas.mjs';
import { add, at, ball, boneFrame, caminar, darker, drum, FLOOR, joint, lathe, noise3, PARADO, piece, rgb, ring, roll, ROPA } from './muneco.mjs';
import { CAMINA, conParado, flores, rayas, vuelta } from './vecinos.mjs';

const TAU = Math.PI * 2;
const AZUL = '#23559e';
const ORO = '#f2b92e';

// ---------------------------------------------------------------------------
// Lo que llevan
// ---------------------------------------------------------------------------

/** Pelota abajo del brazo: blanca con gajos azules. */
export function pelota(S) {
  const F = joint(S.chest, [1.6, 3.6, 8.2], { yaw: 0.4 });
  // Un gajo en cada vértice de un icosaedro.
  const g = (1 + Math.sqrt(5)) / 2;
  const n = Math.hypot(1, g);
  const spots = [[0, 1, g], [0, -1, g], [0, 1, -g], [0, -1, -g], [1, g, 0], [-1, g, 0], [1, -g, 0], [-1, -g, 0], [g, 0, 1], [-g, 0, 1], [g, 0, -1], [-g, 0, -1]].map((p) => p.map((v) => v / n));
  const near = (x, y, z) => Math.max(...spots.map((p) => p[0] * x + p[1] * y + p[2] * z)) / Math.hypot(x, y, z);
  return ball(F, [0, 0, 0], 4.3, { color: (x, y, z) => mixColor(rgb('#f7f3ea'), rgb(AZUL), smooth(0.9, 0.915, near(x, y, z))), bump: (x, y, z) => -0.14 * smooth(0.02, 0, Math.abs(near(x, y, z) - 0.907)), skin: 0.4, shine: 0.35 });
}

/** Bufanda a rayas: la vuelta al cuello y las dos puntas. */
function bufanda(S, a, b, { step = 1.5, long = 6 } = {}) {
  const [p, q] = [rgb(a), rgb(b)];
  const paint = (x, y) => mixColor(p, q, smooth(-0.2, 0.2, Math.sin((y / step) * Math.PI)));
  const tip = (z, l) => {
    const from = S.over(12.6, z, 0.9).o;
    const to = S.over(12.6 - l, z * 1.7, 0.9).o;
    return roll(boneFrame(from, to, [1, 0, 0], S.k), [0, 0, 0], [0, l * 0.95, 0], 1.15, 1.35, { color: paint, skin: 0.8, bump: (x) => 0.14 * Math.sin(x * 6) });
  };
  return [
    ring(joint(S.chest, [0.4, 14, 0], { lean: 0.2 }), [0, 0, 0], [2.9, 3.1], 1.35, { color: (x, y, z) => mixColor(p, q, smooth(-0.2, 0.2, Math.sin(Math.atan2(z, x) * 7))), skin: 0.8 }),
    tip(1.5, long),
    tip(-1.1, long * 0.72),
  ];
}

/** Paleta con sus pinturas, sobre la mano, y el pincel en la otra. */
function paleta(S) {
  const h = palma(S.arms[0]);
  const F = joint({ ...FLOOR, s: S.k, o: add(h, [1.6, 1.3, 0.8]) }, [0, 0, 0], { lean: 0.5, roll: 0.62 });
  const dots = [['#d8432f', -3, 1.6], ['#f2c53a', -1, 3], ['#2f8a63', 1.7, 3.1], ['#3a80bb', 3.9, 1.7], ['#f7f1e2', 4.2, -0.8]];
  const brush = palma(S.arms[1]);
  const B = { ...FLOOR, s: S.k, o: brush };
  return [
    piece(F, (x, y, z) => {
      const e = Math.hypot(x / 1.35, z) - 4.3;
      const v = Math.abs(y) - 0.32;
      return (Math.hypot(Math.max(e, 0), Math.max(v, 0)) + Math.min(Math.max(e, v), 0) - 0.1) * 0.85;
    }, 7, { color: (x, y, z) => mixColor(rgb('#d19a58'), rgb('#a86f38'), smooth(0.2, 0.9, Math.sin(z * 2.2 + Math.sin(x)))), cut: (x, y, z) => Math.hypot(x + 2.6, z + 1.6) - 0.95, skin: 0.4, shine: 0.3 }),
    ...dots.map(([c, x, z]) => ball(F, [x, 0.5, z], [1.05, 0.55, 0.95], { color: c, shine: 0.6, skin: 0.4 })),
    roll(B, [-0.6, -1.8, 0], [1.6, 5, 0], 0.32, 0.42, { color: '#c0843f', skin: 0.3 }),
    roll(B, [1.6, 5, 0], [1.9, 6, 0], 0.5, 0.55, { color: '#c3c8d0', shine: 0.8, skin: 0.1 }),
    roll(B, [1.9, 6, 0], [2.4, 7.6, 0], 0.62, 0.2, { color: '#d8432f', shine: 0.4 }),
  ];
}

/** Abanico abierto en la mano. */
export function abanico(S, { a = '#2b2830', b = '#f2c53a' } = {}) {
  const h = palma(S.arms[0]);
  const F = joint({ ...FLOOR, s: S.k, o: add(h, [0.3, 0.4, 0.4]) }, [0, 0, 0], { yaw: -0.5, lean: -0.3 });
  const R = 7;
  const fan = (x, y) => Math.max(Math.hypot(x, y) - R, 1.6 - Math.hypot(x, y), Math.abs(Math.atan2(x, y)) * Math.hypot(x, y) - 1.15 * Math.hypot(x, y));
  return [
    piece(F, (x, y, z) => {
      const e = fan(x, y);
      const v = Math.abs(z - 0.18 * Math.sin(Math.atan2(x, y) * 16)) - 0.24;
      return (Math.hypot(Math.max(e, 0), Math.max(v, 0)) + Math.min(Math.max(e, v), 0)) * 0.7;
    }, R + 1, { color: (x, y) => mixColor(rgb(a), rgb(b), smooth(R - 1.7, R - 1.4, Math.hypot(x, y))), skin: 0.3, shine: 0.2 }),
    ball(F, [0, 0.4, 0], [0.7, 0.7, 0.5], { color: b, shine: 0.6 }),
  ];
}

/** Balde de lata con el pescado del día. */
export function balde(S, sway = 0) {
  const h = palma(S.arms[0]);
  const F = joint({ ...FLOOR, s: S.k, o: add(h, [0.1, -8.6, 0.3]) }, [0, 0, 0], { lean: 0.05 * sway });
  const fish = (x, z, lean, c) => {
    const G = joint(F, [x, 4.4, z], { lean });
    return [
      ball(G, [0, 1.7, 0], [1.05, 2.9, 0.8], { color: (px) => mixColor(rgb(c), rgb('#eef2f0'), smooth(-0.2, 0.8, px)), shine: 0.7, skin: 0.4, g: `pez${x}`, k: 0.6 }),
      ball(G, [0, 4.9, 0], [1.6, 0.8, 0.4], { color: darker(c, 0.15), g: `pez${x}`, k: 0.6, bump: (px) => 0.15 * Math.sin(px * 6) }),
    ];
  };
  const metal = { color: '#aeb9c2', shine: 0.6, skin: 0.4 };
  return [
    lathe(F, [[-3.4, 2.7, 2.7], [3.2, 3.7, 3.7]], 0.4, { ...metal, bump: (x, y) => 0.2 * smooth(0.5, 0.2, Math.abs(y - 1.4)) }),
    ring(F, [0, 3.2, 0], 3.6, 0.45, metal),
    drum(F, [0, 3.1, 0], 3.2, 0.3, 0.1, { color: '#5b8fa3', shine: 0.8, skin: 0 }),
    fish(-1.3, 0.8, 0.22, '#5f8fa8'),
    fish(1.1, 0.6, -0.26, '#c97a5a'),
    cordon([at(F, 0, 3.2, 3.6), add(h, [0, -0.6, 1.4]), add(h, [0, -0.5, -0.8]), at(F, 0, 3.2, -3.6)], 0.34, { ...metal, g: 'asa' }, 5),
  ];
}

/** El mapa del barrio, abierto en la mano: tres pliegues, el río y las calles. */
function mapa(S) {
  const h = palma(S.arms[0]);
  const F = joint({ ...FLOOR, s: S.k, o: add(h, [1.6, 2.6, 0.5]) }, [0, 0, 0], { yaw: -0.35, lean: -0.24 });
  const paint = (x, y) => {
    if (y < -2.2 + 0.7 * Math.sin(x * 0.8)) return rgb('#5fa8c9');
    if (Math.min(Math.abs(((x + 20) % 2.6) - 1.3), Math.abs(((y + 20) % 2.2) - 1.1)) < 0.24) return rgb('#ffffff');
    return hash(Math.floor((x + 20) / 2.6 + 0.5), Math.floor((y + 20) / 2.2 + 0.5), 3) > 0.7 ? rgb('#e88a5a') : rgb('#f3dfa6');
  };
  return [
    piece(F, (x, y, z) => {
      const e = Math.max(Math.abs(x) - 5.4, Math.abs(y) - 3.9);
      const v = Math.abs(z - 0.55 * Math.abs(((x + 20) % 3.6) - 1.8) + 0.5) - 0.2;
      return (Math.hypot(Math.max(e, 0), Math.max(v, 0)) + Math.min(Math.max(e, v), 0)) * 0.7;
    }, 7.5, { color: paint, skin: 0.2 }),
    // El lugar al que quiere ir.
    ball(F, [1.6, 1.4, 0.4], [0.75, 0.75, 0.4], { color: '#d8432f', shine: 0.4 }),
  ];
}

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

/** El hincha: camiseta azul con la franja amarilla, bufanda, gorra y la pelota abajo del brazo. */
const HINCHA = {
  k: 1,
  skin: '#d79a70',
  hair: { style: 'corto', color: '#2b1f1b' },
  stubble: 0.45,
  brows: { y: 3.6 },
  cheeks: 0.55,
  hat: { style: 'gorra', color: AZUL, visor: ORO },
  body: { belly: 1.3, wide: 1.02 },
  top: { kind: 'remera', color: AZUL, sleeve: 'corta', long: 1.6, cuff: ORO, trim: '#1b4583', paint: (x, y) => (y > 4.6 && y < 8.4 ? rgb(ORO) : rgb(AZUL)), sleevePaint: () => rgb(AZUL) },
  bottom: { kind: 'corto', color: AZUL, long: 0.85 },
  socks: { color: ORO, tall: 5.4 },
  shoes: { kind: 'zapatilla', color: '#f3efe6', sole: '#ffffff', accent: AZUL },
  details: (S) => bufanda(S, ORO, AZUL),
};

/** El pintor: boina, guardapolvo salpicado y la paleta. */
const PINTOR = {
  k: 0.98,
  skin: '#eab08c',
  hair: { style: 'melena', color: '#b9b2ad', low: -2 },
  brows: { color: '#a49d98', y: 3.8 },
  mustache: { color: '#c4bdb8', w: 3.2, r: 0.8, droop: 0.2 },
  lids: 0.15,
  cheeks: 0.5,
  nose: { r: 1.6 },
  hat: { style: 'pintor', color: '#a8323a' },
  body: { belly: 0.9, wide: 0.98 },
  top: {
    kind: 'vestido',
    color: '#e9e2d0',
    sleeve: 'larga',
    long: 6.4,
    trim: '#d3cab4',
    cuff: '#d3cab4',
    paint: (() => {
      const base = rgb('#e9e2d0');
      const spots = ['#d8432f', '#3a80bb', '#f2c53a', '#2f8a63', '#e8567a'].map(rgb);
      // Manchones sueltos, de cualquier tamaño.
      return (x, y, z) => {
        const u = Math.atan2(z, x) * 5.2;
        const [i, j] = [Math.floor(u / 3.4), Math.floor(y / 3.4)];
        const r = 0.55 + 0.85 * hash(i, j, 12);
        const d = Math.hypot(u - (i + 0.3 + 0.4 * hash(i, j, 13)) * 3.4, y - (j + 0.3 + 0.4 * hash(i, j, 14)) * 3.4) + 0.3 * noise3(x * 1.3, y * 1.3, z * 1.3, 15);
        return hash(i, j, 16) > 0.42 ? mixColor(base, spots[Math.floor(hash(i, j, 17) * 5)], smooth(r, r - 0.2, d)) : base;
      };
    })(),
    sleevePaint: () => rgb('#e9e2d0'),
  },
  bottom: { kind: 'largo', color: '#4f6d8f' },
  shoes: { kind: 'zapato', color: '#6b4a34', sole: '#33241f' },
  details: (S) => [ROPA.botones(S, '#c2b89e', 4, -1, 11), ROPA.cuello(S, '#f4eedd'), ball(S.over(12.7, 0, 0.6), [0, 0, 0], [0.6, 1, 1.5], { color: '#3a80bb' })],
};

/** La bailarina de tango: vestido colorado con volados, rodete con una flor y abanico. */
const TANGUERA = {
  k: 0.98,
  skin: '#e3a882',
  hair: { style: 'rodete', color: '#241a1c', tie: '#d8432f' },
  brows: { r: 0.45, y: 3.9 },
  lashes: true,
  lips: '#c4202f',
  earring: '#f2c53a',
  nose: { r: 1.1 },
  body: { bust: 1.2, wide: 0.92, girth: 0.9, shoulders: 0.92 },
  top: { kind: 'vestido', color: '#cf2f38', sleeve: 'corta', long: 10.2, trim: '#2b2028', cuff: '#2b2028', paint: (x, y) => (y < -7.4 && y > -8.6 ? rgb('#2b2028') : y < -4.6 && y > -5.6 ? rgb('#2b2028') : rgb('#cf2f38')) },
  bottom: null,
  shoes: { kind: 'zapato', color: '#2b2028', sole: '#17131a' },
  details: (S) => [
    ROPA.cinto(S, 3.6, '#2b2028', '#f2c53a'),
    // La flor, al costado del rodete.
    ...[0, 1, 2, 3, 4].map((i) => ball(S.head, [0.6 + 1.25 * Math.cos((i / 5) * TAU), 6.2 + 1.25 * Math.sin((i / 5) * TAU), 5.4], [0.95, 0.95, 0.7], { color: '#e8433a', skin: 0.4 })),
    ball(S.head, [0.6, 6.2, 6], 0.7, { color: '#f2c53a' }),
  ],
};

/** El bailarín: traje a rayitas, sombrero negro y pañuelo blanco. */
const TANGUERO = {
  k: 1.03,
  skin: '#d99e78',
  hair: { style: 'corto', color: '#1f1a1e', strands: 0.08 },
  mustache: { color: '#1f1a1e', w: 2.5, r: 0.5, droop: 0.1 },
  brows: { color: '#1f1a1e', y: 3.7 },
  hat: { style: 'ala', color: '#2f2b36', band: '#d8d2c4', brim: 3.6, tall: 5.4, weave: false },
  body: { wide: 0.97, girth: 0.95 },
  top: {
    kind: 'campera',
    color: '#474458',
    sleeve: 'larga',
    long: 2.6,
    cuff: '#f3efe5',
    trim: '#383547',
    paint: (x, y, z) => mixColor(rgb('#474458'), rgb('#8d889c'), 0.7 * smooth(0.16, 0.06, Math.abs((((Math.atan2(z, x) * 5.2) % 1.7) + 1.7) % 1.7 - 0.85))),
    sleevePaint: () => rgb('#474458'),
  },
  bottom: { kind: 'largo', color: '#474458' },
  shoes: { kind: 'zapato', color: '#f3efe5', sole: '#1c191d', toe: '#24202a' },
  details: (S) => [
    ROPA.botones(S, '#d9b04a', 3, 1, 6.4),
    ring(joint(S.chest, [0.35, 13.9, 0], { lean: 0.22 }), [0, 0, 0], [2.8, 3], 1.15, { color: '#f7f3ea', skin: 0.7 }),
    ...[0.9, -0.7].map((z) => roll({ ...FLOOR }, S.over(12.6, z, 0.6).o, S.over(8.6, z * 0.6, 0.6).o, 1.15 * S.k, 0.8 * S.k, { color: '#f7f3ea', skin: 0.6 })),
    // Un clavel en la solapa.
    ball(S.over(10, 3, 0.4), [0, 0, 0], [0.7, 1.05, 1.05], { color: '#d8322f', bump: (x, y, z) => 0.2 * Math.sin(y * 7) * Math.sin(z * 7) }),
  ],
};

/** El pescador del Riachuelo: gorro de lana, barba blanca, remera a rayas y botas amarillas. */
const PESCADOR = {
  k: 0.99,
  skin: '#cf8d66',
  hair: { style: 'corto', color: '#ded9d3', low: -1.6 },
  beard: { color: '#e4dfd9', long: 0.6 },
  brows: { color: '#d3cdc6', r: 0.75, y: 3.4 },
  lids: 0.18,
  cheeks: 0.65,
  nose: { r: 1.65 },
  hat: { style: 'lana', color: '#c9402f' },
  body: { belly: 1.5, wide: 1.03 },
  top: { kind: 'remera', color: '#f1ece0', sleeve: 'larga', long: 1, cuff: '#2d4a78', trim: '#2d4a78', paint: rayas('#f1ece0', '#2d4a78', 2.3), sleevePaint: rayas('#f1ece0', '#2d4a78', 2.3) },
  bottom: { kind: 'largo', color: '#3f5d6b' },
  shoes: { kind: 'zapato', color: '#eab32f', sole: '#8a6a1c' },
  details: (S) => [
    ...[1, -1].map((s) => ROPA.tira(S, 0.4, 12.4, s * 2.6, 0.62, { color: '#3f5d6b', g: `tirador${s}` })),
    ...[1, -1].map((s) => ball(S.over(9.4, s * 2.6, 0.7), [0, 0, 0], [0.35, 0.6, 0.6], { color: '#e0b95a', shine: 0.7 })),
  ],
};

/** La turista del mapa: sombrero rosa, anteojos de sol y mochila. */
const TURISTA_MAPA = {
  k: 0.97,
  skin: '#f2b596',
  cheeks: 0.8,
  hair: { style: 'melena', color: '#e0a850', low: -2.6 },
  brows: { color: '#b98a3a', r: 0.4, y: 4.1 },
  lips: '#d9506a',
  nose: { r: 1.15 },
  glasses: { color: '#7a3a86', r: 2.6, glass: '#4a3a5c' },
  hat: { style: 'ala', color: '#f3a9b8', band: '#7a3a86', brim: 4.4, tall: 5 },
  body: { bust: 0.9, wide: 0.93, girth: 0.92, shoulders: 0.93 },
  top: { kind: 'remera', color: '#4fb7ad', sleeve: 'corta', long: 1.4, paint: flores('#4fb7ad', ['#fff4ee', '#ffe08a'], { size: 1.1, step: 4, center: '#e8567a' }) },
  bottom: { kind: 'corto', color: '#f0e3c4', long: 0.8 },
  socks: { color: '#ffffff', tall: 3 },
  shoes: { kind: 'zapatilla', color: '#e8567a', sole: '#ffffff', accent: '#ffffff' },
  details: (S) => ROPA.cuello(S, '#3f9d94'),
  wears: (S) => mochila(S, { color: '#e07a2c' }),
};

// ---------------------------------------------------------------------------
// Cómo caminan
// ---------------------------------------------------------------------------

const bob = (t, k = 0.25) => k * Math.sin(t * TAU * 2);
export const conPelota = (p) => ({ ...p, arms: [{ hand: [3.4, 0.6, 9.8], pole: [-1, 0, 0.7] }, p.arms[1]], grips: [false, false], face: { mouth: 'abierta', browUp: 0.3 } });
const pintando = (p, dy = 0) => ({ ...p, arms: [{ hand: [7.6, 6.6 + dy, 4.8], pole: [-0.7, -0.8, 0.7] }, { hand: [7.4, 9.4 - dy, -5.4], pole: [-0.3, -1, -0.8] }], grips: [false, true], face: { mouth: 'sonrisa', gaze: [0.2, 0.25] } });
export const conAbanico = (p, dy = 0) => ({ ...p, arms: [{ hand: [6.8, 9.2 + dy, 5.6], pole: [-0.5, -1, 0.7] }, p.arms[1]], grips: [true, false], face: { mouth: 'sonrisa' }, head: { ...p.head, lean: -0.07 } });
export const conBalde = (p) => ({ ...p, arms: [{ swing: 0.06, bend: 0.12, out: 0.24 }, p.arms[1]], grips: [true, false], face: { mouth: 'sonrisa' } });
/** El mapa a la altura de la panza y la vista en las casas: ve por dónde va. */
const conMapa = (p, dy = 0) => ({ ...p, arms: [{ hand: [8, 6 + dy, 4.2], pole: [-0.6, -1, 0.6] }, p.arms[1]], grips: [true, false], face: { mouth: 'abierta', browUp: 0.5 }, head: { ...p.head, lean: -0.1 } });

export const anda = (look, distance, size, cx, pose, cosas, walk = {}, extra = {}) => ({
  look,
  size,
  cx,
  frames: vuelta(CAMINA, (t) => pose(caminar(t, { distance, arms: 0.4, ...walk }), bob(t), t)),
  parado: pose(PARADO, 0, 0),
  ...(cosas ? { cosas } : {}),
  meta: { cycles: { walk: { distance } } },
  ...extra,
});

export const BOCA = {
  hincha: anda(HINCHA, 24, [44, 58], 20, conPelota, (S) => pelota(S)),
  pintor: anda(PINTOR, 20, [46, 58], 20, pintando, (S) => paleta(S)),
  tanguera: anda(TANGUERA, 22, [46, 58], 20, conAbanico, (S) => abanico(S)),
  tanguero: anda(TANGUERO, 24, [42, 62], 20, (p) => ({ ...p, face: { mouth: 'sonrisa', brows: 0.2 }, chest: { ...p.chest, lean: -0.03 } }), null),
  pescador: anda(PESCADOR, 20, [44, 58], 20, conBalde, (S, f) => balde(S, Math.sin((f.t ?? 0) * TAU)), { arms: 0.35 }),
  'turista-mapa': anda(TURISTA_MAPA, 21, [48, 58], 21, conMapa, (S) => mapa(S)),
};
Object.values(BOCA).forEach(conParado);

