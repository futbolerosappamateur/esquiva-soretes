import type { RNG } from '../../core/rng';
import { BILLBOARDS, HOUSE_ADS, type Ad, type BillboardKind } from '../../data/ads';

/**
 * Qué aviso va en cada cartelera. Primero los pagos, cada uno en tantas como
 * contrató y repartidos por el nivel; las que quedan son de la casa, que se
 * turnan. Nunca hay dos seguidas con el mismo.
 */
export interface AdSlot {
  ad: Ad;
  /** El de la casa que se muestra si la imagen del pago no llegó a tiempo. */
  backup: Ad;
}

export function assignAds(spots: readonly { kind: BillboardKind }[], ads: readonly Ad[], barrioId: string, rng: RNG): AdSlot[] {
  const here = ads.filter((a) => !a.barrios?.length || a.barrios.includes(barrioId));
  const fits = (a: Ad, i: number) => a.art[BILLBOARDS[spots[i].kind].format] !== undefined;

  const paid: (Ad | undefined)[] = spots.map(() => undefined);
  const free = rng.shuffle(spots.map((_, i) => i));
  const wanted = rng.shuffle(here.filter((a) => !a.house).flatMap((a) => Array.from({ length: a.perLevel }, () => a)));
  for (const ad of wanted) {
    const at = free.findIndex((i) => fits(ad, i) && paid[i - 1] !== ad && paid[i + 1] !== ad);
    if (at >= 0) paid[free.splice(at, 1)[0]] = ad;
  }

  const own = here.filter((a) => a.house);
  const used = new Map<string, number>();
  const times = (a: Ad) => used.get(a.id) ?? 0;
  let last: Ad | undefined;
  return spots.map((_, i) => {
    const all = (own.length ? own : HOUSE_ADS).filter((a) => fits(a, i));
    const others = all.filter((a) => a !== last);
    const pool = others.length ? others : all;
    // Los que menos salieron, primero.
    const least = Math.min(...pool.map(times));
    const backup = rng.pick(pool.filter((a) => times(a) === least));
    last = backup;
    if (!paid[i]) used.set(backup.id, times(backup) + 1);
    return { ad: paid[i] ?? backup, backup };
  });
}
