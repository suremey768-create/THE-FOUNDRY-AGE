# World Document Format — V2 (with V1 migration)

This document defines the logical contract for saved Nova Map Editor worlds. The TypeScript interfaces, flat default document, validator, JSON serializer and loader are implemented to match this specification. Rendering objects are derived and must never be serialized.

## Required top-level structure

```ts
interface WorldDocumentV2 {
  schemaVersion: 2;
  mapId: string;
  metadata: {
    name: string;
    description?: string;
    tags: string[];
    createdAt: string;
    updatedAt: string;
  };
  coordinateSystem: {
    units: "metres";
    upAxis: "Y";
    origin: "center";
    xAxis: "east";
    zAxis: "south";
  };
  dimensions: {
    width: number;
    depth: number;
    maxElevation: number;
  };
  buildableAreas: Array<Array<{ x: number; z: number }>>;
  restrictedAreas: Array<Array<{ x: number; z: number }>>;
  terrain: {
    sampleSpacing: 1;
    width: number;
    depth: number;
    elevationEncoding: "int16-decimetres";
    elevationOffsetMetres: number;
    elevations: number[];
    paint: {
      cellSize: 1;
      materialPalette: string[];
      materialIndices: number[];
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
- Terrain sample index is `row * terrain.width + column`. Columns run from -X to +X, rows from +Z to -Z (the shared PlaneGeometry convention). Construction cell `(i,j)` instead runs from the -X/-Z corner. Do not interchange these row directions.

## Construction permissions

- `buildableAreas` contains at least one polygon; `restrictedAreas` may be empty.
- Rings contain at least three finite world-space `{x,z}` points with implicit closure. Both windings work. Rings must have non-zero area and no self-crossing/touching, adjacent duplicate points, repeated closing vertex or doubled-back edges.
- At most 64 polygons across both collections, 256 points per polygon and 1,024 total points. Bounds are `[-width/2,width/2] × [-depth/2,depth/2]`.
- Allowed polygons form a union. A complete construction cell may be covered jointly by multiple allowed polygons; no centre/corner-only shortcut is valid.
- A complete cell may touch permitted/map boundaries while remaining contained. Any touching/intersection/enclosure with a restricted polygon forbids construction.
- Runtime permission caches are derived and never serialized. The exact arrangement algorithm and test evidence are described in `development/NOVA_MAP_EDITOR_M5_REPORT.md`.

## Validation rules

1. Reject unsupported schema versions; migrations must be explicit.
2. Dimensions must be positive integers no greater than 2,048 m per axis; samples must not exceed 4,194,304. Factories/forms enforce the same ceilings before allocation. These are not mobile-performance guarantees.
3. Heightfield and paint array lengths must exactly match the declared dimensions/resolution.
4. Elevation samples must be integers within signed 16-bit range.
5. Material indices must reference an existing palette entry.
6. Entity IDs must be unique within the document.
7. Asset IDs and material IDs must resolve through registries or be reported as missing.
8. Road/zone/water geometry must contain enough points, remain within bounds, and pass self-intersection checks where applicable.
9. Instance transforms must be finite with positive scale ≤100. Optional registry checks report missing assets; a general asset/footprint registry is not implemented. Runtime workshops are not serialized.
10. Loading is atomic: invalid documents do not partially replace the active world.
11. Non-terrain JSON (the entire document with `elevations` and `materialIndices` replaced by empty arrays) must fit 1 MiB UTF-8, including headroom for replacing `metadata.updatedAt` with a 27-character ASCII extended ISO timestamp. The reservation uses the encoded current timestamp size and never discounts a larger existing value. Reserve 7 bytes per int16 elevation and 4 per paint index, including commas. At the 4,194,304-sample ceiling, `11 × samples + 1 MiB < 48 MiB`. Factories, V1/V2 validators and runtime activation enforce this policy; no data is silently truncated. V1 is measured as its prospective V2 representation, including the permission fields.
12. Programmatic documents must contain dense arrays and plain JSON data. Sparse arrays, non-finite numbers, cycles, accessors and non-JSON objects are rejected. An object passed directly between browser realms must be cloned in the receiving realm before validation; JSON import already parses in that realm.

## JSON size policy

Exports and browser snapshots are compact JSON with deterministic sorted object keys and unchanged numeric arrays/schema. Serialization does not clone the large arrays to order keys. The shared hard payload limit is 48 MiB UTF-8 for serialization, import/file preflight and browser-save reload. Import may apply a smaller caller-specified limit, but cannot raise the hard cap. Dimension, sample and byte-limit options must be positive finite safe integers; larger options are clamped to the hard ceilings, and malformed options are rejected. Pretty-printed or third-party input still has to fit the input byte limit. Saving validates and reloads the exact serialized representation before any storage write.

The previous 1300 × 1300 fixture produced 33,825,013 formatted bytes and failed its own 32 MiB import cap. Its compact export is now 6,766,299 bytes. Compact worst-case int16/paint data at 2047 × 2047 also round-trips in the model suite. Neither result measures maximum-map rendering or mobile performance. Actual browser storage quota remains independent, often much smaller than 48 MiB, and save failure must preserve earlier saves.

## Compatibility

`WorldDocumentV1` retains literal `schemaVersion: 1` and its original fields. The loader validates V1, clones it, changes the version to 2 and adds one full-map allowed rectangle plus an empty restriction array. For accepted input, all legacy terrain, metadata, composition collections and optional editor state remain intact. V1 preflight measures the migrated V2 document and timestamp reservation: a legacy payload that would exceed that budget is rejected with the original data unchanged and a message to shorten metadata in a copy. Near-boundary and one-byte-over cases are covered by the Round 3 tests. V2 requires explicit permission fields; missing permissions are rejected rather than repaired. Unknown/future versions are rejected.

## Runtime replacement and diagnostics

The default generated V2 document preserves the approved 256 × 256 dimensions, flat heightfield and visuals. Import parses at most 48 MiB JSON, then migrates/validates and returns detached data. Runtime activation stages terrain/perimeter, grid, camera, lighting and fog. The commit point follows successful activation of every participant. Before it, tested scene attachment failures restore the old references and exact owned parent/child state, including a reparented candidate; rollback and candidate cleanup attempt all participants even after a secondary exception.

After commit, Game first marks the map dirty/render-needed, clears pending terrain edits and history, clears construction occupancy/selection/pointers, detaches old workshops/outline, and sets interaction state. This application-owned core transition precedes old-resource disposal. Participant disposal then runs, followed by detached construction cleanup, history notification, construction invalidation, build-control publication, status publication and render invalidation. Each post-commit action is attempted independently. Failures are retained in `worldReplacementDiagnostics`; console warning is also attempted. These failures do not reverse activation or make `replaceActiveWorld` report failed activation. A failing status callback can prevent the on-screen diagnostic from appearing; the tests verify diagnostic retention and continued processing, not infallible UI publication.

`OwnedResources` registers ownership before external dispose listeners and renderer use. It wraps public `addEventListener`/`removeEventListener`/`hasEventListener` for disposal, preserving listener identity without replacing `dispatchEvent` or reading private dispatcher storage. Wrapped listener errors are collected while later listeners run. `disposeResource` separately attempts the instanced mesh event, instance matrix/color attributes and morph texture; geometry/material owners release those resources separately. Listeners registered before ownership cannot be isolated retroactively. Round 3 checks a partial terrain-construction failure and actual renderer geometry accounting after injected listener failures; this does not prove complete shutdown or GPU-exhaustion recovery.

## Browser snapshots, commit records and recovery

Save first writes a uniquely keyed immutable snapshot, then a backup pointer to the selected valid predecessor when present, then the new active current/previous manifest with a positive sequence. The active manifest write is the commit point. A commit record (`tfa-map:commit:` + snapshot key, containing the key and sequence) is written afterward as recovery evidence; snapshot keys do not encode chronological order. Confirmation-write failures are post-commit diagnostics: the new manifest still identifies a saved map, and pruning is skipped. Game clears the dirty flag for a committed save and reports storage diagnostics. Snapshot/backup/active-manifest write failures preserve the earlier valid save and leave edits dirty; cleanup attempts to remove only the candidate. An interrupted write can leave an unconfirmed snapshot.

Reads and saves build the same candidate inventory from valid primary/backup manifests, valid commit records and the legacy default save. Candidates are ordered by descending known sequence; old pointers without sequence and legacy data use sequence zero, so their chronology may be incomplete. The first loadable candidate is used. A commit record can recover a newer confirmed snapshot even when damaged manifests omit it. Recovery reads never modify or delete storage. The interruption regression captures storage after each of the four writes and verifies restart from those bytes; it does not terminate a browser process or test storage durability across power loss.

Bare snapshot keys with no manifest/commit evidence are retained and listed in `unconfirmedSnapshots`, with a warning, and never automatically activated or pruned. There is no implemented UI to browse/export these keys; explicit recovery remains manual. Unknown/corrupt snapshots, legacy data and unrelated keys are retained even when this exceeds two snapshots. Only after a successful confirmation write may pruning remove older valid snapshots with commit records and two strictly newer valid committed saves. Normal confirmed saves retain two snapshots; failed cleanup may retain more. No snapshots are deleted to free quota before commit. Simultaneous writers in separate tabs are not coordinated. See `src/world/serialization/BrowserWorldStore.ts` and the current Round 3 evidence in `development/NOVA_MAP_EDITOR_M5_REPORT.md`.
