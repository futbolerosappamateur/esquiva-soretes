import type { BarrioVisual } from './barrioColors';

/** Dónde se ve el mapa: la esquina de arriba a la izquierda (en la pantalla) y cuántas veces se agranda. */
export interface MapPlacement {
  x: number;
  y: number;
  zoom: number;
}

/** El dibujo del mapa: el de plastilina (ClayCity) o, si no llegó a bajar, el pixelado (PixelCity). */
export interface CityView {
  /** Pinta cada barrio según su estado (en el orden de los datos del mapa). */
  paint(visuals: BarrioVisual[]): void;
  /** Resalta un barrio. */
  select(index: number): void;
  place(at: MapPlacement): void;
}
