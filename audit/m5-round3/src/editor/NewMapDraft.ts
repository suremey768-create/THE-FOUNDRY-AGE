import type { WorldDocument, WorldPoint2, WorldPolygon } from '../world/model/WorldDocument.ts';
import { createFlatPlainWorldDocument } from '../world/model/WorldDefaults.ts';
import { checkWorldSize } from '../world/model/WorldLimits.ts';
import { fullMapPolygon, worldBounds, type MapSize } from '../world/model/WorldCoordinates.ts';
import { validateBuildabilityAreas, type BuildabilityAreas } from '../world/model/WorldBuildability.ts';
import { validateBuildabilityPolygon } from '../world/geometry/PolygonGeometry.ts';
import { createMapId } from '../world/serialization/BrowserWorldStore.ts';
import { assertValidWorldDocument } from '../world/model/WorldValidation.ts';

export type AreaKind = keyof BuildabilityAreas;
export interface AreaSelection { kind: AreaKind; index: number; }

/** No heightfield allocations until createDocument. Invalid edits never replace committed rings. */
export class NewMapDraft {
  name = 'Untitled map';
  dimensions: MapSize = { width: 256, depth: 256 };
  areas: BuildabilityAreas = { buildableAreas: [], restrictedAreas: [] };
  current: WorldPolygon = [];
  kind: AreaKind = 'buildableAreas';
  selected: AreaSelection | null = null;
  changed = false;

  setDimensions(width: number, depth: number): void {
    const size = checkWorldSize(width, depth);
    if (!size.valid) throw new RangeError(size.message);
    const bounds = worldBounds(size);
    for (const kind of ['buildableAreas', 'restrictedAreas'] as const) for (const polygon of this.areas[kind]) {
      const issue = validateBuildabilityPolygon(polygon, bounds)[0];
      if (issue) throw new Error('Existing polygons do not fit these dimensions. Clear the draft first. ' + issue.message);
    }
    if (this.current.some(p => p.x < bounds.minX || p.x > bounds.maxX || p.z < bounds.minZ || p.z > bounds.maxZ)) {
      throw new Error('Current vertices do not fit these dimensions. Cancel the unfinished polygon first.');
    }
    this.dimensions = { width, depth }; this.changed = true;
  }

  addVertex(point: WorldPoint2): void {
    const b = worldBounds(this.dimensions);
    if (!Number.isFinite(point.x) || !Number.isFinite(point.z) || point.x < b.minX || point.x > b.maxX || point.z < b.minZ || point.z > b.maxZ) {
      throw new Error('Place vertices inside the map boundary.');
    }
    if (this.current.length >= 256) throw new Error('A polygon may have at most 256 vertices.');
    const last = this.current.at(-1);
    if (last?.x === point.x && last.z === point.z) throw new Error('Choose a different position for the next vertex.');
    this.current.push({ ...point }); this.selected = null; this.changed = true;
  }
  undoVertex(): void { this.current.pop(); }
  cancelPolygon(): void { this.current = []; }
  finishPolygon(): void {
    const issues = validateBuildabilityPolygon(this.current, worldBounds(this.dimensions));
    if (issues.length) throw new Error(issues[0]!.message);
    const next = structuredClone(this.areas);
    next[this.kind].push(structuredClone(this.current));
    this.assertBudget(next);
    this.areas = next; this.selected = { kind: this.kind, index: next[this.kind].length - 1 };
    this.current = []; this.changed = true;
  }

  moveVertex(selection: AreaSelection, vertex: number, point: WorldPoint2): void {
    const polygon = this.areas[selection.kind][selection.index];
    if (!polygon || !polygon[vertex]) throw new Error('Choose an existing polygon vertex.');
    const candidate = structuredClone(polygon); candidate[vertex] = { ...point };
    const issue = validateBuildabilityPolygon(candidate, worldBounds(this.dimensions))[0];
    if (issue) throw new Error(issue.message);
    this.areas[selection.kind][selection.index] = candidate; this.changed = true;
  }
  deleteSelected(): void {
    if (this.selected) { this.areas[this.selected.kind].splice(this.selected.index, 1); this.selected = null; this.changed = true; }
  }
  clear(): void { this.areas = { buildableAreas: [], restrictedAreas: [] }; this.current = []; this.selected = null; this.changed = true; }
  allowWholeMap(): void {
    this.current = []; this.areas.buildableAreas = [fullMapPolygon(this.dimensions)];
    this.selected = { kind: 'buildableAreas', index: 0 }; this.changed = true;
  }
  private assertBudget(areas: BuildabilityAreas): void {
    // An unfinished draft may have restrictions before its first allowed polygon.
    const issue = validateBuildabilityAreas(areas, this.dimensions).find(i => i.code !== 'invalid-buildability');
    if (issue) throw new Error(issue.message);
  }
  createDocument(): WorldDocument {
    if (!this.name.trim()) throw new Error('Enter a map name.');
    if (this.current.length) throw new Error('Close or cancel the unfinished polygon before creating the map.');
    const issues = validateBuildabilityAreas(this.areas, this.dimensions);
    if (issues.length) throw new Error(issues[0]!.message);
    const document = createFlatPlainWorldDocument({ ...this.dimensions, name: this.name.trim(), mapId: createMapId() });
    document.metadata.tags = ['flat', 'authored'];
    document.metadata.description = 'Authored with Nova Map Editor.';
    document.buildableAreas = structuredClone(this.areas.buildableAreas);
    document.restrictedAreas = structuredClone(this.areas.restrictedAreas);
    assertValidWorldDocument(document);
    return document;
  }
}
