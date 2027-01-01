// La abuela clavadista: espera en el trampolín, vuela estirada o hecha bolita, festeja, sale chorreando, y llama por teléfono.
import { CLAVADISTA } from '../gente/floresta.mjs';
import { ball, muneco, PARADO, roll } from '../gente/muneco.mjs';
import { con, cuadros } from '../gente/poses.mjs';

const { idle0, idle1, win0, win1, stepShock } = cuadros({ cara: { mouth: 'sonrisa', browUp: 0.4 } });
// La malla, más cortita que la de la vereda: al hacerse bolita no le queda cola.
const ELLA = { ...CLAVADISTA, k: 1.05, top: { ...CLAVADISTA.top, long: 2.5 } };
const dibujo = (pose, cosas) => () => muneco(ELLA, pose, cosas);
/** Los brazos bien estirados, a los costados de la gorra y con las manos juntas arriba. */
const brazos = (S) => [-1, 1].flatMap((d) => [roll(S.head, [1, -6, d * 7.6], [1.6, 6, d * 7.4], 2, 1.8, { color: ELLA.skin, skin: 0.6 }), roll(S.head, [1.6, 6, d * 7.4], [2, 17, d * 1.6], 1.8, 1.5, { color: ELLA.skin, skin: 0.6 }), ball(S.head, [2.1, 19, d * 1.2], [1.7, 3, 1.5], { color: ELLA.skin, skin: 0.6 })]);
const arriba = [{ hand: [1, 24, 7], pole: [0, 0, 1] }, { hand: [1, 24, -7], pole: [0, 0, -1] }];
/** Estirada como un palo: las manos adelante de todo y las puntas de los pies. */
const estirada = { hip: { yaw: 0.3, high: 22 }, chest: { yaw: 0, lean: -0.02 }, head: { yaw: 0.6, lean: 0 }, feet: [{ x: -1.6, y: 2, z: 1.5, pitch: 1.1, yaw: 0, weight: 0 }, { x: -2, y: 2, z: -1.5, pitch: 1.1, yaw: 0, weight: 0 }], arms: arriba, face: { mouth: 'sonrisa', browUp: 0.3 } };
/** Hecha bolita: las rodillas contra la panza y los brazos agarrándolas. */
const bolita = { hip: { yaw: 0.3, high: 9.6, lean: 0.25, x: -3 }, chest: { yaw: 0, lean: 0.55 }, head: { yaw: 0.6, lean: 0.35, x: -0.6, y: -1.6 }, feet: [{ x: 4.4, y: 1.4, z: 2.6, pitch: 0.5, yaw: 0.1, weight: 0, pole: [0.5, 1, 0.1] }, { x: 3.6, y: 1.4, z: -2.6, pitch: 0.5, yaw: 0, weight: 0, pole: [0.5, 1, -0.1] }], arms: [{ hand: [10.6, 3.4, 4.6], pole: [0, -0.6, 1] }, { hand: [10.6, 3.4, -4.6], pole: [0, -0.6, -1] }], grips: [true, true], face: { mouth: 'o', browUp: 0.8 } };
export const ABUELA = {
  lista0: dibujo(con(idle0, { arms: arriba }), brazos), lista1: dibujo(con(idle1, { arms: arriba }), brazos),
  estirada: dibujo(estirada, brazos), bolita: dibujo(bolita),
  gana0: dibujo(win0), gana1: dibujo(win1), susto: dibujo(stepShock),
};
export const RETRATO = () => muneco({ ...CLAVADISTA, k: 0.78 }, con(PARADO, { arms: [{ hand: [9, 14, 8], pole: [0, -1, 0.6] }, { hand: [4, 0, -10], pole: [-0.5, -1, -0.7] }], grips: [false, true], head: { yaw: 0.4 }, face: { mouth: 'sonrisa', browUp: 0.6 } }));
