import * as THREE from 'three';
import type { WorldDocument } from '../world/model/WorldDocument.ts';
import { assertValidWorldDocument } from '../world/model/WorldValidation.ts';
import { WorldBuildability } from '../world/model/WorldBuildability.ts';
import { Materials } from './materials.ts';
import { Perimeter } from './Perimeter.ts';
import { Terrain } from './Terrain.ts';
import { commitWorldChanges, disposeAll, prepareSceneSwap, type PreparedWorldChange } from './WorldReplacement.ts';

export interface ElevationStats { min: number; max: number; range: number; tolerance: number; flat: boolean; }
export interface BuildableCellAudit { cellSize: number; cells: number; buildable: number; allBuildable: boolean; }
interface WorldResources {
  document: WorldDocument;
  materials: Materials;
  terrain: Terrain;
  perimeter: Perimeter;
  permissions: WorldBuildability;
}

function createResources(source: WorldDocument): WorldResources {
  assertValidWorldDocument(source);
  const document = structuredClone(source);
  const permissions = new WorldBuildability(document), materials = new Materials();
  let terrain: Terrain | undefined, perimeter: Perimeter | undefined;
  try {
    terrain = new Terrain(materials.surface, document);
    perimeter = new Perimeter(materials.surface, materials.instanced, materials.kerb, document.dimensions);
    return { document, permissions, materials, terrain, perimeter };
  } catch (error) {
    try { disposeAll([() => terrain?.dispose(), () => perimeter?.dispose(), () => materials.dispose()]); }
    catch (cleanup) { throw new AggregateError([error, cleanup], 'World preparation and cleanup failed.'); }
    throw error;
  }
}

function disposeResources(resources: WorldResources): void {
  disposeAll([() => resources.terrain.dispose(), () => resources.perimeter.dispose(), () => resources.materials.dispose()]);
}

export class World {
  readonly group = new THREE.Group();
  private resources: WorldResources;

  constructor(document: WorldDocument) {
    this.resources = createResources(document);
    this.group.name = 'world';
    this.group.add(this.resources.terrain.mesh, this.resources.perimeter.group);
  }

  get document(): WorldDocument { return this.resources.document; }
  private get terrain(): Terrain { return this.resources.terrain; }
  private get permissions(): WorldBuildability { return this.resources.permissions; }

  get plotSize(): number { return this.document.dimensions.width; }
  get plotHalf(): number { return this.plotSize / 2; }
  get terrainMesh() { return this.terrain.mesh; }

  applyHeightSamples(changes: readonly { index: number; value: number }[]): void {
    const ids: number[] = [];
    for (const c of changes) if (Number.isInteger(c.index) && c.index >= 0 && c.index < this.document.terrain.elevations.length) {
      this.document.terrain.elevations[c.index] = c.value;
      ids.push(c.index);
    }
    if (ids.length) this.terrain.updateSamples(this.document, ids);
  }

  finishHeightEdit(): void { this.terrain.finishHeightEdit(); }

  replaceDocument(source: WorldDocument): void {
    const result = commitWorldChanges([this.prepareReplacement(source)]);
    if (result.cleanupErrors.length) console.warn('World activated; superseded resource cleanup reported errors.', result.cleanupErrors);
  }

  /** Prepare all document/geometry/material allocations without touching active state. */
  prepareReplacement(source: WorldDocument): PreparedWorldChange {
    const next = createResources(source), previous = this.resources;
    let committed = false, disposed = false;
    const scene = prepareSceneSwap(this.group, [previous.terrain.mesh, previous.perimeter.group], [next.terrain.mesh, next.perimeter.group]);
    return {
      commit: () => { if (disposed) throw new Error('Replacement already disposed.'); scene.commit(); this.resources = next; committed = true; },
      rollback: () => { this.resources = previous; committed = false; scene.rollback(); },
      dispose: () => { if (!disposed) { disposed = true; disposeResources(committed ? previous : next); } },
    };
  }

  isBuildable(x: number, z: number): boolean { return this.permissions.isPointBuildable(x, z); }
  isCellBuildable = (i: number, j: number): boolean => this.permissions.isCellBuildable(i, j);

  elevationStats(): ElevationStats {
    const { min, max, range } = this.terrain.elevationStats();
    return { min, max, range, tolerance: 1e-6, flat: range <= 1e-6 };
  }
  footprint() { return this.terrain.footprint(); }

  buildableCellAudit(cellSize = 1): BuildableCellAudit {
    if (!Number.isFinite(cellSize) || cellSize <= 0) throw new RangeError('Audit cell size must be positive and finite.');
    const { width, depth } = this.document.dimensions;
    const nx = Math.ceil(width / cellSize), nz = Math.ceil(depth / cellSize);
    let buildable = 0;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const minX = -width / 2 + i * cellSize, minZ = -depth / 2 + j * cellSize;
      if (cellSize === 1 ? this.isCellBuildable(i, j) : this.permissions.isRectangleBuildable({ minX, maxX: minX + cellSize, minZ, maxZ: minZ + cellSize })) buildable++;
    }
    const cells = nx * nz;
    return { cellSize, cells, buildable, allBuildable: cells === buildable };
  }

  perimeterReport(): ReturnType<Perimeter['report']> { return this.resources.perimeter.report(); }
  dispose(): void { disposeResources(this.resources); this.group.clear(); }
}
