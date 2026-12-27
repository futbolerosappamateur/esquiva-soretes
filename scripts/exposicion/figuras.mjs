// El caniche de la Embajada Canina, con su corte de exposición, y quien lo presenta, de plastilina.
import { palma } from '../gente/cosas.mjs';
import { add, ball, caminar, FLOOR, joint, muneco, PARADO, rgb, ring, roll, ROPA } from '../gente/muneco.mjs';
import { con } from '../gente/poses.mjs';
import { at, bend, noise3 } from '../plastilina/escultura.mjs';
import { mixColor, smooth } from '../plastilina/plastilina.mjs';

// ================================================================== el caniche

const TAU = Math.PI * 2;
const LANA = '#fdf3f1';
const PIEL = '#f3c9cf';
const MONIO = '#e2458f';
const COLLAR = '#2f9fc4';
/** Los rulos: bollitos parejos en toda la lana. */
const rulos = (seed, k = 0.42) => (x, y, z) => k * (Math.sin(x * 2.1 + seed) * Math.sin(y * 2.2 + seed * 2) * Math.sin(z * 2.1 + seed * 3) + 0.4 * noise3(x * 0.8, y * 0.8, z * 0.8, seed));
const lana = (g, seed, k = 1) => ({ color: LANA, g, k, bump: rulos(seed), skin: 0.6 });

/** Las patas en su lugar, [adelante, altura] desde el piso; primero las de adelante. */
const PARADAS = [[6, 0], [6, 0], [-6, 0], [-6, 0]];
/**
 * `high` y `pitch`, la altura y la inclinación del cuerpo; `feet`, dónde va cada pata; `head`, la
 * cabeza (adelante, arriba, inclinación, giro); `roll`, para ponerlo panza arriba.
 */
export function caniche({ high = 12.4, pitch = 0, feet = PARADAS, head = [0, 0, 0, 0.62], open = false, happy = false, wag = 0, x = 0, girado = 0 } = {}, spots = {}) {
  const B = joint(FLOOR, [x, high, 0], { yaw: 0.3, lean: -pitch, roll: girado });
  const patas = feet.flatMap(([fx, fy], i) => {
    const front = i < 2;
    const s = i % 2 ? -1 : 1;
    const top = at(B, front ? 4.6 : -5.2, -1.2, s * 2.1);
    const foot = [x + fx, fy + 1.1, top[2] + s * 0.2];
    const far = Math.hypot(top[0] - foot[0], top[1] - foot[1], top[2] - foot[2]);
    const bone = Math.max(far * 0.5 + 0.02, 5.2);
    const { mid, end } = bend(top, foot, bone, bone, [-1, 0, s * 0.2]);
    const g = `pata${i}`;
    // Pierna pelada, pompón en el tobillo y la patita.
    const pompon = [end[0] + (mid[0] - end[0]) * 0.34, end[1] + (mid[1] - end[1]) * 0.34, end[2] + (mid[2] - end[2]) * 0.34];
    return [
      roll(FLOOR, top, mid, 1.5, 1.1, { color: PIEL, g, k: 0.8 }),
      roll(FLOOR, mid, end, 1.05, 0.95, { color: PIEL, g, k: 0.8 }),
      ball(FLOOR, pompon, [2.2, 2.1, 2.1], lana(`${g}p`, 3 + i)),
      ball(FLOOR, add(end, [0.7, -0.1, 0]), [1.6, 1, 1.25], { color: LANA, g, k: 0.4 }),
    ];
  });
  const [hx, hy, nod, look] = head;
  const cuello = at(B, 6.4, 2.6, 0);
  const H = joint({ ...FLOOR, o: add(cuello, [2.4 + hx, 6.4 + hy, 0.8]) }, [0, 0, 0], { yaw: look, lean: nod });
  const nuca = at(H, -0.8, -1.6, 0);
  const cola = at(B, -7, 2, 0);
  const punta = add(cola, [-2.6 * Math.cos(girado), 5.4 * Math.cos(girado), wag * 2.4]);
  const C = joint({ ...FLOOR, o: add(cuello, [(nuca[0] - cuello[0]) * 0.62, (nuca[1] - cuello[1]) * 0.62, 0.3]) }, [0, 0, 0], { yaw: 0.4, lean: -0.3 });
  spots.collar = at(C, -1.6, 0.6, 0);
  return [
    // La melena del pecho, la cintura pelada y los pompones de la cadera.
    ball(B, [3.4, 0.4, 0], [5.4, 5, 4.8], lana('melena', 1, 1.6)),
    ball(B, [-2.4, 0.2, 0], [4.6, 2.9, 2.7], { color: PIEL, g: 'cintura', k: 1 }),
    ball(B, [-5.4, 0.6, 0], [3.5, 3.5, 3.7], lana('cadera', 2)),
    ...patas,
    roll(FLOOR, cola, punta, 0.8, 0.7, { color: PIEL, g: 'cola', k: 0.4 }),
    ball(FLOOR, punta, [2.5, 2.4, 2.4], lana('colap', 9)),
    // El cuello con su collar.
    roll(FLOOR, cuello, nuca, 2.9, 2.2, lana('melena', 4, 1.6)),
    ring(C, [0, 0, 0], 2.7, 0.65, { color: COLLAR, skin: 0.3 }),
    ball(C, [2.8, -0.9, 0.9], [0.5, 0.9, 0.9], { color: '#ffd23f', shine: 0.8, skin: 0.2 }),
    // La cabeza: hocico fino, jopo con moño y orejas de rulos.
    ball(H, [0, 0, 0], [2.9, 2.7, 2.6], { color: LANA, g: 'cara', k: 1.2 }),
    roll(H, [1.6, -0.5, 0], [5.4, -0.8, 0], 1.5, 1, { color: LANA, g: 'cara', k: 1.2 }),
    ball(H, [6.3, -0.5, 0], [0.75, 0.7, 0.85], { color: '#2a2430', shine: 0.8, skin: 0.1 }),
    open || happy ? roll(H, [2.4, -2.1, 0], [4.6, -2.5, 0], 0.9, 0.65, { color: LANA, g: 'mandibula' }) : null,
    open || happy ? roll(H, [3.6, -1.9, 0], [5.1, -2.9, 0.2], 0.55, 0.6, { color: '#e87f8a', g: 'lengua', shine: 0.4 }) : null,
    ball(H, [-0.4, 3.4, 0], [3.3, 2.9, 3.1], lana('jopo', 5, 1.2)),
    ...[1, -1].flatMap((s) => [
      ball(H, [1.2, 5.1, s * 1.5 + 0.6], [0.8, 1.2, 1.5], { color: MONIO, g: 'monio', k: 0.4 }),
      roll(H, [-0.8, 1.2, s * 2.5], [-1.2, -2.4, s * 3.6], 1.5, 2.1, lana(`oreja${s}`, 6 + s)),
      // Los ojos: abiertos, o dos rayitas de contento.
      happy
        ? roll(H, [2.4, 0.9, s * 1.1 - 0.4], [2.4, 0.9, s * 1.1 + 0.5], 0.3, 0.3, { color: '#2a2430', skin: 0 })
        : ball(H, [2.35, 0.75, s * 1.25], [0.6, 0.95, 0.75], { color: (px, y, z) => mixColor([1, 1, 1], [0.12, 0.09, 0.14], smooth(0.18, 0.28, Math.hypot(y - 1.1, z - s * 1.25 - 0.2))), skin: 0, shine: 0.8 }),
    ]),
    ball(H, [1.5, 5.2, 0.6], [0.7, 0.7, 0.7], { color: '#ffd23f', g: 'nudo', skin: 0.2 }),
  ];
}

export const TROTE = 6;
/** Trote elegante, con las patas en cruz: apoya la mitad del tiempo. */
const trote = (i) => {
  const t = i / TROTE;
  const pata = (base, phase) => {
    const u = (t + phase) % 1;
    if (u < 0.5) return [base + 3.4 - 13.6 * u, 0];
    const k = (u - 0.5) * 2;
    return [base - 3.4 + 6.8 * k, 3.6 * Math.sin(Math.PI * k)];
  };
  return caniche({ high: 12.4 + 0.5 * Math.cos(2 * TAU * t), feet: [pata(6, 0), pata(6, 0.5), pata(-6, 0.5), pata(-6, 0)], head: [0, 0.6, 0.12, 0.6], wag: Math.sin(TAU * t) });
};
export const CANICHE = {
  ...Object.fromEntries(Array.from({ length: TROTE }, (_, i) => [`trota${i}`, () => trote(i)])),
  quieto: () => caniche({ wag: 0.4 }),
  sube: () => caniche({ high: 13, pitch: 0.42, feet: [[10.6, 9], [9.4, 7.6], [-8.6, 0.4], [-9.6, 0]], head: [0.4, 0, 0, 0.55], wag: 0.5 }),
  vuela: () => caniche({ high: 11, feet: [[13, 6.4], [11.6, 5], [-12.4, 5.4], [-13.4, 6.6]], head: [1, 0.4, 0.1, 0.55], open: true, wag: -0.4 }),
  baja: () => caniche({ high: 13, pitch: -0.34, feet: [[10, 0], [8.6, 0.6], [-8.4, 8], [-9.8, 9.6]], head: [1, 1, 0.1, 0.55], wag: 0.4 }),
  // Lo que piden los jueces.
  dospatas: () => caniche({ high: 14.4, pitch: 1.2, feet: [[9.6, 17], [8.4, 14.6], [-1, 0], [-3.4, 0]], head: [-4.4, 0.6, 0.08, 0.6], happy: true, wag: 0.4 }),
  echado: () => caniche({ high: 5.6, pitch: 0.12, feet: [[13, 0], [11.6, 0], [-3, 0], [-3.6, 0]], head: [0.4, -0.4, 0, 0.7], happy: true, wag: 0.8 }),
  panza: () => caniche({ high: 6, girado: Math.PI - 0.25, feet: [[7.6, 13], [4.2, 12], [-4, 13], [-7, 11.6]], head: [2.4, -1.4, 0.5, 0.8], happy: true }),
  pata: () => caniche({ high: 10, pitch: 0.95, feet: [[12.4, 15], [5, 0], [0.6, 0], [-0.6, 0]], head: [-3.4, 0.6, 0.06, 0.65], happy: true, wag: -0.6 }),
  // Tirando de la correa, sentado de vergüenza y ladrando.
  tira: () => caniche({ high: 11.4, pitch: -0.12, feet: [[8.6, 0], [10.4, 3.4], [-7.4, 0], [-9, 0]], head: [2, -0.6, 0, 0.5], open: true, wag: 1 }),
  sentado: () => caniche({ high: 10, pitch: 0.95, feet: [[5.6, 0], [4.6, 0], [0.6, 0], [-0.6, 0]], head: [-2.4, -1.4, -0.3, 0.7] }),
};

// ================================================================== quien lo presenta

const TRAJE = '#3552a4';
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
    kind: 'vestido', color: TRAJE, sleeve: 'larga', sleeveColor: TRAJE, cuff: '#f6f3ea', long: 4.4, trim: '#26407f',
    paint: (x, y, z) => (x > 0 && Math.abs(z) < (y - 7.4) * 0.5 ? rgb('#f6f3ea') : rgb(TRAJE)),
  },
  bottom: { kind: 'largo', color: '#ece4d6' },
  shoes: { kind: 'zapatilla', color: '#f4f1ea', sole: MONIO, accent: MONIO },
  details: (S) => [
    ROPA.botones(S, '#ffd23f', 2, 3, 5.6),
    ...[1, -1].map((s) => ball(S.over(12.9, s * 1.2, 0.5), [0, 0, 0], [0.7, 1, 1.2], { color: MONIO, g: 'monio', k: 0.3 })),
    // La escarapela con el número de quien compite.
    ball(S.over(8.6, 3.4, 0.4), [0, 0, 0], [0.6, 1.9, 1.9], { color: '#ffd23f', g: 'escarapela' }),
    ball(S.over(8.6, 3.4, 0.8), [0, 0, 0], [0.6, 1.1, 1.1], { color: '#fffaf0', skin: 0.2 }),
  ],
};
export const PASOS = 6;
const CORREA = { hand: [10.4, 11, 4], pole: [-0.4, -1, 0.5] };
const libre = { swing: 0.6, out: 0.3, bend: 0.8 };
const lleva = { arms: [CORREA, libre], face: { mouth: 'sonrisa', browUp: 0.3 }, head: { yaw: 0.8 } };
const paso = (i) => con(caminar(i / PASOS, { distance: 34, lift: 5, lean: 0.12, turn: 0.42, wide: 1.9, arms: 0.7 }), lleva);
const SOBRE_VALLA = { hip: { yaw: 0.42, high: 19 }, feet: [{ x: 8.4, y: 5.4, z: 2, pitch: -0.3, yaw: 0.1, weight: 0 }, { x: -7.4, y: 5, z: -2, pitch: 0.8, yaw: 0.1, weight: 0 }] };

export const PRESENTA = {
  ...Object.fromEntries(Array.from({ length: PASOS }, (_, i) => [`corre${i}`, () => muneco(YO, paso(i))])),
  quieto: () => muneco(YO, con(PARADO, lleva)),
  salta: () => muneco(YO, con(PARADO, { ...lleva, ...SOBRE_VALLA, face: { mouth: 'abierta', browUp: 0.6 } })),
  // Clavando los talones para que no se le vaya.
  frena: () => muneco(YO, con(PARADO, { chest: { lean: -0.3 }, hip: { yaw: 0.42, high: 14.6 }, arms: [{ hand: [11.4, 12, 3], pole: [-0.2, -1, 0.5] }, { hand: [9.4, 11, -1], pole: [-0.2, -1, -0.5] }], feet: [{ x: 8, y: 0, z: 2.4, pitch: -0.3, yaw: 0.2 }, { x: 0.6, y: 0, z: -2.2, yaw: 0.2 }], head: { yaw: 0.8, lean: -0.1 }, face: { mouth: 'grito', brows: 0.4 } })),
  // Marca la pose con la mano libre.
  marca: () => muneco(YO, con(PARADO, { ...lleva, arms: [CORREA, { hand: [4.6, 19.4, -6], pole: [-0.4, -0.6, -1] }], face: { mouth: 'abierta', browUp: 0.7 } })),
  mareo: () => muneco(YO, con(PARADO, { arms: [CORREA, { hand: [-3, 17.6, -7], pole: [-0.6, -0.6, -1] }], head: { yaw: 0.7, lean: 0.12, roll: 0.14 }, face: { mouth: 'triste', eyes: 'mareados', brows: -0.5 } })),
  festeja: () => muneco(YO, con(PARADO, { arms: [{ hand: [10.4, 19.6, 4.6], pole: [-0.2, -0.6, 1] }, { hand: [-9.4, 19, -5], pole: [-0.2, -0.6, -1] }], head: { yaw: 0.8, lean: -0.12 }, face: { mouth: 'abierta', browUp: 0.7 } })),
  triste: () => muneco(YO, con(PARADO, { arms: [CORREA, { swing: 0, out: 0.2, bend: 0.2 }], head: { yaw: 0.8, lean: 0.24 }, face: { mouth: 'triste', brows: -0.5 } })),
};

/** Dónde queda la mano de la correa y el collar en cada cuadro (para el juego). */
export function enganches() {
  const mano = {};
  for (const [name, pose] of [['quieto', con(PARADO, lleva)], ['corre0', paso(0)], ['corre3', paso(3)]]) muneco(YO, pose, (S) => { mano[name] = palma(S.arms[0]).map((v) => +v.toFixed(1)); return []; });
  const collar = {};
  for (const [name, pose] of Object.entries({ quieto: {}, echado: { high: 5.6, pitch: 0.12, head: [0.4, -0.4, 0, 0.7] }, dospatas: { high: 14.4, pitch: 1.2, head: [-4.4, 0.6, 0.08, 0.6] } })) {
    const s = {};
    caniche(pose, s);
    collar[name] = s.collar.map((v) => +v.toFixed(1));
  }
  return { mano, collar };
}

/** Para el mapa, el barrio y la llamada: los dos, con el caniche luciéndose. */
export const RETRATO = () => {
  const spots = {};
  const perro = caniche({ x: 27, high: 14.4, pitch: 1.2, feet: [[9.6, 17], [8.4, 14.6], [-1, 0], [-3.4, 0]], head: [-4.4, 0.6, 0.08, 0.6], happy: true, wag: 0.4 }, spots);
  let mano = null;
  const yo = muneco(YO, con(PARADO, lleva), (S) => { mano = palma(S.arms[0]); return []; });
  const medio = [(mano[0] + spots.collar[0]) / 2, Math.min(mano[1], spots.collar[1]) - 1.5, (mano[2] + spots.collar[2]) / 2];
  const soga = { color: MONIO, g: 'correa', k: 0.2, skin: 0.2 };
  return [...yo, ...perro, roll(FLOOR, mano, medio, 0.5, 0.5, soga), roll(FLOOR, medio, spots.collar, 0.5, 0.5, soga)];
};
