import { WORLD } from './config';

export const GRID_CELL_SIZE = 1;
export const GRID_CELLS = WORLD.plotSize / GRID_CELL_SIZE;

export interface GridCell {
  readonly i: number;
  readonly j: number;
}

export interface BuildingFootprint {
  readonly width: number;
  readonly depth: number;
}

export interface PlacementCheck {
  readonly valid: boolean;
  readonly reason: 'valid' | 'out-of-bounds' | 'occupied';
  readonly cells: readonly GridCell[];
}

/** Maps a world-space ground point to the containing 1 m cell. */
export function worldToCell(x: number, z: number): GridCell | null {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
  if (x < -WORLD.plotHalf || x > WORLD.plotHalf || z < -WORLD.plotHalf || z > WORLD.plotHalf) {
    return null;
  }
  return {
    i: Math.min(GRID_CELLS - 1, Math.floor((x + WORLD.plotHalf) / GRID_CELL_SIZE)),
    j: Math.min(GRID_CELLS - 1, Math.floor((z + WORLD.plotHalf) / GRID_CELL_SIZE)),
  };
}

/** Returns the centre of a logical cell in the ADR-005 world coordinates. */
export function cellCenter(cell: GridCell): { x: number; y: 0; z: number } {
  return {
    x: -WORLD.plotHalf + (cell.i + 0.5) * GRID_CELL_SIZE,
    y: 0,
    z: -WORLD.plotHalf + (cell.j + 0.5) * GRID_CELL_SIZE,
  };
}

/** Rotate a rectangular footprint by 90 degrees. */
export function rotateFootprint(footprint: BuildingFootprint): BuildingFootprint {
  return { width: footprint.depth, depth: footprint.width };
}

/**
 * Checks a bottom-left anchored footprint against plot bounds and occupied cells.
 * Occupancy keys are stable integer cell coordinates ("i,j").
 */
export function checkPlacement(
  anchor: GridCell,
  footprint: BuildingFootprint,
  occupied: ReadonlySet<string>,
): PlacementCheck {
  const cells: GridCell[] = [];
  if (
    !Number.isInteger(anchor.i) ||
    !Number.isInteger(anchor.j) ||
    !Number.isInteger(footprint.width) ||
    !Number.isInteger(footprint.depth) ||
    footprint.width <= 0 ||
    footprint.depth <= 0
  ) {
    return { valid: false, reason: 'out-of-bounds', cells };
  }

  if (
    anchor.i < 0 ||
    anchor.j < 0 ||
    anchor.i + footprint.width > GRID_CELLS ||
    anchor.j + footprint.depth > GRID_CELLS
  ) {
    return { valid: false, reason: 'out-of-bounds', cells };
  }

  for (let i = anchor.i; i < anchor.i + footprint.width; i++) {
    for (let j = anchor.j; j < anchor.j + footprint.depth; j++) {
      if (occupied.has(cellKey(i, j))) {
        return { valid: false, reason: 'occupied', cells };
      }
      cells.push({ i, j });
    }
  }
  return { valid: true, reason: 'valid', cells };
}

export function cellKey(i: number, j: number): string {
  return `${i},${j}`;
}
