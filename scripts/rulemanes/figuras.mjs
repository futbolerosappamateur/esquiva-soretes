// Quienes corren con los carritos de rulemanes, de plastilina (ver scripts/gente/muneco.mjs).
// Los carritos son de madera y cada cual pintó el suyo. Miran a la derecha.
import { cordon } from '../gente/cosas.mjs';
import { ball, block, drum, FLOOR, joint, lighter, muneco, PARADO, rgb, ring, roll } from '../gente/muneco.mjs';
import { con } from '../gente/poses.mjs';

const G = FLOOR;
const ACERO = { color: '#b9c0cc', shine: 0.8, skin: 0.2 };
/** Los ejes: dónde está cada rueda, y su radio. El juego les pone encima el rulemán que gira. */
export const EJES = [{ x: -11, y: 3.6 }, { x: 20, y: 3.6 }];
export const RADIO = 3.6;

/** El rulemán: el aro, las bolitas y el eje. */
export const ruleman = (x = 0, y = RADIO, z = 0) => {
  const F = joint(G, [x, y, z], { roll: Math.PI / 2 });
  return [
    ring(F, [0, 0, 0], RADIO - 0.75, 0.8, { ...ACERO, g: 'aro' }),
    drum(F, [0, 0, 0], 2.3, 0.35, 0.2, { color: '#5a5668', skin: 0.2 }),
    ...Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2; return ball(F, [1.75 * Math.cos(a), 0.4, 1.75 * Math.sin(a)], 0.55, { color: i ? '#f2f5fa' : '#ffd23f', shine: 0.9, skin: 0 }); }),
    drum(F, [0, 0.3, 0], 1, 0.6, 0.3, { color: '#8a4b3a', skin: 0.2 }),
  ];
};
const carrito = ({ tabla, borde, raya }, S) => {
  const madera = (x, y, z) => (Math.abs(z) < 1.6 && y > 7 ? rgb(raya) : rgb(tabla));
  const manos = S ? S.arms.map((a) => a.wrist) : [];
  return [
    block(G, [3.6, 7.2, 0], [17.6, 1, 6], 0.7, { color: madera, skin: 1, shine: 0.3, bump: (x) => 0.12 * Math.sin(x * 2.1) }),
    // El respaldo, con su número, y los dos ejes.
    block(joint(G, [-13.4, 8, 0], { lean: -0.14 }), [0, 4.4, 0], [1, 4.8, 5.4], 0.7, { color: borde, skin: 0.9, shine: 0.3 }),
    block(G, [-11, 5, 0], [1.5, 1.2, 7], 0.6, { color: lighter(borde, 0.1), skin: 0.8 }),
    block(G, [20, 5, 0], [1.7, 1.2, 8], 0.6, { color: borde, skin: 0.8 }),
    ball(G, [20, 8.4, 0], [1.4, 0.8, 1.4], { ...ACERO }),
    ...EJES.flatMap(({ x, y }) => [-7.6, 7.6].flatMap((z) => ruleman(x, y, z))),
    // La soga para doblar.
    ...manos.map((p, i) => cordon([p, [14.5, 11.4, i ? -5 : 5], [20.4, 6.4, i ? -7 : 7]], 0.5, { color: '#fff1d2', skin: 0.3, g: `soga${i}` })),
  ];
};

const mano = (x, y, z, s) => ({ hand: [x, y, z], pole: [-0.5, -1, 0.6 * s] });
const pies = (y = 10.4) => [{ x: 23, y, z: 5.6, pitch: -0.7, yaw: 0.1, weight: 0, pole: [0.1, 1, 0.4] }, { x: 22.4, y, z: -5, pitch: -0.7, weight: 0, pole: [0.1, 1, -0.4] }];
const pose = (over) => ({ ...con(PARADO, { hip: { high: 14.4, x: -8, lean: -0.1, yaw: 0.34 }, chest: { lean: 0.14 }, head: { yaw: 0.84, lean: 0.04 }, feet: pies(), arms: [mano(11, 7, 6, 1), mano(11, 7, -6, -1)], face: { mouth: 'sonrisa', brows: 0.3 }, ...over }), grips: [true, true] });
const POSES = {
  va: pose({}),
  // Haciendo peso: bien echado sobre las rodillas.
  peso: pose({ hip: { high: 13.6, x: -9, lean: 0.34, yaw: 0.3 }, chest: { lean: 0.3 }, head: { yaw: 0.84, lean: -0.1, y: -1 }, arms: [mano(10, 6, 6, 1), mano(10, 6, -6, -1)], face: { mouth: 'recta', brows: 0.9 } }),
  vuela: { ...pose({ hip: { high: 16.4, x: -8, lean: -0.26, yaw: 0.4 }, head: { yaw: 0.84, lean: -0.12 }, arms: [mano(-7, 20, 9, 1), mano(9, 19, -8, -1)], face: { mouth: 'abierta', browUp: 0.8 } }), grips: [false, false] },
  golpe: pose({ hip: { high: 13.2, x: -8, lean: 0.1, yaw: 0.4 }, chest: { lean: 0.2 }, head: { yaw: 0.8, lean: 0.24, y: -1 }, face: { mouth: 'grito', eyes: 'cerrados' } }),
  asco: pose({ hip: { high: 14.4, x: -9, lean: -0.3, yaw: 0.4 }, head: { yaw: 0.8, lean: -0.1 }, face: { mouth: 'triste', brows: -0.6 } }),
  triste: pose({ chest: { lean: 0.3 }, head: { yaw: 0.8, lean: 0.36 }, face: { mouth: 'triste', brows: -0.7 } }),
};
const sinSoga = (S) => ({ ...S, arms: [] });

const chico = { cheeks: 1, nose: { r: 1.15 }, brows: { r: 0.5, y: 3.6 }, body: { wide: 0.93, girth: 0.93 } };
const casco = (color, franja) => (S) => {
  const H = S.head;
  return [
    ball(H, [-0.5, 2.2, 0], [8.9, 8.4, 8.6], { color: (x, y, z) => (Math.abs(z) < 1.4 ? rgb(franja) : rgb(color)), cut: (x, y) => y - 1.7 + 0.12 * x, shine: 0.7, skin: 0.4 }),
    ...[1, -1].map((s) => roll(H, [0.6, 3.6, s * 7.5], [2.6, -7, s * 2.4], 0.5, 0.5, { color: '#3a3446', skin: 0.2, g: 'correa' })),
  ];
};
const rayas = (a, b, w = 2.6) => ({ paint: (x, y) => (Math.floor((y + 40) / w) % 2 ? rgb(b) : rgb(a)), sleevePaint: () => rgb(a) });
const zapas = (c) => ({ kind: 'zapatilla', color: c, sole: '#ffffff', accent: '#ffffff' });

const CORREDORES = {
  yo: {
    look: { ...chico, k: 0.76, big: 1.1, skin: '#f0bd96', hair: { style: 'corto', color: '#e0833a' }, top: { kind: 'remera', color: '#ffd23f', sleeve: 'larga', sleeveColor: '#ffd23f', long: 1, ...rayas('#ffd23f', '#e8443a', 3.4) }, bottom: { kind: 'largo', color: '#3f6fb8' }, shoes: zapas('#e8443a') },
    casco: casco('#e8443a', '#ffffff'),
    carro: { tabla: '#ff5a4a', borde: '#ffd23f', raya: '#fff6e0' },
  },
  // Los rivales, del más rápido al más lento.
  rival0: {
    look: { ...chico, k: 0.8, big: 1.07, skin: '#8f5a3c', lashes: true, hair: { style: 'colita', color: '#2a1f24', tie: '#ff8fc8' }, top: { kind: 'remera', color: '#8a5ad0', sleeve: 'larga', sleeveColor: '#8a5ad0', long: 1 }, bottom: { kind: 'largo', color: '#3a3558' }, shoes: zapas('#ff8fc8') },
    casco: casco('#b58af0', '#ffffff'),
    carro: { tabla: '#9a6ae0', borde: '#ff8fc8', raya: '#ffffff' },
  },
  rival1: {
    look: { ...chico, k: 0.78, big: 1.1, skin: '#f2c4a2', hair: { style: 'corto', color: '#e0b23c' }, top: { kind: 'remera', color: '#2fa58a', sleeve: 'larga', sleeveColor: '#2fa58a', long: 1, ...rayas('#2fa58a', '#eafff4') }, bottom: { kind: 'largo', color: '#4a4f78' }, shoes: zapas('#ffffff') },
    casco: casco('#3fc4a0', '#1f6f60'),
    carro: { tabla: '#35b594', borde: '#eafff4', raya: '#ffd23f' },
  },
  rival2: {
    look: { ...chico, k: 0.72, big: 1.18, skin: '#d99a6c', hair: { style: 'rulos', color: '#4a2f22', r: 1.4, count: 70 }, top: { kind: 'remera', color: '#ff9a3c', sleeve: 'larga', sleeveColor: '#ff9a3c', long: 1 }, bottom: { kind: 'largo', color: '#4f7fc0' }, shoes: zapas('#5fb0ff') },
    casco: casco('#5fb0ff', '#ffe14d'),
    carro: { tabla: '#4f9ff0', borde: '#ff9a3c', raya: '#ffffff' },
  },
};
const armado = ({ look, casco: c, carro }, name) => () => muneco({ ...look, wears: c }, POSES[name], (S) => carrito(carro, POSES[name].grips[0] ? S : sinSoga(S)));
const deAUno = (quien, names) => names.map((n) => [n, armado(CORREDORES[quien], n)]);
export const YO_CUADROS = Object.fromEntries(deAUno('yo', Object.keys(POSES)));
export const RIVALES_CUADROS = Object.fromEntries(['rival0', 'rival1', 'rival2'].flatMap((q) => deAUno(q, ['va', 'peso', 'vuela']).map(([n, make]) => [`${q}-${n}`, make])));

/** Para el mapa, el barrio y la llamada: en pleno vuelo. */
export const RETRATO = () => armado(CORREDORES.yo, 'vuela')();
