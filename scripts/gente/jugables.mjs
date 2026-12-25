// Los personajes que se juegan y salen de este motor: cómo es cada uno, qué lleva y cómo se mueve.
// Los que ya venían dibujados (el pibe y las dos nenas) están en scripts/sprites. Todos inventados.
import { mixColor } from '../plastilina/plastilina.mjs';
import { bandolera, cordon, escoba, palma, pico } from './cosas.mjs';
import { add, at, ball, block, boneFrame, darker, drum, FLOOR, joint, PARADO, rgb, ring, ROPA, sub } from './muneco.mjs';
import { perro, PERROS } from './perros.mjs';
import { con, cuadros } from './poses.mjs';
import { barrer, flores, PORTERO } from './vecinos.mjs';

// ---------------------------------------------------------------------------
// La Corredora
// ---------------------------------------------------------------------------

/** El reloj cronómetro, en la muñeca del brazo de este lado. */
const cronometro = (S) => {
  const { frame: F } = S.arms[0];
  const W = joint(F, [0, -1.1, 0], {});
  return [ring(W, [0, 0, 0], 1.62, 0.62, { color: '#22232b', skin: 0.4 }), drum(joint(W, [0.4, 0, 1.75], { roll: Math.PI / 2 }), [0, 0, 0], 1.35, 0.42, 0.25, { color: (x, y, z) => (Math.hypot(x, z) < 1 ? [0.93, 0.95, 0.9] : [1, 0.79, 0.2]), shine: 0.6, skin: 0.2 })];
};

export const CORREDORA = {
  k: 0.79,
  big: 1.09,
  skin: '#c98d62',
  hair: { style: 'colita', color: '#3a241a', tie: '#ff8a1f' },
  brows: { r: 0.5, y: 3.7 },
  lashes: true,
  cheeks: 0.45,
  nose: { r: 1.2 },
  hat: { style: 'vincha', color: '#ff8a1f' },
  body: { wide: 0.86, girth: 0.86, shoulders: 0.88, hips: 0.92 },
  top: { kind: 'musculosa', color: '#22b8a8', sleeve: 'nada', long: 0.6, trim: '#ffffff', paint: null },
  bottom: { kind: 'calza', color: '#2b3a75', stripe: '#ff8a1f', long: 0.55 },
  socks: { color: '#ffffff', tall: 1.6 },
  shoes: { kind: 'zapatilla', color: '#ff5d8f', sole: '#ffffff', accent: '#ffffff' },
  details: (S) => [ROPA.tira(S, 0.4, 12.6, 3.1, 0.4, { color: '#ffffff' }), ROPA.tira(S, 0.4, 12.6, -3.1, 0.4, { color: '#ffffff' })],
  wears: cronometro,
};

// ---------------------------------------------------------------------------
// La Vieja de la Manguera
// ---------------------------------------------------------------------------

/** Vestido floreado con delantal: adelante, hasta la cintura y con pechera. */
const conDelantal = (dress, apron, edge) => {
  const [a, e] = [rgb(apron), rgb(edge)];
  return (x, y, z) => {
    const u = Math.atan2(z, x) * 5.2;
    // La pechera es más angosta que la falda.
    const half = y > 4.8 ? 2.7 : 5 + 0.12 * Math.max(0, 3 - y);
    const inside = Math.min(half - Math.abs(u), 10.6 - y, y + 8.6);
    if (inside < 0) return dress(x, y, z);
    if (inside < 0.55) return e;
    // Un bolsillo, con su ribete.
    if (Math.abs(u) < 2.6 && y > -3.4 && y < 1.2) return Math.min(2.6 - Math.abs(u), y + 3.4, 1.2 - y) < 0.4 ? e : mixColor(a, e, 0.12);
    return a;
  };
};

/** El rollo de manguera colgado del hombro, y la punta en la mano de este lado, siempre lista. */
const mangueraAlHombro = (S, { color = '#3f9a55' } = {}) => {
  const hand = palma(S.arms[0]);
  const nozzle = pico(S.arms[0]);
  const F = joint(S.chest, [-1.2, 6.4, -1], { yaw: 0.1, lean: -0.1 });
  // Tres vueltas cruzadas: del hombro del otro lado a la cadera de este.
  const loop = (grow, dx) => {
    const spots = Array.from({ length: 13 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      return at(F, dx + s * (5.6 + grow), c * (8.4 + grow), -c * 5.4 + Math.abs(s) * 0.2);
    });
    return cordon(spots, 0.8, { color: grow > 0.5 ? darker(color, 0.1) : color, g: `rollo${dx}`, shine: 0.35, k: 0.2 }, 3);
  };
  const back = add(hand, sub(hand, nozzle), 0.16);
  return [
    loop(0, 0),
    loop(0.7, -1.3),
    drum(boneFrame(hand, nozzle), [0, 1.4, 0], 0.95, 2, 0.3, { color: '#d9a93f', shine: 0.5, skin: 0.3 }),
    drum(boneFrame(hand, nozzle), [0, 3.9, 0], 0.72, 0.9, 0.2, { color: '#a87c28', shine: 0.5, skin: 0.3 }),
    cordon([back, add(back, [-3, -2.6, 1.2]), at(S.pelvis, -2.4, 0.4, 7.4), at(F, -5.4, -4.6, 4.4)], 0.78, { color, g: 'manguera', shine: 0.35 }, 6),
  ];
};

export const MARTA = {
  k: 0.93,
  big: 1.05,
  skin: '#f0c1a0',
  hair: { style: 'rodete', color: '#e2dde4', tie: '#d9507f' },
  brows: { color: '#b4acb8', r: 0.55, y: 3.8 },
  lashes: true,
  lips: '#cf4a5c',
  cheeks: 0.65,
  earring: '#f3cf5a',
  nose: { r: 1.4 },
  body: { belly: 1.3, bust: 1.5, wide: 1.04 },
  top: { kind: 'vestido', color: '#6fae58', sleeve: 'corta', long: 9.4, trim: '#5a9446', cuff: '#d6efc4', paint: conDelantal(flores('#6fae58', ['#ffffff', '#ffe08a'], { size: 0.85, step: 3 }), '#fbf1da', '#e8a0b4'), sleevePaint: flores('#6fae58', ['#ffffff', '#ffe08a'], { size: 0.85, step: 3 }) },
  bottom: null,
  socks: { color: '#e9c7a4', tall: 9 },
  shoes: { kind: 'zapatilla', color: '#f6f1e8', sole: '#ffffff', accent: '#6fae58' },
  details: (S) => ROPA.cuello(S, '#fbf1da'),
  wears: mangueraAlHombro,
};

// ---------------------------------------------------------------------------
// El Paseador de Perros
// ---------------------------------------------------------------------------

/** Las manijas de las correas, en la mano de este lado (las correas las dibuja el juego hasta cada perro). */
const manijas = (S) => {
  const h = palma(S.arms[0]);
  return ['#c4507a', '#b8342e'].map((color, i) => ring(joint({ ...FLOOR, o: add(h, [-0.5 - i * 0.5, -0.6 - i * 0.7, 0.8 + i * 0.7]) }, [0, 0, 0], { roll: 1.1 - i * 0.5, lean: 0.4 * i }), [0, 0, 0], 1.75, 0.36, { color, skin: 0.4 }));
};

export const PASEADOR = {
  k: 1,
  skin: '#c98d62',
  hair: { style: 'rulos', color: '#33211a', r: 1.5, count: 90 },
  brows: { y: 3.6 },
  cheeks: 0.35,
  hat: { style: 'gorra', color: '#3f9150', visor: '#2f6f3d' },
  body: { wide: 0.97, girth: 0.96 },
  top: { kind: 'campera', color: '#ee8a35', sleeve: 'larga', long: 1, cuff: '#c4661f', trim: '#c4661f' },
  bottom: { kind: 'largo', color: '#565b74' },
  shoes: { kind: 'zapatilla', color: '#f6f1e8', sole: '#ffffff', accent: '#3f9150' },
  details: (S) => [ROPA.cierre(S, '#ffe6c8', -0.4, 12.8), ROPA.cuello(S, '#d8762a')],
  // El bolsito de los premios.
  wears: (S) => [bandolera(S, { color: '#3f7a94', side: 1, size: [1.4, 1.9, 2.5], low: 0.9 }), manijas(S)],
};

// ---------------------------------------------------------------------------
// El Policía
// ---------------------------------------------------------------------------

/** El silbato: colgado del cuello o, con `soplando`, en la boca. */
const silbato = (S, soplando = false) => {
  const metal = { color: '#d9dde6', shine: 0.9, skin: 0.2, g: 'silbato', k: 0.3 };
  const F = soplando ? joint(S.head, [7.6, -4.9, 0], { lean: 0.1 }) : joint(S.over(7.4, 2.6, 0.7), [0, 0, 0], { lean: 1.2 });
  const cord = soplando ? [at(F, 1.4, -0.6, 0), S.over(9.5, 1.8, 0.6).o, S.over(12.4, 2.7, 0.4).o] : [at(F, 0, 0.6, 0), S.over(10.2, 2.4, 0.4).o, S.over(13, 1.9, 0.4).o];
  return [ball(F, [1.5, -0.35, 0], [1.15, 1.1, 0.85], metal), block(F, [0.2, 0.25, 0], [1.2, 0.42, 0.6], 0.25, metal), ball(F, [1.5, -0.2, 0.75], [0.4, 0.4, 0.25], { color: '#3a3a44' }), cordon(cord, 0.26, { color: '#c23a32', g: 'cordon' }, 5)];
};

/** Charreteras, la chapa del pecho y un bolsillo. */
const uniforme = (S) => [
  ROPA.corbata(S, '#22305e'),
  ROPA.cuello(S, '#bcd9f4'),
  ROPA.bolsillo(S, 9, -2.9, '#97bfe6'),
  ball(S.over(10.2, 4.8, 0.15), [0, 0, 0], [0.45, 1.25, 1.05], { color: '#f0c545', shine: 0.8, skin: 0.4 }),
  ROPA.cinto(S, 1.2, '#1d1c26', '#e8c04a'),
  ...[1, -1].map((s) => block(joint(S.chest, [0.1, 14.7, s * 4.3], { roll: s * 0.42 }), [0, 0, 0], [1.15, 0.42, 1.9], 0.3, { color: '#22305e', skin: 0.5 })),
];

export const AGENTE = {
  k: 1.02,
  skin: '#e6b48e',
  hair: { style: 'corto', color: '#2c1f19' },
  brows: { r: 0.7, y: 3.4 },
  face: { jaw: 1.05, chin: 0.8 },
  hat: { style: 'plato', color: '#2f417c', band: '#1b2547' },
  gloves: '#fdfaf2',
  body: { belly: 0.6, wide: 1.02 },
  top: { kind: 'camisa', color: '#a5cbf0', sleeve: 'larga', long: 0.2, cuff: '#8db6de' },
  bottom: { kind: 'largo', color: '#2f3f74' },
  shoes: { kind: 'zapato', color: '#2c2830', sole: '#16141a' },
  details: uniforme,
};

// ---------------------------------------------------------------------------
// Todos, con sus poses
// ---------------------------------------------------------------------------

/** El cuadro es amplio (después se recorta): entran la escoba, los brazos en alto y la cola de pelo al viento. */
const CUADRO = { size: [84, 76], cx: 38 };
const mano = (hand, pole) => ({ hand, pole });

/** Roberto, el mismo de la puerta del edificio, con zapatillas claras: en los zapatos marrones no se notaría el barro. */
export const ROBERTO = { ...PORTERO, shoes: { kind: 'zapatilla', color: '#eef1f4', sole: '#ffffff', accent: '#2f4672' } };
/** Con la escoba en el poder; el resto del tiempo, las manos libres. */
const escobazo = barrer(0.92, ROBERTO);

export const JUGABLES = {
  runner: {
    look: CORREDORA,
    ...CUADRO,
    walk: 40,
    run: 78,
    frames: cuadros({
      k: CORREDORA.k,
      walk: { distance: 40, lift: 3, arms: 0.8 },
      run: { distance: 78, lean: 0.3, arms: 1.05 },
      cara: { mouth: 'sonrisa' },
      espera: { arms: [mano([3.4, 3.4, 8.6], [-0.9, 0, 0.8]), { swing: 0.1, out: 0.16, bend: 0.3 }], grips: [true, true] },
      poder: {
        // El pique: bien inclinada, con la zancada larga.
        hip: { yaw: 0.34, lean: 0.34, high: 16.6 },
        chest: { yaw: 0.3, lean: 0.3 },
        head: { yaw: 0.8, lean: 0.12 },
        feet: [{ x: 8.6, y: 5.6, z: 1.8, pitch: 0.2, yaw: 0.1 }, { x: -13, y: 0, z: -1.6, pitch: 1.05, yaw: 0 }],
        arms: [{ swing: -1.25, bend: 1.2, out: 0.18 }, { swing: 1.05, bend: 1.7, out: 0.16 }],
        grips: [true, true],
        face: { mouth: 'sonrisa', brows: 0.85 },
        sway: 2.6,
      },
    }),
  },
  portero: {
    look: ROBERTO,
    ...CUADRO,
    walk: 36,
    run: 66,
    frames: {
      ...cuadros({ k: 1, walk: { distance: 36 }, run: { distance: 66, lean: 0.24 }, cara: { mouth: 'recta' }, espera: { arms: [mano([2.8, 3, 9.4], [-0.9, 0, 0.8]), { swing: 0.1, out: 0.16, bend: 0.25 }], grips: [true, false] } }),
      special0: escobazo.pose,
    },
    cosas: (S, frame) => (frame === 'special0' ? escobazo.cosas(S) : null),
  },
  vieja: {
    look: MARTA,
    ...CUADRO,
    walk: 34,
    run: 58,
    frames: cuadros({
      k: MARTA.k,
      walk: { distance: 34, lift: 2.4, arms: 0.5, slump: 0.04 },
      run: { distance: 58, lean: 0.2, arms: 0.85, lift: 0.62 },
      cara: { mouth: 'sonrisa' },
      poder: {
        hip: { yaw: 0.4, lean: -0.08, x: -0.8 },
        chest: { yaw: 0.05, lean: -0.05 },
        feet: [{ x: 3.4, z: 2.6, yaw: 0.35 }, { x: -3.6, z: -2.3, yaw: 0.2 }],
        arms: [mano([9.4, 8.6, 3], [-0.4, -1, 0.5]), mano([6.4, 7, -1.4], [-0.4, -1, -0.6])],
        grips: [true, true],
        face: { mouth: 'abierta', brows: 0.7 },
      },
      todo: (pose, name) => {
        // Con el vestido puesto no levanta tanto la rodilla.
        const [foot, other] = pose.feet;
        if (/^(win1|jumpUp)/.test(name)) return { ...pose, feet: [{ ...foot, x: foot.x * 0.62, y: foot.y * 0.42 }, other] };
        // La punta de la manguera va siempre en la mano, apuntando para adelante.
        return /^(special|stepLook|win0)/.test(name) ? pose : { ...pose, arms: [mano([6.6, 5.8 + (pose.sway ?? 0) * 0.15, 5], [-0.6, -1, 0.5]), pose.arms[1]], grips: [true, pose.grips?.[1]] };
      },
    }),
  },
  paseador: {
    look: PASEADOR,
    ...CUADRO,
    walk: 36,
    run: 66,
    frames: cuadros({
      k: 1,
      walk: { distance: 36 },
      run: { distance: 66 },
      cara: { mouth: 'sonrisa' },
      poder: {
        // ¡Busquen!: señala para adelante.
        hip: { yaw: 0.42, lean: 0.06 },
        chest: { yaw: 0.02, lean: 0.12 },
        head: { yaw: 0.8, lean: 0.1 },
        feet: [{ x: 4, z: 2.4, yaw: 0.3 }, { x: -4, z: -2.2, yaw: 0.2, pitch: 0.3 }],
        arms: [{}, mano([13.6, 12.4, -5.4], [0, -1, -0.4])],
        face: { mouth: 'abierta', browUp: 0.4 },
      },
      // La mano de este lado lleva las correas, un poco para atrás: los perros lo siguen.
      todo: (pose, name) => (/^(stepLook|win|jumpUp)/.test(name) ? pose : { ...pose, arms: [mano([-3.8, 3.6 + (pose.sway ?? 0) * 0.12, 7], [-0.8, -0.6, 0.6]), pose.arms[1]], grips: [true, pose.grips?.[1]] }),
    }),
  },
  policia: {
    look: AGENTE,
    ...CUADRO,
    walk: 37,
    run: 68,
    frames: cuadros({
      k: AGENTE.k,
      walk: { distance: 37, lean: 0.03 },
      run: { distance: 68, lean: 0.2 },
      cara: { mouth: 'sonrisa' },
      espera: { arms: [mano([-3.4, 3.4, 7.6], [-0.9, -0.3, 0.8]), mano([-3, 3.2, -7.4], [-0.9, -0.3, -0.8])], grips: [true, true] },
      poder: {
        // ¡Alto!: una mano adelante y la otra en alto, soplando el silbato.
        hip: { yaw: 0.5, lean: -0.04 },
        chest: { yaw: 0.05, lean: -0.04 },
        head: { yaw: 0.86, lean: -0.06 },
        feet: [{ x: 2.4, z: 2.6, yaw: 0.4 }, { x: -2.4, z: -2.3, yaw: 0.2 }],
        arms: [mano([-5.4, 23, 6.8], [-0.7, -0.5, 0.6]), mano([12.2, 13.4, -5], [0, -1, -0.5])],
        grips: [false, false],
        face: { mouth: 'o', brows: 0.8 },
      },
    }),
    cosas: (S, frame) => silbato(S, frame === 'special0'),
  },
};

// ---------------------------------------------------------------------------
// Los retratos de la pantalla de elegir
// ---------------------------------------------------------------------------

/** Corre unas piezas de lugar (un perro al lado de su paseador). */
const correrPiezas = (pieces, [dx, dy, dz]) =>
  pieces.flat(9).filter(Boolean).map((p) => {
    const move = (fn) => (x, y, z) => fn(x - dx, y - dy, z - dz);
    return { ...p, f: move(p.f), paint: move(p.paint), local: move(p.local), c: [p.c[0] + dx, p.c[1] + dy, p.c[2] + dz] };
  });

/** Don Tito, el vecino desconfiado: pelado, bigote gris, cárdigan y pantuflas. Por ahora sólo se ve su silueta. */
export const TITO = {
  k: 0.97,
  skin: '#e8b08a',
  hair: { style: 'pelado', color: '#bdb7b2' },
  brows: { color: '#9d9690', r: 0.8, y: 3.2 },
  mustache: { color: '#c9c3bd', w: 3.2, r: 1 },
  lids: 0.3,
  body: { belly: 1.6, wide: 1.03 },
  top: { kind: 'campera', color: '#7a8f5a', sleeve: 'larga', long: 1.6 },
  bottom: { kind: 'largo', color: '#5f6270' },
  shoes: { kind: 'pantufla', color: '#8a4a5a', sole: '#d9cfc0', accent: '#8a4a5a' },
  details: (S) => [ROPA.botones(S, '#e9dcc0', 4, 1, 9.6), ROPA.cuello(S, '#f1ead9')],
};

const posando = (over) => con({ ...PARADO, sway: 0.2 }, over);

/** look → { look, pose, cosas }: de cuerpo entero, posando. */
export const RETRATOS = {
  runner: {
    look: CORREDORA,
    pose: posando({ arms: [mano([1.6, 2.8, 9], [-0.9, 0.1, 0.8]), mano([-0.4, 2.8, -8.8], [-0.9, 0.1, -0.8])], grips: [true, true], head: { yaw: 1, roll: 0.05 }, feet: [{ x: 1.8, z: 3.1, yaw: 0.6 }, { x: -1.6, z: -2.7, yaw: 0.2 }], face: { mouth: 'abierta', browUp: 0.3 } }),
  },
  portero: {
    look: ROBERTO,
    pose: posando({ arms: [{ swing: 0.42, bend: 0.72, out: 0.26 }, mano([-0.6, 2.8, -8.8], [-0.9, 0.1, -0.8])], grips: [true, true], head: { yaw: 0.98 }, face: { mouth: 'sonrisa' } }),
    cosas: (S) => {
      const h = palma(S.arms[0]);
      return escoba([h[0] + 3.2, h[1] + 9.4, h[2] + 0.4], [h[0] - 1.2, 0.2, h[2] + 0.9]);
    },
  },
  vieja: {
    look: MARTA,
    pose: posando({ arms: [mano([8, 11.6, 5.2], [-0.5, -1, 0.6]), mano([-0.4, 2.8, -8.8], [-0.9, 0.1, -0.8])], grips: [true, true], head: { yaw: 1, lean: -0.03 }, feet: [{ x: 1.6, z: 3, yaw: 0.55 }, { x: -1.6, z: -2.6, yaw: 0.2 }], face: { mouth: 'sonrisa', brows: 0.35 } }),
  },
  paseador: {
    look: PASEADOR,
    pose: posando({ arms: [{ swing: 0.5, bend: 0.8, out: 0.3 }, { swing: 0.12, out: 0.18, bend: 0.3 }], grips: [true, false], head: { yaw: 0.98 }, face: { mouth: 'abierta', browUp: 0.3 } }),
    cosas: (S) => {
      // Con uno de sus perros, atado.
      const spots = {};
      const dog = correrPiezas(perro(PERROS.chico, { wag: 0.6 }, spots), [15, 0, 4]);
      const [x, y, z] = [spots.collar[0] + 15, spots.collar[1], (spots.collar[2] ?? 0) + 4];
      const h = palma(S.arms[0]);
      return [dog, cordon([h, [(h[0] + x) / 2, (h[1] + y) / 2 - 3.4, (h[2] + z) / 2 + 1], [x, y, z]], 0.4, { color: '#c4507a', g: 'correa' }, 7)];
    },
  },
  policia: {
    look: AGENTE,
    // La venia.
    pose: posando({ arms: [mano([-0.4, 2.8, 8.9], [-0.9, 0.1, 0.8]), mano([5.6, 21.4, -6.2], [0.5, -0.4, -1])], grips: [true, false], head: { yaw: 0.98, lean: -0.04 }, face: { mouth: 'sonrisa' } }),
    cosas: (S) => silbato(S),
  },
  neighbor: {
    look: TITO,
    // De brazos cruzados, mirando de reojo.
    pose: posando({ arms: [mano([6.4, 7.6, -2], [-0.2, -1, 1]), mano([6.8, 8.8, 2.4], [-0.2, -1, -1])], grips: [true, true], head: { yaw: 0.7, lean: 0.06 }, face: { mouth: 'recta', brows: 0.8, gaze: [0.7, 0], lids: 0.36 } }),
  },
};
