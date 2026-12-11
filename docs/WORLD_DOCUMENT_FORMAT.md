# World Document Format — v1

This document defines the logical contract for saved Nova Map Editor worlds. The TypeScript interfaces will be implemented to match this specification. Rendering objects are derived and must never be serialized.

## Required top-level structure

```ts
interface WorldDocumentV1 {
  schemaVersion: 1;
  mapId: string;                 // stable UUID
  metadata: {
    name: string;
    description?: string;
    tags: string[];
    createdAt: string;           // ISO-8601
    updatedAt: string;           // ISO-8601
  };
  coordinateSystem: {
    units: "metres";
    upAxis: "Y";
    origin: "center";
    xAxis: "east";
    zAxis: "south";
  };
  dimensions: {
    width: number;               // integer metres
    depth: number;               // integer metres
    maxElevation: number;
  };
  terrain: {
    sampleSpacing: 1;
    width: number;               // dimensions.width + 1
    depth: number;               // dimensions.depth + 1
    elevationEncoding: "int16-decimetres";
    elevationOffsetMetres: number;
    elevations: number[];        // row-major signed integer samples
    paint: {
      cellSize: 1;
      materialPalette: string[]; // stable material IDs
      materialIndices: number[]; // row-major, width * depth
    };
  };
  waterBodies: WaterBody[];
  roads: Road[];
  zones: Zone[];
  instances: WorldInstance[];
  environment: EnvironmentSettings;
  editor?: {
    cameraMode: "isometric" | "top";
    cameraTarget: [number, number, number];
    zoom: number;
  };
}
```

## Entity contracts

- `WaterBody`: stable id, polygon ring in world XZ, elevation in metres, water material ID.
- `Road`: stable id, ordered centreline points in world XYZ, width in metres, road type ID, optional junction IDs.
- `Zone`: stable id, zone type ID, polygon ring in world XZ, optional domain properties.
- `WorldInstance`: stable id, asset ID, kind (`building` or `environment`), position, yaw rotation, scale where asset permits it, and optional validated domain properties.
- `EnvironmentSettings`: stable sky/lighting preset IDs, fog settings, and environment palette references.

All IDs are stable strings. All numeric values must be finite. Geometry must be within the declared world bounds unless a specific entity type explicitly permits an external decorative region.

## Terrain encoding

- Elevation samples are row-major, signed integer decimetres relative to `elevationOffsetMetres`.
- For a 256 × 256 m map at 1 m spacing, the heightfield has 257 × 257 = 66,049 samples.
- Decoded elevation in metres = `elevationOffsetMetres + sample * 0.1`.
- Material indices are row-major with 256 × 256 = 65,536 entries for the default map.
- Material palette index 0 is the required fallback material.
- A flat map stores zero elevation samples and may use a single material layer.

## Validation rules

1. Reject unsupported schema versions; migrations must be explicit.
2. Dimensions must be positive integers within configured safety limits.
3. Heightfield and paint array lengths must exactly match the declared dimensions/resolution.
4. Elevation samples must be integers within signed 16-bit range.
5. Material indices must reference an existing palette entry.
6. Entity IDs must be unique within the document.
7. Asset IDs and material IDs must resolve through registries or be reported as missing.
8. Road/zone/water geometry must contain enough points, remain within bounds, and pass self-intersection checks where applicable.
9. Instance transforms must be finite; scale and placement constraints are checked against asset definitions.
10. Loading is atomic: invalid documents do not partially replace the active world.

## Compatibility

The first migration path is from the current hard-coded flat-plain runtime to a generated v1 flat document. The generated document must preserve 256 × 256 m dimensions, Y=0 elevation, coordinate origin, and current visual surface defaults. The existing game must continue to load the same default map before editor features are enabled.
```
