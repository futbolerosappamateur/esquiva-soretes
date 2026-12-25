/**
 * El color de cada barrio en el mapa de plastilina. No depende de Phaser.
 */
import { hexToInt, mix } from '../../graphics/color';
import type { MapRaster } from './geo';

export type BarrioStatus = 'locked' | 'next' | 'available' | 'completed';

export interface BarrioVisual {
  status: BarrioStatus;
  /** 0..1 durante la animación de desbloqueo (de gris a color). */
  unlockT?: number;
}

/** Los colores de la plastilina. Ninguno es celeste río ni verde pasto: se tienen que despegar de lo que los rodea. */
export const CLAY_COLORS = ['#f6a644', '#ab8cec', '#f08aa8', '#f5d352', '#4ec9b4', '#f07f5e', '#93d67c', '#a9b9f5'] as const;
/** Plastilina sin amasar: hacia este gris van los bloqueados. */
const DORMANT = '#8d8499';
/** Cuánto se apaga un barrio bloqueado; el próximo a destrabarse, menos. */
const FADE = { locked: 0.7, next: 0.38 } as const;

/** Qué barrios se tocan, según la grilla del mapa (índices de barrio). */
export function touchingBarrios({ width, height, ids, labels }: MapRaster): Set<number>[] {
  const out = labels.map(() => new Set<number>());
  const link = (a: number, b: number) => {
    if (a === b || a === 0 || b === 0) return;
    out[a - 1].add(b - 1);
    out[b - 1].add(a - 1);
  };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const p = y * width + x;
      if (x < width - 1) link(ids[p], ids[p + 1]);
      if (y < height - 1) link(ids[p], ids[p + width]);
    }
  }
  return out;
}

/**
 * Reparte los colores: van rotando en el orden pedido (el de la campaña) y dos
 * barrios que se tocan nunca llevan el mismo. Devuelve el color de cada barrio.
 */
export function pickColors(order: readonly number[], touching: readonly ReadonlySet<number>[]): string[] {
  const chosen: (number | undefined)[] = touching.map(() => undefined);
  order.forEach((barrio, turn) => {
    const used = new Set([...touching[barrio]].map((n) => chosen[n]));
    const options = CLAY_COLORS.map((_, k) => (turn + k) % CLAY_COLORS.length);
    chosen[barrio] = options.find((c) => !used.has(c)) ?? options[0];
  });
  return chosen.map((c) => CLAY_COLORS[c ?? 0]);
}

/** El tinte de una pieza según su estado (0xrrggbb). */
export function clayTint(color: string, { status, unlockT = 0 }: BarrioVisual): number {
  const fade = status === 'locked' || status === 'next' ? FADE[status] * (1 - unlockT) : 0;
  return hexToInt(mix(color, DORMANT, fade));
}
