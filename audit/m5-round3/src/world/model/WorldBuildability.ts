import type { WorldDocument, WorldPolygon } from './WorldDocument.ts';
import { worldBounds, type MapSize, type WorldBounds } from './WorldCoordinates.ts';
import { pointInPolygon, pointInsideBounds, polygonTouchesRectangle, preparePolygon,
  rectangleCoveredByUnion, validateBuildabilityPolygon, type GeometryIssue } from '../geometry/PolygonGeometry.ts';

export const MAX_BUILDABILITY_POLYGONS = 64;
export const MAX_BUILDABILITY_VERTICES = 1024;
export interface BuildabilityAreas { buildableAreas: WorldPolygon[]; restrictedAreas: WorldPolygon[]; }

export function validateBuildabilityAreas(value: { buildableAreas?: unknown; restrictedAreas?: unknown }, size: MapSize): GeometryIssue[] {
  const issues: GeometryIssue[] = [];
  let count = 0, vertices = 0;
  for (const key of ['buildableAreas', 'restrictedAreas'] as const) {
    const areas = value[key];
    if (!Array.isArray(areas) || (key === 'buildableAreas' && !areas.length)) {
      issues.push({ path: key, code: 'invalid-buildability', message: `${key} must be an array${key === 'buildableAreas' ? ' with at least one polygon' : ''}.` });
      continue;
    }
    count += areas.length;
    vertices += areas.reduce((n, polygon) => n + (Array.isArray(polygon) ? polygon.length : 0), 0);
  }
  if (count > MAX_BUILDABILITY_POLYGONS || vertices > MAX_BUILDABILITY_VERTICES) {
    return [{ path: 'buildableAreas', code: 'buildability-too-large', message: `Use at most ${MAX_BUILDABILITY_POLYGONS} polygons and ${MAX_BUILDABILITY_VERTICES} total vertices.` }];
  }
  for (const key of ['buildableAreas', 'restrictedAreas'] as const) {
    if (Array.isArray(value[key])) value[key].forEach((polygon, index) => issues.push(...validateBuildabilityPolygon(polygon, worldBounds(size), `${key}[${index}]`)));
  }
  return issues;
}

/** Immutable permissions snapshot; occupancy remains a separate construction concern. */
export class WorldBuildability {
  private readonly allowed;
  private readonly restricted;
  private readonly bounds: WorldBounds;
  private readonly width: number;
  private readonly depth: number;
  private readonly cache = new Map<number, boolean>();

  constructor(document: Pick<WorldDocument, 'dimensions' | 'buildableAreas' | 'restrictedAreas'>) {
    this.bounds = worldBounds(document.dimensions);
    this.width = document.dimensions.width; this.depth = document.dimensions.depth;
    this.allowed = structuredClone(document.buildableAreas).map(preparePolygon);
    this.restricted = structuredClone(document.restrictedAreas).map(preparePolygon);
  }

  isPointBuildable(x: number, z: number): boolean {
    const p = { x, z };
    return Number.isFinite(x) && Number.isFinite(z) && pointInsideBounds(p, this.bounds)
      && this.allowed.some(a => pointInPolygon(p, a.points)) && !this.restricted.some(a => pointInPolygon(p, a.points));
  }

  isRectangleBuildable(rect: WorldBounds): boolean {
    return rect.minX < rect.maxX && rect.minZ < rect.maxZ
      && pointInsideBounds({ x: rect.minX, z: rect.minZ }, this.bounds)
      && pointInsideBounds({ x: rect.maxX, z: rect.maxZ }, this.bounds)
      && !this.restricted.some(p => polygonTouchesRectangle(p, rect)) && rectangleCoveredByUnion(rect, this.allowed);
  }

  isCellBuildable(i: number, j: number): boolean {
    if (!Number.isInteger(i) || !Number.isInteger(j) || i < 0 || j < 0 || i >= this.width || j >= this.depth) return false;
    const key = j * this.width + i;
    const cached = this.cache.get(key);
    if (cached !== undefined) return cached;
    const minX = this.bounds.minX + i, minZ = this.bounds.minZ + j;
    const valid = this.isRectangleBuildable({ minX, maxX: minX + 1, minZ, maxZ: minZ + 1 });
    // Bounded lazy cache: avoid retaining millions of Map entries during audits.
    if (this.cache.size < 65536) this.cache.set(key, valid);
    return valid;
  }
}
