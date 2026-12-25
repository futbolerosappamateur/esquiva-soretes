import type { WalkerLook } from '../data/people';
import type { CrowdPlacement, NpcKind, NpcPlacement } from './LevelLayout';

/**
 * Cómo se ve cada persona que camina por el barrio. Los que van mirando el
 * celular (no se corren) se distinguen a simple vista: siempre lo llevan en la
 * mano. Los demás se reparten para que la misma cara no se repita en una
 * pantalla. Sale de los datos de cada uno, sin sorteo: los niveles no cambian.
 */

/** Van con el celular: no ven al jugador. */
export const PHONE_LOOKS: readonly WalkerLook[] = ['celular', 'oficinista', 'selfie'];
/** Caminan a cualquier velocidad. */
const BRISK: readonly WalkerLook[] = ['vecina', 'mate', 'tourist', 'mozo', 'musico'];
/** Dan pasos cortos: sólo si van despacio (u/s). */
const CALM: readonly WalkerLook[] = ['lady', 'abuelo'];
const CALM_SPEED = 21;

/** Con quién arranca cada tipo de persona del nivel. */
const OWN: Record<NpcKind, WalkerLook> = { walker: 'vecina', lady: 'lady', tourist: 'tourist' };

/** Cuánto tarda en repetirse un dibujo si su tipo lo pide (u): algo más que una pantalla. */
const APART = 560;

/** Va eligiendo, de izquierda a derecha, el dibujo que hace más que no aparece. */
function dealer() {
  const last = new Map<WalkerLook, number>();
  const since = (look: WalkerLook, x: number) => x - (last.get(look) ?? -1e6);
  return (x: number, own: WalkerLook | null, pool: readonly WalkerLook[]): WalkerLook => {
    const look = own && pool.includes(own) && since(own, x) >= APART ? own : pool.reduce((a, b) => (since(b, x) > since(a, x) ? b : a));
    last.set(look, x);
    return look;
  };
}

/** En orden de x, con el lugar que tenía cada uno en la lista. */
const byX = <T extends { x: number }>(list: readonly T[]): [T, number][] => list.map((p, i): [T, number] => [p, i]).sort((a, b) => a[0].x - b[0].x || a[1] - b[1]);

/** El dibujo de cada persona de la vereda de juego, en el mismo orden que la lista. */
export function crowdLooks(crowd: readonly CrowdPlacement[]): WalkerLook[] {
  const out: WalkerLook[] = [];
  const deal = dealer();
  const calmToo = [...CALM, ...BRISK];
  for (const [p, i] of byX(crowd)) out[i] = p.distracted ? deal(p.x, null, PHONE_LOOKS) : deal(p.x, OWN[p.kind], p.speed <= CALM_SPEED ? calmToo : BRISK);
  return out;
}

/** Los que van por atrás, contra las casas: el paseador siempre con sus perros; los demás se turnan. */
export function sidewalkLooks(npcs: readonly NpcPlacement[]): WalkerLook[] {
  const out: WalkerLook[] = [];
  const deal = dealer();
  const anyone = [...CALM, ...BRISK];
  for (const [p, i] of byX(npcs)) out[i] = p.kind === 'walker' ? 'walker' : deal(p.x, OWN[p.kind], anyone);
  return out;
}
