import type { MapSize } from '../world/model/WorldCoordinates.ts';

export const GRID_CELL_SIZE = 1;
export interface GridCell { readonly i: number; readonly j: number; }
export interface BuildingFootprint { readonly width: number; readonly depth: number; }
export interface PlacementGrid extends MapSize { isCellBuildable: (i: number, j: number) => boolean; }
export interface PlacementCheck {
  readonly valid: boolean;
  readonly reason: 'valid' | 'out-of-bounds' | 'occupied' | 'not-buildable';
  readonly cells: readonly GridCell[];
}

/** Centred world coordinates; X and Z extents remain independent, including odd sizes. */
export function worldToCell(x: number, z: number, size: MapSize): GridCell | null {
  if (!Number.isFinite(x) || !Number.isFinite(z)
    || x < -size.width / 2 || x > size.width / 2 || z < -size.depth / 2 || z > size.depth / 2) return null;
  return { i: Math.min(size.width - 1, Math.floor(x + size.width / 2)),
    j: Math.min(size.depth - 1, Math.floor(z + size.depth / 2)) };
}

export function cellCenter(cell: GridCell, size: MapSize): { x: number; y: 0; z: number } {
  return { x: -size.width / 2 + cell.i + .5, y: 0, z: -size.depth / 2 + cell.j + .5 };
}

export function rotateFootprint(footprint: BuildingFootprint): BuildingFootprint {
  return { width: footprint.depth, depth: footprint.width };
}

/** Shared by preview AND commit. Every occupied cell's complete square is checked. */
export function checkPlacement(anchor: GridCell, footprint: BuildingFootprint,
  occupied: ReadonlySet<string>, grid: PlacementGrid): PlacementCheck {
  const cells: GridCell[] = [];
  if (!Number.isInteger(anchor.i) || !Number.isInteger(anchor.j)
    || !Number.isInteger(footprint.width) || !Number.isInteger(footprint.depth)
    || footprint.width <= 0 || footprint.depth <= 0 || anchor.i < 0 || anchor.j < 0
    || anchor.i + footprint.width > grid.width || anchor.j + footprint.depth > grid.depth) {
    return { valid: false, reason: 'out-of-bounds', cells };
  }
  for (let i = anchor.i; i < anchor.i + footprint.width; i++) for (let j = anchor.j; j < anchor.j + footprint.depth; j++) {
    if (!grid.isCellBuildable(i, j)) return { valid: false, reason: 'not-buildable', cells };
    if (occupied.has(cellKey(i, j))) return { valid: false, reason: 'occupied', cells };
    cells.push({ i, j });
  }
  return { valid: true, reason: 'valid', cells };
}

export function cellKey(i: number, j: number): string { return `${i},${j}`; }
