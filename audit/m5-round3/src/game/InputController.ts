import type { CameraController } from './CameraController.ts';

const WHEEL_ZOOM_RATE = 0.0012;
const PINCH_DEAD_ZONE_PX = 8;

/** A tracked active pointer: last position plus its hardware type. */
interface TrackedPointer {
  x: number;
  y: number;
  type: string;
}

/**
 * Pointer and wheel input for the terrain prototype.
 *
 * Desktop: left-drag pans; right-drag rotates; wheel zooms.
 * Touch: one finger pans; two fingers pinch-zoom AND twist-rotate the map at
 * the same time (the map content follows the fingers).
 *
 * Gesture separation rules:
 * - Pointer Events are the only input source (no Touch Events), so a gesture
 *   is never delivered twice.
 * - Each gesture owns exactly one mode ('pan' | 'rotate' | 'pinch'); mode
 *   switches happen on pointerdown/up transitions, never mid-move.
 * - Two-finger gestures start from a fresh baseline (distance, zoom, twist
 *   angle) captured when the second finger lands, so no camera jump occurs
 *   when a gesture begins or ends.
 * - Pinch/rotate only engage when both pointers are touch/pen — a mouse
 *   joining a touch keeps the active pan undisturbed.
 *
 * Scrolling and browser gestures over the viewport are suppressed in
 * combination with CSS (touch-action: none, overscroll-behavior: none).
 */
export class InputController {
  private readonly pointers = new Map<number, TrackedPointer>();
  private mode: 'idle' | 'pan' | 'rotate' | 'pinch' = 'idle';
  private activePointerId: number | null = null;
  private rotatePixelsPerTurn = 600;
  private pinchStartDistance = 0;
  private pinchStartZoom = 0;
  private previousTwistAngle = 0;
  private pointerInputEnabled = true;
  private suspended = false;
  private readonly canvas: HTMLCanvasElement;
  private readonly camera: CameraController;

  constructor(
    canvas: HTMLCanvasElement,
    camera: CameraController,
  ) {
    this.canvas = canvas; this.camera = camera;
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove, { passive: true });
    window.addEventListener('pointerup', this.onPointerUp, { passive: true });
    window.addEventListener('pointercancel', this.onPointerUp, { passive: true });
    // Wheel must be cancelable to keep the page from scrolling/zooming.
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
    // Suppress the context menu (right click / long press) over the canvas.
    this.canvas.addEventListener('contextmenu', this.onContextMenu);
  }

  /** Temporarily hand pointer gestures to construction placement. Wheel zoom remains active. */
  setPointerInputEnabled(enabled: boolean): void {
    this.pointerInputEnabled = enabled;
    this.pointers.clear();
    this.mode = 'idle';
    this.activePointerId = null;
  }

  /** A modal is different from build-mode handoff: wheel/multi-touch stop too. */
  setSuspended(suspended: boolean): void {
    this.suspended = suspended;
    this.pointers.clear(); this.mode = 'idle'; this.activePointerId = null;
  }

  dispose(): void {
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    this.canvas.removeEventListener('wheel', this.onWheel);
    this.canvas.removeEventListener('contextmenu', this.onContextMenu);
    this.pointers.clear();
  }

  private onPointerDown = (event: PointerEvent): void => {
    if (this.suspended) return;
    // In build mode, single-finger gestures belong to placement, but a two-finger
    // touch gesture remains available for camera pinch zoom/twist rotation.
    if (!this.pointerInputEnabled && event.pointerType === 'mouse') return;
    // Desktop: left button pans and right button rotates. Touch/pen pans.
    if (event.pointerType === 'mouse' && event.button !== 0 && event.button !== 2) return;

    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY, type: event.pointerType });
    // Best effort: keeps receiving moves outside the element for real pointers.
    // Synthetic/untrusted pointers (used in automated tests) have no active
    // capture, so this may throw — that is fine and must not break input.
    try {
      this.canvas.setPointerCapture(event.pointerId);
    } catch {
      /* pointer not capturable (e.g. untrusted synthetic event) */
    }

    if (this.pointers.size === 1) {
      this.mode = this.pointerInputEnabled
        ? (event.pointerType === 'mouse' && event.button === 2 ? 'rotate' : 'pan')
        : 'idle';
      this.activePointerId = event.pointerId;
      // One full drag across the viewport height = one full revolution.
      this.rotatePixelsPerTurn = Math.max(this.canvas.clientHeight, 480);
    } else if (this.pointers.size === 2 && this.touchPointers().length === 2) {
      // Fresh baseline for the two-finger gesture: no zoom or rotation jump.
      this.mode = 'pinch';
      this.activePointerId = null;
      const [a, b] = this.touchPointers();
      this.pinchStartDistance = Math.hypot(a.x - b.x, a.y - b.y);
      this.pinchStartZoom = this.camera.zoomTargetUnits;
      this.previousTwistAngle = Math.atan2(b.y - a.y, b.x - a.x);
    }
  };

  private onPointerMove = (event: PointerEvent): void => {
    const point = this.pointers.get(event.pointerId);
    if (!point) return;

    const previousX = point.x;
    const previousY = point.y;
    point.x = event.clientX;
    point.y = event.clientY;

    if (this.mode === 'pan' && event.pointerId === this.activePointerId) {
      this.camera.panByPixels(point.x - previousX, point.y - previousY, this.canvas.clientHeight);
      return;
    }

    if (this.mode === 'rotate' && event.pointerId === this.activePointerId) {
      const dx = point.x - previousX;
      if (dx !== 0) {
        this.camera.rotateBy((-dx * Math.PI * 2) / this.rotatePixelsPerTurn);
      }
      return;
    }

    if (this.mode === 'pinch' && this.pointers.size === 2) {
      const [a, b] = this.touchPointers();
      if (!a || !b) return;
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      if (distance > PINCH_DEAD_ZONE_PX) {
        // Fingers apart => smaller visible height => zoom in.
        this.camera.setZoom((this.pinchStartZoom * this.pinchStartDistance) / distance);

        // Twist rotation: the map content follows the fingers, so a
        // clockwise screen twist (positive angle in y-down pixel space)
        // rotates the content clockwise (positive azimuth delta).
        const angle = Math.atan2(b.y - a.y, b.x - a.x);
        let delta = angle - this.previousTwistAngle;
        if (delta > Math.PI) delta -= Math.PI * 2;
        else if (delta < -Math.PI) delta += Math.PI * 2;
        this.camera.rotateBy(delta);
        this.previousTwistAngle = angle;
      }
    }
  };

  private onPointerUp = (event: PointerEvent): void => {
    if (!this.pointers.delete(event.pointerId)) return;

    if (this.mode === 'pinch') {
      if (this.pointers.size === 1 && this.pointerInputEnabled) {
        // Normal play: one finger remains, so resume panning without a jump.
        const [remainingId] = this.pointers.keys();
        this.mode = 'pan';
        this.activePointerId = remainingId;
      } else if (this.pointers.size === 1) {
        // Build mode: don't let the remaining finger move the camera or place twice.
        this.mode = 'idle';
        this.activePointerId = null;
      } else {
        this.mode = 'idle';
      }
      return;
    }

    if (this.pointers.size === 0) {
      this.mode = 'idle';
      this.activePointerId = null;
    }
  };

  private onWheel = (event: WheelEvent): void => {
    // Non-passive + preventDefault: the page must not scroll or browser-zoom
    // over the viewport, including trackpad pinch (ctrl+wheel).
    event.preventDefault();
    if (this.suspended) return;

    let delta = event.deltaY;
    if (event.deltaMode === WheelEvent.DOM_DELTA_LINE) {
      delta *= 32;
    } else if (event.deltaMode === WheelEvent.DOM_DELTA_PAGE) {
      delta *= Math.max(this.canvas.clientHeight, 1);
    }
    this.camera.zoomBy(Math.exp(delta * WHEEL_ZOOM_RATE));
  };

  private onContextMenu = (event: Event): void => {
    event.preventDefault();
  };

  /** Active touch/pen pointers (mouse pointers never form two-finger gestures). */
  private touchPointers(): TrackedPointer[] {
    return [...this.pointers.values()].filter((p) => p.type !== 'mouse');
  }
}
