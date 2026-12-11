import * as THREE from 'three';
import type { WorldDocumentV1 } from '../world/model/WorldDocument.ts';
import { assertValidWorldDocument } from '../world/model/WorldValidation.ts';
import { Materials } from './materials.ts';
import { Perimeter } from './Perimeter.ts';
import { Terrain } from './Terrain.ts';

export interface ElevationStats { min: number; max: number; range: number; tolerance: number; flat: boolean; }
export interface BuildableCellAudit { cellSize: number; cells: number; buildable: number; allBuildable: boolean; }

/** Runtime scene projection of the canonical, validated world document. */
export class World {
  readonly plotSize: number;
  readonly plotHalf: number;
  readonly group = new THREE.Group();
  readonly document: WorldDocumentV1;

  private readonly materials = new Materials();
  private readonly terrain: Terrain;
  private readonly perimeter: Perimeter;

  constructor(document: WorldDocumentV1) {
    assertValidWorldDocument(document);
    this.document = document;
    this.plotSize = document.dimensions.width;
    this.plotHalf = this.plotSize / 2;
    this.group.name = 'world';
    this.terrain = new Terrain(this.materials.surface, document);
    this.perimeter = new Perimeter(this.materials.surface, this.materials.instanced, this.materials.kerb);
    this.group.add(this.terrain.mesh, this.perimeter.group);
  }

  isBuildable(x: number, z: number): boolean {
    return Math.abs(x) <= this.plotHalf && Math.abs(z) <= this.document.dimensions.depth / 2;
  }

  elevationStats(): ElevationStats {
    const { min, max, range } = this.terrain.elevationStats();
    return { min, max, range, tolerance: 1e-6, flat: range <= 1e-6 };
  }

  footprint(): { width: number; depth: number } { return this.terrain.footprint(); }

  buildableCellAudit(cellSize = 1): BuildableCellAudit {
    const nx = Math.round(this.document.dimensions.width / cellSize);
    const nz = Math.round(this.document.dimensions.depth / cellSize);
    let cells = 0;
    let buildable = 0;
    for (let i = 0; i < nx; i++) {
      for (let j = 0; j < nz; j++) {
        const x = -this.document.dimensions.width / 2 + (i + 0.5) * cellSize;
        const z = -this.document.dimensions.depth / 2 + (j + 0.5) * cellSize;
        cells++;
        if (this.isBuildable(x, z)) buildable++;
      }
    }
    return { cellSize, cells, buildable, allBuildable: cells === buildable };
  }

  perimeterReport(): ReturnType<Perimeter['report']> { return this.perimeter.report(); }

  dispose(): void {
    this.terrain.dispose();
    this.perimeter.dispose();
    this.materials.dispose();
    this.group.clear();
  }
}
