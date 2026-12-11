import * as THREE from 'three';
import type { World } from '../game/World.ts';
type Mode = 'raise' | 'lower' | 'flatten';
type Change = { index: number; before: number; after: number };
const SPACING = .7;

export class TerrainEditorSystem {
  private ray = new THREE.Raycaster();
  private ndc = new THREE.Vector2();
  private active = false;
  private suspended = false;
  private mode: Mode = 'raise';
  private radius = 6;
  private strength = .4;
  private pointerId: number | null = null;
  private last: THREE.Vector3 | null = null;
  private flattenTarget = 0;
  private before = new Map<number, number>();
  private undoStack: Change[][] = [];
  private redoStack: Change[][] = [];
  private historySamples = 0;
  private readonly canvas: HTMLCanvasElement;
  private readonly camera: THREE.Camera;
  private readonly world: World;
  private readonly invalidate: () => void;
  private readonly historyChanged: () => void;
  private readonly edited: () => void;

  constructor(canvas: HTMLCanvasElement, camera: THREE.Camera, world: World, invalidate: () => void,
    historyChanged: () => void, edited: () => void = () => {}) {
    this.canvas = canvas; this.camera = camera; this.world = world;
    this.invalidate = invalidate; this.historyChanged = historyChanged; this.edited = edited;
    canvas.addEventListener('pointerdown', this.down); canvas.addEventListener('pointermove', this.move);
    window.addEventListener('pointerup', this.up); window.addEventListener('pointercancel', this.pointerCancel);
  }

  get canUndo() { return this.undoStack.length > 0; }
  get canRedo() { return this.redoStack.length > 0; }
  setEnabled(v: boolean): void { this.active = v; if (!v) this.cancel(); this.canvas.style.cursor = v ? 'crosshair' : ''; }
  setSuspended(v: boolean): void { this.suspended = v; }
  setMode(v: Mode): void { this.mode = v; }
  setRadius(v: number): void { this.radius = THREE.MathUtils.clamp(v, 2, 18); }
  setStrength(v: number): void { this.strength = THREE.MathUtils.clamp(v, .1, 1.5); }

  undo(): boolean {
    if (this.pointerId !== null) return false;
    const c = this.undoStack.pop(); if (!c) return false;
    this.redoStack.push(c); this.world.applyHeightSamples(c.map(x => ({ index: x.index, value: x.before })));
    this.finish(); this.edited(); return true;
  }
  redo(): boolean {
    if (this.pointerId !== null) return false;
    const c = this.redoStack.pop(); if (!c) return false;
    this.undoStack.push(c); this.world.applyHeightSamples(c.map(x => ({ index: x.index, value: x.after })));
    this.finish(); this.edited(); return true;
  }
  clearHistory(): void { this.undoStack = []; this.redoStack = []; this.historySamples = 0; this.historyChanged(); }

  /** The old world has already been replaced. Never replay old pending sample indices. */
  resetForWorldReplacement(): void {
    this.before.clear(); this.pointerId = null; this.last = null;
    this.undoStack = []; this.redoStack = []; this.historySamples = 0;
  }

  notifyWorldReplacement(): void { this.historyChanged(); }

  dispose(): void {
    this.cancel(); this.canvas.removeEventListener('pointerdown', this.down); this.canvas.removeEventListener('pointermove', this.move);
    window.removeEventListener('pointerup', this.up); window.removeEventListener('pointercancel', this.pointerCancel);
  }
  private finish(): void { this.world.finishHeightEdit(); this.invalidate(); this.historyChanged(); }
  private hit(e: PointerEvent): THREE.Vector3 | null {
    const r = this.canvas.getBoundingClientRect(); if (!r.width || !r.height) return null;
    this.ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    this.ray.setFromCamera(this.ndc, this.camera);
    return this.ray.intersectObject(this.world.terrainMesh, false)[0]?.point ?? null;
  }
  private down = (e: PointerEvent): void => {
    if (!this.active || this.suspended || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (this.pointerId !== null) { this.cancel(); return; }
    this.pointerId = e.pointerId; this.before.clear(); this.last = null;
    try { this.canvas.setPointerCapture(e.pointerId); } catch { /* Synthetic input has no pointer capture. */ }
    this.stamp(e, true);
  };
  private move = (e: PointerEvent): void => {
    if (!this.active || this.suspended || this.pointerId !== e.pointerId) return;
    e.preventDefault(); this.stamp(e, false);
  };
  private up = (e: PointerEvent): void => {
    if (this.pointerId !== e.pointerId) return;
    this.pointerId = null; this.last = null;
    const arr = this.world.document.terrain.elevations, command: Change[] = [];
    for (const [index, before] of this.before) {
      const after = arr[index]!; if (after !== before) command.push({ index, before, after });
    }
    this.before.clear();
    if (!command.length) return;
    for (const old of this.redoStack) this.historySamples -= old.length;
    this.redoStack = []; this.undoStack.push(command); this.historySamples += command.length;
    while (this.undoStack.length > 80 || this.historySamples > 250000) this.historySamples -= this.undoStack.shift()!.length;
    this.finish(); this.edited();
  };
  private pointerCancel = (e: PointerEvent): void => { if (this.pointerId === e.pointerId) this.cancel(); };

  private stamp(e: PointerEvent, first: boolean): void {
    const p = this.hit(e); if (!p || (this.last && this.last.distanceTo(p) < SPACING)) return;
    const t = this.world.document.terrain, offset = t.elevationOffsetMetres;
    if (first && this.mode === 'flatten') this.flattenTarget = offset + this.sample(p.x, p.z) * .1;
    // PlaneGeometry rows run from +Z to -Z; construction rows run the other way.
    const cx = p.x + (t.width - 1) / 2, cz = (t.depth - 1) / 2 - p.z, r = this.radius;
    const changes: { index: number; value: number }[] = [];
    for (let row = Math.max(0, Math.floor(cz - r)); row <= Math.min(t.depth - 1, Math.ceil(cz + r)); row++) {
      for (let col = Math.max(0, Math.floor(cx - r)); col <= Math.min(t.width - 1, Math.ceil(cx + r)); col++) {
        const distance = Math.hypot(col - cx, row - cz); if (distance > r) continue;
        const index = row * t.width + col, before = t.elevations[index]!, fall = (1 - distance / r) ** 2;
        let height = offset + before * .1;
        if (this.mode === 'raise') height += this.strength * fall;
        else if (this.mode === 'lower') height -= this.strength * fall;
        else height += (this.flattenTarget - height) * Math.min(1, this.strength) * fall;
        const max = this.world.document.dimensions.maxElevation;
        const lower = Math.max(-32768, Math.ceil((-max - offset) * 10));
        const upper = Math.min(32767, Math.floor((max - offset) * 10));
        const after = THREE.MathUtils.clamp(Math.round((height - offset) * 10), lower, upper);
        if (after !== before) { if (!this.before.has(index)) this.before.set(index, before); changes.push({ index, value: after }); }
      }
    }
    if (changes.length) { this.world.applyHeightSamples(changes); this.invalidate(); }
    this.last = p.clone();
  }
  private sample(x: number, z: number): number {
    const t = this.world.document.terrain;
    const col = THREE.MathUtils.clamp(Math.round(x + (t.width - 1) / 2), 0, t.width - 1);
    const row = THREE.MathUtils.clamp(Math.round((t.depth - 1) / 2 - z), 0, t.depth - 1);
    return t.elevations[row * t.width + col] ?? 0;
  }
  private cancel(): void {
    if (this.before.size) { this.world.applyHeightSamples([...this.before].map(([index, value]) => ({ index, value }))); this.finish(); }
    this.before.clear(); this.pointerId = null; this.last = null;
  }
}
