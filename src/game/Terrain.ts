import * as THREE from 'three';
import { WORLD } from './config';
import { fbm2, smoothstep } from './random';

/**
 * The shared meadow colour law for ALL ground surfaces (buildable plot and
 * perimeter ring). Both meshes sample this exact world-space field, so the
 * ground reads as one continuous natural surface — the technical buildable
 * boundary (|x| or |z| = 128 m) is invisible by construction.
 *
 * Three seeded fBm layers produce broad meadow tone variation, patchy soil
 * blending, and a restrained uniform dry-grass cast. All colours are written
 * in the renderer's linear working space via THREE.Color. There is
 * deliberately NO edge/boundary treatment here.
 */
export function paintMeadowSurface(geometry: THREE.BufferGeometry): void {
  const position = geometry.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(position.count * 3);

  const grassLight = new THREE.Color(0x5d7842);
  const grassDark = new THREE.Color(0x435d31);
  const soilLight = new THREE.Color(0x9c7f5b);
  const soilDark = new THREE.Color(0x7f6547);
  const dryGrass = new THREE.Color(0x6e7944);

  const grass = new THREE.Color();
  const soil = new THREE.Color();
  const out = new THREE.Color();

  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const z = position.getZ(i);

    // Broad meadow tone variation (patches ~60 m across).
    const tone = fbm2(x * 0.016 + 7.3, z * 0.016 + 3.1, 3);
    // Soil patches (~20 m across), kept patchy and restrained.
    const soilField = fbm2(x * 0.05 + 61.7, z * 0.05 + 23.9, 3);

    grass.copy(grassLight).lerp(grassDark, tone);
    soil.copy(soilLight).lerp(soilDark, soilField);
    out.copy(grass).lerp(soil, smoothstep(0.56, 0.74, soilField) * 0.85);
    // Uniform dry cast — identical everywhere, so it cannot mark the boundary.
    out.lerp(dryGrass, 0.3);

    colors[i * 3] = out.r;
    colors[i * 3 + 1] = out.g;
    colors[i * 3 + 2] = out.b;
  }

  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

/**
 * The buildable plot: an exactly flat 256 x 256 m surface at elevation 0,
 * centred on the world origin.
 *
 * Mesh/material strategy: a single indexed PlaneGeometry with the shared
 * procedural vertex-colour layer (paintMeadowSurface) — the same colour law,
 * material, and 8 m sampling grid as the surrounding perimeter ring, so the
 * two surfaces join with coincident vertices and identical colours along the
 * shared boundary. The interior is deliberately free of objects; only surface
 * colour varies (TER-004/TER-005).
 */
export class Terrain {
  readonly mesh: THREE.Mesh;
  private readonly geometry: THREE.PlaneGeometry;

  constructor(material: THREE.Material) {
    // 32 segments => 8 m colour samples, the same world-space grid as the
    // perimeter ring (see Perimeter.buildGroundGeometry): boundary vertices
    // coincide exactly, so the seam interpolates identically on both sides.
    this.geometry = new THREE.PlaneGeometry(WORLD.plotSize, WORLD.plotSize, 32, 32);
    this.geometry.rotateX(-Math.PI / 2);
    this.geometry.computeBoundingBox();
    paintMeadowSurface(this.geometry);

    this.mesh = new THREE.Mesh(this.geometry, material);
    this.mesh.name = 'buildable-plot';
    this.mesh.receiveShadow = true;
    // The plot is flat; it never needs to cast shadows.
    this.mesh.castShadow = false;
  }

  /**
   * Runtime elevation audit: exact min/max Y sampled from the vertex buffer.
   * Used by the acceptance checks in TERRAIN_SPECIFICATION.md (checks 1-2).
   */
  elevationStats(): { min: number; max: number; range: number } {
    const position = this.geometry.attributes.position as THREE.BufferAttribute;
    let min = Infinity;
    let max = -Infinity;
    for (let i = 0; i < position.count; i++) {
      const y = position.getY(i);
      if (y < min) min = y;
      if (y > max) max = y;
    }
    return { min, max, range: max - min };
  }

  /** Exact XZ extents of the plot mesh (runtime data, not visual estimation). */
  footprint(): { width: number; depth: number } {
    const box = this.geometry.boundingBox ?? (this.geometry.computeBoundingBox(), this.geometry.boundingBox);
    const width = box!.max.x - box!.min.x;
    const depth = box!.max.z - box!.min.z;
    return { width, depth };
  }

  dispose(): void {
    this.geometry.dispose();
  }
}
