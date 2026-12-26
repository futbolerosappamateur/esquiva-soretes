// La comparsa de Monserrat, de plastilina (ver scripts/gente/muneco.mjs): la cuerda de tambores y los
// personajes del candombe (la mama vieja, el gramillero y el escobero), con sus trajes de fiesta.
import { cordon, escoba, palma } from '../gente/cosas.mjs';
import { add, at, ball, boneFrame, caminar, drum, FLOOR, joint, lathe, mixColor, muneco, PARADO, piece, rgb, ring, roll, ROPA } from '../gente/muneco.mjs';
import { con, cuadros } from '../gente/poses.mjs';
import { PIBE } from '../moto/repartidor.mjs';

const CREMA = '#fff1d2';
const ROJO = '#e8443a';
const AMARILLO = '#ffcf2e';
const AZUL = '#2f6fd0';
/** Lo que se avanza en una vuelta del paso: dos tiempos de la música, a la velocidad de la calle. */
export const VUELTA = 40 * (120 / 110);
export const PASOS = 8;

const brazo = (x, y, z, s) => ({ hand: [x, y, z], pole: [-0.5, -0.9, 0.7 * s] });
const paso = (i, n, over = {}, how = {}) => con(caminar(i / n, { distance: VUELTA * 0.86, lift: 3.4, lean: 0.03, turn: 0.42, wide: 2.4, ...how }), over);

/**
 * El tambor, colgado del hombro con su correa: la madera, barrigona, a franjas de colores, los aros y
 * el parche inclinado hacia las manos.
 */
export const tambor = (S, [a, b, c], { s = 1 } = {}) => {
  const F = joint(S.slice(1), [6.6, -1.4, 1], { lean: -0.3, roll: -0.12, scale: s });
  const [A, B, C] = [a, b, c].map(rgb);
  const duela = (x, y, z) => {
    const band = Math.abs(y + 1.2) < 1.9 ? C : Math.sin(Math.atan2(z, x) * 4) > 0 ? A : B;
    return mixColor(band, rgb('#3a2a30'), 0.35 * Math.max(0, Math.cos(Math.atan2(z, x) * 16) - 0.86) * 7);
  };
  const correa = [at(F, -1.6, 5, 3.4), S.over(7, 2.4, 0.5).o, S.over(11.4, -1.6, 0.5).o, at(S.chest, 0, 14.4, -3.4), at(S.chest, -3.4, 12, -3)];
  return [
    lathe(F, [[-9, 3, 3], [-4, 4.4, 4.4], [1, 4.7, 4.7], [6, 4, 4]], 0.5, { color: duela, shine: 0.35, skin: 0.6 }),
    ring(F, [0, 5.6, 0], 4.15, 0.5, { color: '#e2b441', shine: 0.6, skin: 0.3 }),
    ring(F, [0, -8.4, 0], 3.2, 0.42, { color: '#e2b441', shine: 0.6, skin: 0.3 }),
    drum(F, [0, 6.5, 0], 4, 0.5, 0.35, { color: '#fff4dc', skin: 0.8 }),
    cordon(correa, 0.62 * S.k, { color: '#ffffff', g: 'correa' }, 4),
  ];
};
const palito = (arm, c = '#f2c14a') => {
  const F = boneFrame(palma(arm), add(palma(arm), [arm.frame.y[0] * 0.5 + 0.7, arm.frame.y[1] * 0.4 - 0.35, arm.frame.y[2] * 0.3]));
  return [roll(F, [0, -1.6, 0], [0, 7.4, 0], 0.5, 0.42, { color: c, skin: 0.4 }), ball(F, [0, 7.6, 0], 0.8, { color: '#ffffff', skin: 0.3 })];
};
const conTambor = (colores, opts) => (S) => [tambor(S, colores, opts), palito(S.arms[1])];

/** Los brazos del que toca: cerca del parche, con la mano (de este lado) o el palo (del otro) arriba o abajo. */
const BRAZOS = {
  quieto: [brazo(7.4, 8.6, 5, 1), brazo(6.6, 10.4, -4.4, -1)],
  mano: [brazo(8.6, 5.6, 3.4, 1), brazo(6, 13, -5.4, -1)],
  palo: [brazo(6.4, 13, 6.6, 1), brazo(8.4, 6.6, -2.6, -1)],
  alto: [brazo(7.4, 17.4, 8, 1), brazo(5.6, 18, -7.4, -1)],
};
const toca = (i, n, golpe, over = {}) => paso(i, n, { arms: BRAZOS[golpe], grips: [false, true], ...over });

const vivos = (S, a, b) => [ROPA.cuello(S, a), ROPA.tira(S, 1, 12.6, 0, 0.5, { color: b })];
const cinta = (color) => ({ style: 'ala', color: CREMA, band: color, brim: 3.8, tall: 4.6 });
const traje = (color, puño) => ({ kind: 'camisa', color, sleeve: 'larga', long: 1.4, cuff: puño, trim: puño });

// ------------------------------------------------------------- quien se maneja

const YO = {
  ...PIBE,
  wears: null,
  gloves: null,
  skin: '#f0bd96',
  hair: { style: 'corto', color: '#e0833a' },
  hat: { style: 'vincha', color: ROJO },
  top: { ...traje(AMARILLO, ROJO), sleeve: 'corta' },
  bottom: { kind: 'corto', color: AZUL, long: 0.86 },
  socks: { color: '#ffffff', tall: 4.4 },
  shoes: { kind: 'zapatilla', color: ROJO, sole: '#ffffff', accent: '#ffffff' },
  details: (S) => vivos(S, ROJO, ROJO),
};
const mio = conTambor([ROJO, CREMA, AZUL], { s: 0.92 });
const contento = { mouth: 'sonrisa', brows: 0.3 };
const { win0, win1, stepShock } = cuadros();
const saltando = (y, golpe) => con(PARADO, {
  hip: { yaw: 0.44, high: 18.4 + y },
  chest: { lean: -0.06 },
  head: { yaw: 0.84, lean: -0.1 },
  feet: [{ x: 4.4, y: 5.4 + y, z: 2.6, pitch: 0.5, yaw: 0.2, weight: 0 }, { x: -4.6, y: 3 + y, z: -2.2, pitch: 0.9, yaw: 0.1, weight: 0 }],
  arms: BRAZOS[golpe],
  grips: [false, true],
  face: { mouth: 'abierta', browUp: 0.7 },
});
const YO_POSES = {
  ...Object.fromEntries(['quieto', 'mano', 'palo'].flatMap((g) => Array.from({ length: PASOS }, (_, i) => [`${g}${i}`, toca(i, PASOS, g, { face: g === 'quieto' ? contento : { mouth: 'abierta', brows: 0.4 } })]))),
  salta0: saltando(0, 'alto'),
  salta1: saltando(0, 'quieto'),
  pisa: con(stepShock, { grips: [false, true] }),
  espera: con(PARADO, { arms: BRAZOS.quieto, grips: [false, true], face: contento }),
  triste: con(PARADO, { arms: BRAZOS.quieto, grips: [false, true], head: { yaw: 0.8, lean: 0.34 }, chest: { lean: 0.16 }, face: { mouth: 'triste', brows: -0.7 } }),
  gana0: con(win0, { grips: [false, true] }),
  gana1: con(win1, { grips: [false, true] }),
};
export const YO_CUADROS = Object.fromEntries(Object.entries(YO_POSES).map(([n, pose]) => [n, () => muneco(YO, pose, mio)]));

// ------------------------------------------------------------- la cuerda

/** Los que acompañan se mueven en seis cuadros: alcanza, y pesan menos. */
export const SEIS = 6;
const vueltaDe = (name, look, pose, cosas) => Object.fromEntries(Array.from({ length: SEIS }, (_, i) => [`${name}${i}`, () => muneco(look, pose(i), cosas && ((S) => cosas(S, i)))]));

const JEFE = {
  k: 1.02,
  skin: '#8a5636',
  hair: { style: 'corto', color: '#e6e1dc', low: -1.4 },
  beard: { color: '#e6e1dc' },
  brows: { color: '#e6e1dc', y: 3.7 },
  nose: { r: 1.5 },
  cheeks: 0.4,
  hat: cinta('#7a3fb0'),
  body: { belly: 0.8, wide: 1.02 },
  top: traje('#7a3fb0', AMARILLO),
  bottom: { kind: 'largo', color: CREMA },
  shoes: { kind: 'zapato', color: '#ffffff', sole: '#c8c0b4' },
  details: (S) => vivos(S, AMARILLO, AMARILLO),
};
const TAMBORERA = {
  k: 0.96,
  skin: '#b9794f',
  hair: { style: 'rulos', color: '#33201c', r: 2, count: 110, thick: 1.1 },
  lashes: true,
  lips: '#c4404e',
  earring: AMARILLO,
  brows: { y: 3.9 },
  body: { bust: 1, wide: 0.95, girth: 0.93 },
  top: traje('#18a08f', CREMA),
  bottom: { kind: 'largo', color: CREMA },
  shoes: { kind: 'zapatilla', color: '#18a08f', sole: '#ffffff', accent: '#ffffff' },
  details: (S) => vivos(S, CREMA, CREMA),
};
const TAMBORERO = {
  k: 1.05,
  skin: '#e9b48c',
  hair: { style: 'corto', color: '#2c2430' },
  mustache: { color: '#2c2430', w: 2.8, r: 0.8 },
  brows: { y: 3.7 },
  hat: cinta(ROJO),
  body: { belly: 2, wide: 1.06 },
  top: traje(ROJO, CREMA),
  bottom: { kind: 'largo', color: CREMA },
  shoes: { kind: 'zapato', color: '#ffffff', sole: '#c8c0b4' },
  details: (S) => vivos(S, CREMA, CREMA),
};
/** En seis cuadros entran dos golpes: uno por tiempo. */
const marca = (i) => (i % 6 === 0 ? 'mano' : i % 6 === 3 ? 'palo' : 'quieto');

// ------------------------------------------------------------- los personajes

/** La mama vieja: vestido ancho a lunares, pañuelo, abanico y sombrilla. */
const lunares = (base, dot) => {
  const [a, b] = [rgb(base), rgb(dot)];
  return (x, y, z) => {
    const u = (Math.atan2(z, x) * 5) / Math.PI;
    const row = Math.floor(y / 3.4);
    const du = ((u + (row % 2) * 0.5) % 1 + 1) % 1 - 0.5;
    return Math.hypot(du * 3.2, (y / 3.4 - row - 0.5) * 3.4) < 0.85 ? b : a;
  };
};
const MAMA = {
  k: 0.96,
  big: 1.04,
  skin: '#7d4c30',
  hair: { style: 'rodete', color: '#ded9d6' },
  lashes: true,
  lips: '#c4404e',
  earring: AMARILLO,
  brows: { color: '#d9d4d0', r: 0.5, y: 3.9 },
  cheeks: 0.5,
  nose: { r: 1.35 },
  hat: { style: 'vincha', color: '#ffffff' },
  body: { belly: 2.2, bust: 1.8, wide: 1.14 },
  top: { kind: 'vestido', color: ROJO, sleeve: 'corta', long: 13.4, trim: '#ffffff', cuff: '#ffffff', paint: lunares(ROJO, '#ffffff') },
  bottom: null,
  shoes: { kind: 'zapato', color: '#ffffff', sole: '#c8c0b4' },
  details: (S) => [ROPA.cuello(S, '#ffffff'), ROPA.cinto(S, 3.6, '#ffffff', AMARILLO)],
};
const sombrilla = (arm, color, i) => {
  const h = palma(arm);
  const F = joint({ ...FLOOR, o: h }, [0, 0, 0], { lean: -0.12 + 0.1 * Math.sin((i / SEIS) * Math.PI * 2) });
  const [a, b] = [rgb(color), rgb('#ffffff')];
  return [
    roll(F, [0, -1.6, 0], [0, 17, 0], 0.4, 0.36, { color: '#c08a4e', skin: 0.4 }),
    // Media naranja abierta, a gajos.
    piece(F, (x, y, z) => {
      const e = Math.hypot(x / 10.6, (y - 10.4) / 7, z / 10.6);
      return Math.max((e - 1) * 6.6, 11 - y + 0.5 * Math.cos(Math.atan2(z, x) * 8), (0.86 - e) * 6.6) * 0.8;
    }, 12, { mid: [0, 13, 0], color: (x, y, z) => (Math.cos(Math.atan2(z, x) * 4 + i * 0.5) > 0 ? a : b), skin: 0.6 }),
    ball(F, [0, 18, 0], 0.8, { color: AMARILLO }),
  ];
};
const abanico = (arm) => {
  const F = joint({ ...FLOOR, o: palma(arm) }, [0, 0.6, 0], { lean: 0.2 });
  return piece(F, (x, y, z) => Math.max(Math.hypot(x, y) - 6, Math.abs(z) - 0.36, Math.abs(x) * 0.72 - y - 0.4) * 0.85, 7, { mid: [0, 2, 0], color: (x, y) => (Math.sin(Math.atan2(x, y) * 14) > 0 ? rgb(AMARILLO) : rgb('#ff9a3c')), skin: 0.4 });
};

/** El gramillero, el viejo sabio que cura con yuyos: galera, frac, barba blanca, bastón y valijita. */
const GRAMILLERO = {
  k: 0.97,
  skin: '#6f4630',
  hair: { style: 'corto', color: '#f2efe9', low: -1.6 },
  beard: { color: '#f2efe9', long: 1.6 },
  brows: { color: '#f2efe9', r: 0.75, y: 3.6 },
  glasses: { color: '#e2b441', r: 2.3 },
  nose: { r: 1.5 },
  hat: { style: 'ala', color: '#3b3560', band: ROJO, brim: 2.6, tall: 8.4, weave: false },
  top: { kind: 'camisa', color: '#3b3560', sleeve: 'larga', long: 4.4, trim: '#2c2850', cuff: '#ffffff' },
  bottom: { kind: 'largo', color: '#e9e2d2' },
  shoes: { kind: 'zapato', color: '#2c2850', sole: '#1c191d' },
  details: (S) => [ROPA.tira(S, 2, 12.8, 0, 1.3, { color: '#ffffff' }), ...[1, -1].map((s) => ball(S.over(12.6, s * 1.1, 0.9), [0, 0, 0], [0.6, 0.9, 1.1], { color: ROJO, g: 'monio', k: 0.3 }))],
};
const bastonAlto = (arm) => {
  const h = palma(arm);
  const foot = [h[0] + 3.4, 0.4, h[2] + 0.4];
  return [roll(FLOOR, foot, add(h, [0, 1.2, 0]), 0.6, 0.62, { color: '#d9a441', skin: 0.5 }), ball(FLOOR, add(h, [-0.1, 1.9, 0]), 1.25, { color: ROJO, shine: 0.5 })];
};
const valijita = (arm) => {
  const F = joint({ ...FLOOR, o: add(palma(arm), [0, -4.2, 0]) }, [0, 0, 0], { yaw: 0.2 });
  const yuyos = [-1.8, -0.4, 1, 2.2].map((x, i) => roll(F, [x, 1.6, 0], [x * 1.3, 5 + (i % 2) * 1.2, 0.4], 0.7, 0.35, { color: i % 2 ? '#6fcf6a' : '#4fae5c', skin: 0.6 }));
  return [piece(F, (x, y, z) => Math.max(Math.abs(x) - 3.8, Math.abs(y + 0.8) - 2.7, Math.abs(z) - 1.4) - 0.3, 5, { color: '#d8653a', skin: 0.8 }), yuyos];
};

/** El escobero: hace girar la escobita y baila. */
const ESCOBERO = {
  k: 0.98,
  skin: '#a5683f',
  hair: { style: 'rulos', color: '#241a1c', r: 1.5, count: 90 },
  brows: { y: 3.8 },
  hat: { style: 'vincha', color: '#ff7a3c' },
  body: { wide: 0.94, girth: 0.94 },
  top: { kind: 'remera', color: '#ff7a3c', sleeve: 'corta', long: 1.2, paint: (x, y, z) => (Math.abs(z) + (y - 7) * 0.35 < 1.6 ? rgb(AMARILLO) : rgb('#ff7a3c')), sleevePaint: () => rgb('#ff7a3c') },
  bottom: { kind: 'corto', color: '#7a3fb0', long: 0.9 },
  socks: { color: '#ffffff', tall: 5 },
  shoes: { kind: 'zapatilla', color: '#ffffff', sole: '#ffcf2e', accent: '#ff7a3c' },
};
const giraEscoba = (S, i) => {
  const h = palma(S.arms[0]);
  const a = (i / SEIS) * Math.PI * 2;
  const u = [Math.cos(a) * 0.98, Math.sin(a), 0.2];
  return escoba(add(h, u, 9), add(h, u, -11), { stick: '#ffffff', straw: '#ffcf2e', band: '#7a3fb0' });
};

/** La abanderada, con el estandarte (el dibujo es una estrella y una luna, como en los estandartes de antes). */
const ABANDERADA = {
  k: 0.98,
  skin: '#d99a6c',
  hair: { style: 'colita', color: '#3a2620', tie: ROJO },
  lashes: true,
  lips: '#c4505a',
  brows: { y: 3.9 },
  body: { bust: 1, wide: 0.95, girth: 0.92 },
  top: traje('#ffffff', AZUL),
  bottom: { kind: 'largo', color: AZUL },
  shoes: { kind: 'zapatilla', color: '#ffffff', sole: AZUL, accent: AZUL },
  details: (S) => vivos(S, AZUL, AMARILLO),
};
const estandarte = (S, i) => {
  const h = palma(S.arms[0]);
  const t = (i / SEIS) * Math.PI * 2;
  const F = joint({ ...FLOOR, o: add(h, [0, 7.5, 0]) }, [0, 0, 0], { lean: 0.05 * Math.sin(t) });
  const wave = (x, y) => 0.7 * Math.sin(x * 0.34 + t) * ((36 - y) / 24);
  const cara = (x, y) => {
    const luna = Math.hypot(x - 4, y - 28) < 4.6 && Math.hypot(x - 6.2, y - 29.2) > 3.9;
    const a = Math.atan2(y - 21.4, x - 0.4);
    const estrella = Math.hypot(x - 0.4, y - 21.4) < 2.9 * (1 + 0.36 * Math.cos(a * 5 - Math.PI / 2));
    const borde = Math.abs(x) > 9.4 || y > 34.2;
    return rgb(borde || luna || estrella ? AMARILLO : '#7a3fb0');
  };
  return [
    roll(F, [0, -19, 0], [0, 38, 0], 0.56, 0.5, { color: '#e2b441', skin: 0.4 }),
    roll(F, [-11.4, 36, 0.4], [11.4, 36, 0.4], 0.56, 0.56, { color: '#e2b441', skin: 0.4 }),
    ball(F, [0, 39, 0], 1.4, { color: AMARILLO, shine: 0.6 }),
    // El paño termina en flecos.
    piece(F, (x, y, z) => Math.max(Math.abs(x) - 11, y - 36, 15.4 + 1.1 * Math.abs(Math.sin(x * 0.85)) - y, Math.abs(z - 0.8 - wave(x, y)) - 0.5) * 0.8, 17, { mid: [0, 26, 0.8], color: cara, skin: 0.8 }),
  ];
};

// ------------------------------------------------------------- los vecinos que se suman

const VECINO = { ...TAMBORERO, k: 0.98, skin: '#f0c09a', mustache: null, glasses: { color: '#2a2530' }, hat: null, hair: { style: 'pelado', color: '#8a5a3a' }, top: { kind: 'remera', color: '#3fb6f0', sleeve: 'corta', long: 1 }, bottom: { kind: 'largo', color: '#5a4fb0' }, shoes: { kind: 'zapatilla', color: '#ffffff', sole: '#dddddd', accent: '#3fb6f0' }, details: null };
const VECINITA = { ...TAMBORERA, k: 0.76, big: 1.14, skin: '#8f5a3c', earring: null, lips: null, hair: { style: 'colita', color: '#241a1c', tie: '#ff9ac0' }, hat: null, body: { wide: 0.92, girth: 0.92 }, top: { kind: 'vestido', color: '#ff9ac0', sleeve: 'corta', long: 8.4, trim: '#ffffff', cuff: '#ffffff' }, bottom: null, socks: { color: '#ffffff', tall: 3 }, shoes: { kind: 'zapatilla', color: '#ffcf2e', sole: '#ffffff', accent: '#ffffff' }, details: null };
const baila = (alto) => (i) => {
  const t = (i / SEIS) * Math.PI * 2;
  const s = Math.sin(t);
  return paso(i, SEIS, {
    chest: { yaw: 0.05, roll: 0.12 * s, lean: -0.03 },
    arms: [brazo(6.4, alto + 4 * s, 9, 1), brazo(6.4, alto - 4 * s, -8.4, -1)],
    face: { mouth: 'abierta', eyes: 'contentos', browUp: 0.4 },
  }, { lift: 4.4 });
};
const alegre = { mouth: 'sonrisa', eyes: 'contentos' };

/** Cada uno, con los seis cuadros de su paso. */
export const COMPAÑIA = {
  jefe: { ...vueltaDe('jefe', JEFE, (i) => toca(i, SEIS, 'quieto', { face: contento }), conTambor(['#7a3fb0', AMARILLO, CREMA])), ...vueltaDe('llama', JEFE, (i) => toca(i, SEIS, i % 2 ? 'palo' : 'mano', { head: { yaw: 0.5, lean: -0.06 }, face: { mouth: 'grito', brows: 0.6 } }), conTambor(['#7a3fb0', AMARILLO, CREMA])) },
  cuerda: {
    ...vueltaDe('chico', TAMBORERA, (i) => toca(i, SEIS, marca(i), { face: contento }), conTambor(['#18a08f', CREMA, AMARILLO], { s: 0.86 })),
    ...vueltaDe('piano', TAMBORERO, (i) => toca(i, SEIS, marca(i + 3), { face: contento }), conTambor([ROJO, CREMA, '#3b3560'], { s: 1.2 })),
  },
  personajes: {
    ...vueltaDe('mama', MAMA, (i) => paso(i, SEIS, { chest: { roll: 0.08 * Math.sin((i / SEIS) * Math.PI * 2) }, arms: [brazo(8.6, 9.6 + 1.6 * Math.sin((i / SEIS) * Math.PI * 4), 6.6, 1), brazo(4.6, 15, -7.6, -1)], grips: [true, true], face: alegre }), (S, i) => [sombrilla(S.arms[1], '#7a3fb0', i), abanico(S.arms[0])]),
    ...vueltaDe('gramillero', GRAMILLERO, (i) => paso(i, SEIS, { hip: { lean: 0.12 }, chest: { lean: 0.2, roll: 0.06 * Math.sin((i / SEIS) * Math.PI * 4) }, arms: [brazo(10, 6.4 + 1.2 * Math.sin((i / SEIS) * Math.PI * 4), 5.4, 1), brazo(-2, 1.4, -7.6, -1)], grips: [true, true], face: alegre }), (S) => [bastonAlto(S.arms[0]), valijita(S.arms[1])]),
    ...vueltaDe('escobero', ESCOBERO, (i) => paso(i, SEIS, { arms: [brazo(9.4, 13.6, 7, 1), brazo(-4.4, 14.6, -9, -1)], grips: [true, false], face: { mouth: 'abierta', brows: 0.3 } }, { lift: 5 }), giraEscoba),
    ...vueltaDe('bandera', ABANDERADA, (i) => paso(i, SEIS, { arms: [brazo(7, 9, 3.6, 1), brazo(6.6, 5, -1.6, -1)], grips: [true, true], face: contento }), estandarte),
  },
  vecinos: {
    ...vueltaDe('vecino', VECINO, baila(14)),
    ...vueltaDe('vecinita', VECINITA, baila(17)),
  },
};

/** Para el mapa, el barrio y la llamada. */
export const RETRATO = () => muneco(YO, toca(1, PASOS, 'palo', { face: { mouth: 'abierta', brows: 0.4 } }), mio);
