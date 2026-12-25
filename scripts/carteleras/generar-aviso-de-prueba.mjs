// Un aviso pago de mentira (una bicicletería que no existe) para el servidor de prueba, con las
// medidas que tiene que mandar un anunciante: 432 × 216 px el apaisado y 192 × 288 px el vertical.
//
//   node scripts/carteleras/generar-aviso-de-prueba.mjs   → scripts/online-sandbox/avisos/prueba/*.webp
import { generar } from '../plastilina/exportar.mjs';
import { ball, box, cut, join, model, stick } from '../plastilina/formas.mjs';
import { hex, roundEdge } from '../plastilina/plastilina.mjs';
import { back, line, PANEL, rays } from './afiche.mjs';

/** Una bici de costado: las ruedas de radio `r`, a `r * 2.7` una de la otra. */
function bici(cx, cy, r) {
  const L = cx - r * 1.35;
  const R = cx + r * 1.35;
  const wheel = (x) => cut(ball(x, cy, r), ball(x, cy, r * 0.76));
  const spokes = (x) => join(0, ...[0, 1, 2, 3].map((k) => stick(x - Math.cos((k * Math.PI) / 4) * r * 0.8, cy - Math.sin((k * Math.PI) / 4) * r * 0.8, x + Math.cos((k * Math.PI) / 4) * r * 0.8, cy + Math.sin((k * Math.PI) / 4) * r * 0.8, r * 0.035)));
  const seat = [cx - r * 0.45, cy - r * 1.15];
  const neck = [cx + r * 0.85, cy - r * 1.05];
  const pedal = [cx - r * 0.1, cy + r * 0.05];
  const tube = r * 0.095;
  return [
    { d: join(0.2, box(seat[0], seat[1] - r * 0.3, r * 0.36, r * 0.1, r * 0.1), stick(neck[0] - r * 0.12, neck[1] - r * 0.42, neck[0] + r * 0.28, neck[1] - r * 0.5, r * 0.1)), color: hex('#3a2a22'), tall: 1.6, bevel: 0.6, shine: 0.3 },
    { d: join(0.1, ball(pedal[0], pedal[1], r * 0.2)), color: hex('#ffd23f'), tall: 1.8, bevel: 0.5, shine: 0.6 },
    {
      d: join(0.1, stick(...seat, ...pedal, tube), stick(...pedal, ...neck, tube), stick(...neck, ...seat, tube), stick(L, cy, ...seat, tube), stick(L, cy, ...pedal, tube), stick(R, cy, neck[0] - r * 0.08, neck[1] - r * 0.4, tube), stick(...seat, seat[0], seat[1] - r * 0.25, tube)),
      color: hex('#e2483c'),
      h: (x, y, d) => 1 + 1.2 * roundEdge(d, 0.6),
      shine: 0.5,
    },
    { d: join(0, wheel(L), wheel(R)), color: hex('#37333f'), tall: 1.3, bevel: 0.7, shine: 0.25 },
    { d: join(0, spokes(L), spokes(R)), color: hex('#e8edf2'), tall: 0.5, bevel: 0.2, skin: 0, flat: true },
  ];
}

const AVISO = {
  'bicicleteria-2x1': () =>
    model(...PANEL['2x1'], [
      ...bici(17.5, 23, 6.2),
      line('BICICLETERÍA', 52, 6, 4.4, 36, '#fffaf0'),
      line('LA CADENA', 52, 13.4, 5.2, 36, '#ffe15c'),
      line('ARREGLOS EN EL DÍA', 52, 25.6, 2.6, 35, '#fffaf0', { tall: 0.6, bevel: 0.35 }),
      rays(17.5, 19, 14, '#5fc47c', 24),
      back(PANEL['2x1'], '#2f9a55', '#22803f'),
    ], { seed: 900 }),
  'bicicleteria-2x3': () =>
    model(...PANEL['2x3'], [
      ...bici(16, 17.4, 5.6),
      line('BICICLETERÍA', 16, 28, 3.6, 27.5, '#fffaf0'),
      line('LA CADENA', 16, 33.4, 4.4, 27.5, '#ffe15c'),
      line('ARREGLOS EN EL DÍA', 16, 42, 2, 27, '#fffaf0', { tall: 0.6, bevel: 0.35 }),
      rays(16, 14, 14, '#5fc47c', 22),
      back(PANEL['2x3'], '#2f9a55', '#22803f'),
    ], { seed: 940 }),
};

await generar({ script: import.meta.url, carpeta: '../../scripts/online-sandbox/avisos/prueba', pieces: AVISO, soft: { 'bicicleteria-2x1': 6, 'bicicleteria-2x3': 6 } });
