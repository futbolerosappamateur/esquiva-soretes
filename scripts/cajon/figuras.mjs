// La ferretera de Ibarrola: señala el cajón, festeja, se agarra la cabeza, y llama por teléfono con el martillo en la mano.
import { FERRETERA, martillo, vincha } from '../gente/liniers.mjs';
import { muneco, PARADO } from '../gente/muneco.mjs';
import { con, cuadros } from '../gente/poses.mjs';

const { idle0, idle1, win0, win1, stepShock } = cuadros({ cara: { mouth: 'sonrisa', browUp: 0.4 } });
const mano = (x, y, z) => ({ hand: [x, y, z], pole: [0.2, -1, Math.sign(z) * 0.9] });
const dibujo = (pose, more = () => []) => () => muneco({ ...FERRETERA, k: 1.9 }, pose, (S) => [...vincha(S), ...more(S)]);
const senala = (p, y) => con(p, { arms: [mano(13, y, 9), mano(4, 0, -11)], grips: [false, false] });
export const ELLA = { mira0: dibujo(senala(idle0, 2)), mira1: dibujo(senala(idle1, 5)), susto: dibujo(stepShock), gana0: dibujo(win0), gana1: dibujo(win1) };
export const RETRATO = () => muneco({ ...FERRETERA, k: 0.8 }, con(PARADO, { arms: [mano(11, 4, 9), mano(4, 0, -10)], grips: [true, false], head: { yaw: 0.4 }, face: { mouth: 'sonrisa', browUp: 0.6 } }), (S) => [...vincha(S), ...martillo(S)]);
