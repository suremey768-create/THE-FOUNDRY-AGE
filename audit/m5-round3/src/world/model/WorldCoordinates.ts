import type { WorldDimensions, WorldPolygon } from './WorldDocument.ts';

export interface WorldBounds { minX: number; maxX: number; minZ: number; maxZ: number; }
export type MapSize = Pick<WorldDimensions, 'width' | 'depth'>;

export function worldBounds({ width, depth }: MapSize): WorldBounds {
  return { minX: -width / 2, maxX: width / 2, minZ: -depth / 2, maxZ: depth / 2 };
}

export function fullMapPolygon(dimensions: MapSize): WorldPolygon {
  const b = worldBounds(dimensions);
  return [{ x: b.minX, z: b.minZ }, { x: b.maxX, z: b.minZ },
    { x: b.maxX, z: b.maxZ }, { x: b.minX, z: b.maxZ }];
}
