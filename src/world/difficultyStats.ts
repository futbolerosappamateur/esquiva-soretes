import { LEVEL_GEN } from '../config/balance';
import { LAYOUT } from '../config/constants';
import { variantOf } from '../entities/obstacles/ObstacleTypes';
import { PROP_DEFS, type LevelLayout } from './LevelLayout';
import { PathGrid } from './PathGrid';

/**
 * Medidas de dificultad de un nivel ya generado (para las pruebas y el reporte
 * de `npm run dificultad`; el juego no las usa).
 */

/** Grilla de caminos de una cuadra (en coordenadas de la cuadra), con sus árboles, faroles y obstáculos. */
export function blockGrid(layout: LevelLayout, blockIndex: number, withObstacles = true): PathGrid {
  const b = layout.blocks[blockIndex];
  const grid = new PathGrid(b.endX - b.startX + 60, LAYOUT.walkMinY, LAYOUT.walkMaxY, LEVEL_GEN.gridCell, LEVEL_GEN.pathMargin);
  for (const p of layout.props) if (p.x > b.startX - 60 && p.x < b.endX + 60) grid.block(p.x - b.startX, p.y, PROP_DEFS[p.kind].solid);
  if (withObstacles) {
    for (const o of layout.obstacles) if (o.x >= b.startX - 40 && o.x < b.endX + 40) grid.block(o.x - b.startX, o.y, variantOf(o.type, o.variant).footprint);
  }
  return grid;
}

/**
 * Esquive: lo mínimo que hay que moverse en profundidad (px) para cruzar una
 * cuadra sin pisar nada, avanzando en diagonal (una fila por columna) o,
 * frenando, de costado (cuesta el doble). Es una cota: un camino así siempre
 * existe (lo garantiza el generador) y el jugador se mueve al menos eso.
 * Se lleva columna por columna: el generador lo va midiendo mientras arma la cuadra.
 */
export class DodgeMeter {
  private cost: Float64Array;
  private col: number;

  constructor(
    private readonly grid: PathGrid,
    startCol: number,
  ) {
    const R = grid.rows;
    this.col = startCol;
    this.cost = new Float64Array(R).fill(Infinity);
    for (let r = 0; r < R; r++) if (!grid.isBlocked(startCol, r)) this.cost[r] = 0;
    this.relax(startCol, this.cost);
  }

  /** Lo mínimo que hubo que moverse hasta la última columna medida. */
  get value(): number {
    let best = Infinity;
    for (const v of this.cost) if (v < best) best = v;
    return Number.isFinite(best) ? best : 0;
  }

  /** Sigue midiendo hasta la columna `col` (las columnas ya medidas no se vuelven a mirar). */
  advanceTo(col: number): this {
    const { grid } = this;
    const R = grid.rows;
    for (let c = this.col + 1; c <= Math.min(col, grid.cols - 1); c++) {
      const next = new Float64Array(R).fill(Infinity);
      for (let r = 0; r < R; r++) {
        if (grid.isBlocked(c, r)) continue;
        for (let dr = -1; dr <= 1; dr++) {
          const v = (this.cost[r + dr] ?? Infinity) + Math.abs(dr) * grid.cell;
          if (v < next[r]) next[r] = v;
        }
      }
      this.relax(c, next);
      this.cost = next;
      this.col = c;
    }
    return this;
  }

  private relax(col: number, cost: Float64Array): void {
    const side = this.grid.cell * 2;
    const R = this.grid.rows;
    for (let r = 1; r < R; r++) if (!this.grid.isBlocked(col, r) && cost[r - 1] + side < cost[r]) cost[r] = cost[r - 1] + side;
    for (let r = R - 2; r >= 0; r--) if (!this.grid.isBlocked(col, r) && cost[r + 1] + side < cost[r]) cost[r] = cost[r + 1] + side;
  }
}

/** Esquive para cruzar las columnas c0..c1 (ver DodgeMeter). */
export function dodgeNeeded(grid: PathGrid, c0: number, c1: number): number {
  return new DodgeMeter(grid, c0).advanceTo(c1).value;
}

export interface BlockStats {
  index: number;
  street: string;
  difficulty: [number, number];
  /** Largo de la cuadra con soretes (sin la salida ni la llegada). */
  usable: number;
  /** Decisiones (LOAD_TUNING) que quedaron y las que buscaba el generador. */
  load: number;
  loadTarget: number;
  /** Lo mismo cada 1000 px. */
  loadPer1000: number;
  /** Soretes, gigantes y camuflados (sin las baldosas flojas) cada 1000 px. */
  poopsPer1000: number;
  /** Esquive (ver dodgeNeeded) cada 1000 px. */
  dodgePer1000: number;
  crowd: number;
  distracted: number;
  water: number;
}

export function blockStats(layout: LevelLayout): BlockStats[] {
  return layout.blocks.map((b, i) => {
    const x0 = LEVEL_GEN.startClear;
    const x1 = b.endX - b.startX - LEVEL_GEN.endClear;
    const usable = x1 - x0;
    const grid = blockGrid(layout, i);
    const dodge = dodgeNeeded(grid, grid.colOf(x0), grid.colOf(x1));
    const inBlock = <T extends { x: number }>(list: T[]) => list.filter((o) => o.x >= b.startX && o.x < b.endX);
    const poops = inBlock(layout.obstacles).filter((o) => o.type !== 'looseTile').length;
    const crowd = inBlock(layout.crowd);
    return {
      index: i,
      street: b.street.street,
      difficulty: b.difficulty,
      usable,
      load: b.load ?? 0,
      loadTarget: b.loadTarget ?? 0,
      loadPer1000: ((b.load ?? 0) / usable) * 1000,
      poopsPer1000: (poops / usable) * 1000,
      dodgePer1000: (dodge / usable) * 1000,
      crowd: crowd.length,
      distracted: crowd.filter((p) => p.distracted).length,
      water: layout.waterLadies.filter((w) => w.blockIndex === i).length,
    };
  });
}
