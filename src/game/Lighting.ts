import * as THREE from 'three';
import { type QualitySettings } from './config';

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
}
