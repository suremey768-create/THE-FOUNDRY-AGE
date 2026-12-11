/**
 * Numeric audit of CameraController.panByPixels screen->world mapping.
 *
 * For a "grab the map" pan, dragging the pointer by (dX, dY) CSS pixels must
 * move the ground content by the same (dX, dY) pixels ON SCREEN:
 *   - drag right  (+dX) => content moves right
 *   - drag down  (+dY)  => content moves down
 *
 * Method: build the real CameraController, settle it, project a fixed world
 * ground point to screen, apply panByPixels, settle again, re-project the same
 * world point and measure its screen-pixel displacement.
 *
 * Run: npx tsx scripts/pan-direction-audit.ts   (from repo root)
 */
import * as THREE from 'three';
import { CameraController } from '../src/game/CameraController';

const VIEW_W = 1280;
const VIEW_H = 800;

interface ScreenPoint { x: number; y: number }

function projectToScreenPixel(
  camera: THREE.OrthographicCamera,
  world: THREE.Vector3,
  width: number,
  height: number,
): ScreenPoint {
  const ndc = world.clone().project(camera);
  // Screen pixels, y DOWN (same orientation as clientX/clientY deltas).
  return { x: ((ndc.x + 1) / 2) * width, y: ((1 - ndc.y) / 2) * height };
}

function settle(controller: CameraController): void {
  // Drive damping to convergence (well under 1000 steps at these rates).
  for (let i = 0; i < 2000; i++) controller.update(1 / 120);
}

interface AuditRow {
  drag: string;
  expectedContentShift: string;
  measuredContentShift: string;
  verdict: 'PASS' | 'FAIL';
}

function auditPan(
  label: string,
  dragX: number,
  dragY: number,
  rows: AuditRow[],
  azimuthTurns = 0,
): void {
  const controller = new CameraController();
  if (azimuthTurns !== 0) controller.rotateBy((azimuthTurns * Math.PI) / 4);
  controller.setViewport(VIEW_W, VIEW_H);
  settle(controller);

  // A fixed ground point roughly at the screen centre.
  const probe = new THREE.Vector3(12, 0, -8);

  const before = projectToScreenPixel(controller.camera, probe, VIEW_W, VIEW_H);
  controller.panByPixels(dragX, dragY, VIEW_H);
  settle(controller);
  const after = projectToScreenPixel(controller.camera, probe, VIEW_W, VIEW_H);

  // Content shift = where the same world point moved ON SCREEN.
  const shiftX = after.x - before.x;
  const shiftY = after.y - before.y; // y down, matching pointer space

  const expectX = dragX;
  const expectY = dragY;
  const okX = Math.abs(shiftX - expectX) < 1.5; // px tolerance
  const okY = Math.abs(shiftY - expectY) < 1.5;
  rows.push({
    drag: `${label} (${dragX >= 0 ? '+' : ''}${dragX}, ${dragY >= 0 ? '+' : ''}${dragY}) px @ ${((azimuthTurns * 45) + 45) % 360}deg`,
    expectedContentShift: `(${expectX >= 0 ? '+' : ''}${expectX.toFixed(1)}, ${expectY >= 0 ? '+' : ''}${expectY.toFixed(1)}) px`,
    measuredContentShift: `(${shiftX >= 0 ? '+' : ''}${shiftX.toFixed(1)}, ${shiftY >= 0 ? '+' : ''}${shiftY.toFixed(1)}) px`,
    verdict: okX && okY ? 'PASS' : 'FAIL',
  });
}

const rows: AuditRow[] = [];
auditPan('drag RIGHT', 100, 0, rows);
auditPan('drag LEFT', -100, 0, rows);
auditPan('drag DOWN', 0, 100, rows);
auditPan('drag UP', 0, -100, rows);
auditPan('drag DIAG', 80, 60, rows);
// The screen->world basis depends on azimuth; verify at rotated views too.
auditPan('drag RIGHT', 100, 0, rows, 1); // 90 deg
auditPan('drag DOWN', 0, 100, rows, 1);
auditPan('drag RIGHT', 100, 0, rows, 2); // 135 deg
auditPan('drag DOWN', 0, 100, rows, 2);
auditPan('drag RIGHT', 100, 0, rows, 4); // 225 deg
auditPan('drag DOWN', 0, 100, rows, 4);
auditPan('drag RIGHT', 100, 0, rows, 7); // 360 deg
auditPan('drag DOWN', 0, 100, rows, 7);

console.log('pan-direction audit (grab-the-map expectation) across azimuths');
console.table(rows);
const fails = rows.filter((r) => r.verdict === 'FAIL').length;
console.log(fails === 0 ? 'ALL PASS' : `${fails} FAILURE(S)`);
process.exit(fails === 0 ? 0 : 1);
