import type { WorldDocument, WorldPoint2, WorldPolygon } from '../world/model/WorldDocument.ts';
import { checkWorldSize } from '../world/model/WorldLimits.ts';
import { pointInPolygon } from '../world/geometry/PolygonGeometry.ts';
import { NewMapDraft, type AreaKind, type AreaSelection } from './NewMapDraft.ts';

type Mode = 'buildableAreas' | 'restrictedAreas' | 'select';
interface Drag { selection: AreaSelection; vertex: number; point: WorldPoint2; }

export class NewMapController {
  private draft = new NewMapDraft();
  private readonly dialog: HTMLDialogElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly context: CanvasRenderingContext2D;
  private readonly name: HTMLInputElement;
  private readonly width: HTMLInputElement;
  private readonly depth: HTMLInputElement;
  private readonly status: HTMLElement;
  private readonly estimate: HTMLElement;
  private readonly list: HTMLSelectElement;
  private readonly abort = new AbortController();
  private readonly observer: ResizeObserver;
  private readonly activate: (document: WorldDocument) => boolean;
  private readonly suspended: (value: boolean) => void;
  private mode: Mode = 'buildableAreas';
  private pointer: { id: number; x: number; y: number; moved: boolean } | null = null;
  private drag: Drag | null = null;
  private readonly pointers = new Set<number>();
  private transform = { scale: 1, left: 0, top: 0, width: 1, height: 1 };

  constructor(activate: (document: WorldDocument) => boolean, suspended: (value: boolean) => void) {
    const required = <T extends HTMLElement>(id: string): T => {
      const element = document.getElementById(id); if (!element) throw new Error(`Missing New Map control: ${id}`);
      return element as T;
    };
    this.activate = activate; this.suspended = suspended;
    this.dialog = required('new-map-dialog'); this.canvas = required('new-map-canvas');
    const context = this.canvas.getContext('2d'); if (!context) throw new Error('New Map requires a 2D canvas.');
    this.context = context;
    this.name = required('new-map-name'); this.width = required('new-map-width'); this.depth = required('new-map-depth');
    this.status = required('new-map-status'); this.estimate = required('new-map-estimate'); this.list = required('new-map-polygons');
    const on = (id: string, handler: () => void) => required(id).addEventListener('click', () => this.run(handler), { signal: this.abort.signal });
    on('editor-new-map', () => this.open());
    on('new-map-cancel', () => this.cancel());
    on('new-map-create', () => {
      this.syncDimensions(); this.draft.name = this.name.value;
      if (this.activate(this.draft.createDocument())) this.close();
    });
    on('new-map-allowed', () => this.setMode('buildableAreas'));
    on('new-map-restricted', () => this.setMode('restrictedAreas'));
    on('new-map-select', () => this.setMode('select'));
    on('new-map-finish', () => { this.draft.finishPolygon(); this.message('Polygon closed. Add another, or choose Select / move.'); });
    on('new-map-undo', () => this.draft.undoVertex());
    on('new-map-cancel-polygon', () => this.draft.cancelPolygon());
    on('new-map-delete', () => { if (this.draft.selected && window.confirm('Delete the selected draft polygon?')) this.draft.deleteSelected(); });
    on('new-map-clear', () => { if (window.confirm('Clear all draft polygons and vertices? The active map is unaffected.')) this.draft.clear(); });
    on('new-map-full', () => {
      if ((this.draft.areas.buildableAreas.length || this.draft.current.length) && !window.confirm('Replace the draft buildable polygons with the whole map? Restricted polygons are kept.')) return;
      this.syncDimensions(); this.draft.allowWholeMap();
    });
    for (const input of [this.width, this.depth]) input.addEventListener('input', () => this.updateEstimates(), { signal: this.abort.signal });
    this.list.addEventListener('change', () => this.run(() => {
      if (!this.list.value) { this.draft.selected = null; return; }
      const [kind, index] = this.list.value.split(':');
      this.draft.selected = { kind: kind as AreaKind, index: Number(index) }; this.setMode('select');
    }), { signal: this.abort.signal });
    this.dialog.addEventListener('cancel', e => { e.preventDefault(); this.cancel(); }, { signal: this.abort.signal });
    this.dialog.addEventListener('close', () => this.suspended(false), { signal: this.abort.signal });
    this.dialog.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.cancel(); }
    }, { signal: this.abort.signal });
    this.canvas.addEventListener('pointerdown', this.down, { signal: this.abort.signal });
    this.canvas.addEventListener('pointermove', this.move, { signal: this.abort.signal });
    this.canvas.addEventListener('pointerup', this.up, { signal: this.abort.signal });
    this.canvas.addEventListener('pointercancel', this.cancelPointer, { signal: this.abort.signal });
    this.canvas.addEventListener('lostpointercapture', this.cancelPointer, { signal: this.abort.signal });
    this.observer = new ResizeObserver(() => this.draw()); this.observer.observe(this.canvas);
  }

  get isOpen(): boolean { return this.dialog.open; }
  private run(action: () => void): void { try { action(); } catch (error) { this.message(error instanceof Error ? error.message : 'Draft edit failed.'); } this.refresh(); }
  private message(text: string): void { this.status.textContent = text; }
  private open(): void {
    this.draft = new NewMapDraft(); this.mode = 'buildableAreas';
    this.name.value = this.draft.name; this.width.value = '256'; this.depth.value = '256';
    this.dialog.showModal(); this.suspended(true);
    this.message('Tap/click vertices inside the map, then Close polygon. You can add several buildable or restricted regions.');
    this.refresh(); this.name.focus();
  }
  private close(): void { this.pointer = null; this.drag = null; this.pointers.clear(); this.dialog.close(); }
  private cancel(): void {
    if ((this.draft.changed || this.name.value !== 'Untitled map') && !window.confirm('Discard this New Map draft? The active map and browser saves are unchanged.')) return;
    this.close();
  }
  private setMode(mode: Mode): void {
    if (this.draft.current.length && mode !== this.mode) throw new Error('Close or cancel the unfinished polygon before switching tools.');
    this.mode = mode; if (mode !== 'select') this.draft.kind = mode;
    this.message(mode === 'select' ? 'Select a polygon on the canvas or in the list. Drag a vertex to move it.' : 'Tap/click vertices; tap the first vertex or Close polygon to finish.');
  }

  private syncDimensions(): void {
    const width = Number(this.width.value), depth = Number(this.depth.value);
    if (width !== this.draft.dimensions.width || depth !== this.draft.dimensions.depth) this.draft.setDimensions(width, depth);
    else { const check = checkWorldSize(width, depth); if (!check.valid) throw new Error(check.message); }
  }
  private updateEstimates(): void {
    const width = Number(this.width.value), depth = Number(this.depth.value), check = checkWorldSize(width, depth);
    let message = check.valid
      ? `${width} × ${depth} m · ${check.sampleCount.toLocaleString()} terrain samples · ${check.cellCount.toLocaleString()} cells`
      : check.message;
    try {
      if (check.valid && (width !== this.draft.dimensions.width || depth !== this.draft.dimensions.depth)) this.draft.setDimensions(width, depth);
    } catch (error) { message += ` ${error instanceof Error ? error.message : 'Dimensions cannot be applied.'}`; }
    if (check.valid && (this.draft.dimensions.width !== width || this.draft.dimensions.depth !== depth)) message += ' Drawing still uses the previous dimensions.';
    this.estimate.textContent = message;
    this.width.setAttribute('aria-invalid', String(!check.valid)); this.depth.setAttribute('aria-invalid', String(!check.valid));
    const create = document.getElementById('new-map-create') as HTMLButtonElement;
    create.disabled = !check.valid || this.draft.current.length > 0 || this.draft.areas.buildableAreas.length === 0
      || this.draft.dimensions.width !== width || this.draft.dimensions.depth !== depth;
    const warning = document.getElementById('new-map-large-warning');
    if (warning) warning.hidden = !check.valid || check.sampleCount <= 257 * 257;
    this.draw();
  }
  private refresh(): void {
    const selection = this.draft.selected;
    this.list.replaceChildren(new Option('Choose a polygon', ''));
    for (const kind of ['buildableAreas', 'restrictedAreas'] as const) this.draft.areas[kind].forEach((p, index) => {
      this.list.add(new Option(`${kind === 'buildableAreas' ? 'Buildable' : 'Restricted'} ${index + 1} · ${p.length} vertices`, `${kind}:${index}`));
    });
    this.list.value = selection ? `${selection.kind}:${selection.index}` : '';
    this.list.disabled = this.draft.current.length > 0;
    for (const [id, mode] of [['new-map-allowed', 'buildableAreas'], ['new-map-restricted', 'restrictedAreas'], ['new-map-select', 'select']]) document.getElementById(id!)?.setAttribute('aria-pressed', String(mode === this.mode));
    const disable = (id: string, value: boolean) => { (document.getElementById(id) as HTMLButtonElement).disabled = value; };
    disable('new-map-finish', this.draft.current.length < 3); disable('new-map-undo', !this.draft.current.length);
    disable('new-map-cancel-polygon', !this.draft.current.length); disable('new-map-delete', !selection);
    this.updateEstimates();
  }

  private worldPoint(e: PointerEvent): WorldPoint2 {
    const rect = this.canvas.getBoundingClientRect(), t = this.transform;
    const rawX = (e.clientX - rect.left - t.left) / t.scale - this.draft.dimensions.width / 2;
    const rawZ = (e.clientY - rect.top - t.top) / t.scale - this.draft.dimensions.depth / 2;
    // Decimal metre precision makes touch edits repeatable; no grid snapping of the polygons.
    return { x: Math.round(rawX * 1000) / 1000, z: Math.round(rawZ * 1000) / 1000 };
  }
  private screen(p: WorldPoint2): { x: number; y: number } {
    const t = this.transform;
    return { x: t.left + (p.x + this.draft.dimensions.width / 2) * t.scale, y: t.top + (p.z + this.draft.dimensions.depth / 2) * t.scale };
  }
  private near(a: WorldPoint2, b: WorldPoint2): boolean { return Math.hypot(a.x - b.x, a.z - b.z) * this.transform.scale <= 14; }
  private pick(point: WorldPoint2): void {
    const selections: AreaSelection[] = [];
    for (const kind of ['restrictedAreas', 'buildableAreas'] as const) for (let index = this.draft.areas[kind].length - 1; index >= 0; index--) selections.push({ kind, index });
    const selected = this.draft.selected;
    if (selected) selections.unshift(selected);
    for (const selection of selections) {
      const polygon = this.draft.areas[selection.kind][selection.index]!;
      const vertex = polygon.findIndex(p => this.near(p, point));
      if (vertex >= 0) { this.draft.selected = selection; this.drag = { selection, vertex, point: { ...polygon[vertex]! } }; return; }
    }
    this.draft.selected = selections.find(s => pointInPolygon(point, this.draft.areas[s.kind][s.index]!)) ?? null;
  }
  private down = (e: PointerEvent): void => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault(); e.stopPropagation();
    this.pointers.add(e.pointerId);
    if (this.pointers.size > 1) { this.pointer = null; this.drag = null; this.draw(); return; }
    this.run(() => {
      this.syncDimensions();
      this.pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
      try { this.canvas.setPointerCapture(e.pointerId); } catch { /* Synthetic pointer. */ }
      if (this.mode === 'select') this.pick(this.worldPoint(e));
    });
  };
  private move = (e: PointerEvent): void => {
    if (this.pointer?.id !== e.pointerId) return;
    e.preventDefault();
    if (Math.hypot(e.clientX - this.pointer.x, e.clientY - this.pointer.y) > 6) this.pointer.moved = true;
    if (this.drag) { this.drag.point = this.worldPoint(e); this.draw(); }
  };
  private up = (e: PointerEvent): void => {
    this.pointers.delete(e.pointerId);
    if (this.pointer?.id !== e.pointerId) return;
    e.preventDefault();
    const pointer = this.pointer, drag = this.drag; this.pointer = null; this.drag = null;
    this.run(() => {
      if (drag && pointer.moved) { this.draft.moveVertex(drag.selection, drag.vertex, this.worldPoint(e)); this.message('Vertex moved.'); }
      else if (this.mode !== 'select' && !pointer.moved) {
        const point = this.worldPoint(e), first = this.draft.current[0];
        if (first && this.draft.current.length >= 3 && this.near(point, first)) { this.draft.finishPolygon(); this.message('Polygon closed.'); }
        else { this.draft.addVertex(point); this.message(`${this.draft.current.length} vertices. Close polygon when ready.`); }
      }
    });
  };
  private cancelPointer = (e: PointerEvent): void => {
    this.pointers.delete(e.pointerId);
    if (this.pointer?.id === e.pointerId) { this.pointer = null; this.drag = null; this.draw(); }
  };

  private draw(): void {
    if (!this.dialog.open) return;
    const rect = this.canvas.getBoundingClientRect(); if (!rect.width || !rect.height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(rect.width * ratio), height = Math.round(rect.height * ratio);
    if (this.canvas.width !== width || this.canvas.height !== height) { this.canvas.width = width; this.canvas.height = height; }
    const context = this.context, size = this.draft.dimensions;
    context.setTransform(ratio, 0, 0, ratio, 0, 0); context.clearRect(0, 0, rect.width, rect.height);
    context.fillStyle = '#192722'; context.fillRect(0, 0, rect.width, rect.height);
    const scale = Math.max(.001, Math.min((rect.width - 48) / size.width, (rect.height - 52) / size.depth));
    const mapWidth = size.width * scale, mapHeight = size.depth * scale;
    this.transform = { scale, left: (rect.width - mapWidth) / 2, top: (rect.height - mapHeight) / 2, width: mapWidth, height: mapHeight };
    const t = this.transform;
    context.fillStyle = '#acb3a4'; context.fillRect(t.left, t.top, mapWidth, mapHeight);
    const polygon = (points: WorldPolygon, close = true) => {
      context.beginPath(); points.forEach((p, i) => { const s = this.screen(p); if (i === 0) context.moveTo(s.x, s.y); else context.lineTo(s.x, s.y); });
      if (close) context.closePath();
    };
    for (const kind of ['buildableAreas', 'restrictedAreas'] as const) {
      context.save(); context.beginPath(); context.rect(t.left, t.top, mapWidth, mapHeight); context.clip();
      context.beginPath();
      this.draft.areas[kind].forEach((points, index) => {
        const ring = structuredClone(points);
        if (this.drag?.selection.kind === kind && this.drag.selection.index === index) ring[this.drag.vertex] = this.drag.point;
        // Each ring gets its own fill to keep winding-independent overlaps permitted.
        polygon(ring); context.fillStyle = kind === 'buildableAreas' ? '#59ab73' : '#ca635d'; context.fill();
        context.strokeStyle = kind === 'buildableAreas' ? '#164a2b' : '#681d20'; context.lineWidth = 1.5; context.stroke();
      });
      context.restore();
    }
    context.strokeStyle = '#f2ecd4'; context.lineWidth = 2; context.strokeRect(t.left, t.top, mapWidth, mapHeight);
    if (this.draft.current.length) { polygon(this.draft.current, false); context.strokeStyle = '#ffe29a'; context.setLineDash([6, 4]); context.stroke(); context.setLineDash([]); }
    const selection = this.draft.selected;
    const handles = selection ? structuredClone(this.draft.areas[selection.kind][selection.index]!) : this.draft.current;
    if (selection && this.drag) handles[this.drag.vertex] = this.drag.point;
    handles.forEach((p, i) => { const s = this.screen(p); context.beginPath(); context.arc(s.x, s.y, i === 0 && !selection ? 7 : 5, 0, Math.PI * 2); context.fillStyle = '#fff0ba'; context.fill(); context.strokeStyle = '#1c3429'; context.stroke(); });
    context.fillStyle = '#f2ecd4'; context.font = '12px system-ui'; context.textAlign = 'center';
    context.fillText(`${size.width} m · X east →`, rect.width / 2, Math.max(16, t.top - 9));
    context.fillText(`${size.depth} m depth · Z south ↓`, rect.width / 2, Math.min(rect.height - 8, t.top + mapHeight + 20));
  }
  dispose(): void { if (this.dialog.open) this.close(); this.observer.disconnect(); this.abort.abort(); }
}
