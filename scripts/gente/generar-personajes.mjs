// Los personajes que se juegan y salen de este motor: la Corredora, el Portero, la Vieja de la
// Manguera, el Paseador y el Policía → public/assets/characters (npm run personajes). Cada uno trae
// tres hojas (zapatillas limpias, una sucia y las dos sucias) con los nombres de cuadro del juego, y
// su retrato. El pibe y las dos nenas vienen de láminas dibujadas: ver scripts/sprites.
//
//   npm run personajes                       todos
//   npm run personajes -- vieja              sus hojas
//   npm run personajes -- vieja-portrait     su retrato
//   npm run personajes -- --rapido           una pasada de prueba, con menos detalle
//
// El .json dice dónde apoya los pies (`origin`), cuánto avanza en una vuelta de caminar y de correr
// (`cycles`) y, cuadro por cuadro, dónde tiene la mano de las correas o la punta de la manguera (`spots`).
import { generar } from '../plastilina/exportar.mjs';
import { sculpt } from '../plastilina/escultura.mjs';
import { cabeza } from './cabeza.mjs';
import { palma, pico } from './cosas.mjs';
import { JUGABLES, RETRATOS } from './jugables.mjs';
import { armar, at, FLOOR, joint, muneco } from './muneco.mjs';

/** Aire debajo de los pies (u). */
const FLOOR_GAP = 2;
/** Lado de la cabecita de la barra de progreso (u): el mismo que en el juego (characterTextures.ts). */
const HEAD = 18;
/** Cómo entra cada cabeza en ese cuadradito: su escala y cuánto se corre. */
const HEADS = {
  runner: { s: 0.88, x: 2.6, y: -0.4 },
  portero: { s: 0.86, x: -1, y: -1.2 },
  vieja: { s: 0.92, x: 0, y: -1 },
  paseador: { s: 0.86, x: -1, y: -1.2 },
  policia: { s: 0.8, x: -0.4, y: -1.4 },
};
/** Qué le hace falta saber al juego: de dónde salen las correas, el agua y el silbatazo. */
const SPOTS = { paseador: { hand: (S) => palma(S.arms[0]) }, vieja: { nozzle: (S) => pico(S.arms[0]) }, policia: { mouth: (S) => at(S.head, 9, -5, 0) } };

const round = (n) => Math.round(n * 10) / 10;
const bones = (look) => ({ k: look.k ?? 1, big: look.big ?? 1, wideHip: look.body?.hips ?? 1, shoulders: look.body?.shoulders ?? 1 });

const atlases = {};
const meta = {};
for (const [id, { look, size: [w, h], cx, frames, cosas, walk, run }] of Object.entries(JUGABLES)) {
  const k = look.k ?? 1;
  const ground = h - FLOOR_GAP;
  const draw = (frame, pose) => () => {
    const pieces = (mud) => muneco(look, pose, cosas ? (S) => cosas(S, frame) : null, { mud });
    const clean = sculpt(w, h, pieces([]), { ground, cx });
    // El barro cambia sólo los zapatos: se rehace ese pedacito.
    const S = armar(pose, bones(look));
    const around = ({ foot: { o } }) => {
      const [x, y, r] = [o[0] + cx, ground - (o[1] * Math.cos(0.1) - o[2] * Math.sin(0.1)), 9 * k];
      return [x - r, y - r, x + r, y + r];
    };
    const one = sculpt(w, h, pieces([true]), { ground, cx, retoque: { base: clean, cajas: [around(S.legs[0])] } });
    const both = sculpt(w, h, pieces([true, true]), { ground, cx, retoque: { base: one, cajas: [around(S.legs[1])] } });
    return { '-0': clean, '-1': one, '-2': both };
  };
  const { s, x, y } = HEADS[id];
  atlases[id] = {
    ...Object.fromEntries(Object.entries(frames).map(([frame, pose]) => [frame, draw(frame, pose)])),
    // La cabeza sola, para la barra de progreso y el mapa.
    head: () => ({ '-0': sculpt(HEAD, HEAD, cabeza(joint(FLOOR, [0, 0, 0], { yaw: 0.86, scale: s }), look, { mouth: 'sonrisa' }), { ground: HEAD / 2 - y, cx: HEAD / 2 + x }) }),
  };
  const spots = SPOTS[id];
  meta[id] = {
    origin: { x: cx / w, y: ground / h },
    cycles: { walk: { distance: round(walk * k) }, run: { distance: round(run * k) } },
    ...(spots
      ? {
          spots: Object.fromEntries(
            Object.entries(frames).map(([frame, pose]) => {
              const S = armar(pose, bones(look));
              return [frame, Object.fromEntries(Object.entries(spots).map(([name, at]) => [name, at(S)]).map(([name, p]) => [name, { x: round(p[0]), y: round(p[1]) }]))];
            }),
          ),
        }
      : {}),
  };
}

// Los retratos se ven grandes: van con el doble de detalle y recortados. La nena, que es más baja, a más píxeles por unidad.
const pieces = {};
const soft = {};
for (const [id, { look, pose, cosas }] of Object.entries(RETRATOS)) {
  const name = `${id}-portrait`;
  pieces[name] = () => sculpt(84, 72, muneco(look, pose, cosas ?? null), { ground: 70, cx: 36, zoom: 2 });
  soft[name] = (look.k ?? 1) < 0.85 && !process.argv.includes('--rapido') ? 12 : 8;
}

await generar({ script: import.meta.url, carpeta: 'characters', atlases, pieces, soft, recortar: true, meta });
