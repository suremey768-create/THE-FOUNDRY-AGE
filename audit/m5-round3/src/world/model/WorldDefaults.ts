import { WORLD_SCHEMA_VERSION, type WorldDocument } from './WorldDocument.ts';
import { fullMapPolygon } from './WorldCoordinates.ts';
import { checkWorldSize, assertOptionsObject, type WorldSizeLimits } from './WorldLimits.ts';
import { checkWorldJsonBudget } from './WorldJsonBudget.ts';

export interface FlatPlainOptions extends WorldSizeLimits { mapId?: string; name?: string; now?: string; width?: number; depth?: number; materialId?: string; }

/** Creates the approved flat 256 × 256 m map unless dimensions are supplied. */
export function createFlatPlainWorldDocument(options: FlatPlainOptions = {}): WorldDocument {
  assertOptionsObject(options);
  const width = options.width ?? 256;
  const depth = options.depth ?? 256;
  const now = options.now ?? new Date().toISOString();
  const materialId = options.materialId ?? 'terrain.grass.default';
  const size = checkWorldSize(width, depth, options);
  if (!size.valid) throw new RangeError(size.message);
  const document: WorldDocument = {
    schemaVersion: WORLD_SCHEMA_VERSION,
    mapId: options.mapId ?? 'tfa-flat-plain-default',
    metadata: {
      name: options.name ?? (width === 256 && depth === 256 ? 'Flat Plain 256 × 256' : `Flat Plain ${width} × ${depth}`),
      description: 'Default flat, buildable plain for The Foundry Age.',
      tags: ['default', 'flat', 'plain'],
      createdAt: now,
      updatedAt: now,
    },
    coordinateSystem: { units: 'metres', upAxis: 'Y', origin: 'center', xAxis: 'east', zAxis: 'south' },
    dimensions: { width, depth, maxElevation: 100 },
    buildableAreas: [fullMapPolygon({ width, depth })],
    restrictedAreas: [],
    terrain: {
      sampleSpacing: 1, width: width + 1, depth: depth + 1,
      elevationEncoding: 'int16-decimetres', elevationOffsetMetres: 0,
      elevations: new Array(size.sampleCount).fill(0),
      paint: { cellSize: 1, materialPalette: [materialId], materialIndices: new Array(size.cellCount).fill(0) },
    },
    waterBodies: [], roads: [], zones: [], instances: [],
    environment: {
      skyPresetId: 'environment.daylight.default',
      lightingPresetId: 'lighting.daylight.soft',
      fogEnabled: true, fogNear: 480, fogFar: 1450,
      paletteId: 'palette.industrial.natural',
    },
    editor: { cameraMode: 'isometric', cameraTarget: [0, 0, 0], zoom: 1 },
  };
  checkWorldJsonBudget(document);
  return document;
}
