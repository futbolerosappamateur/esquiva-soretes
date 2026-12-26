// La Paloma Reina, su bandada y quien la enfrenta, de plastilina y en volumen (ver
// scripts/plastilina/escultura.mjs y scripts/gente/muneco.mjs).
import { ball, FLOOR, joint, muneco, PARADO, rgb, ring, roll } from '../gente/muneco.mjs';
import { con, correr, cuadros } from '../gente/poses.mjs';
import { mixColor, smooth } from '../plastilina/plastilina.mjs';
import { PIBE } from '../moto/repartidor.mjs';

const C = Object.fromEntries(Object.entries({ gris: '#8d9ac0', claro: '#c3cde4', oscuro: '#4d5580', verde: '#35b08a', violeta: '#9a5bc4', pico: '#5a5068', cera: '#f4f0ea', pata: '#f0708a', ojo: '#ff8a1e', negro: '#241c30', oro: '#ffc928', rojo: '#e23c50', blanco: '#ffffff' }).map(([k, v]) => [k, rgb(v)]));
const oro = { color: C.oro, shine: 0.8, skin: 0.3 };

/** Un ala abierta: el hueso en dos tramos y las plumas que cuelgan. `up`: cuánto se levanta (radianes). */
const ala = (F, s, up, plumas = 7, color = [C.gris, C.oscuro]) => {
  const dir = (a, r) => [0, Math.sin(a) * r, s * Math.cos(a) * r];
  const suma = (a, b) => a.map((v, i) => v + b[i]);
  const hombro = [-2, 6, s * 10];
  const codo = suma(hombro, dir(up, 15));
  const punta = suma(codo, dir(up - 0.5, 15));
  const g = `ala${s}`;
  return [
    roll(F, hombro, codo, 4.2, 3.6, { color: color[0], g, k: 1.6 }),
    roll(F, codo, punta, 3.6, 2.2, { color: color[0], g, k: 1.6 }),
    ...Array.from({ length: plumas }, (_, i) => {
      const t = i / (plumas - 1);
      const de = t < 0.5 ? hombro.map((v, k) => v + (codo[k] - v) * t * 2) : codo.map((v, k) => v + (punta[k] - v) * (t * 2 - 1));
      const a = up - 1.75 + t * 1.15;
      const a2 = suma(de, dir(a, 13 + 6 * t));
      a2[0] -= 4;
      return roll(F, de, a2, 2.7, 1.9, { color: (x, y, z) => mixColor(color[0], color[1], smooth(7, 13, Math.hypot(y - de[1], z - de[2]))), g: `${g}p${i % 2}`, k: 0.4 });
    }),
  ];
};

/** El ala plegada contra el cuerpo. */
const plegada = (F, s) => [
  ball(F, [-4, 1, s * 12.4], [13, 8.6, 4], { color: C.claro, g: `pleg${s}`, k: 1 }),
  ...[0, 1, 2].map((i) => roll(F, [-8 + i, 3 - i * 3.4, s * 13.4], [-24 + i * 2, -3 - i * 2.4, s * 9], 2.6, 1.7, { color: i === 1 ? C.gris : C.oscuro, g: `pl${s}${i}` })),
];

const corona = (H, { torcida = 0 } = {}) => {
  const K = joint(H, [-0.6, 8.4, 0], { roll: torcida, lean: -0.1 });
  return [
    ring(K, [0, 0.6, 0], 5.4, 1.25, oro),
    ...Array.from({ length: 7 }, (_, i) => {
      const a = (i / 7) * Math.PI * 2;
      const [x, z] = [Math.cos(a), Math.sin(a)];
      return [roll(K, [x * 5.4, 0.8, z * 5.4], [x * 6.5, 6.4, z * 6.5], 1.7, 0.5, { ...oro, g: 'corona', k: 0.8 }), ball(K, [x * 6.6, 7.2, z * 6.6], 1.15, { color: i % 2 ? C.rojo : C.blanco, shine: 0.7, skin: 0.1 })];
    }),
    ball(K, [6.2, 0.7, 0], [1, 1.5, 1.5], { color: C.rojo, shine: 0.8, skin: 0.1 }),
  ];
};

/**
 * La Reina. `alas`: cuánto se levantan (null: plegadas). `cara`: 'furia', 'grito', 'mareada' o 'triste'.
 * `yaw` la gira hacia quien mira y `lean` la inclina para adelante.
 */
export const reina = ({ high = 34, yaw = 0.95, lean = 0, roll: lado = 0, alas = null, cara = 'furia', cabeza = {}, patas = 'cuelgan', mojada = false } = {}) => {
  const F = joint(FLOOR, [0, high, 0], { yaw, lean, roll: lado });
  const H = joint(F, [14, 21, 0], { lean: -lean * 0.7, ...cabeza });
  const mareada = cara === 'mareada';
  const abierta = cara === 'grito' || mareada;
  // El buche tornasolado: verde y violeta según de dónde se mire.
  const tornasol = (x, y, z) => mixColor(C.verde, C.violeta, 0.5 + 0.5 * Math.sin(x * 0.55 + y * 0.42 + Math.abs(z) * 0.3));
  return [
    ball(F, [0, 0, 0], [18, 14, 13.4], { color: (x, y) => mixColor(C.claro, C.gris, smooth(-9, 4, y)), g: 'cuerpo', k: 4 }),
    ball(F, [9, 4, 0], [11.4, 12.6, 11.6], { color: (x, y, z) => mixColor(C.claro, tornasol(x, y, z), smooth(0, 7, y)), g: 'cuerpo', k: 4 }),
    roll(F, [10, 8, 0], [13.4, 19, 0], 8.4, 6.6, { color: tornasol, g: 'cuerpo', k: 3, shine: 0.45 }),
    // La cola, en abanico.
    ...[-2, -1, 0, 1, 2].map((i) => roll(F, [-13, -1, i * 2.6], [-32, -5 + Math.abs(i), i * 5.4], 3, 2.6, { color: (x) => mixColor(C.gris, C.oscuro, smooth(-24, -28, x)), g: `cola${i & 1}`, k: 0.6 })),
    // El cuello de piel, de reina.
    ...Array.from({ length: 11 }, (_, i) => {
      const a = (i / 11) * Math.PI * 2;
      return ball(joint(F, [11.6, 12.4, 0], { lean: 0.32 }), [Math.cos(a) * 8.8, 0, Math.sin(a) * 9], 3.1, { color: i % 2 ? C.cera : C.blanco, g: 'piel', k: 1.2, skin: 1.6 });
    }),
    ball(F, [22.4, 6.6, 0], [1.6, 3, 3], oro),
    ball(F, [23.8, 6.6, 0], [0.9, 1.7, 1.7], { color: C.rojo, shine: 0.8, skin: 0.1 }),
    // La cabeza.
    ball(H, [0, 0, 0], [9, 8.6, 8.4], { color: C.gris, g: 'cabeza', k: 2 }),
    roll(H, [7, -0.6, 0], [16.4, -3.4, 0], 3, 1.1, { color: C.pico, g: 'pico', k: 0.4, shine: 0.4 }),
    abierta ? roll(H, [6.4, -3.6, 0], [13.6, -8, 0], 2.3, 1, { color: C.pico, shine: 0.4 }) : roll(H, [6.4, -2.9, 0], [14, -4.6, 0], 2, 0.9, { color: C.pico, shine: 0.4 }),
    abierta ? ball(H, [8.4, -3, 0], [3, 1.5, 1.6], { color: C.rojo, skin: 0.2 }) : null,
    ball(H, [8.6, 1.9, 0], [2.4, 1.7, 2.6], { color: C.cera, skin: 0.6 }),
    ...[1, -1].map((s) => {
      const E = joint(H, [5.6, 1.9, s * 5.7], { yaw: s * 0.55 });
      return [
        ball(E, [0, 0, 0], [2.6, 3.4, 3.2], { color: C.blanco, shine: 0.5, skin: 0.1 }),
        ball(E, [1.3, mareada ? 0.7 * s : 0, 0], [1.7, 2.3, 2.1], { color: C.ojo, shine: 0.6, skin: 0.1 }),
        ball(E, [2.4, mareada ? 0.9 * s : -0.1, mareada ? -0.7 * s : -0.2 * s], [0.9, 1.2, 1.1], { color: C.negro, shine: 0.7, skin: 0 }),
        // La ceja: hacia el pico, de enojada; para afuera, de triste.
        cara === 'triste' || mareada
          ? roll(E, [1.8, 4.2, -s * 2.4], [1.2, 3, s * 2.8], 0.95, 0.75, { color: C.oscuro })
          : roll(E, [2.7, 1.9, -s * 2.8], [1.4, 4.6, s * 2.8], 1.25, 1, { color: C.oscuro }),
      ];
    }),
    corona(H, { torcida: mareada ? 0.35 : 0 }),
    ...[1, -1].map((s) => (alas === null ? plegada(F, s) : ala(F, s, Array.isArray(alas) ? alas[s > 0 ? 0 : 1] : alas))),
    // Las patas: colgando, o estiradas en el piso.
    ...[1, -1].map((s) => {
      const [de, a] = patas === 'sentada' ? [[4, -11, s * 6], [17, -12.4, s * 8]] : patas === 'atras' ? [[-6, -11, s * 5], [-19, -15, s * 5]] : [[0, -12, s * 5], [2, -20, s * 5.4]];
      const dedo = patas === 'sentada' ? [2, 5] : patas === 'atras' ? [-5, -2] : [4, -3];
      return [roll(F, de, a, 1.9, 1.5, { color: C.pata, g: `pata${s}`, k: 0.6 }), ...[-1, 0, 1].map((d) => roll(F, a, [a[0] + dedo[0], a[1] + dedo[1], a[2] + d * 3], 1.2, 0.8, { color: C.pata, g: `pata${s}`, k: 0.6 }))];
    }),
    // Las gotas que le quedan encima.
    mojada ? [[8, 13, 14], [-6, 12, 11], [20, 3, 7], [2, 2, 15], [12, 33, 3], [-12, 5, 12]].map((p) => ball(F, p, [1.7, 2.2, 1.7], { color: '#8fe0ff', shine: 1, skin: 0 })) : null,
  ];
};

export const REINA = {
  vuela0: () => reina({ alas: 0.75, lean: 0.06 }),
  vuela1: () => reina({ alas: 0.2, high: 35.4, lean: 0.03 }),
  vuela2: () => reina({ alas: -0.45, high: 36.6 }),
  vuela3: () => reina({ alas: 0.15, high: 35, lean: 0.03 }),
  mojada0: () => reina({ alas: [0.95, 0.4], cara: 'mareada', roll: 0.16, mojada: true }),
  mojada1: () => reina({ alas: [0.3, 0.9], cara: 'mareada', roll: -0.16, mojada: true }),
  llama0: () => reina({ alas: 1.05, cara: 'grito', cabeza: { lean: -0.35 } }),
  llama1: () => reina({ alas: 0.8, high: 35, cara: 'grito', cabeza: { lean: -0.2 } }),
  pasada0: () => reina({ yaw: 0.34, lean: 0.5, alas: 0.55, high: 24, cara: 'grito', patas: 'atras' }),
  pasada1: () => reina({ yaw: 0.34, lean: 0.5, alas: 0.2, high: 24, cara: 'grito', patas: 'atras' }),
  cansada0: () => reina({ high: 14, alas: 0.12, cara: 'mareada', patas: 'sentada', lean: -0.12 }),
  cansada1: () => reina({ high: 13.4, alas: 0.02, cara: 'mareada', patas: 'sentada', lean: -0.08, cabeza: { roll: 0.22 } }),
  triste: () => reina({ high: 14, cara: 'triste', patas: 'sentada', mojada: true, cabeza: { lean: 0.26 } }),
};

/** Una palomita de la bandada, de perfil. */
export const palomita = (up) => {
  const F = joint(FLOOR, [0, 12, 0], { yaw: 0.3, scale: 0.42 });
  return [
    ball(F, [0, 0, 0], [15, 9.4, 9], { color: (x, y) => mixColor(C.claro, C.gris, smooth(-6, 3, y)), g: 'c', k: 3 }),
    roll(F, [9, 4, 0], [15, 11, 0], 6.4, 5.2, { color: C.verde, g: 'c', k: 3, shine: 0.4 }),
    ball(F, [16, 13, 0], [6.6, 6.2, 6], { color: C.gris, g: 'c', k: 2 }),
    roll(F, [21, 12, 0], [28, 10, 0], 2.2, 0.9, { color: C.pico }),
    ...[1, -1].map((s) => [ball(F, [19, 14.4, s * 4.6], [2, 2.6, 2], { color: C.ojo, shine: 0.6, skin: 0.1 }), ball(F, [20.4, 14.4, s * 5], [1.1, 1.4, 1.1], { color: C.negro, skin: 0 }), roll(F, [21, 16, s * 3], [17, 18.6, s * 5.4], 1.1, 0.9, { color: C.oscuro })]),
    ...[-1, 0, 1].map((i) => roll(F, [-11, 0, i * 2], [-25, -1, i * 5], 3, 2.4, { color: C.oscuro })),
    ...[1, -1].map((s) => ala(F, s, up, 5, [C.claro, C.gris])),
  ];
};

// ================================================================== quien se maneja

const YO = { ...PIBE, wears: null, hat: null, gloves: null, shoes: { kind: 'zapatilla', color: '#2f9ed0', sole: '#ffffff', accent: '#ffe76a' } };
const brazo = (x, y, z, s) => ({ hand: [x, y, z], pole: [-0.3, -1, 0.5 * s] });
const corre = Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`corre${i}`, con(correr(i, { distance: 62, lean: 0.24 }), { face: { brows: 0.3, mouth: 'abierta' } })]));
const { win0, win1 } = cuadros();
const POSES = {
  ...corre,
  quieto: con(PARADO, { face: { mouth: 'sonrisa', brows: 0.5 } }),
  /** Tira para arriba, estirado. */
  tira: {
    hip: { yaw: 0.44, lean: -0.1, high: 18.4 },
    chest: { yaw: -0.1, lean: -0.06 },
    head: { yaw: 0.7, lean: -0.34 },
    feet: [{ x: 5, z: 3, yaw: 0.3 }, { x: -5, z: -3, yaw: 0.2, pitch: 0.5 }],
    arms: [brazo(7, 27, 5, 1), brazo(-7, 9, -8, -1)],
    face: { mouth: 'grito', brows: 0.8 },
  },
  sentado: {
    hip: { high: 4.4, lean: -0.2, yaw: 0.5 },
    chest: { lean: 0.26 },
    head: { yaw: 0.82, roll: 0.16, lean: 0.08 },
    feet: [{ x: 14, y: 0, z: 6, pitch: -0.7, weight: 0, pole: [0.2, 1, 0.5] }, { x: 13, y: 0, z: -5, pitch: -0.6, weight: 0, pole: [0.2, 1, -0.4] }],
    arms: [brazo(-6, 1.6, 7.6, 1), brazo(-5, 1.8, -7.4, -1)],
    face: { eyes: 'mareados', mouth: 'mueca', browUp: 0.6 },
  },
  triste: con(PARADO, { head: { yaw: 0.8, lean: 0.34 }, chest: { lean: 0.16 }, face: { mouth: 'triste', brows: -0.7 } }),
  gana0: win0,
  gana1: win1,
};
/** Lo que le cayó encima (blanco verdoso, de paloma), en la cabeza y los hombros. */
const enchastre = (S) => [
  ball(S.head, [0, 9.4, 0], [5, 2, 4.8], { color: '#f6f8ee', g: 'enchastre', k: 1.6, shine: 0.6 }),
  ball(S.head, [4.6, 7.4, 3], [1.8, 2.8, 1.6], { color: '#dfe8cc', g: 'enchastre', k: 1.6, shine: 0.6 }),
  ball(S.chest, [2, 13, 5], [2.4, 1.4, 2.4], { color: '#f6f8ee', shine: 0.6 }),
];
export const YO_CUADROS = Object.fromEntries(Object.entries(POSES).map(([n, pose]) => [n, () => muneco(YO, pose, n === 'sentado' || n === 'triste' ? enchastre : null)]));
