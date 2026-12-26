// Quién es quién en el barrio: cómo es cada uno y qué hace. Todos inventados.
import { hash, lerp, mixColor, smooth } from '../plastilina/plastilina.mjs';
import { auriculares } from './cabeza.mjs';
import { bandeja, bandolera, baston, bolsaTela, camara, celular, changuito, correa, escoba, guitarra, llaves, maletin, manguera, matear, mochila } from './cosas.mjs';
import { armar, at, ball, caminar, darker, FLOOR, into, joint, lighter, PARADO, rgb, ring, roll, ROPA } from './muneco.mjs';

// ---------------------------------------------------------------------------
// Telas
// ---------------------------------------------------------------------------

/** Florcitas repartidas por la tela: cada una con sus pétalos. */
export const flores = (base, petals, { size = 1, step = 3.4, center = '#ffd95a', leaf = null } = {}) => {
  const [b, p, c] = [rgb(base), petals.map(rgb), rgb(center)];
  return (x, y, z) => {
    // La tela se piensa desplegada: el giro alrededor del cuerpo y la altura.
    const u = Math.atan2(z, x) * 5.2;
    const j = Math.floor(y / step);
    const i = Math.floor(u / step + (j % 2 ? 0.5 : 0));
    let out = b;
    for (let dj = -1; dj <= 1; dj++) {
      for (let di = -1; di <= 1; di++) {
        const jj = j + dj;
        const ii = i + di;
        const cx = (ii + 0.5 - (((jj % 2) + 2) % 2 ? 0.5 : 0) + (hash(ii, jj, 3) - 0.5) * 0.34) * step;
        const cy = (jj + 0.5 + (hash(ii, jj, 4) - 0.5) * 0.34) * step;
        const dx = u - cx;
        const dy = y - cy;
        const d = Math.hypot(dx, dy);
        const r = size * (0.78 + 0.24 * Math.cos(Math.atan2(dy, dx) * 5 + hash(ii, jj, 6) * 6));
        const tone = p[Math.floor(hash(ii, jj, 5) * p.length)];
        if (leaf && Math.hypot(dx - size * 1.1, dy + size * 0.9) < size * 0.5) out = rgb(leaf);
        out = mixColor(out, tone, smooth(r + 0.1, r - 0.1, d));
        out = mixColor(out, c, smooth(0.36 * size, 0.24 * size, d));
      }
    }
    return out;
  };
};

/** Lunares. */
export const lunares = (base, dot, { r = 0.55, step = 2.5 } = {}) => {
  const [b, d] = [rgb(base), rgb(dot)];
  return (x, y, z) => {
    const u = Math.atan2(z, x) * 5.2;
    const j = Math.round(y / step);
    const off = ((j % 2) + 2) % 2 ? 0.5 : 0;
    const i = Math.round(u / step - off);
    return mixColor(b, d, smooth(r + 0.1, r - 0.1, Math.hypot(u - (i + off) * step, y - j * step)));
  };
};

/** Cuadrillé. */
export const cuadros = (base, line, { step = 3.2, w = 0.5 } = {}) => {
  const [b, l] = [rgb(base), rgb(line)];
  return (x, y, z) => {
    const u = Math.atan2(z, x) * 5.2;
    const band = (v) => smooth(w + 0.12, w - 0.12, Math.abs((((v % step) + step) % step) - step / 2));
    return mixColor(b, l, 0.55 * band(u) + 0.4 * band(y));
  };
};

// ---------------------------------------------------------------------------
// Poses de lo que hacen
// ---------------------------------------------------------------------------

const TAU = Math.PI * 2;
const quieto = (over = {}) => ({ ...PARADO, ...over });
/** Parado respirando: el pecho sube y baja apenas. */
const respira = (t, over = {}) => quieto({ hip: { yaw: 0.5, y: -0.12 * t }, head: { yaw: 0.86, y: -0.16 * t }, chest: { yaw: 0.06, lean: 0.02 + 0.015 * t }, ...over });

/** Vuelta entera de caminar en `n` cuadros: { walk0: pose, ... }. */
export const vuelta = (n, make, extra = {}) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`walk${i}`, { pose: make(i / n), ...extra, t: i / n }]));

/**
 * Barrer: el palo pasa de atrás hacia adelante. `t` va de 0 (la escoba atrás) a 1 (adelante).
 * Las manos se acomodan al palo.
 */
export function barrer(t, look) {
  const reach = lerp(6.5, 17.5, t);
  const lift = 0.2 + 1.6 * smooth(0.8, 1, t) * 0;
  const pose = {
    hip: { yaw: 0.55 + 0.12 * t, lean: 0.06, x: lerp(-0.5, 0.7, t) },
    chest: { yaw: 0.05 + lerp(-0.16, 0.2, t), lean: lerp(0.08, 0.2, t) },
    head: { yaw: 0.8, lean: 0.2, x: lerp(-0.2, 0.4, t) },
    feet: [{ x: -2.6, z: 2.6, yaw: 0.45, pitch: 0.25 * t }, { x: 3, z: -2.2, yaw: 0.2 }],
    arms: [],
    grips: [true, true],
    face: { gaze: [0.3, -0.6], mouth: 'recta' },
  };
  const top = [lerp(3.4, 7.2, t), 37, 6];
  const foot = [reach, lift, 6.4];
  pose.arms = [{ hand: [0, 0, 0] }, { hand: [0, 0, 0] }];
  const S = armar(pose, { k: look.k ?? 1 });
  const on = (d) => {
    const l = Math.hypot(foot[0] - top[0], foot[1] - top[1], foot[2] - top[2]);
    const p = [0, 1, 2].map((n) => lerp(top[n], foot[n], d / l));
    return into(S.chest, [p[0] - 1.2, p[1] - 0.5, p[2] - 0.6]);
  };
  pose.arms = [{ hand: on(16), pole: [-1, -0.5, 0.5] }, { hand: on(6.5), pole: [-0.5, -1, -0.8] }];
  return { pose, cosas: () => escoba(top, foot) };
}

/** Saludar con la mano de este lado; con la otra sostiene la escoba, si tiene. */
function saludar(t, { broom = false, mouth = 'abierta' } = {}) {
  const pose = quieto({
    head: { yaw: 0.95, roll: 0.06 },
    face: { mouth, eyes: undefined, browUp: 0.4 },
    // Con la mano del otro lado: queda al costado de la cara y no la tapa.
    arms: [{ swing: 0.3, bend: 0.7, out: 0.22 }, { hand: [8.6 + t * 1.6, 20.4 - Math.abs(t) * 0.7, -8.4 - t * 0.8], pole: [0.1, -1, -0.8] }],
    grips: [broom, false],
  });
  return {
    pose,
    cosas: broom
      ? (S) => {
          const h = at(S.arms[0].frame, 0.5, 1.6, 0);
          return escoba([h[0] - 0.6, h[1] + 12, h[2] + 0.4], [h[0] + 1.2, 0.2, h[2] + 0.9]);
        }
      : null,
  };
}

// ---------------------------------------------------------------------------
// El elenco
// ---------------------------------------------------------------------------

/** Roberto, el portero: campera de trabajo, gorra azul y bigote. */
export const PORTERO = {
  skin: '#e0a077',
  hair: { style: 'corto', color: '#2b2320' },
  brows: { y: 3.5 },
  mustache: {},
  hat: { style: 'gorra', color: '#2f4672' },
  body: { belly: 1.3, wide: 1.02 },
  top: { kind: 'campera', color: '#86a3ba', sleeve: 'larga', long: 1.8 },
  bottom: { kind: 'largo', color: '#33456a' },
  shoes: { kind: 'zapato', color: '#4a342c', sole: '#2a2224' },
  details: (S) => [ROPA.cierre(S, '#ece7db', -1.2, 12.6), ROPA.cuello(S, '#7591a8'), ROPA.bolsillo(S, 8.8, 2.7, '#7894aa'), llaves(S)],
};

/** Ramón, el suplente (cuando Roberto juega): campera caqui y boina. */
export const PORTERO_ALT = {
  ...PORTERO,
  skin: '#e6b48c',
  hair: { style: 'corto', color: '#6b5138' },
  mustache: null,
  stubble: 0.35,
  hat: { style: 'boina', color: '#7a5434' },
  body: { belly: 0.5 },
  top: { ...PORTERO.top, color: '#c7ac78' },
  bottom: { kind: 'largo', color: '#5d4c3c' },
  details: (S) => [ROPA.cierre(S, '#8a6c44', -1.2, 12.6), ROPA.cuello(S, '#b5996a'), ROPA.bolsillo(S, 8.8, 2.7, '#b89c6c'), llaves(S)],
};

/** La vecina que riega: batón floreado, ruleros y pantuflas. */
export const SENORA = {
  k: 0.93,
  big: 1.05,
  skin: '#efb893',
  hair: { style: 'ruleros', color: '#7a4a34' },
  brows: { r: 0.45, y: 3.9 },
  lashes: true,
  lips: '#cf4f62',
  cheeks: 0.6,
  earring: '#f3cf5a',
  nose: { r: 1.25 },
  body: { belly: 1.5, bust: 1.6, wide: 1.06, girth: 1.02 },
  top: { kind: 'vestido', color: '#ea7f9c', sleeve: 'corta', long: 10.4, trim: '#fff1ea', cuff: '#fff1ea', paint: flores('#ea7f9c', ['#fff4ee', '#ffd9e2'], { size: 1.05, step: 3.9 }) },
  bottom: null,
  shoes: { kind: 'pantufla', color: '#6fb3dc', sole: '#e8e2d6', accent: '#ffffff' },
  details: (S) => [ROPA.botones(S, '#fff1ea', 5, 0.6, 11.8), ROPA.cuello(S, '#fff1ea')],
};

/** La dueña de Toby: colita, campera roja y la correa vacía en la mano. */
export const DUENA = {
  k: 0.97,
  skin: '#c98a5e',
  hair: { style: 'colita', color: '#2c1d18', tie: '#ffd23f' },
  brows: { r: 0.45, y: 3.9 },
  lashes: true,
  lips: '#b8434e',
  earring: '#f3cf5a',
  nose: { r: 1.15 },
  body: { bust: 1, wide: 0.93, girth: 0.92, shoulders: 0.93 },
  top: { kind: 'campera', color: '#d9483b', sleeve: 'larga', long: 0.8 },
  bottom: { kind: 'largo', color: '#46689f' },
  shoes: { kind: 'zapatilla', color: '#f3efe6', sole: '#ffffff', accent: '#d9483b' },
  details: (S) => [ROPA.cierre(S, '#ffd9c9', -0.4, 12.8), ROPA.cuello(S, '#c23c31')],
};

/** El paseador de perros que anda por el barrio: gorra roja y riñonera. */
export const PASEADOR_NPC = {
  k: 1.0,
  skin: '#e0a57c',
  hair: { style: 'corto', color: '#4a2e1f' },
  stubble: 0.3,
  brows: { y: 3.6 },
  hat: { style: 'gorra', color: '#e0a83a' },
  body: { wide: 0.96, girth: 0.95 },
  top: { kind: 'remera', color: '#4f9a5b', sleeve: 'corta', long: 1 },
  bottom: { kind: 'largo', color: '#4a639c' },
  shoes: { kind: 'zapatilla', color: '#f3efe6', sole: '#ffffff', accent: '#4f9a5b' },
  wears: (S) => bandolera(S, { color: '#a8482f', side: 1, size: [1.4, 1.9, 2.6], low: 1.2 }),
};

/** La señora del changuito: rulos grises, tapado violeta y anteojos. */
export const CHANGUITO = {
  k: 0.92,
  big: 1.05,
  skin: '#f0bd9b',
  hair: { style: 'rulos', color: '#cfc9cf', r: 1.7, count: 100 },
  brows: { color: '#a9a2a8', r: 0.45, y: 4 },
  lids: 0.2,
  lips: '#b6536a',
  cheeks: 0.5,
  earring: '#f4f0ea',
  glasses: { color: '#8a3f5c', r: 2.6 },
  nose: { r: 1.3 },
  body: { belly: 1.4, bust: 1.3, wide: 1.04 },
  top: { kind: 'vestido', color: '#8a5aa8', sleeve: 'larga', long: 10.8, trim: '#6f4589', paint: lunares('#8a5aa8', '#f0d2ec', { r: 0.6, step: 2.8 }) },
  bottom: null,
  socks: { color: '#d8a98a', tall: 8 },
  shoes: { kind: 'zapato', color: '#5a3a30', sole: '#33241f' },
  details: (S) => [ROPA.botones(S, '#f5dff2', 5, 0.4, 11.8), ROPA.cuello(S, '#6f4589')],
};

/** El turista: sombrero de paja, camisa de palmeras, medias con sandalias y cámara. */
export const TURISTA = {
  k: 1.03,
  skin: '#f3b090',
  cheeks: 0.9,
  hair: { style: 'corto', color: '#d9a94f' },
  brows: { color: '#b98a3a', y: 3.7 },
  nose: { r: 1.6, color: '#e2604a' },
  hat: { style: 'ala', color: '#ecd296', band: '#3f8f9a' },
  body: { belly: 1.6, wide: 1.02 },
  top: { kind: 'camisa', color: '#f58a2c', sleeve: 'corta', long: 1.6, paint: flores('#f58a2c', ['#ffe25a', '#fff0c8'], { size: 1.3, step: 4.4, center: '#d8472f', leaf: '#3f9a6a' }) },
  bottom: { kind: 'corto', color: '#cfb784', long: 0.95 },
  socks: { color: '#f7f3ea', tall: 4.6 },
  shoes: { kind: 'sandalia', color: '#7a5232', sole: '#4a3324' },
  details: (S) => [ROPA.botones(S, '#fff3cf', 4, 1, 11), ROPA.cuello(S, '#f59a44'), camara(S)],
};

/** El que va con el celular: buzo mostaza, auriculares y mochila. No ve nada. */
export const CELULAR = {
  k: 0.96,
  skin: '#d99a70',
  hair: { style: 'rulos', color: '#33231d', r: 1.85, count: 90 },
  brows: { y: 3.9 },
  lids: 0.3,
  body: { wide: 0.93, girth: 0.95, shoulders: 0.95 },
  top: { kind: 'buzo', color: '#e6b23a', sleeve: 'larga', long: 1.4 },
  bottom: { kind: 'largo', color: '#4b4f63' },
  shoes: { kind: 'zapatilla', color: '#5a9fd4', sole: '#ffffff', accent: '#ffffff' },
  details: (S) => [ROPA.cuello(S, '#cf9c2c'), ROPA.bolsillo(S, 2.6, 0, '#d3a02f', [1.7, 3])],
  wears: (S) => [mochila(S, { color: '#4a7d8c' }), auriculares(S.head, '#d8463a')],
};

/** Rayas a lo ancho. */
export const rayas = (a, b, step = 2.2) => {
  const [p, q] = [rgb(a), rgb(b)];
  return (x, y) => mixColor(p, q, smooth(-0.25, 0.25, Math.sin((y / step) * Math.PI * 2)));
};

/** La vecina que vuelve de la verdulería: remera a rayas, pollera mostaza y bolsa de tela. */
export const VECINA = {
  k: 0.97,
  skin: '#dba27c',
  hair: { style: 'melena', color: '#8a3f28' },
  brows: { r: 0.45, y: 3.9 },
  lashes: true,
  lips: '#c4505a',
  earring: '#4fa6b8',
  nose: { r: 1.2 },
  body: { bust: 1.1, wide: 0.95, girth: 0.92, shoulders: 0.94 },
  top: {
    kind: 'vestido',
    color: '#dfa63c',
    sleeve: 'corta',
    long: 9.6,
    trim: '#c68d28',
    cuff: '#35507f',
    paint: (() => {
      const tela = rayas('#f5f0e4', '#4a6aa0');
      const falda = rgb('#dfa63c');
      return (x, y, z) => (y > 4.4 ? tela(x, y, z) : falda);
    })(),
    sleevePaint: rayas('#f5f0e4', '#4a6aa0'),
  },
  bottom: null,
  shoes: { kind: 'zapatilla', color: '#d9583f', sole: '#ffffff', accent: '#ffffff' },
  details: (S) => ROPA.cinto(S, 4.4, '#7a4a2c', '#e8c65a'),
  wears: (S) => bolsaTela(S),
};

/** El abuelo del bastón: boina gris, tiradores y bigote blanco. */
export const ABUELO = {
  k: 0.95,
  big: 1.03,
  skin: '#eeb491',
  hair: { style: 'corto', color: '#ded9d6', low: -1.4 },
  brows: { color: '#d9d4d0', r: 0.75, y: 3.5 },
  mustache: { color: '#e6e1dc', w: 3.3, r: 1 },
  lids: 0.22,
  cheeks: 0.55,
  nose: { r: 1.65 },
  hat: { style: 'boina', color: '#6f7480' },
  body: { belly: 1.5, wide: 1 },
  top: { kind: 'camisa', color: '#e9e2cf', sleeve: 'larga', long: 0.4, trim: '#6a5544', paint: cuadros('#efe7d4', '#8fae7a', { step: 3, w: 0.42 }) },
  bottom: { kind: 'largo', color: '#7d6550' },
  shoes: { kind: 'zapato', color: '#5b3a28', sole: '#2f211c' },
  details: (S) => [ROPA.cuello(S, '#efe7d4'), ROPA.botones(S, '#fffaf0', 4, 1.4, 11.2), ...[1, -1].map((s) => ROPA.tira(S, 0.2, 12.4, s * 2.5, 0.52, { color: '#a83f38', g: `tirador${s}` }))],
};

/** El del mate: barba, campera de jean con corderito, el termo abajo del brazo y el mate en la mano. */
export const MATERO = {
  k: 1.02,
  skin: '#dba27a',
  hair: { style: 'corto', color: '#5a3522', strands: 0.2, low: -1.6 },
  beard: { color: '#5a3522' },
  brows: { y: 3.8 },
  body: { belly: 0.9, wide: 1.02 },
  top: { kind: 'campera', color: '#5d82b0', sleeve: 'larga', long: 1, cuff: '#4a6c96' },
  bottom: { kind: 'largo', color: '#8a7350' },
  shoes: { kind: 'zapatilla', color: '#b8492f', sole: '#f4efe4', accent: '#ffffff' },
  details: (S) => [ROPA.botones(S, '#e0b95a', 5, 1, 11.4), ROPA.cuello(S, '#f1e6cf'), ROPA.bolsillo(S, 8.8, 2.9, '#52769f'), ROPA.bolsillo(S, 8.8, -2.9, '#52769f')],
};

/** El mozo del bar: chaleco, moñito, delantal blanco y la bandeja en alto. */
export const MOZO = {
  k: 1,
  skin: '#e6ac86',
  hair: { style: 'pelado', color: '#4a4246' },
  mustache: { color: '#3a3236', w: 2.8, r: 0.75, droop: 0.4 },
  brows: { color: '#3a3236', y: 3.9 },
  cheeks: 0.45,
  body: { belly: 1.1, wide: 0.98 },
  top: {
    kind: 'vestido',
    color: '#f3efe5',
    sleeve: 'larga',
    sleeveColor: '#f6f3ea',
    cuff: '#e2ddd0',
    long: 8.6,
    trim: '#e2ddd0',
    paint: (() => {
      const [vest, shirt, apron] = [rgb('#3d3947'), rgb('#f6f3ea'), rgb('#f3efe5')];
      // El delantal hasta la cintura, el chaleco arriba y la camisa en el escote.
      return (x, y, z) => (y < 1.6 ? apron : x > 0 && Math.abs(z) < (y - 8.2) * 0.62 ? shirt : vest);
    })(),
  },
  bottom: { kind: 'largo', color: '#3a3643' },
  shoes: { kind: 'zapato', color: '#2f2a30', sole: '#1c191d' },
  details: (S) => [
    ROPA.cinto(S, 1.6, '#e2ddd0', '#d6d0c2'),
    ROPA.botones(S, '#d9b04a', 3, 3.2, 7.4),
    ...[1, -1].map((s) => ball(S.over(12.9, s * 1.1, 0.5), [0, 0, 0], [0.6, 0.85, 1.05], { color: '#a82f38', g: 'monio', k: 0.3 })),
    ball(S.over(12.9, 0, 0.6), [0, 0, 0], [0.5, 0.5, 0.45], { color: '#8a222b' }),
  ],
};

/** El de la guitarra: sombrero, pañuelo colorado y la funda en la espalda. */
export const MUSICO = {
  k: 1.01,
  skin: '#c98f68',
  hair: { style: 'melena', color: '#2f2320', low: -2.2, nape: -5.2 },
  brows: { y: 3.6 },
  stubble: 0.45,
  lids: 0.24,
  hat: { style: 'ala', color: '#4a4658', band: '#b4343c', brim: 3.6, tall: 5.2, weave: false },
  body: { wide: 0.94, girth: 0.94 },
  top: { kind: 'camisa', color: '#7a2f45', sleeve: 'larga', long: 1.8, trim: '#642438' },
  bottom: { kind: 'largo', color: '#5b6a80' },
  shoes: { kind: 'zapato', color: '#7a4a2e', sole: '#3a261d' },
  details: (S) => [
    ROPA.botones(S, '#f0dcc0', 4, 1, 10.6),
    ring(joint(S.chest, [0.35, 13.9, 0], { lean: 0.22 }), [0, 0, 0], [2.7, 2.9], 1, { color: '#d8432f', skin: 0.7 }),
    ...[0.7, -0.5].map((z, i) => roll({ ...FLOOR }, S.over(12.4, z, 0.5).o, S.over(9.8 - i, z * 2.2, 0.6).o, 0.9 * S.k, 0.35 * S.k, { color: '#d8432f', skin: 0.6 })),
  ],
  wears: (S) => guitarra(S),
};

/** La de la selfie: rodete, campera turquesa y el celular adelante de la cara. Tampoco ve nada. */
export const SELFIE = {
  k: 0.96,
  skin: '#f0bf9c',
  hair: { style: 'rodete', color: '#d99a4a', tie: '#e8537a' },
  brows: { r: 0.42, y: 4, color: '#a8702c' },
  lashes: true,
  lips: '#e0456a',
  earring: '#5fd0c4',
  nose: { r: 1.1 },
  body: { bust: 0.9, wide: 0.9, girth: 0.9, shoulders: 0.92 },
  top: { kind: 'campera', color: '#35b0a6', sleeve: 'larga', long: 0.2 },
  bottom: { kind: 'largo', color: '#f08a72' },
  shoes: { kind: 'zapatilla', color: '#fbf6ec', sole: '#ffffff', accent: '#e8537a' },
  details: (S) => [ROPA.cierre(S, '#ffe9b8', -0.2, 12.8), ROPA.cuello(S, '#2a978e')],
};

/** El oficinista: camisa, corbata y maletín; también mira el celular. */
export const OFICINISTA = {
  k: 1.02,
  skin: '#ecb48e',
  hair: { style: 'corto', color: '#3a2a22', strands: 0.2 },
  brows: { y: 3.9 },
  glasses: { color: '#2b2730', r: 2.55 },
  body: { belly: 0.5 },
  top: { kind: 'camisa', color: '#f0ebe0', sleeve: 'larga', long: 0.4, trim: '#33323d' },
  bottom: { kind: 'largo', color: '#4a4a5c' },
  shoes: { kind: 'zapato', color: '#3a2a28', sole: '#1f191b' },
  details: (S) => [ROPA.cuello(S, '#fbf8f0'), ROPA.corbata(S, '#b23a48'), ROPA.cinto(S, 0.2), ROPA.bolsillo(S, 9.2, 2.8, '#e4dece', [1.3, 1.3])],
};

// ---------------------------------------------------------------------------
// Los cuadros de cada uno
// ---------------------------------------------------------------------------

export const CAMINA = 8;
const mirando = { gaze: [0.2, -0.75], mouth: 'recta', lids: 0.42 };

/** Quejarse: brazo libre abierto y cara de pocos amigos. */
const queja = { mouth: 'grito', brows: 1, gaze: [0.3, -0.2] };

/** Manos para llevar el celular adelante, a la altura del pecho. */
/** La mano que lleva el mate, con el termo apretado abajo del brazo. */
const conMate = (p, dy = 0) => ({ ...p, arms: [{ hand: [7.4, 7.4 + dy, 4.6], pole: [-0.7, -0.7, 0.75] }, p.arms[1]], grips: [true, false], face: { mouth: 'sonrisa' } });
/** La bandeja, a la altura del hombro. */
const conBandeja = (p, dy = 0) => ({ ...p, arms: [{ hand: [9.6, 10.6 + dy, 4.4], pole: [-0.3, -1, 0.5] }, p.arms[1]], grips: [false, false], face: { mouth: 'sonrisa', browUp: 0.3 } });
/** El celular bien adelante, a la altura de los ojos. */
const conSelfie = (p, dy = 0) => ({ ...p, head: { ...p.head, yaw: 0.66, lean: -0.06, roll: 0.09 }, face: { mouth: 'sonrisa', gaze: [0.35, 0.1] }, arms: [{ hand: [11.4, 15.4 + dy, 2.4], pole: [-0.2, -1, 0.6] }, p.arms[1]], grips: [true, false] });

const conCelular = (p) => ({ ...p, head: { ...p.head, lean: 0.34, yaw: 0.72, x: 0.7 }, face: mirando, arms: [{ hand: [8.2, 9.6, 3.2], pole: [-0.5, -1, 0.5] }, p.arms[1]], grips: [true, false] });

export const GENTE = {
  portero: portero(PORTERO),
  'portero-alt': portero(PORTERO_ALT),
  senora: {
    look: SENORA,
    size: [48, 54],
    cx: 25,
    frames: {
      ...regar(SENORA),
    },
  },
  duena: {
    look: DUENA,
    size: [38, 56],
    cx: 18,
    frames: {
      idle: { pose: respira(0, { grips: [true, false], face: { browUp: 0.5, brows: -0.8, mouth: 'triste' }, arms: [{ swing: 0.3, bend: 0.75, out: 0.2 }, { swing: 0.05, out: 0.16, bend: 0.2 }] }), cosas: (S) => correa(S.arms[0]) },
      idle1: { pose: respira(1, { grips: [true, false], face: { browUp: 0.5, brows: -0.8, mouth: 'triste' }, arms: [{ swing: 0.3, bend: 0.78, out: 0.2 }, { swing: 0.05, out: 0.16, bend: 0.2 }] }), cosas: (S) => correa(S.arms[0]) },
      ...Object.fromEntries([-1, 0, 1].map((t, i) => [i ? `wave${i}` : 'wave', llamar(t)])),
    },
  },
  walker: {
    look: PASEADOR_NPC,
    size: [40, 58],
    cx: 18,
    frames: { ...vuelta(CAMINA, (t) => { const p = caminar(t, { distance: 24 }); return { ...p, face: { mouth: 'sonrisa' }, arms: [{ hand: [8.6, 7.6 + 0.3 * Math.sin(t * 12.56), 3.4], pole: [-0.5, -1, 0.5] }, p.arms[1]], grips: [true, false] }; }) },
    meta: { cycles: { walk: { distance: 24 } } },
  },
  lady: {
    look: CHANGUITO,
    size: [54, 54],
    cx: 35,
    frames: {
      ...vuelta(CAMINA, (t) => { const p = caminar(t, { distance: 17, lift: 1.7, arms: 0.35, slump: 0.08, turn: 0.4 }); return { ...p, arms: [p.arms[0], { hand: [-6.2, 3.4 + 0.2 * Math.sin(t * 12.56), -5.6], pole: [-0.8, -0.6, -0.5] }], grips: [false, true] }; }),
    },
    parado: { arms: [PARADO.arms[0], { hand: [-6.2, 3.4, -5.6], pole: [-0.8, -0.6, -0.5] }], grips: [false, true], face: { mouth: 'sonrisa' } },
    cosas: (S, f) => changuito(S.arms[1], { turn: -(f.t ?? 0) * Math.PI * 2 * 1.1 }),
    meta: { cycles: { walk: { distance: 17 } } },
  },
  tourist: {
    look: TURISTA,
    size: [42, 60],
    cx: 19,
    frames: { ...vuelta(CAMINA, (t) => { const p = caminar(t, { distance: 23, arms: 0.42 }); return { ...p, face: { mouth: 'abierta', gaze: [0, 0.35], browUp: 0.5 }, head: { ...p.head, lean: -0.08 } }; }) },
    parado: { face: { mouth: 'abierta', gaze: [0, 0.35], browUp: 0.5 } },
    meta: { cycles: { walk: { distance: 23 } } },
  },
  vecina: {
    look: VECINA,
    size: [42, 56],
    cx: 20,
    frames: { ...vuelta(CAMINA, (t) => { const p = caminar(t, { distance: 23, arms: 0.4 }); return { ...p, arms: [{ hand: [3.6, 6.2, 6.4], pole: [-0.9, -0.8, 0.6] }, p.arms[1]], grips: [true, false] }; }) },
    parado: { arms: [{ hand: [3.6, 6.2, 6.4], pole: [-0.9, -0.8, 0.6] }, PARADO.arms[1]], grips: [true, false], face: { mouth: 'sonrisa' } },
    meta: { cycles: { walk: { distance: 23 } } },
  },
  abuelo: {
    look: ABUELO,
    size: [42, 56],
    cx: 18,
    frames: { ...vuelta(CAMINA, (t) => { const p = caminar(t, { distance: 15, lift: 1.5, arms: 0.3, slump: 0.1 }); return { ...p, arms: [{ hand: [7.4 - 2.2 * Math.cos(t * TAU), 4.6 + 0.5 * Math.max(0, Math.sin(t * TAU)), 5.4], pole: [-0.8, -0.7, 0.5] }, p.arms[1]], grips: [true, false], face: { mouth: 'recta' } }; }) },
    parado: { arms: [{ hand: [7.2, 4.6, 5.4], pole: [-0.8, -0.7, 0.5] }, PARADO.arms[1]], grips: [true, false], chest: { yaw: 0.06, lean: 0.1 }, face: { mouth: 'recta' } },
    cosas: (S) => baston(S.arms[0]),
    meta: { cycles: { walk: { distance: 15 } } },
  },
  mate: {
    look: MATERO,
    size: [44, 58],
    cx: 20,
    frames: { ...vuelta(CAMINA, (t) => conMate(caminar(t, { distance: 23, arms: 0.4 }), 0.25 * Math.sin(t * TAU * 2))) },
    parado: conMate(PARADO),
    cosas: (S) => matear(S.arms[0], S),
    meta: { cycles: { walk: { distance: 23 } } },
  },
  mozo: {
    look: MOZO,
    size: [48, 58],
    cx: 19,
    frames: { ...vuelta(CAMINA, (t) => conBandeja(caminar(t, { distance: 21, arms: 0.4, lean: 0 }), 0.2 * Math.sin(t * TAU * 2))) },
    parado: conBandeja(PARADO),
    cosas: (S) => bandeja(S.arms[0], S),
    meta: { cycles: { walk: { distance: 21 } } },
  },
  musico: {
    look: MUSICO,
    size: [50, 62],
    cx: 28,
    frames: { ...vuelta(CAMINA, (t) => { const p = caminar(t, { distance: 23, arms: 0.4, slump: 0.04 }); return { ...p, face: { mouth: 'sonrisa' } }; }) },
    parado: { face: { mouth: 'sonrisa' } },
    meta: { cycles: { walk: { distance: 23 } } },
  },
  selfie: {
    look: SELFIE,
    size: [44, 58],
    cx: 19,
    frames: { ...vuelta(CAMINA, (t) => conSelfie(caminar(t, { distance: 21, arms: 0.45 }), 0.25 * Math.sin(t * TAU * 2))) },
    parado: conSelfie(PARADO),
    cosas: (S) => celular(S.arms[0], S, { color: '#e8537a', screen: '#c8ecff' }),
    meta: { cycles: { walk: { distance: 21 } } },
  },
  celular: {
    look: CELULAR,
    size: [42, 56],
    cx: 20,
    frames: { ...vuelta(CAMINA, (t) => conCelular(caminar(t, { distance: 22, slump: 0.1, arms: 0.42 }))) },
    parado: conCelular(PARADO),
    cosas: (S) => celular(S.arms[0], S),
    meta: { cycles: { walk: { distance: 22 } } },
  },
  oficinista: {
    look: OFICINISTA,
    size: [42, 58],
    cx: 19,
    frames: { ...vuelta(CAMINA, (t) => { const p = conCelular(caminar(t, { distance: 25, arms: 0.3 })); return { ...p, grips: [true, true] }; }) },
    parado: { ...conCelular(PARADO), grips: [true, true] },
    cosas: (S) => [celular(S.arms[0], S, { color: '#d8d8de' }), maletin(S.arms[1])],
    meta: { cycles: { walk: { distance: 25 } } },
  },
};

// Los que caminan entre la gente también se paran (esperando para pasar) y se quejan de un choque.
export function conParado(g) {
  if (!g.parado) return;
  g.frames.quieto = { pose: quieto(g.parado) };
  const p = quieto(g.parado);
  g.frames.queja = { pose: { ...p, head: { yaw: 0.98, lean: -0.05 }, face: queja, arms: [p.arms[0], g.parado.grips?.[1] ? p.arms[1] : { hand: [8.2, 13.6, -8], pole: [0, -1, -0.9] }] } };
}
Object.values(GENTE).forEach(conParado);

function portero(look) {
  const face = { mouth: look.mustache ? 'recta' : 'sonrisa' };
  const lean = (t) => ({
    pose: respira(t, { face, grips: [true, false], arms: [{ swing: 0.3, bend: 0.7, out: 0.22 }, PARADO.arms[1]] }),
    cosas: (S) => {
      const h = at(S.arms[0].frame, 0.5, 1.6, 0);
      return escoba([h[0] - 0.6, h[1] + 12, h[2] + 0.4], [h[0] + 1.2, 0.2, h[2] + 0.9]);
    },
  });
  // La pasada: despacio al llevarla para atrás, más larga al empujar.
  const path = [0, 0.32, 0.7, 1, 0.72, 0.3];
  return {
    look,
    size: [52, 58],
    cx: 19,
    frames: {
      idle: lean(0),
      idle1: lean(1),
      ...Object.fromEntries(path.map((t, i) => [`sweep${i}`, barrer(t, look)])),
      wave: saludar(-1, { broom: true }),
      wave1: saludar(0, { broom: true }),
      wave2: saludar(1, { broom: true }),
    },
  };
}

/** Llamar al perro: una mano al costado de la boca. */
function llamar(t) {
  return {
    pose: quieto({
      head: { yaw: 0.8, lean: -0.1 - 0.03 * t },
      chest: { yaw: 0.06, lean: 0.04 + 0.03 * t },
      face: { mouth: 'grito', browUp: 0.6, brows: -0.5 },
      arms: [{ swing: 0.3, bend: 0.75, out: 0.2 }, { hand: [8.4, 17 + t * 0.4, -5.6], pole: [0, -1, -0.9] }],
      grips: [true, false],
    }),
    cosas: (S) => correa(S.arms[0]),
  };
}

/** La vecina que riega: quieta con la manguera, avisando y regando. */
function regar(look) {
  const hold = (dy, over = {}) => ({
    pose: quieto({
      // Riega la vereda, que está para el lado de quien mira.
      hip: { yaw: 0.85 },
      head: { yaw: 1.02, lean: 0.06 },
      feet: [{ x: 0.2, z: 2.6, yaw: 0.8 }, { x: 0.6, z: -2.3, yaw: 0.55 }],
      arms: [{ hand: [8.8, 7 + dy, 3.6], pole: [-0.6, -1, 0.5] }, { hand: [5.6, 5.4 + dy * 0.6, -1.6], pole: [-0.5, -1, -0.6] }],
      grips: [true, true],
      ...over,
    }),
    cosas: (S) => manguera(S.arms[0]),
  });
  return {
    idle: hold(-0.6, { face: { mouth: 'sonrisa' } }),
    idle1: hold(-0.8, { face: { mouth: 'sonrisa' }, head: { yaw: 1.02, lean: 0.07, y: -0.15 } }),
    water0: hold(1.4, { face: { mouth: 'sonrisa', gaze: [0.2, -0.3] } }),
    water1: hold(1.7, { face: { mouth: 'sonrisa', gaze: [0.2, -0.3] }, chest: { yaw: 0.08, lean: 0.03 } }),
    water2: hold(1.5, { face: { mouth: 'sonrisa', gaze: [0.2, -0.3] }, chest: { yaw: 0.04, lean: 0.04 } }),
    wave: { ...hold(0), pose: { ...hold(0).pose, face: { mouth: 'grito', browUp: 0.6 }, arms: [{ hand: [7.4, 6.4, 3.8], pole: [-0.6, -1, 0.5] }, { hand: [4.6, 20, -7.4], pole: [0, -1, -0.8] }], grips: [true, false] } },
    wave1: { ...hold(0), pose: { ...hold(0).pose, face: { mouth: 'grito', browUp: 0.6 }, arms: [{ hand: [7.4, 6.4, 3.8], pole: [-0.6, -1, 0.5] }, { hand: [7, 19.4, -7.8], pole: [0, -1, -0.8] }], grips: [true, false] } },
  };
}

export { ball, darker, lighter };
