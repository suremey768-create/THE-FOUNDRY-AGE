/** Canonical, renderer-independent map data contracts for Nova Engine. */
export const WORLD_SCHEMA_VERSION = 2 as const;
export const WORLD_UNITS = 'metres' as const;
export interface WorldPoint2 { x: number; z: number; }
export interface WorldPoint3 extends WorldPoint2 { y: number; }
/** Ordered simple ring; the closing edge is implicit. Coordinates are world metres. */
export type WorldPolygon = WorldPoint2[];
export interface WorldMetadata { name: string; description?: string; tags: string[]; createdAt: string; updatedAt: string; }
export interface WorldDimensions { width: number; depth: number; maxElevation: number; }
export interface TerrainPaint { cellSize: 1; materialPalette: string[]; materialIndices: number[]; }
export interface WorldTerrain {
  sampleSpacing: 1;
  width: number;
  depth: number;
  elevationEncoding: 'int16-decimetres';
  elevationOffsetMetres: number;
  elevations: number[];
  paint: TerrainPaint;
}
export interface WaterBody { id: string; polygon: WorldPoint2[]; elevation: number; materialId: string; }
export interface Road { id: string; points: WorldPoint3[]; width: number; roadTypeId: string; junctionIds?: string[]; }
export interface Zone { id: string; zoneTypeId: string; polygon: WorldPoint2[]; properties?: Record<string, string | number | boolean>; }
export interface WorldInstance {
  id: string;
  assetId: string;
  kind: 'building' | 'environment';
  position: WorldPoint3;
  rotationY: number;
  scale: [number, number, number];
  properties?: Record<string, string | number | boolean>;
}
export interface EnvironmentSettings {
  skyPresetId: string;
  lightingPresetId: string;
  fogEnabled: boolean;
  fogNear: number;
  fogFar: number;
  paletteId: string;
}
export interface WorldEditorViewState {
  cameraMode: 'isometric' | 'top';
  cameraTarget: [number, number, number];
  zoom: number;
}
/** Historical contract. Never change its literal version when introducing a schema. */
export interface WorldDocumentV1 {
  schemaVersion: 1;
  mapId: string;
  metadata: WorldMetadata;
  coordinateSystem: { units: typeof WORLD_UNITS; upAxis: 'Y'; origin: 'center'; xAxis: 'east'; zAxis: 'south'; };
  dimensions: WorldDimensions;
  terrain: WorldTerrain;
  waterBodies: WaterBody[];
  roads: Road[];
  zones: Zone[];
  instances: WorldInstance[];
  environment: EnvironmentSettings;
  editor?: WorldEditorViewState;
}
export interface WorldDocumentV2 extends Omit<WorldDocumentV1, 'schemaVersion'> {
  schemaVersion: 2;
  buildableAreas: WorldPolygon[];
  restrictedAreas: WorldPolygon[];
}
/** Current canonical representation consumed by the editor and game. */
export type WorldDocument = WorldDocumentV2;
