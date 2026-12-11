import * as THREE from 'three';
import { type QualitySettings } from './config.ts';
import type { MapSize } from '../world/model/WorldCoordinates.ts';
import type { PreparedWorldChange } from './WorldReplacement.ts';

/**
 * Fixed daytime lighting with soft, performance-conscious shadows.
 *
 * Cost controls:
 * - one shadow-casting light only (directional sun);
 * - the scene is static, so the shadow map is rendered once and then frozen
 *   (shadow.autoUpdate = false) instead of re-rendering every frame;
 * - shadow map resolution comes from the quality preset, keeping shadow
 *   quality configurable (see config.ts / ?quality= URL parameter).
 */
export class Lighting {
  readonly group = new THREE.Group();
  readonly sun: THREE.DirectionalLight;
  private dimensions: MapSize = { width: 256, depth: 256 };

  constructor(quality: QualitySettings) {
    const hemisphere = new THREE.HemisphereLight(0xd7e6f0, 0x8f8468, 0.85);
    hemisphere.name = 'sky-fill';

    const sun = new THREE.DirectionalLight(0xfff1dc, 2.0);
    sun.name = 'sun';
    sun.position.set(150, 255, 95);
    sun.castShadow = true;

    // Cover the plot plus the full decoration band with room to spare.
    const shadowCamera = sun.shadow.camera;
    shadowCamera.left = -265;
    shadowCamera.right = 265;
    shadowCamera.top = 265;
    shadowCamera.bottom = -265;
    shadowCamera.near = 40;
    shadowCamera.far = 760;

    sun.shadow.mapSize.set(quality.shadowMapSize, quality.shadowMapSize);
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.9;
    // Softening radius in shadow-map texels (three r187 PCFShadowMap uses a
    // 5-tap Vogel-disk filter; PCFSoftShadowMap was removed upstream).
    sun.shadow.radius = 3;

    // Static scene: render the shadow map once, then reuse it.
    sun.shadow.autoUpdate = false;
    sun.shadow.needsUpdate = true;

    this.sun = sun;
    this.group.add(hemisphere, sun, sun.target);
    this.group.name = 'lighting';
  }

  setWorldDimensions(size: MapSize): void {
    this.dimensions = { ...size };
    const scale = Math.max(1, size.width / 256, size.depth / 256);
    this.sun.position.set(150 * scale, 255 * scale, 95 * scale);
    const camera = this.sun.shadow.camera;
    camera.left = camera.bottom = -265 * scale; camera.right = camera.top = 265 * scale;
    camera.near = 40 * scale; camera.far = 760 * scale;
    camera.updateProjectionMatrix();
    this.sun.shadow.needsUpdate = true;
  }

  prepareWorldReplacement(size: MapSize): PreparedWorldChange {
    const previous = this.dimensions;
    return { commit: () => this.setWorldDimensions(size), rollback: () => this.setWorldDimensions(previous), dispose: () => {} };
  }

  dispose(): void { this.sun.shadow.dispose(); this.group.clear(); }
}
