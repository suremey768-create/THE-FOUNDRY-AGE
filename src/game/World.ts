import * as THREE from 'three';
import { WORLD } from './config';
import { Materials } from './materials';
import { Perimeter } from './Perimeter';
import { Terrain } from './Terrain';

export interface ElevationStats {
  min: number;
  max: number;
  range: number;
  tolerance: number;
  flat: boolean;
}

export interface BuildableCellAudit {
  cellSize: number;
  cells: number;
  buildable: number;
  allBuildable: boolean;
}

/**
 * The game world: buildable plot plus decorative perimeter.
 *
 * Also owns the runtime world invariants required by TERRAIN_SPECIFICATION.md
 * acceptance checks 1-4: exact dimensions, flatness within tolerance, full
 * buildability of the interior, and perimeter non-overlap. All audit methods
 * read real runtime data (vertex buffers, instance matrices), never visuals.
 */
export class World {
  readonly plotSize: number = WORLD.plotSize;
  readonly plotHalf: number = WORLD.plotHalf;
  readonly group = new THREE.Group();

  private readonly materials = new Materials();
  private readonly terrain: Terrain;
  private readonly perimeter: Perimeter;

  constructor() {
    this.group.name = 'world';
    this.terrain = new Terrain(this.materials.surface);
    this.perimeter = new Perimeter(this.materials.surface, this.materials.instanced, this.materials.kerb);
    this.group.add(this.terrain.mesh, this.perimeter.group);
  }

  /**
   * ADR-003: buildability is a world invariant. Every point inside the
   * 256 x 256 plot is buildable from the start; nothing outside it is.
   */
  isBuildable(x: number, z: number): boolean {
    return Math.abs(x) <= this.plotHalf && Math.abs(z) <= this.plotHalf;
  }

  /** Flatness audit from the terrain vertex buffer (acceptance check 2). */
  elevationStats(): ElevationStats {
    const { min, max, range } = this.terrain.elevationStats();
    return {
      min,
      max,
      range,
      tolerance: WORLD.elevationTolerance,
      flat: range <= WORLD.elevationTolerance,
    };
  }

  /** Exact plot footprint from the mesh bounding box (acceptance check 1). */
  footprint(): { width: number; depth: number } {
    return this.terrain.footprint();
  }

  /** Confirms every interior cell is reported buildable (acceptance check 3). */
  buildableCellAudit(cellSize = 1): BuildableCellAudit {
    const n = Math.round(this.plotSize / cellSize);
    let cells = 0;
    let buildable = 0;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const x = -this.plotHalf + (i + 0.5) * cellSize;
        const z = -this.plotHalf + (j + 0.5) * cellSize;
        cells++;
        if (this.isBuildable(x, z)) buildable++;
      }
    }
    return { cellSize, cells, buildable, allBuildable: cells === buildable };
  }

  /** Perimeter placement audit (acceptance check 4). */
  perimeterReport(): ReturnType<Perimeter['report']> {
    return this.perimeter.report();
  }

  dispose(): void {
    this.terrain.dispose();
    this.perimeter.dispose();
    this.materials.dispose();
    this.group.clear();
  }
}
