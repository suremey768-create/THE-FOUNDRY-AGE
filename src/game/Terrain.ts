import * as THREE from 'three';
import { WORLD } from './config';
import { fbm2, hash2, smoothstep } from './random';

/**
 * The buildable plot: an exactly flat 256 x 256 m surface at elevation 0,
 * centred on the world origin.
 *
 * Mesh/material strategy: a single indexed PlaneGeometry with a procedural
 * vertex-colour layer (seeded fBm noise) provides the natural grass-and-soil
 * treatment without any texture memory. The interior is deliberately free of
 * objects; only surface colour varies (TER-004/TER-005).
 */
export class Terrain {
  readonly mesh: THREE.Mesh;
  private readonly geometry: THREE.PlaneGeometry;

  constructor(material: THREE.Material) {
    // 128 segments => 2 m colour resolution across the plot.
    this.geometry = new THREE.PlaneGeometry(WORLD.plotSize, WORLD.plotSize, 128, 128);
    this.geometry.rotateX(-Math.PI / 2);
    this.geometry.computeBoundingBox();
    this.applySurfaceColors();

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

  /**
   * Restrained grass-and-soil tinting.
   *
   * Three seeded fBm layers produce: broad meadow tone variation, patchy
   * soil blending, and a slightly worn band near the plot edge; a fine
   * per-vertex speckle breaks up interpolation banding. All colours are
   * written in the renderer's linear working space via THREE.Color.
   */
  private applySurfaceColors(): void {
    const position = this.geometry.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(position.count * 3);

    const grassLight = new THREE.Color(0x7c9a5c);
    const grassDark = new THREE.Color(0x5d7c45);
    const soilLight = new THREE.Color(0x9c7f5b);
    const soilDark = new THREE.Color(0x7f6547);
    const dryGrass = new THREE.Color(0x8d9a5e);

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
      // Metres to the nearest plot edge, for a subtle worn margin.
      const edgeDistance = WORLD.plotHalf - Math.max(Math.abs(x), Math.abs(z));
      const worn = 1 - smoothstep(2.5, 7, edgeDistance);

      grass.copy(grassLight).lerp(grassDark, tone);
      soil.copy(soilLight).lerp(soilDark, soilField);
      out.copy(grass).lerp(soil, smoothstep(0.56, 0.74, soilField) * 0.85);
      if (worn > 0) out.lerp(dryGrass, worn * 0.3);

      // Fine speckle to avoid smooth colour gradients.
      out.multiplyScalar(1 + (hash2(i, 977) - 0.5) * 0.07);

      colors[i * 3] = out.r;
      colors[i * 3 + 1] = out.g;
      colors[i * 3 + 2] = out.b;
    }

    this.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }
}
