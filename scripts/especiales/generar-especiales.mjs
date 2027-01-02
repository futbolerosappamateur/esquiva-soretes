// Los dibujos con que se presentan los niveles especiales (el mapa, el barrio y la llamada),
// de plastilina → public/assets/especiales (npm run especiales).
import { sculpt } from '../plastilina/escultura.mjs';
import { generar } from '../plastilina/exportar.mjs';
import { ball, box, join, model, poly, within } from '../plastilina/formas.mjs';
import { hex } from '../plastilina/plastilina.mjs';
import { CUADROS as MOTO } from '../moto/repartidor.mjs';
import { CUADROS as LIMPIA } from '../limpiavidrios/limpiador.mjs';
import { CUADROS as BOTE } from '../bote/bote.mjs';
import { COLORES, cupecita } from '../carrera/autos.mjs';
import { PIBES, pelota } from '../picado/pibes.mjs';
import { gato, YO_CUADROS as TREPA } from '../gato/figuras.mjs';
import { RETRATO } from '../barrilete/figuras.mjs';
import { RETRATO as TAMBOR } from '../comparsa/figuras.mjs';
import { RETRATO as PINTORA } from '../caminito/figuras.mjs';
import { RETRATO as ROQUE } from '../bochas/figuras.mjs';
import { RETRATO as DRAGON } from '../dragon/figuras.mjs';
import { RETRATO as MOZO } from '../mozo/figuras.mjs';
import { RETRATO as CANICHE } from '../exposicion/figuras.mjs';
import { RETRATO as SUBTE } from '../subte/figuras.mjs';
import { RETRATO as RULEMANES } from '../rulemanes/figuras.mjs';
import { RETRATO as CORREO } from '../correo/figuras.mjs';
import { RETRATO as ESTATUA } from '../estatua/figuras.mjs';
import { RETRATO as GRUA } from '../grua/figuras.mjs';
import { RETRATO as SENALES } from '../senales/figuras.mjs';
import { RETRATO as MANIQUIES } from '../maniquies/figuras.mjs';
import { RETRATO as MUDANZA } from '../mudanza/figuras.mjs';
import { RETRATO as TORTILLAS } from '../tortillas/figuras.mjs';
import { RETRATO as GALLETITAS } from '../galletitas/figuras.mjs';
import { RETRATO as MILONGA } from '../milonga/figuras.mjs';
import { RETRATO as INUNDACION } from '../inundacion/figuras.mjs';
import { RETRATO as ESPUMA } from '../espuma/figuras.mjs';
import { RETRATO as MINIGOLF } from '../minigolf/figuras.mjs';
import { RETRATO as ATASCO } from '../atasco/figuras.mjs';
import { RETRATO as PULGAS } from '../pulgas/figuras.mjs';
import { RETRATO as IMAN } from '../iman/figuras.mjs';
import { RETRATO as PELOTAS } from '../pelotas/figuras.mjs';
import { RETRATO as FLIPPER } from '../flipper/figuras.mjs';
import { RETRATO as HELADO } from '../helado/figuras.mjs';
import { RETRATO as METEGOL } from '../metegol/figuras.mjs';
import { RETRATO as SUPERVECINA } from '../supervecina/figuras.mjs';
import { RETRATO as RECITAL } from '../recital/figuras.mjs';
import { RETRATO as CLAVADOS } from '../clavados/figuras.mjs';
import { RETRATO as CANTERO } from '../cantero/figuras.mjs';
import { RETRATO as CABLES } from '../cables/figuras.mjs';
import { RETRATO as PISTA } from '../pista/figuras.mjs';
import { RETRATO as TAZAS } from '../tazas/figuras.mjs';
import { RETRATO as CAJON } from '../cajon/figuras.mjs';
import { RETRATO as ESPEJOS } from '../espejos/figuras.mjs';
import { RETRATO as PICHONES } from '../pichones/figuras.mjs';
import { RETRATO as PINGUINO } from '../pinguino/figuras.mjs';
import { RETRATO as PELOTERO } from '../pelotero/figuras.mjs';
import { RETRATO as COLADOS } from '../colados/figuras.mjs';
import { RETRATO as ALUNIZAJE } from '../alunizaje/figuras.mjs';
import { RETRATO as POCIMA } from '../pocima/figuras.mjs';
import { RETRATO as CASTILLO } from '../castillo/figuras.mjs';
import { RETRATO as TESORO } from '../tesoro/figuras.mjs';
import { RETRATO as BARREDORA } from '../barredora/figuras.mjs';
import { RETRATO as ARREO } from '../arreo/figuras.mjs';
import { RETRATO as FRONTON } from '../fronton/figuras.mjs';
import { RETRATO as TRANVIA } from '../tranvia/figuras.mjs';
import { RETRATO as SORTIJA } from '../sortija/figuras.mjs';
import { RETRATO as SAPO } from '../sapo/figuras.mjs';
import { reina } from '../reina/figuras.mjs';
import { RETRATOS } from '../gente/jugables.mjs';
import { muneco } from '../gente/muneco.mjs';

/** El paseaperros, con uno de los suyos. */
const PASEA = [64, 66, 24, () => muneco(RETRATOS.paseador.look, RETRATOS.paseador.pose, RETRATOS.paseador.cosas)];

/** El pibe del picado, dándole a la pelota. */
const PICADO = [70, 62, 26, () => [...PIBES.yo.patea(), pelota(1, { x: 19, y: 9 })]];

/** La cupecita de la carrera, de frente y un poco de costado. */
const auto = () => sculpt(96, 82, cupecita(COLORES.jugador, 2.3), { ground: 60, cx: 48, tilt: 0.3 });

const figura = ([w, h, cx, make]) => () => sculpt(w, h, make(), { ground: h - 2, cx });

/** El teléfono de disco. `up` levanta el tubo y `turn` lo sacude. */
const telefono = (up, turn) => () => {
  const [w, h] = [84, 76];
  const c = w / 2;
  const holes = Array.from({ length: 10 }, (_, i) => {
    const a = -0.9 - (i / 10) * Math.PI * 1.75;
    return ball(c + 11.6 * Math.cos(a), 49 + 11.6 * Math.sin(a), 2.5);
  });
  const naranja = '#f2762e';
  const y = 17 - up;
  const rot = (x, dy = 0) => [c + (x - c) * Math.cos(turn) - dy * Math.sin(turn), y + (x - c) * Math.sin(turn) + dy * Math.cos(turn)];
  const [ax, ay] = rot(14, 5);
  const [bx, by] = rot(70, 5);
  return model(w, h, [
    // El tubo.
    { d: join(5, box(c, y, 27, 4.6, 4, turn), ball(ax, ay, 9.6, 7.4), ball(bx, by, 9.6, 7.4)), color: hex(naranja), tall: 4, bevel: 4.4, shine: 0.6, skin: 0.5, cast: 3 },
    // El disco con sus agujeros.
    { d: ball(c, 49, 5.4), color: hex('#fff1d2'), tall: 2, bevel: 1.6, shine: 0.4 },
    { d: join(0, ...holes), color: hex('#3a2430'), h: () => -0.6, sunk: 1.4, skin: 0.2 },
    { d: ball(c, 49, 16.4), color: hex('#ffd9a8'), tall: 2.2, bevel: 1.6, shine: 0.5, skin: 0.4, cast: 1.6 },
    { d: join(1.2, box(c - 12, 26, 3.4, 5, 1.4), box(c + 12, 26, 3.4, 5, 1.4)), color: hex('#d95a1c'), tall: 2.4, bevel: 1.8 },
    { d: poly([[24, 32], [60, 32], [74, 68], [10, 68]], 5), color: hex(naranja), tall: 5, bevel: 6, shine: 0.55, skin: 0.6 },
    { d: within((x, py) => 3 - Math.abs(py - 73) - Math.max(0, Math.abs(x - c) - 30), [6, 69, 78, 76]), color: hex('#8f3a12'), tall: 1, bevel: 1 },
  ], { seed: 7100 });
};

await generar({
  script: import.meta.url,
  carpeta: 'especiales',
  atlases: {
    dibujos: {
      moto: figura(MOTO.anda0),
      limpiavidrios: figura(LIMPIA.saluda),
      paseaperros: figura(PASEA),
      carrera: auto,
      bote: () => sculpt(112, 78, BOTE.rema1(), { ground: 56, cx: 56, tilt: 0.3 }),
      picado: figura(PICADO),
      reina: () => sculpt(112, 78, reina({ high: 26, alas: 0.5, cara: 'grito' }), { ground: 72, cx: 56, tilt: 0.12 }),
      gato: () => sculpt(66, 62, [...TREPA.sube(), ...gato({ maulla: true, x: 23 })], { ground: 56, cx: 28, tilt: 0.12 }),
      barrilete: RETRATO,
      comparsa: () => sculpt(62, 68, TAMBOR(), { ground: 64, cx: 27 }),
      caminito: () => sculpt(62, 62, PINTORA(), { ground: 58, cx: 22 }),
      bochas: () => sculpt(62, 64, ROQUE(), { ground: 60, cx: 26 }),
      dragon: () => sculpt(88, 62, DRAGON(), { ground: 48, cx: 56, tilt: 0.12 }),
      mozo: () => sculpt(62, 74, MOZO(), { ground: 70, cx: 24 }),
      exposicion: () => sculpt(64, 58, CANICHE(), { ground: 55, cx: 20 }),
      correo: () => sculpt(66, 60, CORREO(), { ground: 50, cx: 31, tilt: 0.16 }),
      estatua: () => sculpt(66, 112, ESTATUA(), { ground: 102, cx: 31 }),
      grua: () => sculpt(58, 64, GRUA(), { ground: 60, cx: 26 }),
      senales: () => sculpt(62, 64, SENALES(), { ground: 60, cx: 25 }),
      maniquies: () => sculpt(62, 66, MANIQUIES(), { ground: 62, cx: 22 }),
      mudanza: () => sculpt(62, 66, MUDANZA(), { ground: 62, cx: 22 }),
      tortillas: () => sculpt(62, 66, TORTILLAS(), { ground: 62, cx: 22 }),
      galletitas: () => sculpt(62, 66, GALLETITAS(), { ground: 62, cx: 22 }),
      milonga: () => sculpt(62, 66, MILONGA(), { ground: 62, cx: 28 }),
      inundacion: () => sculpt(62, 66, INUNDACION(), { ground: 62, cx: 28 }),
      espuma: () => sculpt(62, 66, ESPUMA(), { ground: 62, cx: 26 }),
      minigolf: () => sculpt(62, 66, MINIGOLF(), { ground: 62, cx: 28 }),
      atasco: () => sculpt(62, 66, ATASCO(), { ground: 62, cx: 26 }),
      pulgas: () => sculpt(62, 66, PULGAS(), { ground: 62, cx: 26 }),
      iman: () => sculpt(62, 66, IMAN(), { ground: 62, cx: 26 }),
      pelotas: () => sculpt(62, 66, PELOTAS(), { ground: 62, cx: 28 }),
      flipper: () => sculpt(62, 66, FLIPPER(), { ground: 62, cx: 28 }),
      helado: () => sculpt(62, 66, HELADO(), { ground: 62, cx: 26 }),
      metegol: () => sculpt(62, 66, METEGOL(), { ground: 62, cx: 26 }),
      supervecina: () => sculpt(62, 66, SUPERVECINA(), { ground: 63, cx: 26 }),
      recital: () => sculpt(62, 66, RECITAL(), { ground: 63, cx: 26 }),
      clavados: () => sculpt(62, 66, CLAVADOS(), { ground: 63, cx: 26 }),
      cantero: () => sculpt(62, 66, CANTERO(), { ground: 63, cx: 26 }),
      cables: () => sculpt(62, 66, CABLES(), { ground: 63, cx: 26 }),
      pista: () => sculpt(62, 66, PISTA(), { ground: 63, cx: 26 }),
      tazas: () => sculpt(62, 66, TAZAS(), { ground: 63, cx: 26 }),
      cajon: () => sculpt(62, 66, CAJON(), { ground: 63, cx: 26 }),
      espejos: () => sculpt(62, 66, ESPEJOS(), { ground: 63, cx: 26 }),
      pichones: () => sculpt(62, 66, PICHONES(), { ground: 63, cx: 26 }),
      pinguino: () => sculpt(62, 66, PINGUINO(), { ground: 63, cx: 26 }),
      pelotero: () => sculpt(62, 66, PELOTERO(), { ground: 63, cx: 26 }),
      colados: () => sculpt(62, 66, COLADOS(), { ground: 63, cx: 28 }),
      alunizaje: () => sculpt(62, 66, ALUNIZAJE(), { ground: 62, cx: 30 }),
      pocima: () => sculpt(62, 66, POCIMA(), { ground: 63, cx: 28 }),
      castillo: () => sculpt(62, 66, CASTILLO(), { ground: 62, cx: 26 }),
      tesoro: () => sculpt(62, 66, TESORO(), { ground: 62, cx: 26 }),
      barredora: () => sculpt(62, 66, BARREDORA(), { ground: 62, cx: 26 }),
      arreo: () => sculpt(66, 50, ARREO(), { ground: 47, cx: 30 }),
      fronton: () => sculpt(62, 66, FRONTON(), { ground: 62, cx: 24 }),
      tranvia: () => sculpt(62, 66, TRANVIA(), { ground: 62, cx: 26 }),
      sortija: () => sculpt(88, 80, SORTIJA(), { ground: 74, cx: 38 }),
      sapo: () => sculpt(66, 52, SAPO(), { ground: 44, cx: 33, tilt: 0.16 }),
      rulemanes: () => sculpt(66, 66, RULEMANES(), { ground: 56, cx: 28 }),
      subte: () => sculpt(66, 66, SUBTE(), { ground: 54, cx: 32 }),
      telefono0: telefono(0, 0),
      telefono1: telefono(6, 0.12),
      telefono2: telefono(6, -0.12),
    },
  },
});
