// Los que llevan la cama elástica (el cavernícola y la nena del hueso), y la paleontóloga de Lascano, que llama por teléfono.
import { caracol, CAVERNICOLA, colita, NENA_HUESO, PALEONTOLOGA, pincel } from '../gente/castro.mjs';
import { muneco, PARADO } from '../gente/muneco.mjs';
import { salacot } from '../gente/parque.mjs';
import { con, cuadros } from '../gente/poses.mjs';

const q = cuadros({ cara: { mouth: 'sonrisa', browUp: 0.4 } });
const mano = (x, y, z) => ({ hand: [x, y, z], pole: [0.2, -1, Math.sign(z) * 0.9] });
/** Agarrando el borde de la lona, con la vista para arriba. */
const lleva = (p) => con(p, { arms: [mano(13, 11, 5), mano(13, 11, -5)], grips: [true, true], head: { ...p.head, lean: -0.24 } });
const serie = (look, cosas = () => []) => {
  const dibujo = (pose) => () => muneco(look, pose, cosas);
  return { quieto: dibujo(lleva(q.idle0)), corre0: dibujo(lleva(q.run0)), corre1: dibujo(lleva(q.run2)), corre2: dibujo(lleva(q.run4)), corre3: dibujo(lleva(q.run6)), gana0: dibujo(q.win0), gana1: dibujo(q.win1), susto: dibujo(q.stepShock) };
};
export const ELLOS = { el: serie({ ...CAVERNICOLA, k: 1.02 }), ella: serie({ ...NENA_HUESO, k: 0.98 }, colita) };
export const RETRATO = () => muneco({ ...PALEONTOLOGA, k: 0.8 }, con(PARADO, { arms: [mano(12, 3, 9), mano(10, 2, -5)], grips: [true, true], head: { yaw: 0.4 }, face: { mouth: 'sonrisa', browUp: 0.6 } }), (S) => [...salacot(S), ...pincel(S), ...caracol(S)]);
