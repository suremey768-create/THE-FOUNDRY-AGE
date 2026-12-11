/**
 * Central tunables for the terrain prototype.
 *
 * Everything that materially affects rendering cost (shadow map size, pixel
 * ratio cap, antialiasing) or gameplay-relevant world measurements lives here
 * so it can be reviewed and adjusted in one place.
 */

export type QualityLevel = 'low' | 'medium' | 'high';

export interface QualitySettings {
  /** Directional-light shadow map resolution (square). */
  readonly shadowMapSize: number;
  /** Upper bound for renderer.setPixelRatio; caps GPU fragment load. */
  readonly maxPixelRatio: number;
  /** Hardware MSAA on the default framebuffer. */
  readonly antialias: boolean;
}

export const QUALITY_PRESETS: Record<QualityLevel, QualitySettings> = {
  low: { shadowMapSize: 1024, maxPixelRatio: 1.5, antialias: false },
  medium: { shadowMapSize: 2048, maxPixelRatio: 2, antialias: true },
  high: { shadowMapSize: 4096, maxPixelRatio: 2, antialias: true },
};

/** Resolve a quality level from a request string (e.g. the `?quality=` URL parameter). */
export function resolveQualityLevel(requested: string | null | undefined): QualityLevel {
  if (requested != null && requested in QUALITY_PRESETS) {
    return requested as QualityLevel;
  }
  return 'medium';
}

/**
 * World measurements, in metres (1 world unit = 1 metre).
 *
 * Coordinate convention (see docs/decisions/ADR-005-coordinate-convention.md):
 * the plot is centred on the world origin, Y is up, +X is east, +Z is south
 * (three.js default axes). The buildable plot spans [-128, +128] on X and Z.
 */
export const WORLD = {
  /** TER-001: exact buildable plot size. */
  plotSize: 256,
  /** Half of plotSize; plot spans [-plotHalf, +plotHalf] on X and Z. */
  plotHalf: 128,
  /** TER-002: documented flatness tolerance for the buildable surface (m). */
  elevationTolerance: 1e-6,
  /**
   * Half-size of the decorative ground apron that surrounds the plot. Sized
   * so the apron covers the full orthographic frame even at maximum zoom-out
   * on wide desktop viewports, and distance fog reaches full sky colour
   * before the apron edge (no visible world edge at any zoom).
   */
  groundHalf: 840,
  /**
   * Chebyshev half-extent within which perimeter decorations are scattered.
   * All decoration stays beyond the plot boundary (see Perimeter margins).
   */
  decorationHalf: 168,
} as const;

/** Camera parameters. Orthographic, isometric-style default view. */
export const CAMERA = {
  /** Elevation above the horizon. atan(1/sqrt(2)) = 35.264 deg = true isometric. */
  elevationDeg: 35.264,
  /** Starting azimuth. 45 deg gives the classic isometric corner view. */
  initialAzimuthDeg: 45,
  /** Fixed camera distance from the world origin (orthographic scale is set by zoom). */
  distance: 420,
  near: 10,
  far: 1800,
  /**
   * Horizontal world span (m) the initial view tries to keep visible;
   * clamped to zoom limits, so portrait phones still show the whole plot width.
   */
  fitWidth: 200,
  /** Zoom limits expressed as half of the visible world height (m). */
  zoom: {
    minHalfHeight: 64,
    maxHalfHeight: 340,
  },
  /** Exponential damping rates (higher = snappier). */
  rotationDamping: 10,
  zoomDamping: 8,
  panDamping: 12,
} as const;

/** Seed for all deterministic procedural content (terrain tinting, perimeter scatter). */
export const SEED = 20261211;
