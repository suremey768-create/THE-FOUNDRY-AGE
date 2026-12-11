import type { WorldPoint2, WorldPolygon } from '../model/WorldDocument.ts';
import type { WorldBounds } from '../model/WorldCoordinates.ts';
import { exact, add, sub, mul, div, compare, type Rational } from './ExactNumbers.ts';

export interface GeometryIssue { path: string; code: string; message: string; }
export const MAX_POLYGON_VERTICES = 256;
export interface PreparedPolygon { points: WorldPolygon; bounds: WorldBounds; convex: boolean; }
type Edge = readonly [WorldPoint2, WorldPoint2];
type ExactPoint = { x: Rational; z: Rational };
type ExactEdge = readonly [ExactPoint, ExactPoint];
const zero = exact(0), one = exact(1), two = exact(2);
const toExact = (p: WorldPoint2): ExactPoint => ({ x: exact(p.x), z: exact(p.z) });
const cross = (a: ExactPoint, b: ExactPoint) => sub(mul(a.x, b.z), mul(a.z, b.x));
const difference = (a: ExactPoint, b: ExactPoint): ExactPoint => ({ x: sub(a.x, b.x), z: sub(a.z, b.z) });

/** Fast filter with an exact fallback: no epsilon expands permitted regions. */
export function orientation(a: WorldPoint2, b: WorldPoint2, c: WorldPoint2): number {
  const left = (b.x - a.x) * (c.z - a.z), right = (b.z - a.z) * (c.x - a.x);
  const determinant = left - right;
  if (Math.abs(determinant) > (Math.abs(left) + Math.abs(right)) * Number.EPSILON * 8) return Math.sign(determinant);
  return compare(cross(difference(toExact(b), toExact(a)), difference(toExact(c), toExact(a))), zero);
}

export function pointOnSegment(p: WorldPoint2, a: WorldPoint2, b: WorldPoint2): boolean {
  return p.x >= Math.min(a.x, b.x) && p.x <= Math.max(a.x, b.x)
    && p.z >= Math.min(a.z, b.z) && p.z <= Math.max(a.z, b.z) && orientation(a, b, p) === 0;
}

export function segmentsIntersect(a: WorldPoint2, b: WorldPoint2, c: WorldPoint2, d: WorldPoint2): boolean {
  const abC = orientation(a, b, c), abD = orientation(a, b, d);
  const cdA = orientation(c, d, a), cdB = orientation(c, d, b);
  return (abC * abD < 0 && cdA * cdB < 0)
    || (abC === 0 && pointOnSegment(c, a, b)) || (abD === 0 && pointOnSegment(d, a, b))
    || (cdA === 0 && pointOnSegment(a, c, d)) || (cdB === 0 && pointOnSegment(b, c, d));
}

function edges(points: WorldPolygon): Edge[] {
  return points.map((p, i) => [p, points[(i + 1) % points.length]!] as const);
}

export function validateBuildabilityPolygon(value: unknown, bounds: WorldBounds, path = 'polygon'): GeometryIssue[] {
  const issue = (code: string, message: string): GeometryIssue[] => [{ path, code, message }];
  if (!Array.isArray(value) || value.length < 3) return issue('polygon-too-small', 'Add at least three vertices before closing the polygon.');
  if (value.length > MAX_POLYGON_VERTICES) return issue('polygon-too-large', `A polygon may have at most ${MAX_POLYGON_VERTICES} vertices.`);
  for (let i = 0; i < value.length; i++) {
    const p = value[i] as WorldPoint2 | null;
    if (!p || typeof p.x !== 'number' || typeof p.z !== 'number' || !Number.isFinite(p.x) || !Number.isFinite(p.z)) {
      return [{ path: `${path}[${i}]`, code: 'invalid-point', message: 'Vertex coordinates must be finite numbers.' }];
    }
    if (!pointInsideBounds(p, bounds)) return [{ path: `${path}[${i}]`, code: 'point-out-of-bounds', message: 'Move this vertex inside the map boundary.' }];
  }
  const points = value as WorldPolygon;
  const segments = edges(points);
  for (let i = 0; i < points.length; i++) {
    const [a, b] = segments[i]!, c = points[(i + 2) % points.length]!;
    if (a.x === b.x && a.z === b.z) return issue('duplicate-vertex', 'Adjacent vertices must differ; do not repeat the closing vertex.');
    if (orientation(a, b, c) === 0 && (pointOnSegment(c, a, b) || pointOnSegment(a, b, c))) {
      return issue('polygon-edge-overlap', 'Adjacent edges must not double back or overlap.');
    }
    for (let j = i + 1; j < segments.length; j++) {
      if (j === i + 1 || (i === 0 && j === segments.length - 1)) continue;
      if (segmentsIntersect(a, b, ...segments[j]!)) return issue('polygon-self-intersection', 'Edges cross or touch. Move the vertices to form a simple polygon.');
    }
  }
  let twiceArea = zero;
  for (const [a, b] of segments) twiceArea = add(twiceArea, cross(toExact(a), toExact(b)));
  if (compare(twiceArea, zero) === 0) return issue('polygon-zero-area', 'Polygon must enclose a non-zero area.');
  return [];
}

export function pointInsideBounds(p: WorldPoint2, b: WorldBounds): boolean {
  return p.x >= b.minX && p.x <= b.maxX && p.z >= b.minZ && p.z <= b.maxZ;
}

export function boundsOverlap(a: WorldBounds, b: WorldBounds): boolean {
  return a.minX <= b.maxX && a.maxX >= b.minX && a.minZ <= b.maxZ && a.maxZ >= b.minZ;
}

export function preparePolygon(points: WorldPolygon): PreparedPolygon {
  const bounds: WorldBounds = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
  let direction = 0, convex = true;
  points.forEach((p, i) => {
    bounds.minX = Math.min(bounds.minX, p.x); bounds.maxX = Math.max(bounds.maxX, p.x);
    bounds.minZ = Math.min(bounds.minZ, p.z); bounds.maxZ = Math.max(bounds.maxZ, p.z);
    const turn = orientation(p, points[(i + 1) % points.length]!, points[(i + 2) % points.length]!);
    if (turn && direction && turn !== direction) convex = false;
    if (turn) direction = turn;
  });
  return { points, bounds, convex };
}

/** Boundary-inclusive winding-independent containment. */
export function pointInPolygon(p: WorldPoint2, polygon: WorldPolygon): boolean {
  let inside = false;
  for (const [a, b] of edges(polygon)) {
    if (pointOnSegment(p, a, b)) return true;
    if ((a.z > p.z) !== (b.z > p.z) && (b.z > a.z ? orientation(a, b, p) > 0 : orientation(a, b, p) < 0)) inside = !inside;
  }
  return inside;
}

export function rectangleCorners(b: WorldBounds): WorldPolygon {
  return [{ x: b.minX, z: b.minZ }, { x: b.maxX, z: b.minZ }, { x: b.maxX, z: b.maxZ }, { x: b.minX, z: b.maxZ }];
}

/** Includes edge/vertex contact, full enclosure in either direction, and crossing. */
export function polygonTouchesRectangle(polygon: PreparedPolygon, rect: WorldBounds): boolean {
  if (!boundsOverlap(polygon.bounds, rect)) return false;
  const corners = rectangleCorners(rect);
  return polygon.points.some(p => pointInsideBounds(p, rect)) || corners.some(p => pointInPolygon(p, polygon.points))
    || edges(polygon.points).some(([a, b]) => edges(corners).some(([c, d]) => segmentsIntersect(a, b, c, d)));
}

/** Exact vertical decomposition of the polygon arrangement inside a rectangle.
 * Events: vertices, edge/rectangle crossings, and all edge/edge crossings.
 * Between events, vertical interval ordering is fixed; one rational midpoint
 * therefore proves coverage of the WHOLE slab, not just a sampled point.
 * A finite union of closed polygons contains the slab closures as well.
 */
export function rectangleCoveredByUnion(rect: WorldBounds, source: readonly PreparedPolygon[]): boolean {
  const polygons = source.filter(p => boundsOverlap(p.bounds, rect));
  const corners = rectangleCorners(rect);
  if (polygons.some(p => p.convex && corners.every(c => pointInPolygon(c, p.points)))) return true;
  if (!polygons.length) return false;
  const minX = exact(rect.minX), maxX = exact(rect.maxX), minZ = exact(rect.minZ), maxZ = exact(rect.maxZ);
  const events = new Map<string, Rational>();
  const event = (x: Rational) => { if (compare(x, minX) >= 0 && compare(x, maxX) <= 0) events.set(`${x.n}/${x.d}`, x); };
  event(minX); event(maxX);
  const rings: ExactEdge[][] = polygons.map(p => edges(p.points).map(([a, b]) => [toExact(a), toExact(b)] as const));
  const allEdges = rings.flat();
  for (const [a, b] of allEdges) {
    event(a.x);
    if (compare(a.z, b.z) !== 0) for (const z of [minZ, maxZ]) {
      const t = div(sub(z, a.z), sub(b.z, a.z));
      if (compare(t, zero) >= 0 && compare(t, one) <= 0) event(add(a.x, mul(t, sub(b.x, a.x))));
    }
  }
  for (let i = 0; i < allEdges.length; i++) for (let j = i + 1; j < allEdges.length; j++) {
    const [a, b] = allEdges[i]!, [c, d] = allEdges[j]!;
    const r = difference(b, a), s = difference(d, c), denominator = cross(r, s);
    if (compare(denominator, zero) === 0) continue;
    const t = div(cross(difference(c, a), s), denominator), u = div(cross(difference(c, a), r), denominator);
    if (compare(t, zero) < 0 || compare(t, one) > 0 || compare(u, zero) < 0 || compare(u, one) > 0) continue;
    const z = add(a.z, mul(t, r.z));
    if (compare(z, minZ) >= 0 && compare(z, maxZ) <= 0) event(add(a.x, mul(t, r.x)));
  }
  const xs = [...events.values()].sort(compare);
  for (let i = 1; i < xs.length; i++) {
    const x = div(add(xs[i - 1]!, xs[i]!), two);
    const intervals: [Rational, Rational][] = [];
    for (const ring of rings) {
      const crossings: Rational[] = [];
      for (const [a, b] of ring) if ((compare(a.x, x) > 0) !== (compare(b.x, x) > 0)) {
        crossings.push(add(a.z, mul(div(sub(x, a.x), sub(b.x, a.x)), sub(b.z, a.z))));
      }
      crossings.sort(compare);
      for (let k = 0; k + 1 < crossings.length; k += 2) intervals.push([crossings[k]!, crossings[k + 1]!]);
    }
    intervals.sort((a, b) => compare(a[0], b[0]));
    let cursor = minZ;
    for (const [low, high] of intervals) {
      if (compare(high, cursor) < 0) continue;
      if (compare(low, cursor) > 0) break;
      if (compare(high, cursor) > 0) cursor = high;
      if (compare(cursor, maxZ) >= 0) break;
    }
    if (compare(cursor, maxZ) < 0) return false;
  }
  return true;
}
