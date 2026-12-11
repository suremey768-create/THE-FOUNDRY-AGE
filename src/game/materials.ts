import * as THREE from 'three';

/**
 * Shared materials for the whole scene.
 *
 * Draw-call and material-variant budget (see PERFORMANCE_GUIDELINES.md):
 * the entire prototype uses exactly three materials, all reused across meshes.
 * Repeated perimeter objects add per-instance variety through instanceColor
 * instead of extra materials.
 */
export class Materials {
  /** Vertex-coloured, flat-shaded surface material (plot ground, perimeter ring, trees, tufts, flowers). */
  readonly surface = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.96,
    metalness: 0,
    flatShading: true,
  });

  /** Untinted base for instanced meshes whose colour comes from instanceColor (bushes, rocks). */
  readonly instanced = new THREE.MeshStandardMaterial({
    roughness: 0.9,
    metalness: 0,
    flatShading: true,
  });

  dispose(): void {
    this.surface.dispose();
    this.instanced.dispose();
  }
}
