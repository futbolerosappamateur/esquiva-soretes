// La gente del barrio y los perros que pasean, de plastilina y con esqueleto → public/assets/gente
// (npm run gente). Cada uno es un atlas con sus cuadros; el .json dice dónde apoya los pies
// (`origin`), cuánto avanza en una vuelta de caminar (`cycles`), para que no patinen, y dónde se
// engancha una correa (`hand` y `collar`, en unidades desde los pies).
//
//   npm run gente                  todos
//   npm run gente -- portero       uno
//   npm run gente -- --rapido      una pasada de prueba, con menos detalle
import { generar } from '../plastilina/exportar.mjs';
import { sculpt } from '../plastilina/escultura.mjs';
import { armar, muneco } from './muneco.mjs';
import { palma, pico } from './cosas.mjs';
import { perro, PERROS, zancada } from './perros.mjs';
import { BOCA } from './boca.mjs';
import { GENTE as COMUNES } from './vecinos.mjs';
import { LUGANO } from './lugano.mjs';
import { PALERMO } from './palermo.mjs';
import { BELGRANO } from './belgrano.mjs';
import { NICOLAS } from './nicolas.mjs';
import { RECOLETA } from './recoleta.mjs';
import { MATADEROS } from './mataderos.mjs';
import { MADERO } from './madero.mjs';
import { RETIRO } from './retiro.mjs';
import { BALVANERA } from './balvanera.mjs';
import { CRISTOBAL } from './cristobal.mjs';
import { CONSTITUCION } from './constitucion.mjs';
import { BARRACAS } from './barracas.mjs';
import { PATRICIOS } from './patricios.mjs';
import { POMPEYA } from './pompeya.mjs';
import { BOEDO } from './boedo.mjs';
import { CHACABUCO } from './chacabuco.mjs';
import { CABALLITO } from './caballito.mjs';
import { ALMAGRO } from './almagro.mjs';
import { CRESPO } from './crespo.mjs';
import { COLEGIALES } from './colegiales.mjs';
import { NUNEZ } from './nunez.mjs';
import { SAAVEDRA } from './saavedra.mjs';
import { COGHLAN } from './coghlan.mjs';
import { URQUIZA } from './urquiza.mjs';
import { PUEYRREDON } from './pueyrredon.mjs';
import { AGRONOMIA } from './agronomia.mjs';
import { CHAS } from './chas.mjs';
import { ORTUZAR } from './ortuzar.mjs';
import { CHACARITA } from './chacarita.mjs';
import { PATERNAL } from './paternal.mjs';
import { MITRE } from './mitre.mjs';
import { CASTRO } from './castro.mjs';
import { REAL } from './real.mjs';
import { LINIERS } from './liniers.mjs';
import { AVELLANEDA } from './avellaneda.mjs';
import { RIACHUELO } from './riachuelo.mjs';
import { SOLDATI } from './soldati.mjs';
import { FLORES } from './flores.mjs';
import { FLORESTA } from './floresta.mjs';
import { VELEZ } from './velez.mjs';
import { LURO } from './luro.mjs';
import { DEVOTO } from './devoto.mjs';
import { PARQUE } from './parque.mjs';
import { RITA } from './rita.mjs';
import { juntar } from '../plastilina/juntar.mjs';

/** Los de todos los barrios y los que sólo andan por el suyo. */
const GENTE = juntar(COMUNES, BOCA, PALERMO, LUGANO, BELGRANO, NICOLAS, RECOLETA, MATADEROS, MADERO, RETIRO, BALVANERA, CRISTOBAL, CONSTITUCION, BARRACAS, PATRICIOS, POMPEYA, BOEDO, CHACABUCO, CABALLITO, ALMAGRO, CRESPO, COLEGIALES, NUNEZ, SAAVEDRA, COGHLAN, URQUIZA, PUEYRREDON, AGRONOMIA, CHAS, ORTUZAR, CHACARITA, PATERNAL, MITRE, RITA, PARQUE, DEVOTO, CASTRO, REAL, LINIERS, AVELLANEDA, RIACHUELO, SOLDATI, FLORES, FLORESTA, VELEZ, LURO);

/** Aire debajo de los pies (u). */
const FLOOR_GAP = 2;

const atlases = {};
const meta = {};
for (const [name, { look, size: [w, h], cx, frames, cosas, meta: extra = {} }] of Object.entries(GENTE)) {
  atlases[name] = Object.fromEntries(
    Object.entries(frames).map(([frame, f]) => [frame, () => sculpt(w, h, muneco(look, f.pose, f.cosas ?? (cosas ? (S) => cosas(S, f) : null)), { ground: h - FLOOR_GAP, cx })]),
  );
  meta[name] = { origin: { x: cx / w, y: (h - FLOOR_GAP) / h }, ...extra };
  // Las poses se piensan en la medida de un adulto: quien es más bajo da pasos más cortos.
  const { walk } = extra.cycles ?? {};
  if (walk) meta[name].cycles = { walk: { distance: Math.round(walk.distance * (look.k ?? 1) * 10) / 10 } };
}

const round = ([x, y]) => ({ x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 });

// La mano con la que el paseador lleva las correas y la punta de la manguera.
const armOf = (name, frame) => armar(GENTE[name].frames[frame].pose, { k: GENTE[name].look.k }).arms[0];
meta.walker.hand = round(palma(armOf('walker', 'walk0')));
meta.senora.nozzle = round(pico(armOf('senora', 'water0')));

const TROT = 8;
for (const [id, d] of Object.entries(PERROS)) {
  const name = `perro-${id}`;
  // El cuadro, a la medida de cada uno.
  const w = 2 * Math.ceil((d.body[0] + d.body[1] * 2 + d.head * 2 + d.snout + 12) / 2);
  const h = 2 * Math.ceil((d.legs + d.body[1] * 1.5 + d.head * 3 + 6) / 2);
  const cx = Math.round(w * 0.46);
  const draw = (pose) => () => sculpt(w, h, perro(d, pose), { ground: h - FLOOR_GAP, cx });
  atlases[name] = {
    ...Object.fromEntries(Array.from({ length: TROT }, (_, i) => [`walk${i}`, draw({ t: i / TROT, wag: Math.sin((i / TROT) * Math.PI * 2) * 0.8 })])),
    ...Object.fromEntries([-1, 0, 1].map((wag, i) => [`quieto${i}`, draw({ wag: wag * 1.3, nod: -0.05 * wag })])),
  };
  const spots = {};
  perro(d, { t: 0 }, spots);
  meta[name] = { origin: { x: cx / w, y: (h - FLOOR_GAP) / h }, cycles: { walk: { distance: Math.round(zancada(d) * 10) / 10 } }, collar: round(spots.collar) };
}

await generar({ script: import.meta.url, carpeta: 'gente', atlases, recortar: true, meta });
