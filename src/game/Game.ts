import * as THREE from 'three';
import { CameraController } from './CameraController';
import { ConstructionSystem } from './ConstructionSystem';
import { QUALITY_PRESETS, type QualityLevel, type QualitySettings } from './config';
import { InputController } from './InputController';
import { createFlatPlainWorldDocument } from '../world/model/WorldDefaults.ts';
import { serializeWorldDocument } from '../world/serialization/WorldSerializer.ts';
import { loadWorldDocument } from '../world/serialization/WorldLoader.ts';
import { TerrainEditorSystem } from '../editor/TerrainEditorSystem.ts';
import { Lighting } from './Lighting';
import { World } from './World';

export interface GameOptions {
  quality?: QualityLevel;
  /** Expose window.__TFA__ for automated verification (also on in dev). */
  debug?: boolean;
}

export interface FrameStats {
  frames: number;
  durationMs: number;
  avgMs: number;
  p50: number;
  p95: number;
  p99: number;
}

export interface TfaDebugHook {
  game: Game;
  world: World;
  cameraController: CameraController;
  renderer: THREE.WebGLRenderer;
  qualityLevel: QualityLevel;
  construction: ConstructionSystem;
}

declare global {
  interface Window {
    __TFA__?: TfaDebugHook;
  }
}

/**
 * Owns the renderer, scene graph, camera controller, input, and the game loop.
 *
 * Rendering strategy: render-on-demand. The scene is static, so frames are
 * only rendered while the camera is animating (damped rotation/zoom), on
 * resize, or when quality changes — the GPU idles between interactions,
 * which matters for mobile battery and thermal budgets.
 */
export class Game {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly world = new World(loadInitialWorldDocument());
  readonly cameraController = new CameraController();
  readonly construction: ConstructionSystem;

  private readonly lighting: Lighting;
  private readonly input: InputController;
  private readonly resizeObserver: ResizeObserver;
  private readonly quality: QualitySettings;
  private readonly qualityLevel: QualityLevel;
  private readonly buildToggle: HTMLButtonElement | null;
  private readonly buildRotate: HTMLButtonElement | null;
  private readonly buildCancel: HTMLButtonElement | null;
  private readonly buildStatus: HTMLElement | null;
  private readonly editorToggle: HTMLButtonElement | null;
  private readonly editorClose: HTMLButtonElement | null;
  private readonly editorPanel: HTMLElement | null;
  private readonly editorStatus: HTMLElement | null;
  private readonly editorIso: HTMLButtonElement | null;
  private readonly editorTop: HTMLButtonElement | null;
  private readonly editorExport: HTMLButtonElement | null;
  private readonly terrainEditor: TerrainEditorSystem;
  private readonly editorRaise: HTMLButtonElement | null; private readonly editorLower: HTMLButtonElement | null; private readonly editorFlatten: HTMLButtonElement | null;
  private readonly editorUndo: HTMLButtonElement | null; private readonly editorRedo: HTMLButtonElement | null; private readonly editorSave: HTMLButtonElement | null;
  private readonly editorImport: HTMLInputElement | null; private readonly editorRadius: HTMLInputElement | null; private readonly editorStrength: HTMLInputElement | null;

  private rafId = 0;
  private lastTime = 0;
  private running = false;
  private needsRender = true;
  private forceContinuousRender = false;

  constructor(
    private readonly container: HTMLElement,
    options: GameOptions = {},
  ) {
    this.qualityLevel = options.quality ?? 'medium';
    this.quality = QUALITY_PRESETS[this.qualityLevel];

    this.renderer = new THREE.WebGLRenderer({
      antialias: this.quality.antialias,
      powerPreference: 'high-performance',
    });
    this.renderer.shadowMap.enabled = true;
    // three r187: PCFShadowMap is the filtered (soft) implementation; the old
    // PCFSoftShadowMap constant was removed and downgrades with a warning.
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.applyPixelRatio();
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xb7cddc);
    // Distant apron fades into the sky colour before its edge can reach the
    // frame (apron support along the view axis ends ~1550 m from the camera);
    // the plot itself (<= 490 m) stays unfogged.
    this.scene.fog = new THREE.Fog(0xb7cddc, 480, 1450);
    this.scene.add(this.world.group);

    this.lighting = new Lighting(this.quality);
    this.scene.add(this.lighting.group);

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height);
    this.cameraController.setViewport(width, height);
    this.cameraController.update(0); // place camera before first render

    this.input = new InputController(this.renderer.domElement, this.cameraController);
    this.construction = new ConstructionSystem(
      this.renderer.domElement,
      this.cameraController.camera,
      () => this.invalidateRender(),
    );
    this.scene.add(this.construction.group);
    this.terrainEditor = new TerrainEditorSystem(this.renderer.domElement, this.cameraController.camera, this.world, () => this.invalidateRender(), () => this.updateTerrainHistoryButtons());

    this.buildToggle = document.getElementById('build-toggle') as HTMLButtonElement | null;
    this.buildRotate = document.getElementById('build-rotate') as HTMLButtonElement | null;
    this.buildCancel = document.getElementById('build-cancel') as HTMLButtonElement | null;
    this.buildStatus = document.getElementById('build-status');
    this.editorToggle = document.getElementById('editor-toggle') as HTMLButtonElement | null;
    this.editorClose = document.getElementById('editor-close') as HTMLButtonElement | null;
    this.editorPanel = document.getElementById('editor-panel');
    this.editorStatus = document.getElementById('editor-status');
    this.editorIso = document.getElementById('editor-view-iso') as HTMLButtonElement | null;
    this.editorTop = document.getElementById('editor-view-top') as HTMLButtonElement | null;
    this.editorExport = document.getElementById('editor-export') as HTMLButtonElement | null;
    this.editorRaise=document.getElementById('editor-tool-raise') as HTMLButtonElement|null;this.editorLower=document.getElementById('editor-tool-lower') as HTMLButtonElement|null;this.editorFlatten=document.getElementById('editor-tool-flatten') as HTMLButtonElement|null;
    this.editorUndo=document.getElementById('editor-undo') as HTMLButtonElement|null;this.editorRedo=document.getElementById('editor-redo') as HTMLButtonElement|null;this.editorSave=document.getElementById('editor-save') as HTMLButtonElement|null;this.editorImport=document.getElementById('editor-import-file') as HTMLInputElement|null;this.editorRadius=document.getElementById('editor-brush-radius') as HTMLInputElement|null;this.editorStrength=document.getElementById('editor-brush-strength') as HTMLInputElement|null;
    this.buildToggle?.addEventListener('click', this.onBuildToggle);
    this.buildRotate?.addEventListener('click', this.onBuildRotate);
    this.buildCancel?.addEventListener('click', this.onBuildCancel);
    this.editorToggle?.addEventListener('click', this.onEditorToggle);
    this.editorClose?.addEventListener('click', this.closeEditorPanel);
    this.editorIso?.addEventListener('click', this.onEditorViewIso);
    this.editorTop?.addEventListener('click', this.onEditorViewTop);
    this.editorExport?.addEventListener('click', this.onEditorExport);
    this.editorRaise?.addEventListener('click',()=>this.setTerrainTool('raise'));this.editorLower?.addEventListener('click',()=>this.setTerrainTool('lower'));this.editorFlatten?.addEventListener('click',()=>this.setTerrainTool('flatten'));
    this.editorUndo?.addEventListener('click',this.onTerrainUndo);this.editorRedo?.addEventListener('click',this.onTerrainRedo);this.editorSave?.addEventListener('click',this.onEditorSave);this.editorImport?.addEventListener('change',this.onEditorImport);this.editorRadius?.addEventListener('input',this.onBrushRadiusChange);this.editorStrength?.addEventListener('input',this.onBrushStrengthChange);
    window.addEventListener('keydown', this.onGlobalKeyDown);

    this.resizeObserver = new ResizeObserver(() => this.onResize());
    this.resizeObserver.observe(this.container);
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    if (options.debug ?? import.meta.env.DEV) {
      this.exposeDebugHook();
    }
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  /** Request one frame from the render-on-demand loop after a world/UI change. */
  invalidateRender(): void {
    this.needsRender = true;
  }

  /** Synchronous single render, for screenshots and automated checks. */
  renderOnce(): void {
    this.cameraController.update(0);
    this.renderer.render(this.scene, this.cameraController.camera);
  }

  /**
   * Measure frame times while forcing continuous rendering for `durationMs`.
   * Returns p50/p95/p99 as required by PERFORMANCE_GUIDELINES.md. Numbers
   * collected in a desktop/headless browser are NOT representative of mobile
   * hardware; physical-device profiling remains a separate task (TFA-003).
   */
  measureFrameTimes(durationMs = 2000): Promise<FrameStats> {
    return new Promise((resolve) => {
      const stamps: number[] = [];
      const start = performance.now();
      let previous = start;
      const end = start + durationMs;
      this.forceContinuousRender = true;

      const tick = (now: number) => {
        stamps.push(now - previous);
        previous = now;
        if (now < end && !document.hidden) {
          requestAnimationFrame(tick);
        } else {
          this.forceContinuousRender = false;
          this.needsRender = true;
          resolve(percentiles(stamps, now - start));
        }
      };
      requestAnimationFrame(tick);
    });
  }

  dispose(): void {
    this.pause();
    this.resizeObserver.disconnect();
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.buildToggle?.removeEventListener('click', this.onBuildToggle);
    this.buildRotate?.removeEventListener('click', this.onBuildRotate);
    this.buildCancel?.removeEventListener('click', this.onBuildCancel);
    this.editorToggle?.removeEventListener('click', this.onEditorToggle);
    this.editorClose?.removeEventListener('click', this.closeEditorPanel);
    this.editorIso?.removeEventListener('click', this.onEditorViewIso);
    this.editorTop?.removeEventListener('click', this.onEditorViewTop);
    this.editorExport?.removeEventListener('click', this.onEditorExport);
    this.editorUndo?.removeEventListener('click',this.onTerrainUndo);this.editorRedo?.removeEventListener('click',this.onTerrainRedo);this.editorSave?.removeEventListener('click',this.onEditorSave);this.editorImport?.removeEventListener('change',this.onEditorImport);this.editorRadius?.removeEventListener('input',this.onBrushRadiusChange);this.editorStrength?.removeEventListener('input',this.onBrushStrengthChange);this.terrainEditor.dispose();
    window.removeEventListener('keydown', this.onGlobalKeyDown);
    this.construction.dispose();
    this.input.dispose();
    this.world.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
    if (window.__TFA__?.game === this) {
      delete window.__TFA__;
    }
  }

  private readonly loop = (time: number): void => {
    this.rafId = requestAnimationFrame(this.loop);
    const dt = Math.min((time - this.lastTime) / 1000, 0.1); // clamp: no jumps after tab switches
    this.lastTime = time;

    const animating = this.cameraController.update(dt);
    if (animating || this.needsRender || this.forceContinuousRender) {
      this.renderer.render(this.scene, this.cameraController.camera);
      this.needsRender = false;
    }
  };

  private readonly onGlobalKeyDown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && this.construction.isBuildMode) this.onBuildCancel();
    if (event.key === 'Escape' && !this.editorPanel?.hasAttribute('hidden')) this.closeEditorPanel();
  };

  private readonly onBuildToggle = (): void => {
    const enabled = !this.construction.isBuildMode;
    this.construction.setBuildMode(enabled);
    this.input.setPointerInputEnabled(!enabled);
    if (this.buildToggle) {
      this.buildToggle.textContent = enabled ? 'Workshop placement active' : 'Build workshop';
      this.buildToggle.setAttribute('aria-pressed', String(enabled));
    }
    if (this.buildRotate) this.buildRotate.disabled = !enabled;
    if (this.buildCancel) this.buildCancel.hidden = !enabled;
    if (this.buildStatus) {
      this.buildStatus.textContent = enabled
        ? 'Move over the ground · tap/click to place · R or Rotate to turn · Esc to cancel'
        : 'Tap a placed workshop to select · Delete/Backspace to demolish';
    }
    this.invalidateRender();
  };

  private readonly onEditorToggle = (): void => {
    const open = this.editorPanel?.hasAttribute('hidden') ?? true;
    if (open) {
      this.editorPanel?.removeAttribute('hidden');this.terrainEditor.setEnabled(true);this.input.setPointerInputEnabled(false);this.construction.setInteractionEnabled(false);
      document.body.classList.add('editor-open');
      this.editorToggle?.setAttribute('aria-pressed', 'true');
      if (this.construction.isBuildMode) this.onBuildCancel();
      this.updateEditorViewButtons();
      if (this.editorStatus) this.editorStatus.textContent = 'Terrain sculpting active · drag on the map to edit.';this.updateTerrainHistoryButtons();
    } else {
      this.closeEditorPanel();
    }
  };

  private readonly onEditorViewIso = (): void => {
    this.cameraController.setViewMode('isometric');
    this.updateEditorViewButtons();
    this.invalidateRender();
  };

  private readonly onEditorViewTop = (): void => {
    this.cameraController.setViewMode('top');
    this.updateEditorViewButtons();
    this.invalidateRender();
  };

  private readonly onEditorExport = (): void => {
    try {
      const json = serializeWorldDocument(this.world.document);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'the-foundry-age-map.json';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      if (this.editorStatus) this.editorStatus.textContent = 'Map JSON exported.';
    } catch (error) {
      if (this.editorStatus) this.editorStatus.textContent = error instanceof Error ? error.message : 'Export failed.';
    }
  };

  private setTerrainTool(mode:'raise'|'lower'|'flatten'):void{this.terrainEditor.setMode(mode);for(const[b,v]of[[this.editorRaise,'raise'],[this.editorLower,'lower'],[this.editorFlatten,'flatten']]as const)b?.setAttribute('aria-pressed',String(v===mode));if(this.editorStatus)this.editorStatus.textContent=mode+' terrain · drag on the map.';}
  private updateTerrainHistoryButtons():void{if(this.editorUndo)this.editorUndo.disabled=!this.terrainEditor.canUndo;if(this.editorRedo)this.editorRedo.disabled=!this.terrainEditor.canRedo;}
  private readonly onTerrainUndo=():void=>{if(this.terrainEditor.undo()&&this.editorStatus)this.editorStatus.textContent='Last terrain stroke undone.';};private readonly onTerrainRedo=():void=>{if(this.terrainEditor.redo()&&this.editorStatus)this.editorStatus.textContent='Terrain stroke restored.';};
  private readonly onBrushRadiusChange=():void=>{const value=Number(this.editorRadius?.value??6);this.terrainEditor.setRadius(value);const output=document.getElementById('brush-radius-value');if(output)output.textContent=value+' m';};private readonly onBrushStrengthChange=():void=>{const value=Number(this.editorStrength?.value??.4);this.terrainEditor.setStrength(value);const output=document.getElementById('brush-strength-value');if(output)output.textContent=value.toFixed(1)+' m';};
  private readonly onEditorSave=():void=>{try{localStorage.setItem('tfa-map:'+this.world.document.mapId,serializeWorldDocument(this.world.document));if(this.editorStatus)this.editorStatus.textContent='Map saved in this browser.';}catch(e){if(this.editorStatus)this.editorStatus.textContent=e instanceof Error?e.message:'Save failed; browser storage may be full.';}};
  private readonly onEditorImport=async():Promise<void>=>{const file=this.editorImport?.files?.[0];if(!file)return;try{if(file.size>32*1024*1024)throw new Error('Map file exceeds 32 MB.');const doc=loadWorldDocument(await file.text());this.world.replaceDocument(doc);this.terrainEditor.clearHistory();if(this.editorStatus)this.editorStatus.textContent='Map imported. Save to keep it in this browser.';this.invalidateRender();}catch(e){if(this.editorStatus)this.editorStatus.textContent=e instanceof Error?e.message:'Map import failed.';}finally{if(this.editorImport)this.editorImport.value='';}};
  private updateEditorViewButtons(): void {
    const top = this.cameraController.currentViewMode === 'top';
    this.editorIso?.setAttribute('aria-pressed', String(!top));
    this.editorTop?.setAttribute('aria-pressed', String(top));
  }

  private readonly closeEditorPanel = (): void => {
    this.editorPanel?.setAttribute('hidden', '');this.terrainEditor.setEnabled(false);this.input.setPointerInputEnabled(true);this.construction.setInteractionEnabled(true);
    document.body.classList.remove('editor-open');
    this.editorToggle?.setAttribute('aria-pressed', 'false');
  };

  private readonly onBuildRotate = (): void => {
    this.construction.rotatePreview();
  };

  private readonly onBuildCancel = (): void => {
    if (!this.construction.isBuildMode) return;
    this.construction.setBuildMode(false);
    this.input.setPointerInputEnabled(true);
    if (this.buildToggle) {
      this.buildToggle.textContent = 'Build workshop';
      this.buildToggle.setAttribute('aria-pressed', 'false');
    }
    if (this.buildRotate) this.buildRotate.disabled = true;
    if (this.buildCancel) this.buildCancel.hidden = true;
    if (this.buildStatus) this.buildStatus.textContent = 'Tap a placed workshop to select · Delete/Backspace to demolish';
    this.invalidateRender();
  };

  private onResize(): void {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (width === 0 || height === 0) return;
    this.applyPixelRatio(); // catches device pixel ratio changes (monitor switch, zoom)
    this.renderer.setSize(width, height);
    this.cameraController.setViewport(width, height);
    this.needsRender = true;
  }

  private applyPixelRatio(): void {
    const devicePixelRatio = window.devicePixelRatio || 1;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.quality.maxPixelRatio));
  }

  private readonly onVisibilityChange = (): void => {
    if (document.hidden) {
      this.pause();
    } else {
      this.resume();
    }
  };

  private pause(): void {
    if (!this.running) return;
    this.running = false;
    cancelAnimationFrame(this.rafId);
  }

  private resume(): void {
    if (this.running || document.hidden) return;
    this.running = true;
    this.lastTime = performance.now();
    this.needsRender = true;
    this.rafId = requestAnimationFrame(this.loop);
  }

  private exposeDebugHook(): void {
    window.__TFA__ = {
      game: this,
      world: this.world,
      cameraController: this.cameraController,
      renderer: this.renderer,
      qualityLevel: this.qualityLevel,
      construction: this.construction,
    };
  }
}

function loadInitialWorldDocument(){const fallback=createFlatPlainWorldDocument();try{const saved=localStorage.getItem('tfa-map:'+fallback.mapId);return saved?loadWorldDocument(saved):fallback;}catch{return fallback;}}

function percentiles(stamps: number[], durationMs: number): FrameStats {
  const sorted = [...stamps].sort((a, b) => a - b);
  const valueAt = (fraction: number) =>
    sorted.length === 0 ? 0 : sorted[Math.min(sorted.length - 1, Math.floor(fraction * sorted.length))];
  const total = sorted.reduce((sum, ms) => sum + ms, 0);
  return {
    frames: sorted.length,
    durationMs: Math.round(durationMs),
    avgMs: sorted.length === 0 ? 0 : Math.round((total / sorted.length) * 1000) / 1000,
    p50: Math.round(valueAt(0.5) * 1000) / 1000,
    p95: Math.round(valueAt(0.95) * 1000) / 1000,
    p99: Math.round(valueAt(0.99) * 1000) / 1000,
  };
}
