// Genera las casas del barrio, modeladas en plastilina: una imagen por casa, de día y de noche.
//
//   npm run fachadas                        todas
//   npm run fachadas -- casona-rosa kiosco  algunas
//   npm run fachadas -- --rapido            una pasada de prueba (sólo ×4, sin suavizar)
//
// Salen en public/assets/fachadas. Las medidas de cada una (ancho, alto, paredes libres) quedan en
// src/data/houses.json; en qué barrio va cada casa está en src/data/houses.ts.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { model } from '../plastilina/formas.mjs';
import { generar } from '../plastilina/exportar.mjs';
import { noise, smooth } from '../plastilina/plastilina.mjs';
import { BOCA } from './boca.mjs';
import { CASAS as COMUNES } from './casas.mjs';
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
import { atNight } from './noche.mjs';
import { H, Y } from './piezas.mjs';
import { juntar } from '../plastilina/juntar.mjs';

/** Todas. Las nuevas van al final: el lugar en la lista decide el amasado de cada una. */
const CASAS = juntar(COMUNES, BOCA, PALERMO, LUGANO, BELGRANO, NICOLAS, RECOLETA, MATADEROS, MADERO, RETIRO, BALVANERA, CRISTOBAL, CONSTITUCION, BARRACAS, PATRICIOS, POMPEYA, BOEDO, CHACABUCO, CABALLITO, ALMAGRO, CRESPO, COLEGIALES, NUNEZ, SAAVEDRA, COGHLAN, URQUIZA, PUEYRREDON, AGRONOMIA, CHAS, ORTUZAR, CHACARITA, PATERNAL, MITRE, RITA, PARQUE, DEVOTO, CASTRO, REAL, LINIERS, AVELLANEDA, RIACHUELO, SOLDATI, FLORES, FLORESTA, VELEZ, LURO);

/** Las casas, apenas más apagadas que lo que pasa en la vereda: que resalten el pibe y los soretes. */
const CALM = 0.88;
/** Hasta qué altura llega lo que se apoya contra la pared (una cartelera de pie): ahí no puede haber una puerta ni una ventana. */
const REACH = 62;

/** Todo un poquito torcido, como hecho a mano; derecho en los costados (ahí empieza otra casa) y en la vereda. */
const handmade = (w, seed) => (x, y) => {
  const calm = smooth(0, 14, x) * smooth(0, 14, w - x) * smooth(0, 10, H - y);
  return [calm * 0.75 * noise(x / 23, y / 19, seed), calm * 0.65 * noise(x / 21 + 7, y / 25, seed + 1)];
};

const draw = (id, i) => () => {
  const { w, parts, lamps = [] } = CASAS[id]();
  const opts = { seed: 300 + i * 40, warp: handmade(w, 900 + i * 5), shadow: 0.5 };
  const day = model(w, H, parts, opts);
  for (let k = 0; k < day.data.length; k++) if (k % 4 < 3) day.data[k] *= CALM;
  return { '': day, '-noche': atNight(day, model(w, H, parts, { ...opts, lights: true }), lamps) };
};

/** Los tramos de pared donde no hay nada: ni puertas, ni ventanas, ni macetas. */
function freeSpans({ w, parts }) {
  const busy = parts
    .filter((p) => !p.soft && p.d.in[2] - p.d.in[0] < w - 4 && p.d.in[1] < Y(2) && p.d.in[3] > Y(REACH))
    .map((p) => [p.d.in[0], p.d.in[2]])
    .sort((a, b) => a[0] - b[0]);
  const free = [];
  let x = 0;
  for (const [a, b] of [...busy, [w, w]]) {
    if (a - x >= 6) free.push([Math.ceil(x), Math.floor(a)]);
    x = Math.max(x, b);
  }
  return free;
}

// Las medidas las anota sólo el proceso principal (cada casa se dibuja en el suyo).
if (!process.env.PLASTILINA_PIEZA) {
  const rows = Object.entries(CASAS).map(([id, build]) => {
    const house = build();
    return `  ${JSON.stringify(id)}: ${JSON.stringify({ w: house.w, top: Math.min(H, house.top), wall: house.wall, free: freeSpans(house), ...(house.panel ? { panel: house.panel } : {}) })}`;
  });
  fs.writeFileSync(fileURLToPath(new URL('../../src/data/houses.json', import.meta.url)), `{\n${rows.join(',\n')}\n}\n`);
}

await generar({ script: import.meta.url, carpeta: 'fachadas', pieces: Object.fromEntries(Object.keys(CASAS).map((id, i) => [id, draw(id, i)])) });
