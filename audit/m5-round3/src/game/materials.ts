import * as THREE from 'three';
import { disposeAll, disposeResource, ownResource } from './WorldReplacement.ts';

/**
 * Shared materials for the whole scene.
 *
 * Draw-call and material-variant budget (see PERFORMANCE_GUIDELINES.md):
 * the entire prototype uses exactly four materials, all reused across meshes.
 * Repeated perimeter objects add per-instance variety through instanceColor
 * instead of extra materials.
 */
export class Materials {
  /** Vertex-coloured, flat-shaded surface material (plot ground, perimeter ground, trees, tufts, flowers). */
  readonly surface = ownResource(new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.96,
    metalness: 0,
    flatShading: true,
  }));

  /** Untinted base for instanced meshes whose colour comes from instanceColor (bushes, rocks). */
  readonly instanced = ownResource(new THREE.MeshStandardMaterial({
    roughness: 0.9,
    metalness: 0,
    flatShading: true,
  }));

  /** Boundary kerb edging around the buildable plot. */
  readonly kerb = ownResource(new THREE.MeshStandardMaterial({
    color: 0x9d9483,
    roughness: 1,
    metalness: 0,
  }));

  dispose(): void {
    disposeAll([() => disposeResource(this.surface), () => disposeResource(this.instanced), () => disposeResource(this.kerb)]);
  }
}
