import { AD_TUNING } from '../../data/ads';
import type { Box } from '../clayTrees';

/**
 * Cuándo se vio una cartelera: al menos la mitad del aviso en la pantalla
 * durante un segundo seguido (el criterio que se usa en publicidad digital).
 * Cada cartelera cuenta una sola vez por intento.
 */
export class AdViewMeter {
  private readonly shown: { time: number; done: boolean }[];

  constructor(private readonly spots: readonly { panel: Box; cover: number }[]) {
    this.shown = spots.map(() => ({ time: 0, done: false }));
  }

  /** Avanza el reloj con lo que se ve entre `left` y `right`; devuelve las carteleras que recién completaron su vista. */
  update(dt: number, left: number, right: number): number[] {
    const out: number[] = [];
    this.spots.forEach((s, i) => {
      const state = this.shown[i];
      if (state.done) return;
      const { x0, x1 } = s.panel;
      const seen = (Math.max(0, Math.min(x1, right) - Math.max(x0, left)) / (x1 - x0)) * (1 - s.cover);
      if (seen < AD_TUNING.viewFraction) {
        state.time = 0;
        return;
      }
      state.time += dt;
      if (state.time < AD_TUNING.viewSeconds) return;
      state.done = true;
      out.push(i);
    });
    return out;
  }
}
