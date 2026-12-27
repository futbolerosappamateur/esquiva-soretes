// El mozo que cruza Corrientes, de plastilina. La bandeja y lo que lleva van sueltos: el juego
// los apila sobre la mano y los inclina.
import { palma } from '../gente/cosas.mjs';
import { add, ball, caminar, drum, FLOOR, joint, lathe, muneco, PARADO, rgb, ring, roll, ROPA } from '../gente/muneco.mjs';
import { con } from '../gente/poses.mjs';

const BORDO = '#a8283c';
const METAL = { color: '#c3c9d4', shine: 0.8, skin: 0.1 };

/** El pibe, de mozo: chaleco, moñito y delantal blanco. */
const YO = {
  k: 0.76,
  big: 1.1,
  skin: '#f0bd96',
  hair: { style: 'corto', color: '#e0833a' },
  brows: { r: 0.5, y: 3.7 },
  cheeks: 1,
  nose: { r: 1.15 },
  body: { wide: 0.95, girth: 0.95 },
  top: {
    kind: 'vestido', color: '#f3efe5', sleeve: 'larga', sleeveColor: '#f6f3ea', cuff: '#e2ddd0', long: 7.6, trim: '#e2ddd0',
    paint: (x, y, z) => (y < 1.6 ? rgb('#f3efe5') : x > 0 && Math.abs(z) < (y - 8.2) * 0.62 ? rgb('#f6f3ea') : rgb(BORDO)),
  },
  bottom: { kind: 'largo', color: '#34303f' },
  shoes: { kind: 'zapatilla', color: '#f4f1ea', sole: BORDO, accent: BORDO },
  details: (S) => [
    ROPA.cinto(S, 1.6, '#e2ddd0', '#d6d0c2'),
    ROPA.botones(S, '#ffd23f', 3, 3.2, 7.4),
    ...[1, -1].map((s) => ball(S.over(12.9, s * 1.2, 0.5), [0, 0, 0], [0.7, 1, 1.2], { color: '#2b2430', g: 'monio', k: 0.3 })),
  ],
};

export const PASOS = 6;
const paso = (i, over) => con(caminar(i / PASOS, { distance: 24, lift: 3, lean: 0.02, turn: 0.45, wide: 2.2, arms: 0.4 }), over);
/** La mano que lleva la bandeja, siempre a la misma altura: ahí apoya el juego la torre. */
const ALTO = { hand: [11.8, 16.4, 3], pole: [-0.2, -1, 0.5] };
const libre = { swing: 0.1, out: 0.3, bend: 0.35 };
const lleva = { arms: [ALTO, libre], face: { mouth: 'sonrisa', browUp: 0.3 }, head: { yaw: 0.8, lean: -0.1 } };
const vacia = { face: { mouth: 'sonrisa' } };

/** La bandeja vacía, abajo del brazo. */
const bajoElBrazo = (S) => {
  const F = joint({ ...FLOOR, s: S.k, o: add(palma(S.arms[0]), [0.6, 1.6, 1.2]) }, [0, 0, 0], { roll: Math.PI / 2 - 0.2, yaw: 0.2 });
  return [drum(F, [0, 0, 0], 6.8, 0.35, 0.25, METAL), ring(F, [0, 0.3, 0], 6.6, 0.4, METAL)];
};

const YO_QUIETO = con(PARADO, lleva);
export const CUADROS = {
  ...Object.fromEntries(Array.from({ length: PASOS }, (_, i) => [`lleva${i}`, () => muneco(YO, paso(i, lleva))])),
  lleva: () => muneco(YO, YO_QUIETO),
  afirma: () => muneco(YO, con(PARADO, { ...lleva, arms: [ALTO, { hand: [11.4, 15.4, -1.6], pole: [-0.2, -1, -0.6] }], face: { mouth: 'recta', brows: -0.3 } })),
  ...Object.fromEntries(Array.from({ length: PASOS }, (_, i) => [`vuelve${i}`, () => muneco(YO, paso(i, vacia), bajoElBrazo)])),
  vuelve: () => muneco(YO, con(PARADO, vacia), bajoElBrazo),
  vuela: () => muneco(YO, con(PARADO, {
    hip: { yaw: 0.44, high: 20 },
    head: { yaw: 0.84, lean: -0.16 },
    arms: [{ hand: [10, 18.6, 5], pole: [-0.4, -0.5, 1] }, { hand: [-9, 16, -6], pole: [-0.4, -0.5, -1] }],
    feet: [{ x: 4.4, y: 4, z: 2.6, pitch: -0.3, yaw: 0.2, weight: 0 }, { x: -4, y: 4.6, z: -2.2, pitch: 0.7, yaw: 0.1, weight: 0 }],
    face: { mouth: 'grito', browUp: 0.8 },
  })),
  mareo: () => muneco(YO, con(PARADO, { arms: [{ hand: [3.4, 18.6, 5], pole: [-0.6, -0.6, 1] }, { hand: [-3, 3, -7], pole: [-0.6, -0.6, -1] }], head: { yaw: 0.7, lean: 0.12, roll: 0.14 }, face: { mouth: 'triste', eyes: 'mareados', brows: -0.5 } })),
  festeja: () => muneco(YO, con(PARADO, { arms: [{ hand: [10.4, 19.6, 4.6], pole: [-0.2, -0.6, 1] }, { hand: [-9.4, 19, -5], pole: [-0.2, -0.6, -1] }], head: { yaw: 0.8, lean: -0.12 }, face: { mouth: 'abierta', browUp: 0.7 } })),
};

/** Dónde queda la palma con la bandeja (para el juego y para el retrato). */
export function mano() {
  let p = null;
  muneco(YO, YO_QUIETO, (S) => { p = palma(S.arms[0]); return []; });
  return p;
}

const pocillo = (F, y, color) => [
  drum(F, [0, y + 0.4, 0], 4, 0.35, 0.25, { color: '#fbf6ea', shine: 0.4, skin: 0.2 }),
  lathe(joint(F, [0, y + 0.7, 0]), [[0, 1.7, 1.7], [1.8, 2.5, 2.5], [4, 2.8, 2.8]], 0.3, { color, shine: 0.4, skin: 0.2 }),
  roll(F, [2.6, y + 3.6, 0.6], [4, y + 2.6, 0.8], 0.55, 0.55, { color, skin: 0.1 }),
];
/** Para el mapa, el barrio y la llamada: con una torre que ya se está torciendo. */
export const RETRATO = () => {
  const p = mano();
  let F = joint(FLOOR, [p[0], p[1] + 1.4, p[2]], { lean: 0.06 });
  const out = [drum(F, [0, 0, 0], 8, 0.4, 0.3, METAL), ring(F, [0, 0.4, 0], 7.8, 0.45, METAL)];
  for (const color of ['#fbf6ea', '#e8574a', '#fbf6ea', '#3fa7a0']) {
    out.push(...pocillo(F, 0.5, color));
    F = joint(F, [0, 4.9, 0], { lean: 0.09 });
  }
  return [...muneco(YO, YO_QUIETO), ...out];
};
