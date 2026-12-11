import * as THREE from 'three';
import { CAMERA, WORLD } from './config.ts';
import type { WorldDimensions } from '../world/model/WorldDocument.ts';
import type { PreparedWorldChange } from './WorldReplacement.ts';

/**
 * Isometric-style orthographic camera with damped rotation and zoom.
 *
 * - Fixed elevation (35.264 deg = true isometric); the user controls azimuth,
 *   zoom, and a damped map-centre offset.
 * - Zoom changes the orthographic frustum height, not the camera distance,
 *   so the view angle never distorts while zooming.
 * - Input-agnostic: gestures are interpreted by InputController, which only
 *   calls rotateBy()/setZoom()/zoomBy().
 */
export class CameraController {
  readonly camera: THREE.OrthographicCamera;

  private azimuth: number;
  private azimuthTarget: number;
  private halfHeight: number;
  private halfHeightTarget: number;
  private aspect = 1;
  private readonly center = new THREE.Vector3();
  private readonly centerTarget = new THREE.Vector3();
  private viewportInitialized = false;
  private elevation = THREE.MathUtils.degToRad(CAMERA.elevationDeg);
  private elevationTarget = this.elevation;
  private viewMode: 'isometric' | 'top' = 'isometric';
  private dimensions: WorldDimensions = { width: WORLD.plotSize, depth: WORLD.plotSize, maxElevation: 100 };
  private distance: number = CAMERA.distance;
  private maxHalfHeight: number = CAMERA.zoom.maxHalfHeight;

  constructor() {
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, CAMERA.near, CAMERA.far);
    this.camera.name = 'main-camera';

    this.azimuth = THREE.MathUtils.degToRad(CAMERA.initialAzimuthDeg);
    this.azimuthTarget = this.azimuth;
    this.halfHeight = CAMERA.zoom.maxHalfHeight;
    this.halfHeightTarget = this.halfHeight;
  }

  /** Called by the game whenever the viewport changes size. */
  setViewport(width: number, height: number): void {
    if (width <= 0 || height <= 0) return;
    const oldFit = this.fittedHalfHeight();
    const wasFramed = this.viewportInitialized && this.halfHeightTarget >= oldFit * .999;
    this.aspect = width / height;
    this.updateZoomLimit();
    if (!this.viewportInitialized) {
      // Default view: keep `fitWidth` metres of world width visible where the
      // zoom limits allow, so portrait screens still frame the whole plot.
      this.viewportInitialized = true;
      const fitted = THREE.MathUtils.clamp(
        CAMERA.fitWidth / this.aspect,
        CAMERA.zoom.minHalfHeight,
        CAMERA.zoom.maxHalfHeight,
      );
      this.halfHeight = fitted;
      this.halfHeightTarget = fitted;
      if (this.dimensions.width !== 256 || this.dimensions.depth !== 256) this.fitMap();
    } else {
      // Keep a fitted/zoomed-out map fully framed; leave intentional close-ups
      // and pan targets alone. The ceiling always follows the new viewport.
      const zoom = wasFramed ? Math.max(this.halfHeightTarget, this.fittedHalfHeight()) : this.halfHeightTarget;
      this.setZoom(zoom);
      if (wasFramed) this.halfHeight = this.halfHeightTarget;
    }
    this.applyProjection();
  }

  /** Switch between the standard isometric and orthographic top-down views. */
  setViewMode(mode: 'isometric' | 'top'): void {
    this.viewMode = mode;
    this.elevationTarget = THREE.MathUtils.degToRad(mode === 'top' ? 89.5 : CAMERA.elevationDeg);
  }

  get currentViewMode(): 'isometric' | 'top' { return this.viewMode; }

  setWorldDimensions(dimensions: WorldDimensions, fit = false): void {
    this.dimensions = { ...dimensions };
    const scale = Math.max(1, dimensions.width / WORLD.plotSize, dimensions.depth / WORLD.plotSize);
    this.distance = Math.max(CAMERA.distance * scale, dimensions.maxElevation * 2);
    this.camera.far = Math.max(CAMERA.far * scale, this.distance + dimensions.maxElevation * 2);
    this.updateZoomLimit();
    if (fit) this.fitMap();
  }

  private fittedHalfHeight(): number {
    const { width, depth } = this.dimensions;
    const sin = Math.abs(Math.sin(this.azimuthTarget)), cos = Math.abs(Math.cos(this.azimuthTarget));
    return Math.max((cos * width + sin * depth) / (2 * this.aspect),
      Math.sin(this.elevationTarget) * (sin * width + cos * depth) / 2) * 1.12;
  }

  private updateZoomLimit(): void {
    const scale = Math.max(1, this.dimensions.width / WORLD.plotSize, this.dimensions.depth / WORLD.plotSize);
    this.maxHalfHeight = Math.max(CAMERA.zoom.maxHalfHeight * scale, this.fittedHalfHeight() * 1.15);
  }

  fitMap(): void {
    this.center.set(0, 0, 0); this.centerTarget.set(0, 0, 0);
    this.maxHalfHeight = Math.max(this.maxHalfHeight, this.fittedHalfHeight() * 1.15);
    this.setZoom(this.fittedHalfHeight());
    this.halfHeight = this.halfHeightTarget;
    this.applyProjection();
  }

  prepareWorldReplacement(dimensions: WorldDimensions): PreparedWorldChange {
    const previous = { dimensions: this.dimensions, distance: this.distance, maxHalfHeight: this.maxHalfHeight,
      halfHeight: this.halfHeight, halfHeightTarget: this.halfHeightTarget, far: this.camera.far,
      center: this.center.clone(), target: this.centerTarget.clone() };
    return {
      commit: () => { this.setWorldDimensions(dimensions, true); },
      rollback: () => {
        this.dimensions = previous.dimensions; this.distance = previous.distance; this.maxHalfHeight = previous.maxHalfHeight;
        this.halfHeight = previous.halfHeight; this.halfHeightTarget = previous.halfHeightTarget;
        this.camera.far = previous.far; this.center.copy(previous.center); this.centerTarget.copy(previous.target);
        this.update(0);
      },
      dispose: () => {},
    };
  }

  /** Rotate the view target by a delta (radians; positive = anticlockwise seen from above). */
  rotateBy(deltaRadians: number): void {
    this.azimuthTarget += deltaRadians;
  }

  /**
   * Pan the map by a pointer delta in CSS pixels. Grab-the-map semantics: the
   * ground content follows the pointer — dragging right moves the map right,
   * dragging down moves the map down on screen. The camera centre therefore
   * moves against the pointer, using the current isometric screen basis and
   * orthographic scale:
   *   centre -= dX * (screen-right basis)
   *   centre += dY * (screen-up basis)   // pointer down => view slides toward the viewer
   */
  panByPixels(deltaX: number, deltaY: number, viewportHeight: number): void {
    if (viewportHeight <= 0) return;
    const unitsPerPixel = (2 * this.halfHeightTarget) / viewportHeight;
    const sinAzimuth = Math.sin(this.azimuthTarget);
    const cosAzimuth = Math.cos(this.azimuthTarget);
    const sinElevation = Math.max(0.1, Math.sin(this.elevationTarget));

    // Camera screen-right and the horizontal projection of screen-up.
    const rightX = cosAzimuth;
    const rightZ = -sinAzimuth;
    // A ground-plane move toward/away from the camera projects vertically
    // by sin(elevation), so compensate to preserve pixel-accurate dragging.
    const upX = -sinAzimuth / sinElevation;
    const upZ = -cosAzimuth / sinElevation;

    this.centerTarget.x += -deltaX * unitsPerPixel * rightX + deltaY * unitsPerPixel * upX;
    this.centerTarget.z += -deltaX * unitsPerPixel * rightZ + deltaY * unitsPerPixel * upZ;

    // Keep the camera within the playable world and its immediate surroundings.
    const margin = WORLD.decorationHalf - WORLD.plotHalf;
    const limitX = this.dimensions.width + margin, limitZ = this.dimensions.depth + margin;
    this.centerTarget.x = THREE.MathUtils.clamp(this.centerTarget.x, -limitX, limitX);
    this.centerTarget.z = THREE.MathUtils.clamp(this.centerTarget.z, -limitZ, limitZ);
  }

  /** Multiply the zoom target (values > 1 zoom out, < 1 zoom in). */
  zoomBy(multiplier: number): void {
    this.setZoom(this.halfHeightTarget * multiplier);
  }

  /** Set the zoom target as half of the visible world height (m). */
  setZoom(halfHeight: number): void {
    this.halfHeightTarget = THREE.MathUtils.clamp(
      halfHeight,
      CAMERA.zoom.minHalfHeight,
      this.maxHalfHeight,
    );
  }

  /**
   * Advance damping and place the camera.
   * Returns true while the camera is still animating (drives render-on-demand).
   */
  update(dt: number): boolean {
    this.azimuth = THREE.MathUtils.damp(this.azimuth, this.azimuthTarget, CAMERA.rotationDamping, dt);
    this.elevation = THREE.MathUtils.damp(this.elevation, this.elevationTarget, CAMERA.rotationDamping, dt);
    this.center.x = THREE.MathUtils.damp(this.center.x, this.centerTarget.x, CAMERA.panDamping, dt);
    this.center.z = THREE.MathUtils.damp(this.center.z, this.centerTarget.z, CAMERA.panDamping, dt);
    this.halfHeight = THREE.MathUtils.damp(
      this.halfHeight,
      this.halfHeightTarget,
      CAMERA.zoomDamping,
      dt,
    );

    const horizontal = Math.cos(this.elevation) * this.distance;
    if (this.viewMode === 'top') {
      this.camera.up.set(-Math.sin(this.azimuth), 0, -Math.cos(this.azimuth));
    } else {
      this.camera.up.set(0, 1, 0);
    }
    this.camera.position.set(
      this.center.x + Math.sin(this.azimuth) * horizontal,
      this.center.y + Math.sin(this.elevation) * this.distance,
      this.center.z + Math.cos(this.azimuth) * horizontal,
    );
    this.camera.lookAt(this.center);
    this.applyProjection();

    return this.isAnimating();
  }

  isAnimating(): boolean {
    return (
      Math.abs(this.azimuthTarget - this.azimuth) > 1e-4 ||
      Math.abs(this.elevationTarget - this.elevation) > 1e-4 ||
      Math.abs(this.centerTarget.x - this.center.x) > 1e-3 ||
      Math.abs(this.centerTarget.z - this.center.z) > 1e-3 ||
      Math.abs(this.halfHeightTarget - this.halfHeight) > 1e-3
    );
  }

  /** Current azimuth in degrees, normalized to [0, 360). */
  get azimuthDeg(): number {
    return ((THREE.MathUtils.radToDeg(this.azimuth) % 360) + 360) % 360;
  }

  /** Current visible world half-height in metres (zoom level). */
  get halfHeightUnits(): number {
    return this.halfHeight;
  }

  /** Zoom target in metres (used by pinch gestures to avoid compounding drift). */
  get zoomTargetUnits(): number {
    return this.halfHeightTarget;
  }

  private applyProjection(): void {
    const halfWidth = this.halfHeight * this.aspect;
    this.camera.left = -halfWidth;
    this.camera.right = halfWidth;
    this.camera.top = this.halfHeight;
    this.camera.bottom = -this.halfHeight;
    this.camera.updateProjectionMatrix();
  }
}
