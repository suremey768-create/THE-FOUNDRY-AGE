import { WORLD_SCHEMA_VERSION, type WorldDocumentV1, type WorldPoint2, type WorldPoint3 } from './WorldDocument.ts';

export interface WorldValidationIssue { path: string; code: string; message: string; }
export interface WorldValidationOptions {
  hasMaterial?: (id: string) => boolean;
  hasAsset?: (id: string) => boolean;
  maxDimension?: number;
  maxTerrainSamples?: number;
}

const DEFAULT_MAX_DIMENSION = 2048;
const DEFAULT_MAX_TERRAIN_SAMPLES = 4_194_304;
const isFiniteNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const isNonEmpty = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;

function point2Inside(point: WorldPoint2, halfWidth: number, halfDepth: number): boolean {
  return isFiniteNumber(point?.x) && isFiniteNumber(point?.z)
    && point.x >= -halfWidth && point.x <= halfWidth
    && point.z >= -halfDepth && point.z <= halfDepth;
}
function point3Inside(point: WorldPoint3, halfWidth: number, halfDepth: number): boolean {
  return point2Inside(point, halfWidth, halfDepth) && isFiniteNumber(point.y);
}
function orient(a: WorldPoint2, b: WorldPoint2, c: WorldPoint2): number {
  return (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x);
}
function onSegment(a: WorldPoint2, b: WorldPoint2, p: WorldPoint2): boolean {
  return p.x >= Math.min(a.x, b.x) && p.x <= Math.max(a.x, b.x)
    && p.z >= Math.min(a.z, b.z) && p.z <= Math.max(a.z, b.z);
}
function intersects(a: WorldPoint2, b: WorldPoint2, c: WorldPoint2, d: WorldPoint2): boolean {
  const o1 = orient(a, b, c), o2 = orient(a, b, d), o3 = orient(c, d, a), o4 = orient(c, d, b);
  if (((o1 > 0 && o2 < 0) || (o1 < 0 && o2 > 0))
    && ((o3 > 0 && o4 < 0) || (o3 < 0 && o4 > 0))) return true;
  return (o1 === 0 && onSegment(a, b, c)) || (o2 === 0 && onSegment(a, b, d))
    || (o3 === 0 && onSegment(c, d, a)) || (o4 === 0 && onSegment(c, d, b));
}
function selfIntersects(points: WorldPoint2[]): boolean {
  for (let i = 0; i < points.length; i++) {
    const a = points[i]!, b = points[(i + 1) % points.length]!;
    for (let j = i + 1; j < points.length; j++) {
      if (j === i + 1 || (i === 0 && j === points.length - 1)) continue;
      if (intersects(a, b, points[j]!, points[(j + 1) % points.length]!)) return true;
    }
  }
  return false;
}
function validatePolygon(
  polygon: unknown, path: string, halfWidth: number, halfDepth: number, issues: WorldValidationIssue[],
): void {
  if (!Array.isArray(polygon) || polygon.length < 3) {
    issues.push({ path, code: 'polygon-too-small', message: 'Polygon must contain at least three points.' });
    return;
  }
  let allFinite = true;
  polygon.forEach((point, index) => {
    if (!point || !point2Inside(point as WorldPoint2, halfWidth, halfDepth)) {
      allFinite = false;
      issues.push({ path: `${path}[${index}]`, code: 'point-out-of-bounds', message: 'Polygon point must be finite and inside map bounds.' });
    }
  });
  if (allFinite && selfIntersects(polygon as WorldPoint2[])) {
    issues.push({ path, code: 'polygon-self-intersection', message: 'Polygon edges must not self-intersect.' });
  }
}

/** Validates structure, bounds, terrain encoding and optional registry references. */
export function validateWorldDocument(value: unknown, options: WorldValidationOptions = {}): WorldValidationIssue[] {
  const issues: WorldValidationIssue[] = [];
  const add = (path: string, code: string, message: string) => issues.push({ path, code, message });
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return [{ path: '$', code: 'invalid-document', message: 'World document must be an object.' }];
  }
  const doc = value as Partial<WorldDocumentV1>;
  if (doc.schemaVersion !== WORLD_SCHEMA_VERSION) add('schemaVersion', 'unsupported-version', `Only schema version ${WORLD_SCHEMA_VERSION} is supported.`);
  if (!isNonEmpty(doc.mapId)) add('mapId', 'required', 'mapId must be a non-empty string.');

  const metadata = doc.metadata;
  if (!metadata || !isNonEmpty(metadata.name) || !Array.isArray(metadata.tags)
    || !metadata.tags.every(isNonEmpty) || !isNonEmpty(metadata.createdAt) || !isNonEmpty(metadata.updatedAt)) {
    add('metadata', 'invalid-metadata', 'Metadata requires a name, string tags, and created/updated timestamps.');
  }
  const coordinate = doc.coordinateSystem;
  if (!coordinate || coordinate.units !== 'metres' || coordinate.upAxis !== 'Y'
    || coordinate.origin !== 'center' || coordinate.xAxis !== 'east' || coordinate.zAxis !== 'south') {
    add('coordinateSystem', 'unsupported-coordinates', 'Coordinate system must use metres, Y-up, centred origin, +X east and +Z south.');
  }

  const width = doc.dimensions?.width, depth = doc.dimensions?.depth;
  const maxDimension = options.maxDimension ?? DEFAULT_MAX_DIMENSION;
  if (!Number.isInteger(width) || !Number.isInteger(depth) || (width ?? 0) < 1 || (depth ?? 0) < 1
    || (width ?? 0) > maxDimension || (depth ?? 0) > maxDimension) {
    add('dimensions', 'invalid-dimensions', `Width and depth must be integers from 1 to ${maxDimension} metres.`);
    return issues;
  }
  if (!isFiniteNumber(doc.dimensions?.maxElevation) || doc.dimensions.maxElevation <= 0 || doc.dimensions.maxElevation > 1000) {
    add('dimensions.maxElevation', 'invalid-elevation-limit', 'maxElevation must be greater than 0 and no more than 1000 metres.');
  }
  const w = width!, d = depth!;
  const sampleCount = (w + 1) * (d + 1), cellCount = w * d;
  if (sampleCount > (options.maxTerrainSamples ?? DEFAULT_MAX_TERRAIN_SAMPLES)) {
    add('terrain', 'terrain-too-large', 'Terrain sample count exceeds the configured safety limit.');
    return issues;
  }

  const terrain = doc.terrain;
  if (!terrain || terrain.sampleSpacing !== 1 || terrain.width !== w + 1 || terrain.depth !== d + 1
    || terrain.elevationEncoding !== 'int16-decimetres' || !isFiniteNumber(terrain.elevationOffsetMetres)
    || !Array.isArray(terrain.elevations) || terrain.elevations.length !== sampleCount) {
    add('terrain', 'invalid-heightfield', 'Terrain must use a 1 m heightfield with dimensions + 1 samples on each axis.');
  } else {
    terrain.elevations.forEach((sample, index) => {
      const elevation = terrain.elevationOffsetMetres + sample * 0.1;
      if (!Number.isInteger(sample) || sample < -32768 || sample > 32767
        || !isFiniteNumber(elevation) || Math.abs(elevation) > (doc.dimensions?.maxElevation ?? 0)) {
        add(`terrain.elevations[${index}]`, 'invalid-height-sample', 'Height samples must be signed int16 decimetres within maxElevation.');
      }
    });
  }

  const paint = terrain?.paint;
  if (!paint || paint.cellSize !== 1 || !Array.isArray(paint.materialPalette)
    || paint.materialPalette.length < 1 || paint.materialPalette.length > 256
    || !Array.isArray(paint.materialIndices) || paint.materialIndices.length !== cellCount) {
    add('terrain.paint', 'invalid-paint-layer', 'Paint requires a 1 m cell layer, 1–256 materials and one index per cell.');
  } else {
    const palette = new Set<string>();
    paint.materialPalette.forEach((id, index) => {
      if (!isNonEmpty(id) || palette.has(id)) add(`terrain.paint.materialPalette[${index}]`, 'invalid-material-id', 'Material IDs must be non-empty and unique.');
      palette.add(id);
      if (options.hasMaterial && !options.hasMaterial(id)) add(`terrain.paint.materialPalette[${index}]`, 'missing-material', `Unknown material ID: ${id}`);
    });
    paint.materialIndices.forEach((index, cell) => {
      if (!Number.isInteger(index) || index < 0 || index >= paint.materialPalette.length) {
        add(`terrain.paint.materialIndices[${cell}]`, 'invalid-material-index', 'Material index must reference the palette.');
      }
    });
  }

  const collections = ['waterBodies', 'roads', 'zones', 'instances'] as const;
  collections.forEach((key) => { if (!Array.isArray(doc[key])) add(key, 'invalid-collection', `${key} must be an array.`); });
  const ids = new Set<string>();
  const registerId = (id: string, path: string) => {
    if (!isNonEmpty(id) || ids.has(id)) add(path, 'invalid-or-duplicate-id', 'Entity IDs must be non-empty and unique within the document.');
    ids.add(id);
  };

  (Array.isArray(doc.waterBodies) ? doc.waterBodies : []).forEach((water, index) => {
    const path = `waterBodies[${index}]`;
    registerId(water.id, `${path}.id`);
    validatePolygon(water.polygon, `${path}.polygon`, w / 2, d / 2, issues);
    if (!isFiniteNumber(water.elevation) || !isNonEmpty(water.materialId)) add(path, 'invalid-water', 'Water requires finite elevation and material ID.');
    if (options.hasMaterial && !options.hasMaterial(water.materialId)) add(`${path}.materialId`, 'missing-material', `Unknown material ID: ${water.materialId}`);
  });
  (Array.isArray(doc.roads) ? doc.roads : []).forEach((road, index) => {
    const path = `roads[${index}]`;
    registerId(road.id, `${path}.id`);
    if (!Array.isArray(road.points) || road.points.length < 2) add(`${path}.points`, 'road-too-short', 'Road centreline requires at least two points.');
    else road.points.forEach((point, pointIndex) => {
      if (!point || !point3Inside(point, w / 2, d / 2)) add(`${path}.points[${pointIndex}]`, 'point-out-of-bounds', 'Road points must be finite and inside map bounds.');
    });
    if (!isFiniteNumber(road.width) || road.width <= 0 || road.width > 64 || !isNonEmpty(road.roadTypeId)) {
      add(path, 'invalid-road', 'Road width must be in (0, 64] metres and roadTypeId must be set.');
    }
  });
  (Array.isArray(doc.zones) ? doc.zones : []).forEach((zone, index) => {
    const path = `zones[${index}]`;
    registerId(zone.id, `${path}.id`);
    if (!isNonEmpty(zone.zoneTypeId)) add(`${path}.zoneTypeId`, 'required', 'Zone type ID is required.');
    validatePolygon(zone.polygon, `${path}.polygon`, w / 2, d / 2, issues);
  });
  (Array.isArray(doc.instances) ? doc.instances : []).forEach((instance, index) => {
    const path = `instances[${index}]`;
    registerId(instance.id, `${path}.id`);
    if (!isNonEmpty(instance.assetId) || (instance.kind !== 'building' && instance.kind !== 'environment')) add(path, 'invalid-instance', 'Instance requires asset ID and supported kind.');
    if (!instance.position || !point3Inside(instance.position, w / 2, d / 2)
      || !isFiniteNumber(instance.rotationY) || !Array.isArray(instance.scale) || instance.scale.length !== 3
      || instance.scale.some((scale) => !isFiniteNumber(scale) || scale <= 0 || scale > 100)) {
      add(path, 'invalid-transform', 'Instance transform must be finite, in bounds, and have positive scale components no greater than 100.');
    }
    if (options.hasAsset && !options.hasAsset(instance.assetId)) add(`${path}.assetId`, 'missing-asset', `Unknown asset ID: ${instance.assetId}`);
  });

  const env = doc.environment;
  if (!env || !isNonEmpty(env.skyPresetId) || !isNonEmpty(env.lightingPresetId) || !isNonEmpty(env.paletteId)
    || typeof env.fogEnabled !== 'boolean' || !isFiniteNumber(env.fogNear) || !isFiniteNumber(env.fogFar)
    || env.fogNear < 0 || env.fogFar <= env.fogNear) {
    add('environment', 'invalid-environment', 'Environment presets and valid fog settings are required.');
  }
  if (doc.editor && (doc.editor.cameraMode !== 'isometric' && doc.editor.cameraMode !== 'top'
    || !Array.isArray(doc.editor.cameraTarget) || doc.editor.cameraTarget.length !== 3
    || doc.editor.cameraTarget.some((part) => !isFiniteNumber(part))
    || !isFiniteNumber(doc.editor.zoom) || doc.editor.zoom <= 0)) {
    add('editor', 'invalid-editor-state', 'Editor view state must contain supported camera, finite target and positive zoom.');
  }
  return issues;
}

export function assertValidWorldDocument(
  value: unknown,
  options: WorldValidationOptions = {},
): asserts value is WorldDocumentV1 {
  const issues = validateWorldDocument(value, options);
  if (issues.length) {
    const details = issues.slice(0, 12).map((issue) => `${issue.path}: ${issue.message}`).join('\n');
    const suffix = issues.length > 12 ? `\n…and ${issues.length - 12} more issue(s).` : '';
    throw new Error(`Invalid world document (${issues.length} issue(s)):\n${details}${suffix}`);
  }
}
