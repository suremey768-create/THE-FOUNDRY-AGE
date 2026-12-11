import * as THREE from 'three';
import { WORLD } from './config';
import {
  cellKey,
  checkPlacement,
  rotateFootprint,
  worldToCell,
  type BuildingFootprint,
  type GridCell,
} from './ConstructionGrid';

const WORKSHOP_FOOTPRINT: BuildingFootprint = { width: 12, depth: 10 };
const WORKSHOP_HEIGHT = 9.2;

interface PlacedBuilding {
  readonly root: THREE.Group;
  readonly cells: readonly GridCell[];
  readonly footprint: BuildingFootprint;
}

interface PreviewState {
  anchor: GridCell | null;
  valid: boolean;
}

/**
 * Game-specific construction slice: build grid, snapped blockout preview,
 * footprint/bounds/occupancy validation, placement, selection and demolition.
 */
export class ConstructionSystem {
  readonly group = new THREE.Group();

  private readonly raycaster = new THREE.Raycaster();
  private readonly groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private readonly pointer = new THREE.Vector2();
  private readonly grid: THREE.LineSegments;
  private readonly preview: THREE.Mesh;
  private readonly previewMaterial: THREE.MeshBasicMaterial;
  private readonly buildings: PlacedBuilding[] = [];
  private readonly occupied = new Set<string>();
  private readonly placedMeshes: THREE.Object3D[] = [];
  private readonly canvas: HTMLCanvasElement;
  private readonly camera: THREE.Camera;
  private readonly onInvalidate: () => void;

  private buildMode = false;
  private interactionEnabled = true;
  private rotation = 0;
  private previewState: PreviewState = { anchor: null, valid: false };
  private selected: PlacedBuilding | null = null;
  private selectedOutline: THREE.BoxHelper | null = null;
  private readonly activePointers = new Set<number>();
  private activePlacementPointerId: number | null = null;
  private placementStartX = 0;
  private placementStartY = 0;

  constructor(canvas: HTMLCanvasElement, camera: THREE.Camera, onInvalidate: () => void) {
    this.canvas = canvas;
    this.camera = camera;
    this.onInvalidate = onInvalidate;
    this.group.name = 'construction-system';

    this.grid = this.createGrid();
    this.grid.visible = false;
    this.group.add(this.grid);

    this.previewMaterial = new THREE.MeshBasicMaterial({
      color: 0x56d68b,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    this.preview = new THREE.Mesh(
      new THREE.BoxGeometry(WORKSHOP_FOOTPRINT.width, WORKSHOP_HEIGHT, WORKSHOP_FOOTPRINT.depth),
      this.previewMaterial,
    );
    this.preview.name = 'workshop-placement-preview';
    this.preview.visible = false;
    this.preview.renderOrder = 2;
    this.group.add(this.preview);

    this.canvas.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    window.addEventListener('keydown', this.onKeyDown);
  }

  setInteractionEnabled(enabled: boolean): void { this.interactionEnabled = enabled; }

  get isBuildMode(): boolean {
    return this.buildMode;
  }

  get buildingCount(): number {
    return this.buildings.length;
  }

  setBuildMode(enabled: boolean): void {
    this.buildMode = enabled;
    this.canvas.style.cursor = enabled ? 'crosshair' : '';
    this.activePointers.clear();
    this.activePlacementPointerId = null;
    this.grid.visible = enabled;
    this.preview.visible = enabled && this.previewState.anchor !== null;
    this.rotation = 0;
    this.updatePreviewGeometry();
    this.clearSelection();
    this.onInvalidate();
  }

  rotatePreview(): void {
    if (!this.buildMode) return;
    this.rotation = (this.rotation + 1) % 4;
    this.updatePreviewGeometry();
    this.refreshPreviewAtLastPointer();
    this.onInvalidate();
  }

  dispose(): void {
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    window.removeEventListener('keydown', this.onKeyDown);
    this.preview.geometry.dispose();
    this.previewMaterial.dispose();
    this.grid.geometry.dispose();
    (this.grid.material as THREE.Material).dispose();
    for (const building of this.buildings) this.disposeBuilding(building);
    this.clearSelection();
    this.group.clear();
  }

  private createGrid(): THREE.LineSegments {
    const positions: number[] = [];
    const half = WORLD.plotHalf;
    const y = 0.035;
    for (let i = 0; i <= WORLD.plotSize; i++) {
      const p = -half + i;
      positions.push(p, y, -half, p, y, half);
      positions.push(-half, y, p, half, y, p);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    const material = new THREE.LineBasicMaterial({
      color: 0x33483b,
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
    });
    const lines = new THREE.LineSegments(geometry, material);
    lines.name = 'build-grid-1m';
    lines.frustumCulled = false;
    return lines;
  }

  private updatePreviewGeometry(): void {
    const footprint = this.currentFootprint();
    this.preview.geometry.dispose();
    this.preview.geometry = new THREE.BoxGeometry(footprint.width, WORKSHOP_HEIGHT, footprint.depth);
  }

  private currentFootprint(): BuildingFootprint {
    let footprint = WORKSHOP_FOOTPRINT;
    for (let i = 0; i < this.rotation; i++) footprint = rotateFootprint(footprint);
    return footprint;
  }

  private setPointer(event: PointerEvent): void {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this.pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
  }

  private groundHit(): THREE.Vector3 | null {
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hit = new THREE.Vector3();
    return this.raycaster.ray.intersectPlane(this.groundPlane, hit) ? hit : null;
  }

  private onPointerMove = (event: PointerEvent): void => {
    if (!this.buildMode) return;
    this.setPointer(event);
    this.updatePreviewFromGround();
  };

  private onPointerDown = (event: PointerEvent): void => {
    if (!this.interactionEnabled || event.button !== 0) return;
    if (this.buildMode) {
      event.preventDefault();
      event.stopImmediatePropagation();
      this.activePointers.add(event.pointerId);
      if (this.activePointers.size === 1) {
        this.activePlacementPointerId = event.pointerId;
        this.placementStartX = event.clientX;
        this.placementStartY = event.clientY;
      } else {
        // A multi-touch gesture is camera input, never a construction tap.
        this.activePlacementPointerId = null;
      }
      this.setPointer(event);
      this.updatePreviewFromGround();
      return;
    }

    this.setPointer(event);
    const hit = this.raycastBuilding();
    if (hit) {
      event.preventDefault();
      this.selectBuilding(hit);
    } else {
      this.clearSelection();
    }
  };

  private onPointerUp = (event: PointerEvent): void => {
    const wasPlacementTap = this.activePlacementPointerId === event.pointerId;
    this.activePointers.delete(event.pointerId);
    if (!this.buildMode) return;

    if (wasPlacementTap && this.activePointers.size === 0) {
      const movement = Math.hypot(event.clientX - this.placementStartX, event.clientY - this.placementStartY);
      this.activePlacementPointerId = null;
      if (movement <= 8) {
        this.setPointer(event);
        this.updatePreviewFromGround();
        if (this.previewState.valid && this.previewState.anchor) {
          this.placeWorkshop(this.previewState.anchor);
        }
      }
    } else if (this.activePointers.size === 0) {
      this.activePlacementPointerId = null;
    }
  };

  private updatePreviewFromGround(): void {
    const hit = this.groundHit();
    if (!hit) {
      this.previewState = { anchor: null, valid: false };
      this.preview.visible = false;
      this.onInvalidate();
      return;
    }

    const hoveredCell = worldToCell(hit.x, hit.z);
    if (!hoveredCell) {
      this.previewState = { anchor: null, valid: false };
      this.preview.visible = false;
      this.onInvalidate();
      return;
    }

    const footprint = this.currentFootprint();
    const anchor = {
      i: Math.round(hit.x + WORLD.plotHalf) - Math.floor(footprint.width / 2),
      j: Math.round(hit.z + WORLD.plotHalf) - Math.floor(footprint.depth / 2),
    };
    const check = checkPlacement(anchor, footprint, this.occupied);
    this.previewState = { anchor, valid: check.valid };
    const centre = {
      x: -WORLD.plotHalf + (anchor.i + footprint.width / 2) ,
      z: -WORLD.plotHalf + (anchor.j + footprint.depth / 2),
    };
    this.preview.position.set(centre.x, WORKSHOP_HEIGHT / 2 + 0.08, centre.z);
    this.preview.visible = true;
    this.previewMaterial.color.setHex(check.valid ? 0x56d68b : 0xe45c56);
    this.previewMaterial.opacity = check.valid ? 0.42 : 0.5;
    this.onInvalidate();
  }

  private refreshPreviewAtLastPointer(): void {
    // Re-evaluate using the last pointer location after a footprint rotation.
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    // The current NDC is retained from the last pointer event.
    this.updatePreviewFromGround();
  }

  private placeWorkshop(anchor: GridCell): void {
    const footprint = this.currentFootprint();
    const check = checkPlacement(anchor, footprint, this.occupied);
    if (!check.valid) return;

    const root = this.createWorkshop(footprint);
    const centre = {
      x: -WORLD.plotHalf + anchor.i + footprint.width / 2,
      z: -WORLD.plotHalf + anchor.j + footprint.depth / 2,
    };
    root.position.set(centre.x, 0, centre.z);
    root.userData.building = true;
    this.group.add(root);

    for (const cell of check.cells) this.occupied.add(cellKey(cell.i, cell.j));
    const building: PlacedBuilding = { root, cells: check.cells, footprint };
    this.buildings.push(building);
    root.traverse((object) => {
      if ((object as THREE.Mesh).isMesh) this.placedMeshes.push(object);
    });
    this.selectBuilding(building);
    this.updatePreviewFromGround();
    this.onInvalidate();
  }

  private createWorkshop(footprint: BuildingFootprint): THREE.Group {
    const root = new THREE.Group();
    root.name = 'test-industrial-workshop';

    const concrete = new THREE.MeshStandardMaterial({ color: 0x777c78, roughness: 0.95 });
    const wall = new THREE.MeshStandardMaterial({ color: 0x9a704b, roughness: 0.88 });
    const roof = new THREE.MeshStandardMaterial({ color: 0x39464a, roughness: 0.82, metalness: 0.12 });
    const accent = new THREE.MeshStandardMaterial({ color: 0xd28b35, roughness: 0.75, metalness: 0.12 });

    const foundation = new THREE.Mesh(
      new THREE.BoxGeometry(footprint.width, 0.35, footprint.depth),
      concrete,
    );
    foundation.position.y = 0.175;
    foundation.castShadow = true;
    foundation.receiveShadow = true;
    root.add(foundation);

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(footprint.width - 1.2, 4.8, footprint.depth - 1.2),
      wall,
    );
    body.position.y = 0.35 + 2.4;
    body.castShadow = true;
    body.receiveShadow = true;
    root.add(body);

    const roofMesh = new THREE.Mesh(
      new THREE.BoxGeometry(footprint.width, 0.55, footprint.depth),
      roof,
    );
    roofMesh.position.y = 5.35;
    roofMesh.castShadow = true;
    root.add(roofMesh);

    const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.8, 3.4, 8), accent);
    chimney.position.set(footprint.width * 0.27, 7.25, -footprint.depth * 0.22);
    chimney.castShadow = true;
    root.add(chimney);

    const vent = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.2, 2.2), roof);
    vent.position.set(-footprint.width * 0.2, 6.2, footprint.depth * 0.2);
    vent.castShadow = true;
    root.add(vent);
    return root;
  }

  private raycastBuilding(): PlacedBuilding | null {
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.placedMeshes, false);
    const object = hits[0]?.object;
    if (!object) return null;
    return this.buildings.find((building) => building.root === object.parent || building.root.getObjectById(object.id) === object) ?? null;
  }

  private selectBuilding(building: PlacedBuilding): void {
    this.clearSelection();
    this.selected = building;
    this.selectedOutline = new THREE.BoxHelper(building.root, 0xffd166);
    this.selectedOutline.name = 'selected-building-outline';
    this.group.add(this.selectedOutline);
    this.onInvalidate();
  }

  private clearSelection(): void {
    if (this.selectedOutline) {
      this.group.remove(this.selectedOutline);
      this.selectedOutline.geometry.dispose();
      (this.selectedOutline.material as THREE.Material).dispose();
      this.selectedOutline = null;
    }
    this.selected = null;
    this.onInvalidate();
  }

  private demolishSelected(): void {
    if (!this.selected) return;
    const building = this.selected;
    for (const cell of building.cells) this.occupied.delete(cellKey(cell.i, cell.j));
    this.buildings.splice(this.buildings.indexOf(building), 1);
    building.root.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;
      const index = this.placedMeshes.indexOf(mesh);
      if (index >= 0) this.placedMeshes.splice(index, 1);
    });
    this.clearSelection();
    this.group.remove(building.root);
    this.disposeBuilding(building);
    this.onInvalidate();
  }

  private disposeBuilding(building: PlacedBuilding): void {
    building.root.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.geometry.dispose();
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const material of materials) material.dispose();
    });
  }

  private onKeyDown = (event: KeyboardEvent): void => {
    if ((event.key === 'Delete' || event.key === 'Backspace') && this.selected) {
      event.preventDefault();
      this.demolishSelected();
    } else if ((event.key === 'r' || event.key === 'R') && this.buildMode) {
      this.rotatePreview();
    }
  };
}
