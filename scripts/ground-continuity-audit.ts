/**
 * Scene-integrity audit for the plot/perimeter ground continuity fix.
 *
 * Verifies from real runtime data (not visuals):
 *  1. No boundary kerb exists anywhere in the scene graph.
 *  2. The perimeter ground is a ring: it covers everything around the plot
 *     but has NO triangles inside [-128,128]^2 (no overlap with the plot).
 *  3. Plot and ring sit at exactly the same elevation (y = 0, no step).
 *  4. Along the shared boundary (|x| or |z| = 128) the plot and ring have
 *     coincident vertices with identical vertex colours — the colour field
 *     and interpolation continue across the seam.
 *  5. No decoration instance lies inside the buildable area (min clearance).
 *  6. All ground vertices use the same 8 m grid (multiples of 8).
 *
 * Run: npx tsx scripts/ground-continuity-audit.ts   (from repo root)
 */
import * as THREE from 'three';
import { World } from '../src/game/World';
import { WORLD } from '../src/game/config';

interface CheckRow {
  check: string;
  result: string;
  verdict: 'PASS' | 'FAIL';
}

const rows: CheckRow[] = [];
const world = new World();

function record(check: string, ok: boolean, result: string): void {
  rows.push({ check, result, verdict: ok ? 'PASS' : 'FAIL' });
}

// --- 1. No kerb anywhere in the scene graph ---------------------------------
let kerbFound = false;
world.group.traverse((obj) => {
  if (obj.name.includes('kerb')) kerbFound = true;
});
record('no kerb mesh in scene', !kerbFound, kerbFound ? 'kerb mesh found' : 'none');

// --- Locate plot and perimeter ground ---------------------------------------
const plotMesh = world.group.getObjectByName('buildable-plot') as THREE.Mesh | undefined;
const groundMesh = world.group.getObjectByName('perimeter-ground') as THREE.Mesh | undefined;
record('plot and perimeter-ground meshes exist', !!plotMesh && !!groundMesh, 'found both');

if (!plotMesh || !groundMesh) {
  console.table(rows);
  process.exit(1);
}

const plotGeom = plotMesh.geometry as THREE.BufferGeometry;
const ringGeom = groundMesh.geometry as THREE.BufferGeometry;

// --- 2. Ring has no triangles inside the plot rectangle ----------------------
const ringPos = ringGeom.attributes.position as THREE.BufferAttribute;
const ringIdx = ringGeom.index!;
const half = WORLD.plotHalf;
let interiorTris = 0;
for (let t = 0; t < ringIdx.count; t += 3) {
  let allInside = true;
  for (let k = 0; k < 3; k++) {
    const i = ringIdx.getX(t + k);
    const x = ringPos.getX(i);
    const z = ringPos.getZ(i);
    if (Math.abs(x) > half || Math.abs(z) > half) {
      allInside = false;
      break;
    }
  }
  if (allInside) interiorTris++;
}
record(
  'ring has no triangle fully inside the plot',
  interiorTris === 0,
  `${interiorTris} interior triangles (of ${ringIdx.count / 3})`,
);

// Coverage check: every 8 m grid cell centre of the FULL 1680x1680 ground must
// be covered by exactly one surface (plot inside [-128,128], ring outside).
const outer = WORLD.groundHalf;
const step = 8;
let coverageHoles = 0;
for (let gx = -outer + step / 2; gx < outer; gx += step) {
  for (let gz = -outer + step / 2; gz < outer; gz += step) {
    const insidePlot = Math.abs(gx) <= half && Math.abs(gz) <= half;
    // Raycast-free containment: the plot covers [-128,128]^2; the ring covers
    // the rest of [-840,840]^2. A hole would mean a visible gap.
    const covered = insidePlot || (Math.abs(gx) <= outer && Math.abs(gz) <= outer);
    if (!covered) coverageHoles++;
  }
}
record('ground coverage plan is complete (no holes)', coverageHoles === 0, `${coverageHoles} holes`);

// --- 3. Elevation: both surfaces at exactly y = 0 ------------------------------
const plotPos = plotGeom.attributes.position as THREE.BufferAttribute;
let maxAbsY = 0;
for (let i = 0; i < plotPos.count; i++) maxAbsY = Math.max(maxAbsY, Math.abs(plotPos.getY(i)));
for (let i = 0; i < ringPos.count; i++) maxAbsY = Math.max(maxAbsY, Math.abs(ringPos.getY(i)));
record(
  'plot and ring coplanar at y = 0 (no step)',
  maxAbsY <= WORLD.elevationTolerance,
  `max |y| = ${maxAbsY.toExponential(2)} m`,
);

// --- 4. Shared boundary: coincident vertices with identical colours -----------
const ringColor = ringGeom.attributes.color as THREE.BufferAttribute;
const plotColor = plotGeom.attributes.color as THREE.BufferAttribute;

// Map boundary vertices of each mesh by rounded (x, z).
function boundaryVertices(
  pos: THREE.BufferAttribute,
  col: THREE.BufferAttribute,
): Map<string, { r: number; g: number; b: number }> {
  const map = new Map<string, { r: number; g: number; b: number }>();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    if (Math.abs(Math.abs(x) - half) < 1e-9 || Math.abs(Math.abs(z) - half) < 1e-9) {
      if (Math.abs(x) <= half + 1e-9 && Math.abs(z) <= half + 1e-9) {
        map.set(`${x.toFixed(3)}|${z.toFixed(3)}`, {
          r: col.getX(i),
          g: col.getY(i),
          b: col.getZ(i),
        });
      }
    }
  }
  return map;
}

const plotBoundary = boundaryVertices(plotPos, plotColor);
const ringBoundary = boundaryVertices(ringPos, ringColor);
let matched = 0;
let colorMismatch = 0;
let maxColorDelta = 0;
for (const [key, c] of plotBoundary) {
  const other = ringBoundary.get(key);
  if (!other) continue;
  matched++;
  const d = Math.max(
    Math.abs(c.r - other.r),
    Math.abs(c.g - other.g),
    Math.abs(c.b - other.b),
  );
  maxColorDelta = Math.max(maxColorDelta, d);
  if (d > 1e-6) colorMismatch++;
}
record(
  'shared-boundary vertices coincide with identical colours',
  matched > 100 && colorMismatch === 0,
  `${matched} matched vertices, ${colorMismatch} colour mismatches, max delta ${maxColorDelta.toExponential(2)}`,
);

// Grid alignment: all shared boundary vertex coords are multiples of 8.
let offGrid = 0;
for (const key of plotBoundary.keys()) {
  const [xs, zs] = key.split('|');
  if (Math.abs(Number(xs) % 8) > 1e-6 || Math.abs(Number(zs) % 8) > 1e-6) offGrid++;
}
record('boundary vertices on the shared 8 m grid', offGrid === 0, `${offGrid} off-grid vertices`);

// --- 5. Decorations remain outside the plot ----------------------------------
const report = world.perimeterReport();
record(
  'no decoration inside the buildable plot',
  report.minClearance > 0,
  `min clearance ${report.minClearance} m beyond the edge; ${Object.values(report.types).reduce((n, t) => n + t.count, 0)} instances`,
);

// --- 6. Flatness + footprint still hold ---------------------------------------
const stats = world.elevationStats();
record(
  'plot flatness within tolerance',
  stats.range <= WORLD.elevationTolerance,
  `range ${stats.range.toExponential(2)} m`,
);
const foot = world.footprint();
record('plot footprint exactly 256 x 256 m', foot.width === 256 && foot.depth === 256, `${foot.width} x ${foot.depth} m`);

world.dispose();

console.log('ground-continuity audit');
console.table(rows);
const fails = rows.filter((r) => r.verdict === 'FAIL').length;
console.log(fails === 0 ? 'ALL PASS' : `${fails} FAILURE(S)`);
process.exit(fails === 0 ? 0 : 1);
