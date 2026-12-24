import { loadRaw, saveJSON } from './storage';

/**
 * Cuántas veces se vio cada aviso, por día y por barrio. Son sólo totales: no
 * dice quién los vio. Se guarda en el dispositivo hasta que el servidor los
 * recibe; sin modo online, queda acá y no sale a ningún lado.
 */
export interface AdViewCount {
  ad: string;
  barrio: string;
  /** Día en Buenos Aires (AAAA-MM-DD). */
  day: string;
  n: number;
}

export interface AdLogStorage {
  load(): unknown;
  save(value: unknown): void;
}

/** Días que se guardan sin poder mandarlos (el servidor no acepta más viejos). */
export const AD_LOG_DAYS = 14;
/** Renglones por envío (el servidor corta en lo mismo). */
export const AD_BATCH = 60;

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const isCount = (v: unknown): v is AdViewCount => {
  const c = v as AdViewCount;
  return typeof c === 'object' && c !== null && typeof c.ad === 'string' && typeof c.barrio === 'string' && DAY.test(String(c.day)) && Number.isInteger(c.n) && c.n > 0;
};

export function buenosAiresDay(ms: number): string {
  // Argentina no cambia la hora: siempre tres horas menos que UTC.
  return new Date(ms - 3 * 3600_000).toISOString().slice(0, 10);
}

export class AdLog {
  private counts: AdViewCount[];

  constructor(
    private readonly storage: AdLogStorage = { load: () => loadRaw('adViews'), save: (v) => saveJSON('adViews', v) },
    private readonly now: () => number = () => Date.now(),
  ) {
    const raw = storage.load();
    this.counts = Array.isArray(raw) ? raw.filter(isCount).map(({ ad, barrio, day, n }) => ({ ad, barrio, day, n })) : [];
    this.prune();
  }

  add(ad: string, barrio: string): void {
    const day = buenosAiresDay(this.now());
    const row = this.counts.find((c) => c.ad === ad && c.barrio === barrio && c.day === day);
    if (row) row.n++;
    else this.counts.push({ ad, barrio, day, n: 1 });
    this.prune();
    this.storage.save(this.counts);
  }

  /** Lo que falta mandar, de a un envío. */
  pending(): AdViewCount[] {
    return this.counts.slice(0, AD_BATCH).map((c) => ({ ...c }));
  }

  /** El servidor recibió esto: se descuenta (lo que se vio mientras tanto, queda). */
  confirm(sent: readonly AdViewCount[]): void {
    for (const s of sent) {
      const row = this.counts.find((c) => c.ad === s.ad && c.barrio === s.barrio && c.day === s.day);
      if (row) row.n -= s.n;
    }
    this.counts = this.counts.filter((c) => c.n > 0);
    this.storage.save(this.counts);
  }

  get total(): number {
    return this.counts.reduce((n, c) => n + c.n, 0);
  }

  private prune(): void {
    const oldest = buenosAiresDay(this.now() - AD_LOG_DAYS * 24 * 3600_000);
    this.counts = this.counts.filter((c) => c.day >= oldest);
  }
}
