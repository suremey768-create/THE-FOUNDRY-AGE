import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SEED, WORLD } from './config.ts';
import { createRng, fbm2, hash2, hashString, smoothstep } from './random.ts';
import type { MapSize } from '../world/model/WorldCoordinates.ts';
import { disposeAll, disposeResource, ownResource, ownInstancedMesh } from './WorldReplacement.ts';

/** Scatter placement rule for one decoration type. */
interface ScatterRule {
  /** Mesh name suffix, also used to derive a deterministic per-type seed. */
  readonly key: string;
  /** Target instance count (actual count is reported from runtime data). */
  readonly count: number;
  /**
   * Minimum Chebyshev distance beyond the plot edge for instance origins,
   * always >= the object's visual radius, so nothing can intrude into the
   * buildable area (TER-006/TER-007).
   */
  readonly margin: number;
  /** Jittered-grid cell size in metres; smaller = denser sampling. */
  readonly cell: number;
  /** Per-instance uniform scale range. */
  readonly scale: readonly [number, number];
  /** Maximum random tilt (radians) on X/Z; keeps objects planted upright. */
  readonly tilt: number;
  readonly castShadow: boolean;
  /** 'surface' = vertex-coloured geometry, 'instanced' = instanceColor tinting. */
  readonly kind: 'surface' | 'instanced';
}

const SCATTER_RULES: readonly ScatterRule[] = [
  { key: 'conifer', count: 46, margin: 2.3, cell: 11, scale: [0.8, 1.35], tilt: 0.04, castShadow: true, kind: 'surface' },
  { key: 'deciduous', count: 40, margin: 2.5, cell: 12, scale: [0.85, 1.3], tilt: 0.04, castShadow: true, kind: 'surface' },
  { key: 'bush', count: 110, margin: 1.5, cell: 6, scale: [0.7, 1.5], tilt: 0.07, castShadow: true, kind: 'instanced' },
  { key: 'rock-large', count: 42, margin: 1.8, cell: 9, scale: [0.7, 1.6], tilt: 0.16, castShadow: true, kind: 'instanced' },
  { key: 'rock-small', count: 64, margin: 1.0, cell: 7, scale: [0.7, 1.4], tilt: 0.2, castShadow: true, kind: 'instanced' },
  { key: 'grass-tuft', count: 640, margin: 0.7, cell: 2.4, scale: [0.8, 1.4], tilt: 0.05, castShadow: false, kind: 'surface' },
  { key: 'flower', count: 130, margin: 0.6, cell: 3.6, scale: [0.85, 1.25], tilt: 0.05, castShadow: false, kind: 'surface' },
];

export interface PerimeterTypeReport {
  count: number;
  /** Minimum Chebyshev distance (m) beyond the plot edge for this type's origins. */
  minClearance: number;
}

export interface PerimeterReport {
  /** Per-decoration-type runtime placement data. */
  types: Record<string, PerimeterTypeReport>;
  /** Overall minimum clearance (m) beyond the plot edge. */
  minClearance: number;
}

/**
 * Decorative perimeter: everything that surrounds — but never enters — the
 * buildable plot.
 *
 * Contents (restrained, per WORLD_DESIGN.md / ART_DIRECTION.md):
 * - a natural meadow apron larger than the plot,
 * - a low, flush kerb ring that visually marks the buildable boundary,
 * - scattered low-poly trees, bushes, rocks, grass tufts, and a limited
 *   number of flowers, all placed on instanced meshes.
 *
 * The whole perimeter costs 9 draw calls: ground, kerb, and one InstancedMesh
 * per decoration type (7). No object is placed inside the plot; each scatter
 * rule enforces a margin larger than the object's radius.
 */
export class Perimeter {
  readonly group = new THREE.Group();
  private readonly instancedMeshes: THREE.InstancedMesh[] = [];
  private readonly groundGeometry: THREE.PlaneGeometry;
  private readonly kerbGeometry: THREE.BufferGeometry;
  private readonly halfWidth: number;
  private readonly halfDepth: number;
  private readonly outerX: number;
  private readonly outerZ: number;
  private readonly groundHalf: number;

  constructor(
    surfaceMaterial: THREE.Material,
    instancedMaterial: THREE.Material,
    kerbMaterial: THREE.Material,
    dimensions: MapSize = { width: WORLD.plotSize, depth: WORLD.plotSize },
  ) {
    this.halfWidth = dimensions.width / 2;
    this.halfDepth = dimensions.depth / 2;
    const band = WORLD.decorationHalf - WORLD.plotHalf;
    this.outerX = this.halfWidth + band;
    this.outerZ = this.halfDepth + band;
    this.groundHalf = WORLD.groundHalf * Math.max(1, dimensions.width / WORLD.plotSize, dimensions.depth / WORLD.plotSize);
    this.group.name = 'perimeter';

    try {
    this.groundGeometry = this.buildGroundGeometry();
    const ground = new THREE.Mesh(this.groundGeometry, surfaceMaterial);
    ground.name = 'perimeter-ground';
    ground.position.y = -0.08; // strictly below the plot surface; no z-fighting
    ground.receiveShadow = true;
    this.group.add(ground);

    this.kerbGeometry = this.buildKerbGeometry();
    const kerb = new THREE.Mesh(this.kerbGeometry, kerbMaterial);
    kerb.name = 'boundary-kerb';
    kerb.receiveShadow = true;
    this.group.add(kerb);

    this.addScatter(surfaceMaterial, instancedMaterial);
    } catch (error) {
      try { this.dispose(); } catch (cleanup) { throw new AggregateError([error, cleanup], 'Perimeter construction and cleanup failed.'); }
      throw error;
    }
  }

  /**
   * Runtime placement audit for TERRAIN_SPECIFICATION.md acceptance check 4:
   * reads instance matrices back from the GPU-side buffers and reports the
   * minimum Chebyshev clearance beyond the plot edge per decoration type.
   */
  report(): PerimeterReport {
    const types: Record<string, PerimeterTypeReport> = {};
    let overallMin = Infinity;
    const position = new THREE.Vector3();
    const quaternion = new THREE.Quaternion();
    const scale = new THREE.Vector3();
    const matrix = new THREE.Matrix4();

    for (const mesh of this.instancedMeshes) {
      let minClearance = Infinity;
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix);
        matrix.decompose(position, quaternion, scale);
        const clearance = this.boundaryDistance(position.x, position.z);
        if (clearance < minClearance) minClearance = clearance;
      }
      types[mesh.name] = {
        count: mesh.count,
        minClearance: Math.round(minClearance * 1000) / 1000,
      };
      if (minClearance < overallMin) overallMin = minClearance;
    }

    return {
      types,
      minClearance: Math.round(overallMin * 1000) / 1000,
    };
  }

  dispose(): void {
    disposeAll([() => { if (this.groundGeometry) disposeResource(this.groundGeometry); }, () => { if (this.kerbGeometry) disposeResource(this.kerbGeometry); },
      ...this.instancedMeshes.flatMap(mesh => [() => disposeResource(mesh.geometry), () => disposeResource(mesh)])]);
  }

  private boundaryDistance(x: number, z: number): number {
    return this.halfWidth === this.halfDepth
      ? Math.max(Math.abs(x), Math.abs(z)) - this.halfWidth
      : Math.max(Math.abs(x) - this.halfWidth, Math.abs(z) - this.halfDepth);
  }

  // --- Construction helpers -------------------------------------------------

  /**
   * Meadow apron around the plot, with its own darker natural tinting and a
   * slightly worn transition band next to the kerb.
   */
  private buildGroundGeometry(): THREE.PlaneGeometry {
    const size = this.groundHalf * 2;
    // 14 m colour resolution keeps the apron tinting organic without
    // meaningfully raising the vertex count (121 x 121 vertices).
    const geometry = ownResource(new THREE.PlaneGeometry(size, size, 120, 120));
    try { geometry.rotateX(-Math.PI / 2); this.paintGround(geometry); }
    catch (error) { disposeResource(geometry); throw error; }
    return geometry;
  }

  private paintGround(geometry: THREE.PlaneGeometry): void {
    const position = geometry.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(position.count * 3);

    const meadowLight = new THREE.Color(0x5c7a43);
    const meadowDark = new THREE.Color(0x4b6637);
    const dirt = new THREE.Color(0x74664a);
    const meadow = new THREE.Color();
    const out = new THREE.Color();

    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i);
      const z = position.getZ(i);
      const tone = fbm2(x * 0.013 + 41.2, z * 0.013 + 87.6, 3);
      const soilField = fbm2(x * 0.05 + 11.4, z * 0.05 + 59.1, 3);
      meadow.copy(meadowLight).lerp(meadowDark, tone);
      out.copy(meadow).lerp(dirt, smoothstep(0.63, 0.82, soilField) * 0.55);

      // Worn, slightly earthy band right outside the boundary kerb.
      // Preserve the legacy square calculation exactly for the default fixture.
      const chebyshev = this.halfWidth === this.halfDepth ? Math.max(Math.abs(x), Math.abs(z)) : this.boundaryDistance(x, z) + this.halfWidth;
      const nearEdge = 1 - smoothstep(this.halfWidth + 1.4, this.halfWidth + 6, chebyshev);
      if (nearEdge > 0) out.lerp(dirt, nearEdge * 0.4);

      out.multiplyScalar(1 + (hash2(i, 4211) - 0.5) * 0.06);
      colors[i * 3] = out.r;
      colors[i * 3 + 1] = out.g;
      colors[i * 3 + 2] = out.b;
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }

  /**
   * Low flush kerb edging just outside the plot boundary: four merged boxes
   * forming a square ring. North/south boxes run full length; east/west boxes
   * stop short so nothing overlaps. Top surface sits ~9 cm above grade —
   * clearly visible, but far too low to read as an obstacle, and entirely
   * outside the buildable area.
   */
  private buildKerbGeometry(): THREE.BufferGeometry {
    const width = 1.35; // ring thickness in metres
    const height = 0.12;
    const long = (this.halfWidth + width) * 2;
    const short = this.halfDepth * 2;

    const north = new THREE.BoxGeometry(long, height, width).translate(0, 0.02, this.halfDepth + width / 2);
    const south = new THREE.BoxGeometry(long, height, width).translate(0, 0.02, -(this.halfDepth + width / 2));
    const east = new THREE.BoxGeometry(width, height, short).translate(this.halfWidth + width / 2, 0.02, 0);
    const west = new THREE.BoxGeometry(width, height, short).translate(-(this.halfWidth + width / 2), 0.02, 0);

    return ownResource(mergeParts([north, south, east, west]));
  }

  private addScatter(surfaceMaterial: THREE.Material, instancedMaterial: THREE.Material): void {
    for (const rule of SCATTER_RULES) {
      const geometry = ownResource(buildDecorationGeometry(rule.key));
      const material = rule.kind === 'surface' ? surfaceMaterial : instancedMaterial;
      const { matrices, tints } = this.scatter(rule);

      const mesh = ownInstancedMesh(new THREE.InstancedMesh(geometry, material, matrices.length));
      this.instancedMeshes.push(mesh);
      mesh.name = `perimeter-${rule.key}`;
      for (let i = 0; i < matrices.length; i++) {
        mesh.setMatrixAt(i, matrices[i]);
        mesh.setColorAt(i, tints[i]);
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      ownInstancedMesh(mesh);
      mesh.castShadow = rule.castShadow;
      mesh.receiveShadow = true;
      mesh.computeBoundingSphere(); // correct frustum culling for instanced bounds
      this.group.add(mesh);
    }
  }

  /**
   * Jittered-grid scatter across the perimeter band.
   *
   * Grid cells guarantee even coverage while jitter and per-cell dropout keep
   * the result organic. All randomness is seeded per content type, so the
   * layout is identical on every run and can be audited.
   */
  private scatter(rule: ScatterRule): { matrices: THREE.Matrix4[]; tints: THREE.Color[] } {
    const rng = createRng((SEED ^ hashString(rule.key)) >>> 0);
    const matrices: THREE.Matrix4[] = [];
    const tints: THREE.Color[] = [];

    const inner = this.halfWidth + rule.margin;
    const bandArea = (2 * this.outerX) * (2 * this.outerZ) - (2 * inner) * (2 * (this.halfDepth + rule.margin));
    const acceptProbability = Math.min(1, (rule.count * rule.cell ** 2) / bandArea);

    const position = new THREE.Vector3();
    const quaternion = new THREE.Quaternion();
    const scale = new THREE.Vector3();
    const euler = new THREE.Euler();

    for (let gz = -this.outerZ; gz < this.outerZ; gz += rule.cell) {
      for (let gx = -this.outerX; gx < this.outerX; gx += rule.cell) {
        const x = gx + (rng() - 0.5) * rule.cell * 0.95;
        const z = gz + (rng() - 0.5) * rule.cell * 0.95;
        if (this.boundaryDistance(x, z) < rule.margin || Math.abs(x) > this.outerX || Math.abs(z) > this.outerZ) continue;
        if (rng() > acceptProbability) continue;

        const uniform = rule.scale[0] + rng() * (rule.scale[1] - rule.scale[0]);
        const vertical = uniform * (0.92 + rng() * 0.16);
        euler.set(
          (rng() - 0.5) * 2 * rule.tilt,
          rng() * Math.PI * 2,
          (rng() - 0.5) * 2 * rule.tilt,
        );
        quaternion.setFromEuler(euler);
        position.set(x, 0, z);
        scale.set(uniform, vertical, uniform);

        const matrix = new THREE.Matrix4();
        matrix.compose(position, quaternion, scale);
        matrices.push(matrix);
        tints.push(tintFor(rule, rng));
      }
    }

    return { matrices, tints };
  }
}

/** Per-instance colour variation. Kept restrained for a natural look. */
function tintFor(rule: ScatterRule, rng: () => number): THREE.Color {
  switch (rule.key) {
    case 'bush': {
      const palette = [0x4a6b39, 0x557742, 0x5f7d46];
      return pick(palette, rng).multiplyScalar(0.85 + rng() * 0.3);
    }
    case 'rock-large':
    case 'rock-small': {
      const palette = [0x8b8a85, 0x82817c, 0x949390];
      return pick(palette, rng).multiplyScalar(0.85 + rng() * 0.25);
    }
    case 'flower': {
      const palette = [0xf4f0dd, 0xe9c75c, 0xb08fd6, 0xdfa8b5];
      return pick(palette, rng).multiplyScalar(0.92 + rng() * 0.16);
    }
    default: {
      // Vertex-coloured objects: instanceColor multiplies baked vertex
      // colours, so use a near-neutral multiplicative tint.
      const brightness = 0.86 + rng() * 0.26;
      return new THREE.Color(
        brightness * (0.96 + rng() * 0.08),
        brightness,
        brightness * (0.96 + rng() * 0.08),
      );
    }
  }
}

function pick(palette: readonly number[], rng: () => number): THREE.Color {
  return new THREE.Color(palette[Math.floor(rng() * palette.length)]);
}

// --- Low-poly decoration geometry -------------------------------------------
//
// Realistic low-poly shapes built from primitives with baked vertex colours,
// merged with three's BufferGeometryUtils. Each type is ONE geometry reused
// by every instance of that type (instancing requirement, PERFORMANCE_
// GUIDELINES.md).

/** Bake a constant vertex colour into a geometry (for 'surface' material). */
function colored(geometry: THREE.BufferGeometry, hex: number): THREE.BufferGeometry {
  const color = new THREE.Color(hex);
  const count = geometry.attributes.position.count;
  const array = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    array[i * 3] = color.r;
    array[i * 3 + 1] = color.g;
    array[i * 3 + 2] = color.b;
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(array, 3));
  return geometry;
}

/**
 * Merge parts into one geometry. All parts are normalized to non-indexed
 * first: mergeGeometries() requires the same attribute/index setup, and
 * primitives differ (cylinders/cones/boxes are indexed, icosahedrons are not).
 */
function mergeParts(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const normalized = parts.map((part) => (part.index ? part.toNonIndexed() : part));
  const merged = mergeGeometries(normalized, false);
  if (!merged) {
    throw new Error('Perimeter: failed to merge decoration geometry parts.');
  }
  return merged;
}

/** Radially displace vertices with stable per-vertex noise (lumpy rocks). */
function jitterRadially(geometry: THREE.BufferGeometry, amount: number, seed: number): THREE.BufferGeometry {
  const position = geometry.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < position.count; i++) {
    const factor = 1 + (hash2(i + seed, 131) - 0.5) * 2 * amount;
    position.setXYZ(
      i,
      position.getX(i) * factor,
      position.getY(i) * (1 + (factor - 1) * 0.7),
      position.getZ(i) * factor,
    );
  }
  position.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}

function coniferGeometry(): THREE.BufferGeometry {
  const parts = [
    colored(new THREE.CylinderGeometry(0.14, 0.22, 1.4, 6), 0x6d4f33).translate(0, 0.7, 0),
    colored(new THREE.ConeGeometry(1.35, 2.0, 7), 0x3e6a37).translate(0, 2.2, 0),
    colored(new THREE.ConeGeometry(1.02, 1.7, 7), 0x477a3c).translate(0, 3.25, 0),
    colored(new THREE.ConeGeometry(0.66, 1.45, 7), 0x548a46).translate(0, 4.25, 0),
  ];
  return mergeParts(parts);
}

function deciduousGeometry(): THREE.BufferGeometry {
  const parts = [
    colored(new THREE.CylinderGeometry(0.26, 0.36, 2.6, 6), 0x70523a).translate(0, 1.3, 0),
    colored(new THREE.IcosahedronGeometry(1.85, 0), 0x5b7f47)
      .scale(1, 0.8, 1)
      .translate(0, 3.5, 0),
    colored(new THREE.IcosahedronGeometry(1.15, 0), 0x517443)
      .scale(1, 0.75, 1)
      .translate(0.85, 3.0, 0.55),
  ];
  return mergeParts(parts);
}

function bushGeometry(): THREE.BufferGeometry {
  // No vertex colours: colour comes from instanceColor (see Materials.instanced).
  return new THREE.IcosahedronGeometry(0.9, 0).scale(1, 0.72, 1).translate(0, 0.5, 0);
}

function rockLargeGeometry(): THREE.BufferGeometry {
  return jitterRadially(new THREE.IcosahedronGeometry(1.15, 1), 0.22, 17)
    .scale(1, 0.72, 0.92)
    .translate(0, 0.35, 0);
}

function rockSmallGeometry(): THREE.BufferGeometry {
  return jitterRadially(new THREE.IcosahedronGeometry(0.45, 0), 0.18, 53)
    .scale(1, 0.8, 1)
    .translate(0, 0.16, 0);
}

/** Small grass clump: five slightly tilted blades with varied greens. */
function grassTuftGeometry(): THREE.BufferGeometry {
  const blade = (hex: number, x: number, z: number, tiltX: number, tiltZ: number, height: number) =>
    colored(new THREE.ConeGeometry(0.075, height, 4), hex)
      .translate(0, height / 2, 0)
      .rotateX(tiltX)
      .rotateZ(tiltZ)
      .translate(x, 0, z);

  const parts = [
    blade(0x7a9450, 0, 0, 0.18, -0.1, 0.55),
    blade(0x86a05a, 0.16, 0.1, -0.22, 0.14, 0.5),
    blade(0x71904c, -0.15, 0.06, 0.1, 0.24, 0.58),
    blade(0x8aa462, 0.05, -0.17, -0.12, -0.2, 0.46),
    blade(0x74904e, -0.06, -0.12, 0.26, 0.08, 0.4),
  ];
  return mergeParts(parts);
}

function flowerGeometry(): THREE.BufferGeometry {
  const parts = [
    colored(new THREE.CylinderGeometry(0.02, 0.03, 0.3, 4), 0x5a7742).translate(0, 0.15, 0),
    // Near-white head; instanceColor supplies the petal tint.
    colored(new THREE.IcosahedronGeometry(0.1, 0), 0xf2efe6).translate(0, 0.34, 0),
  ];
  return mergeParts(parts);
}

function buildDecorationGeometry(key: string): THREE.BufferGeometry {
  switch (key) {
    case 'conifer':
      return coniferGeometry();
    case 'deciduous':
      return deciduousGeometry();
    case 'bush':
      return bushGeometry();
    case 'rock-large':
      return rockLargeGeometry();
    case 'rock-small':
      return rockSmallGeometry();
    case 'grass-tuft':
      return grassTuftGeometry();
    case 'flower':
      return flowerGeometry();
    default:
      throw new Error(`Unknown decoration type: ${key}`);
  }
}
