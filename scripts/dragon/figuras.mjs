// La danza del dragón, de plastilina: el dragón de tela (la cabeza, los aros del cuerpo y la cola van
// sueltos, y el juego los acomoda uno atrás del otro) y los que lo llevan con sus palos.
import { mixColor, smooth } from '../plastilina/plastilina.mjs';
import { palma } from '../gente/cosas.mjs';
import { add, ball, caminar, darker, drum, FLOOR, joint, lighter, muneco, PARADO, rgb, roll, ROPA } from '../gente/muneco.mjs';
import { con } from '../gente/poses.mjs';

const ROJO = '#e8392e';
const ORO = '#ffc933';
const NARANJA = '#ff8a2e';
const CREMA = '#fff1d2';
const G = FLOOR;

// ------------------------------------------------------------- el dragón

/** La cabeza, de costado y mirando a la derecha. `abre`: cuánto abre la boca (0 a 1). El palo entra en x = 0. */
export function cabeza(abre = 0) {
  const j = 4.6 * abre;
  const cara = { g: 'cara', k: 2.2, skin: 0.8, shine: 0.3 };
  const los2 = (fn) => [1, -1].map(fn);
  return [
    ball(G, [0, 18, 0], [10.4, 9.4, 9.4], { color: ROJO, ...cara }),
    ball(G, [12, 16.6, 0], [8.4, 5, 7], { color: ROJO, ...cara }),
    ball(G, [18, 19.4, 0], [3.6, 3, 4.6], { color: lighter(ROJO, 0.12), ...cara }),
    // La boca, con sus dientes y la lengua.
    ball(G, [10, 11.6 - j * 0.4, 0], [9, 2.6 + j * 0.5, 6], { color: '#7a1f2c', skin: 0.3 }),
    roll(G, [6, 11 - j * 0.6, 1], [16.4, 11.2 - j * 0.5, 2], 1.7, 1.3, { color: '#ff8fa0', skin: 0.3 }),
    roll(G, [1, 9.4 - j * 0.3, 0], [15, 8.6 - j, 0], 4.4, 3.4, { color: darker(ROJO, 0.08), skin: 0.7, shine: 0.25 }),
    ...[4, 7.4, 10.8, 14.2, 17.2].map((x, i) => ball(G, [x, 11.8, 6.4 - i * 0.6], [1.2, 2, 1], { color: '#ffffff', skin: 0.1, shine: 0.5 })),
    ...[6.6, 10, 13.4].map((x, i) => ball(G, [x, 10.6 - j * 0.8, 4.4 - i * 0.4], [1, 1.5, 0.9], { color: '#ffffff', skin: 0.1, shine: 0.5 })),
    ...los2((s) => ball(G, [20.4, 20.6, 2.4 * s], [1.2, 1.1, 1.2], { color: '#5a1420', skin: 0 })),
    ...los2((s) => roll(G, [17.6, 16.6, 5.4 * s], [25, 21.6 + j * 0.3, 8 * s], 0.9, 0.45, { color: ORO, skin: 0.2, shine: 0.5 })),
    // Los ojazos, con párpado de oro.
    ...los2((s) => [
      ball(G, [5.6, 25.4, 5.4 * s], [4.6, 5, 4], { color: '#ffffff', skin: 0.1, shine: 0.7 }),
      ball(G, [8.3, 25.8, 7.4 * s], [2.3, 2.9, 2], { color: '#241c20', skin: 0, shine: 0.9 }),
      ball(G, [9.6, 27, 8.8 * s], 0.8, { color: '#ffffff', skin: 0 }),
      roll(G, [1.4, 29.6, 6.4 * s], [9.4, 31, 7 * s], 1.7, 1.3, { color: ORO, skin: 0.4, shine: 0.4 }),
      // Los cuernos, con su gajo.
      roll(G, [-3, 25.6, 4 * s], [-9, 34, 6 * s], 2, 1.5, { color: ORO, skin: 0.4, shine: 0.4, g: `cuerno${s}`, k: 0.8 }),
      roll(G, [-9, 34, 6 * s], [-14.6, 37.4, 6.6 * s], 1.5, 0.8, { color: ORO, skin: 0.4, shine: 0.4, g: `cuerno${s}`, k: 0.8 }),
      roll(G, [-8, 32.6, 5.6 * s], [-7, 39.6, 7 * s], 1.4, 0.8, { color: ORO, skin: 0.4, shine: 0.4, g: `cuerno${s}`, k: 0.8 }),
      ball(G, [1, 15.4, 8.6 * s], [3.2, 3.2, 1.6], { color: ORO, skin: 0.3, shine: 0.4 }),
      ball(G, [1, 15.4, 10 * s], [1.5, 1.5, 0.9], { color: '#2fa89a', skin: 0.2, shine: 0.5 }),
    ]),
    // El pompón y las crestas.
    ball(G, [7, 33, 0], 3.2, { color: '#2fa89a', skin: 0.9 }),
    ...[[-1, 29.4, 2.4], [-6, 27, 2.6]].map(([x, y, r]) => ball(G, [x, y, 0], [r, r * 1.5, 1.4], { color: NARANJA, skin: 0.5 })),
    // La melena y la barba.
    ...Array.from({ length: 11 }, (_, i) => {
      const a = (i / 10) * Math.PI * 1.5 - Math.PI * 0.78;
      return roll(G, [-6, 17 + 6 * Math.sin(a), 6 * Math.cos(a)], [-14 - (i % 2) * 2, 17 + 12.6 * Math.sin(a), 10.6 * Math.cos(a)], 3, 0.9, { color: i % 2 ? NARANJA : ORO, skin: 0.6, g: `melena${i}` });
    }),
    ...[[11, 0], [7.4, 1.6], [14, -1]].map(([x, z]) => roll(G, [x, 6.6 - j, z], [x - 3.4, 0.6 - j, z], 1.7, 0.6, { color: CREMA, skin: 0.6 })),
  ];
}

/** Escamas rojas, con la panza dorada. */
const escamas = (base) => (x, y, z) => {
  if (y < 7.4) return mixColor(rgb(ORO), rgb('#e59a1e'), 0.5 + 0.5 * Math.sin(x * 1.6));
  const a = Math.atan2(z, y - 12) * 5.2;
  const fila = Math.floor(x / 3);
  const u = ((((a + (fila % 2) * 0.5) % 1) + 1) % 1) - 0.5;
  const v = (((x / 3) % 1) + 1) % 1;
  return mixColor(rgb(base), rgb('#a81f22'), 0.75 * smooth(0.1, 0, Math.abs(Math.hypot(u * 1.5, v) - 0.72)));
};

/** Un aro del cuerpo: el juego los encima, uno cada pocas unidades. */
export const aro = (i, F = G) => [
  ball(F, [0, 12, 0], [6.4, 8.4, 8.4], { color: escamas(i % 2 ? '#f0503a' : ROJO), skin: 0.7, shine: 0.25 }),
  ball(F, [-0.6, 21, 0], [2.8, 3.6, 1.3], { color: i % 2 ? NARANJA : ORO, skin: 0.4, shine: 0.3 }),
  ...[-3.4, 0, 3.4].map((x) => ball(F, [x, 4.4, 5.6], [1.5, 2.3, 1.2], { color: ORO, skin: 0.4 })),
];
export const cola = () => [
  roll(G, [6, 12, 0], [-9, 13, 0], 7.4, 3, { color: ROJO, skin: 0.7, shine: 0.25, g: 'cola', k: 1.4 }),
  ...[[2, 20], [-4, 18]].map(([x, y]) => ball(G, [x, y, 0], [2.4, 3, 1.2], { color: ORO, skin: 0.4 })),
  ...[[-19, 22, ORO], [-22, 14, NARANJA], [-19, 6, ORO], [-15, 25, NARANJA]].map(([x, y, c], i) => roll(G, [-8, 13, 0], [x, y, (i % 2) * 2 - 1], 2.8, 0.8, { color: c, skin: 0.6 })),
];

// ------------------------------------------------------------- los que lo llevan

/** Donde termina el palo: siempre en el mismo lugar, para que el dragón calce. */
export const PALO = { x: 5, y: 47 };
const palo = (S, top = PALO) => {
  const h = palma(S.arms[0]);
  const t = [top.x, top.y, 0];
  const foot = add(h, [h[0] - t[0], h[1] - t[1], h[2] - t[2]], 0.42);
  return [roll(G, foot, t, 0.85, 0.75, { color: '#d9a066', skin: 0.4 }), drum(G, t, 1.3, 1, 0.3, { color: ORO, skin: 0.2 })];
};

const traje = (color, vivo) => ({
  top: { kind: 'camisa', color, sleeve: 'corta', long: 1.6, trim: vivo, cuff: vivo },
  bottom: { kind: 'largo', color: vivo === ORO ? ROJO : color },
  shoes: { kind: 'zapatilla', color: '#ffffff', sole: ORO, accent: ROJO },
  details: (S) => [ROPA.botones(S, vivo, 4, 2, 11), ROPA.cinto(S, 1.4, vivo, CREMA)],
});
const YO = { k: 0.76, big: 1.1, skin: '#f0bd96', hair: { style: 'corto', color: '#e0833a' }, hat: { style: 'vincha', color: ORO }, brows: { r: 0.5, y: 3.7 }, cheeks: 1, nose: { r: 1.15 }, body: { wide: 0.95, girth: 0.95 }, ...traje('#2f7fd0', ORO), bottom: { kind: 'largo', color: '#2f7fd0' } };
const PORTADORES = {
  uno: { k: 0.8, skin: '#f0c49c', hair: { style: 'corto', color: '#241c20' }, brows: { y: 3.7 }, hat: { style: 'vincha', color: ROJO }, body: { belly: 0.6 }, ...traje(ORO, ROJO), bottom: { kind: 'largo', color: ROJO } },
  dos: { k: 0.78, skin: '#a8683f', hair: { style: 'rulos', color: '#241a1c', r: 1.5, count: 90 }, lashes: true, lips: '#c4404e', brows: { y: 3.9 }, body: { bust: 0.8, wide: 0.94, girth: 0.94 }, ...traje(ROJO, ORO) },
  tres: { k: 0.78, skin: '#f4cfae', hair: { style: 'colita', color: '#7a4a2a', tie: ROJO }, lashes: true, cheeks: 0.9, brows: { y: 3.9 }, body: { bust: 0.7, wide: 0.92, girth: 0.92 }, ...traje('#22a08f', ORO), bottom: { kind: 'largo', color: '#22a08f' } },
};
const PERLERA = { k: 0.8, skin: '#ecc096', hair: { style: 'rodete', color: '#2a2024', tie: ORO }, lashes: true, lips: '#d9485a', cheeks: 0.9, brows: { y: 3.9 }, body: { bust: 0.8, wide: 0.92, girth: 0.92 }, ...traje('#ffffff', ROJO), bottom: { kind: 'largo', color: ROJO } };

const brazos = (dy = 0) => [{ hand: [5.6, 13 + dy, 3.4], pole: [-0.5, -0.9, 0.8] }, { hand: [6, 6.4 + dy, 0.6], pole: [-0.5, -0.9, -0.8] }];
const lleva = (p, over = {}) => con(p, { arms: brazos(), grips: [true, true], face: { mouth: 'sonrisa', brows: 0.2 }, ...over });
export const PASOS = 6;
const camina = (i) => lleva(caminar(i / PASOS, { distance: 26, lift: 4, lean: 0.04, turn: 0.42, wide: 2.3 }));
const salto = lleva(PARADO, {
  hip: { yaw: 0.44, high: 19 },
  head: { yaw: 0.84, lean: -0.12 },
  feet: [{ x: 4.6, y: 6, z: 2.6, pitch: 0.4, yaw: 0.2, weight: 0 }, { x: -4.6, y: 3.6, z: -2.2, pitch: 0.9, yaw: 0.1, weight: 0 }],
  face: { mouth: 'abierta', browUp: 0.7 },
});
const quieto = lleva(PARADO);
const mareo = con(PARADO, { arms: [{ hand: [3.4, 18.6, 5], pole: [-0.6, -0.6, 1] }, { hand: [-3, 3, -7], pole: [-0.6, -0.6, -1] }], head: { yaw: 0.7, lean: 0.12, roll: 0.14 }, face: { mouth: 'triste', eyes: 'mareados', brows: -0.5 } });

const cuadros = (look, cosa = palo) => ({
  ...Object.fromEntries(Array.from({ length: PASOS }, (_, i) => [`paso${i}`, () => muneco(look, camina(i), (S) => cosa(S))])),
  salta: () => muneco(look, salto, (S) => cosa(S, { x: PALO.x, y: PALO.y + 1 })),
  quieto: () => muneco(look, quieto, (S) => cosa(S)),
});
const conNombre = (n, frames) => Object.fromEntries(Object.entries(frames).map(([f, make]) => [`${n}-${f}`, make]));

/** La perla, en su aro de fuego. */
const perla = (S, top = PALO) => {
  const [x, y] = [top.x, top.y + 8];
  return [
    palo(S, top),
    ...Array.from({ length: 9 }, (_, i) => {
      const a = (i / 9) * Math.PI * 2;
      return roll(G, [x + 5.4 * Math.cos(a), y + 5.4 * Math.sin(a), -1], [x + 10.4 * Math.cos(a + 0.35), y + 10.4 * Math.sin(a + 0.35), -1], 2.2, 0.6, { color: i % 2 ? NARANJA : ORO, skin: 0.4, glow: 0.3 });
    }),
    ball(G, [x, y, 0], 6.2, { color: (px, py) => mixColor(rgb('#fff6fb'), rgb('#ffc0dc'), smooth(y + 4, y - 6, py)), shine: 1, skin: 0.1, glow: 0.25 }),
  ];
};

export const GENTE = {
  yo: { ...cuadros(YO), mareo: () => muneco(YO, mareo) },
  gente: { ...Object.fromEntries(Object.entries(PORTADORES).flatMap(([n, look]) => Object.entries({ ...conNombre(n, cuadros(look)), [`${n}-mareo`]: () => muneco(look, mareo) }))) },
  perlera: cuadros(PERLERA, perla),
};

/** Para el mapa, el barrio y la llamada: la cabeza y el comienzo del cuerpo. */
export const RETRATO = () => [cabeza(0.8), ...[0, 1, 2, 3, 4, 5].flatMap((i) => aro(i, joint(G, [-13 - i * 5.2, 4 - 9 * Math.sin(i * 0.7), -3 - i], {})))];
