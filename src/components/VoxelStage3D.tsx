import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  Eye,
  Layers,
  ListChecks,
  Maximize2,
  Minimize2,
  RotateCcw,
  X,
} from 'lucide-react';
import { VANILLA_BLOCKS, drawBlockCanvas, formatStacks, getBlockSwatchUrl } from '../data/blocks';
import type { Voxel } from '../data/cathedralVoxels';
import type { ManualStep } from '../data/manualSteps';
import type { BuildProject } from '../types/project';

export type VoxelViewMode = 'full' | 'focus-new' | 'step-only';

interface VoxelStage3DProps {
  project: BuildProject;
  voxels: Voxel[];
  currentStep: ManualStep;
  currentStepBlocks: { blockId: string; count: number }[];
  completedSteps: Set<number>;
  highlightedBlockId: string | null;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onToggleStepComplete: (stepId: number) => void;
  onToggleHighlightBlock: (blockId: string) => void;
  onClearHighlightedBlock: () => void;
  onSelectStep: (stepId: number) => void;
}

interface InspectedVoxel extends Voxel {
  blockName: string;
  mcId: string;
}

// Reusable math objects outside render loops (zero GC churn)
const _dummy = new THREE.Object3D();
const _raycaster = new THREE.Raycaster();
const _pointer = new THREE.Vector2();
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();
const _moveForward = new THREE.Vector3();
const _moveRight = new THREE.Vector3();
const _moveDelta = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const VoxelStage3D: React.FC<VoxelStage3DProps> = ({
  project,
  voxels,
  currentStep,
  currentStepBlocks,
  completedSteps,
  highlightedBlockId,
  isFullscreen,
  onToggleFullscreen,
  onToggleStepComplete,
  onToggleHighlightBlock,
  onClearHighlightedBlock,
  onSelectStep,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const steps = project.steps;

  const [viewMode, setViewMode] = useState<VoxelViewMode>('focus-new');
  const [maxLayerY, setMaxLayerY] = useState<number>(60);
  const [activePreset, setActivePreset] = useState<string>('step');
  const [dockOpen, setDockOpen] = useState<boolean>(true);
  const [phasesOverlayOpen, setPhasesOverlayOpen] = useState<boolean>(true);
  const [stepDetailsOpen, setStepDetailsOpen] = useState<boolean>(false);
  const [inspected, setInspected] = useState<InspectedVoxel | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  const phaseGroups = useMemo(
    () =>
      project.phases
        .map((phase) => ({
          phase,
          items: steps.filter((s) => s.phase === phase.id),
        }))
        .filter((g) => g.items.length > 0),
    [project.phases, steps]
  );

  const currentStepIndex = useMemo(
    () => steps.findIndex((s) => s.id === currentStep.id),
    [steps, currentStep.id]
  );

  // Ensure the Phases & Steps overlay opens when entering fullscreen
  useEffect(() => {
    if (isFullscreen) {
      setPhasesOverlayOpen(true);
    } else {
      setStepDetailsOpen(false);
    }
  }, [isFullscreen]);

  // Max Y present in the build up through the active step
  const stepMaxY = useMemo(() => {
    let m = 2;
    for (const v of voxels) {
      if (v.stepId <= currentStep.id && v.y > m) m = v.y;
    }
    return m;
  }, [voxels, currentStep.id]);

  // Reset layer slicer to show full height whenever the step or project changes
  useEffect(() => {
    setMaxLayerY(stepMaxY);
    setActivePreset('step');
    setInspected(null);
  }, [project.id, currentStep.id, stepMaxY]);

  // Store Three.js refs across renders without recreating the WebGL context
  const threeRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    voxelGroup: THREE.Group;
    selectionBox: THREE.LineSegments;
    meadow: THREE.Mesh;
    grid: THREE.GridHelper;
    shadowPlane: THREE.Mesh;
    keyLight: THREE.DirectionalLight;
    geometries: Record<string, THREE.BufferGeometry>;
    textures: Map<string, THREE.CanvasTexture>;
    materials: Map<string, THREE.MeshStandardMaterial>;
    meshLookup: Map<THREE.InstancedMesh, Voxel[]>;
    isSoftwareGl: boolean;
    requestRender: () => void;
    glideTo: (pos: [number, number, number], target: [number, number, number]) => void;
  } | null>(null);

  // Initialize Three.js WebGLRenderer, Scene, RoomEnvironment, Lighting, OrbitControls once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('WebGL is unavailable in this browser. Use the 2D Grid Blueprints tab to inspect every layer.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const initW = Math.max(container.clientWidth, 320);
    const initH = Math.max(container.clientHeight, 320);
    renderer.setSize(initW, initH);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const skyColor = new THREE.Color('#E8F1FA');
    scene.background = skyColor;
    scene.fog = new THREE.Fog('#E8F1FA', 95, 220);

    // Procedural Studio RoomEnvironment for crisp Gold / Gem / Copper reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, initW / initH, 0.5, 360);
    camera.position.set(...currentStep.cameraPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 2.0;
    controls.maxDistance = 125;
    controls.minPolarAngle = 0.04;
    controls.maxPolarAngle = Math.PI * 0.94; // Allow looking straight up inside nave & ceilings
    controls.screenSpacePanning = true;
    controls.target.set(...currentStep.cameraTarget);
    controls.update();

    // 3-Point Warm Sun / Cool Sky Studio Rig
    const hemiLight = new THREE.HemisphereLight('#F0F7FF', '#A7C49E', 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFF5E0', 1.65);
    keyLight.position.set(-42, 68, -36);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(2048, 2048);
      keyLight.shadow.camera.left = -45;
      keyLight.shadow.camera.right = 45;
      keyLight.shadow.camera.top = 55;
      keyLight.shadow.camera.bottom = -45;
      keyLight.shadow.camera.near = 10;
      keyLight.shadow.camera.far = 180;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.025;
    }
    scene.add(keyLight);
    scene.add(keyLight.target);

    const rimLight = new THREE.DirectionalLight('#CBE5FF', 0.55);
    rimLight.position.set(48, 38, 62);
    scene.add(rimLight);

    // Grounded outer meadow horizon disc + subtle blueprint grid underneath (Y = -0.55)
    const meadowGeo = new THREE.CircleGeometry(140, 48);
    meadowGeo.rotateX(-Math.PI / 2);
    const meadowMat = new THREE.MeshStandardMaterial({
      color: '#D7E6D5',
      roughness: 0.95,
      metalness: 0.0,
    });
    const meadow = new THREE.Mesh(meadowGeo, meadowMat);
    meadow.position.set(0, -0.56, 20);
    meadow.receiveShadow = true;
    scene.add(meadow);

    const grid = new THREE.GridHelper(76, 38, '#A9C0D6', '#CBD8E6');
    grid.position.set(0, -0.53, 20);
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.45;
    scene.add(grid);

    // Soft contact shadow grounding beneath the cathedral footprint
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sctx = shadowCanvas.getContext('2d')!;
    const grad = sctx.createRadialGradient(64, 64, 12, 64, 64, 62);
    grad.addColorStop(0, 'rgba(15, 23, 42, 0.28)');
    grad.addColorStop(0.65, 'rgba(15, 23, 42, 0.10)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 128, 128);
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const shadowGeo = new THREE.PlaneGeometry(52, 68);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowPlane = new THREE.Mesh(
      shadowGeo,
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
    );
    shadowPlane.position.set(0, -0.51, 20);
    scene.add(shadowPlane);

    // Shared voxel geometries by block shape
    const geometries: Record<string, THREE.BufferGeometry> = {
      cube: new THREE.BoxGeometry(0.996, 0.996, 0.996),
      pillar: new THREE.BoxGeometry(0.56, 0.996, 0.56),
      lantern: new THREE.BoxGeometry(0.46, 0.62, 0.46),
      rod: new THREE.BoxGeometry(0.22, 0.996, 0.22),
      flower: new THREE.BoxGeometry(0.84, 0.32, 0.84),
      fish: new THREE.BoxGeometry(0.74, 0.26, 0.32),
    };

    // Selection wireframe cube
    const selEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.06, 1.06, 1.06));
    const selectionBox = new THREE.LineSegments(
      selEdges,
      new THREE.LineBasicMaterial({ color: '#0F172A' })
    );
    selectionBox.visible = false;
    scene.add(selectionBox);

    const voxelGroup = new THREE.Group();
    scene.add(voxelGroup);

    // Build crisp 16x16 pixel-art procedural CanvasTextures for every Vanilla block
    const textures = new Map<string, THREE.CanvasTexture>();
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    for (const def of Object.values(VANILLA_BLOCKS)) {
      const c = drawBlockCanvas(def, 64);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.anisotropy = Math.min(4, maxAniso);
      textures.set(def.id, tex);
    }

    const materials = new Map<string, THREE.MeshStandardMaterial>();
    const meshLookup = new Map<THREE.InstancedMesh, Voxel[]>();

    // Coalesced on-demand renderer + smooth damped camera glide
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;
    let gliding = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 70);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const now = performance.now();
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;

        if (gliding) {
          const lambda = isSoftwareGl ? 14 : 7.5;
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetCamPos.x, lambda, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetCamPos.y, lambda, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetCamPos.z, lambda, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLookAt.x, lambda, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLookAt.y, lambda, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLookAt.z, lambda, dt);

          const posDist = camera.position.distanceTo(_targetCamPos);
          const tgtDist = controls.target.distanceTo(_targetLookAt);
          if (posDist < 0.08 && tgtDist < 0.08) {
            camera.position.copy(_targetCamPos);
            controls.target.copy(_targetLookAt);
            gliding = false;
          } else {
            renderDirty = true;
          }
        }

        const controlsMoved = controls.update();
        if (controlsMoved && !isSoftwareGl) {
          renderDirty = true;
        }

        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty && !disposed) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    function glideTo(pos: [number, number, number], target: [number, number, number]) {
      _targetCamPos.set(pos[0], pos[1], pos[2]);
      _targetLookAt.set(target[0], target[1], target[2]);
      if (isSoftwareGl) {
        camera.position.copy(_targetCamPos);
        controls.target.copy(_targetLookAt);
        gliding = false;
        controls.update();
        requestRender();
      } else {
        gliding = true;
        lastTime = performance.now();
        requestRender();
      }
    }

    // Stop camera glide if user grabs orbit controls
    const onControlStart = () => {
      gliding = false;
    };
    const onControlChange = () => {
      requestRender();
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', onControlChange);

    // Click-to-inspect raycasting (distinguish click vs drag)
    let downX = 0;
    let downY = 0;
    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_pointer, camera);

      const meshes = Array.from(meshLookup.keys());
      const hits = _raycaster.intersectObjects(meshes, false);
      if (hits.length > 0 && hits[0].instanceId !== undefined) {
        const hitMesh = hits[0].object as THREE.InstancedMesh;
        const list = meshLookup.get(hitMesh);
        const voxel = list?.[hits[0].instanceId];
        if (voxel) {
          const def = VANILLA_BLOCKS[voxel.blockId];
          selectionBox.position.set(voxel.x, voxel.y, voxel.z);
          selectionBox.visible = true;
          setInspected({
            ...voxel,
            blockName: def?.name ?? voxel.blockId,
            mcId: def?.mcId ?? `minecraft:${voxel.blockId}`,
          });
          requestRender();
          return;
        }
      }
      selectionBox.visible = false;
      setInspected(null);
      requestRender();
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Creative-mode style keyboard fly nudge (WASD horizontal + Q/E down/up)
    const onFlyKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const key = e.key.toLowerCase();
      if (!['w', 'a', 's', 'd', 'q', 'e'].includes(key)) return;

      const stepSize = e.shiftKey ? 3.5 : 1.5;
      _moveDelta.set(0, 0, 0);
      camera.getWorldDirection(_moveForward);
      _moveForward.y = 0;
      if (_moveForward.lengthSq() < 0.0001) _moveForward.set(0, 0, 1);
      _moveForward.normalize();
      _moveRight.crossVectors(_moveForward, camera.up).normalize();

      if (key === 'w') _moveDelta.addScaledVector(_moveForward, stepSize);
      if (key === 's') _moveDelta.addScaledVector(_moveForward, -stepSize);
      if (key === 'd') _moveDelta.addScaledVector(_moveRight, stepSize);
      if (key === 'a') _moveDelta.addScaledVector(_moveRight, -stepSize);
      if (key === 'e') _moveDelta.y += stepSize;
      if (key === 'q') _moveDelta.y -= stepSize;

      gliding = false;
      camera.position.add(_moveDelta);
      controls.target.add(_moveDelta);
      controls.update();
      requestRender();
    };
    window.addEventListener('keydown', onFlyKeyDown);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('3D viewport context paused. Click Reset View or refresh to resume.');
    };
    const onContextRestored = () => {
      setWebglError(null);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(1, Math.floor(entry.contentRect.width));
        const h = Math.max(1, Math.floor(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        requestRender();
      }
    });
    resizeObserver.observe(container);

    threeRef.current = {
      scene,
      camera,
      renderer,
      controls,
      voxelGroup,
      selectionBox,
      meadow,
      grid,
      shadowPlane,
      keyLight,
      geometries,
      textures,
      materials,
      meshLookup,
      isSoftwareGl,
      requestRender,
      glideTo,
    };

    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('keydown', onFlyKeyDown);
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      Object.values(geometries).forEach((g) => g.dispose());
      meadowGeo.dispose();
      meadowMat.dispose();
      shadowGeo.dispose();
      shadowTex.dispose();
      selEdges.dispose();
      envTexture.dispose();
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
      threeRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-center ground, contact shadow, and shadow camera when switching projects
  useEffect(() => {
    const ctx = threeRef.current;
    if (!ctx) return;
    const [cx, cz] = project.footprintCenter;
    const rad = Math.max(12, project.footprintRadius);

    ctx.meadow.position.set(cx, -0.56, cz);
    ctx.grid.position.set(cx, -0.53, cz);
    ctx.shadowPlane.position.set(cx, -0.51, cz);
    const scaleFactor = Math.max(0.45, Math.min(1.4, rad / 28));
    ctx.shadowPlane.scale.set(scaleFactor, 1, scaleFactor);

    ctx.keyLight.position.set(cx - rad * 1.4, Math.max(38, rad * 2.1), cz - rad * 1.2);
    ctx.keyLight.target.position.set(cx, 6, cz);
    ctx.keyLight.target.updateMatrixWorld();
    if (ctx.keyLight.castShadow) {
      const box = Math.max(24, rad * 1.65);
      ctx.keyLight.shadow.camera.left = -box;
      ctx.keyLight.shadow.camera.right = box;
      ctx.keyLight.shadow.camera.top = box;
      ctx.keyLight.shadow.camera.bottom = -box;
      ctx.keyLight.shadow.camera.updateProjectionMatrix();
    }

    ctx.controls.maxDistance = Math.max(70, rad * 3.8);
    ctx.requestRender();
  }, [project.id, project.footprintCenter, project.footprintRadius]);

  // Glide camera when step or project changes
  useEffect(() => {
    const ctx = threeRef.current;
    if (!ctx) return;
    ctx.glideTo(currentStep.cameraPos, currentStep.cameraTarget);
  }, [project.id, currentStep]);

  // Rebuild InstancedMeshes whenever step, viewMode, maxLayerY, highlightedBlockId, or voxels change
  useEffect(() => {
    const ctx = threeRef.current;
    if (!ctx) return;

    const { voxelGroup, geometries, textures, materials, meshLookup, isSoftwareGl, requestRender } = ctx;

    // Clear previous meshes cleanly
    while (voxelGroup.children.length > 0) {
      const child = voxelGroup.children[0];
      voxelGroup.remove(child);
    }
    meshLookup.clear();

    // Filter visible voxels based on active step, view mode, and Y layer slicer
    const buckets = new Map<string, { blockId: string; mode: 'normal' | 'ghost' | 'highlight'; list: Voxel[] }>();

    for (const v of voxels) {
      if (v.stepId > currentStep.id) continue;
      if (v.y > maxLayerY) continue;
      if (viewMode === 'step-only' && v.stepId !== currentStep.id) continue;

      let bucketMode: 'normal' | 'ghost' | 'highlight' = 'normal';

      if (highlightedBlockId) {
        bucketMode = v.blockId === highlightedBlockId ? 'highlight' : 'ghost';
      } else if (viewMode === 'focus-new') {
        if (v.stepId < currentStep.id) {
          bucketMode = 'ghost';
        } else {
          bucketMode = 'normal';
        }
      }

      const key = `${v.blockId}__${bucketMode}`;
      let entry = buckets.get(key);
      if (!entry) {
        entry = { blockId: v.blockId, mode: bucketMode, list: [] };
        buckets.set(key, entry);
      }
      entry.list.push(v);
    }

    const getMaterial = (blockId: string, mode: 'normal' | 'ghost' | 'highlight') => {
      const matKey = `${blockId}__${mode}`;
      const existing = materials.get(matKey);
      if (existing) return existing;

      const def = VANILLA_BLOCKS[blockId];
      const tex = textures.get(blockId) ?? null;

      let mat: THREE.MeshStandardMaterial;
      if (mode === 'ghost') {
        mat = new THREE.MeshStandardMaterial({
          map: tex,
          color: new THREE.Color('#D5DFEC'),
          roughness: 0.85,
          metalness: 0.0,
          transparent: true,
          opacity: def?.transparent ? 0.2 : 0.36,
          depthWrite: !def?.transparent,
        });
      } else if (mode === 'highlight') {
        mat = new THREE.MeshStandardMaterial({
          map: tex,
          roughness: def?.roughness ?? 0.5,
          metalness: def?.metalness ?? 0.1,
          emissive: new THREE.Color('#0D9488'),
          emissiveIntensity: 0.42,
          transparent: Boolean(def?.transparent),
          opacity: def?.opacity ?? 1,
        });
      } else {
        mat = new THREE.MeshStandardMaterial({
          map: tex,
          roughness: def?.roughness ?? 0.65,
          metalness: def?.metalness ?? 0.0,
          transparent: Boolean(def?.transparent),
          opacity: def?.opacity ?? 1,
          depthWrite: !def?.transparent,
          emissive: def?.emissive ? new THREE.Color(def.emissive) : new THREE.Color('#000000'),
          emissiveIntensity: def?.emissiveIntensity ?? 0,
        });
      }

      materials.set(matKey, mat);
      return mat;
    };

    for (const { blockId, mode, list } of buckets.values()) {
      const def = VANILLA_BLOCKS[blockId];
      const shape = def?.shape ?? 'cube';
      const geo = geometries[shape] ?? geometries.cube;
      const mat = getMaterial(blockId, mode);

      const inst = new THREE.InstancedMesh(geo, mat, list.length);
      inst.castShadow = !isSoftwareGl && mode !== 'ghost' && !def?.transparent;
      inst.receiveShadow = !isSoftwareGl && mode !== 'ghost';
      if (def?.transparent || mode === 'ghost') {
        inst.renderOrder = mode === 'ghost' ? 1 : 2;
      }

      for (let i = 0; i < list.length; i++) {
        const v = list[i];
        const yOffset = shape === 'flower' ? -0.34 : shape === 'fish' ? -0.26 : 0;
        _dummy.position.set(v.x, v.y + yOffset, v.z);
        if (shape === 'fish') {
          const yaw = (((v.x * 37 + v.z * 17) % 12) + 12) % 12 * (Math.PI / 6);
          _dummy.rotation.set(0, yaw, 0);
        } else {
          _dummy.rotation.set(0, 0, 0);
        }
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        inst.setMatrixAt(i, _dummy.matrix);
      }

      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      voxelGroup.add(inst);
      meshLookup.set(inst, list);
    }

    ctx.selectionBox.visible = false;
    requestRender();
  }, [voxels, currentStep.id, viewMode, maxLayerY, highlightedBlockId]);

  const handlePreset = (key: string) => {
    setActivePreset(key);
    const ctx = threeRef.current;
    if (!ctx) return;
    if (key === 'step') {
      ctx.glideTo(currentStep.cameraPos, currentStep.cameraTarget);
    } else {
      const p = project.cameraPresets.find((preset) => preset.key === key);
      if (p) ctx.glideTo(p.pos, p.target);
    }
  };

  const isCurrentDone = completedSteps.has(currentStep.id);

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 w-screen h-screen bg-[#E8F1FA] overflow-hidden'
          : 'relative w-full h-full min-h-[480px] rounded-xl overflow-hidden border border-[#DCE4EE] bg-[#E8F1FA]'
      }
    >
      {/* Dedicated isolated WebGL canvas container */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* WebGL fallback notice if unavailable */}
      {webglError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center bg-[#EFF4F9]">
          <p className="font-display text-lg font-semibold text-[#0F172A] mb-2">3D Preview Unavailable</p>
          <p className="text-sm text-[#475569] max-w-md">{webglError}</p>
        </div>
      )}

      {/* NORMAL MODE: Minimal Top-Left Spec Header & Top-Right Fullscreen Button */}
      {!isFullscreen && (
        <>
          <div className="absolute top-3.5 left-3.5 z-10 pointer-events-none flex flex-wrap items-center gap-2.5 pr-32">
            <div className="pointer-events-auto bg-white/95 border border-[#DCE4EE] rounded-lg px-3 py-1.5 shadow-xs flex items-center gap-2.5 text-xs text-[#334155]">
              <span className="font-display font-semibold text-[#0F172A]">
                Stage {currentStep.stageNumber} · Step {currentStep.id}
              </span>
              <span aria-hidden="true" className="text-[#94A3B8]">/</span>
              <span className="font-mono tabular-nums text-[#475569]">Y 0–{maxLayerY}</span>
              <span aria-hidden="true" className="text-[#94A3B8]">·</span>
              <span className="text-[#64748B] hidden sm:inline">Drag to orbit/look up · Right-drag pan · WASD/QE</span>
            </div>

            {highlightedBlockId && VANILLA_BLOCKS[highlightedBlockId] && (
              <button
                type="button"
                onClick={onClearHighlightedBlock}
                className="pointer-events-auto bg-[#0F172A] text-white rounded-lg px-3 py-1.5 text-xs font-medium flex items-center gap-2 hover:bg-[#1E293B] transition-colors whitespace-nowrap"
              >
                <img
                  src={getBlockSwatchUrl(highlightedBlockId)}
                  alt=""
                  className="w-4 h-4 rounded-xs"
                />
                <span>Highlighting: {VANILLA_BLOCKS[highlightedBlockId].name}</span>
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleFullscreen}
            title="Full screen 3D view with Phases & Steps overlay (F)"
            className="absolute top-3.5 right-3.5 z-10 bg-white/95 border border-[#DCE4EE] rounded-lg px-3 py-1.5 shadow-xs text-xs font-semibold text-[#0F172A] hover:border-[#0D9488] hover:text-[#0D9488] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>Full Screen</span>
          </button>
        </>
      )}

      {/* FULLSCREEN MODE: Top Phases & Steps Overlay */}
      {isFullscreen && (
        <div className="absolute top-3 left-3 right-3 z-20 flex flex-col items-center pointer-events-none">
          <div className="pointer-events-auto w-full max-w-[1380px] bg-white/95 border border-[#DCE4EE] rounded-xl shadow-md overflow-hidden">
            {/* Compact Always-Visible Top Strip */}
            <div className="px-3.5 py-2 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="font-display text-base font-bold text-[#0D9488] tabular-nums shrink-0">
                  Step {String(currentStep.id).padStart(2, '0')} / {steps.length}
                </span>
                <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                <span className="font-display text-sm font-semibold text-[#0F172A] truncate">
                  {currentStep.title}
                </span>
                <span aria-hidden="true" className="text-[#CBD5E1] hidden md:inline">·</span>
                <span className="font-mono text-xs text-[#64748B] tabular-nums hidden md:inline shrink-0">
                  Phase {currentStep.phase} · Stage {currentStep.stageNumber} · Y 0–{maxLayerY}
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {highlightedBlockId && VANILLA_BLOCKS[highlightedBlockId] && (
                  <button
                    type="button"
                    onClick={onClearHighlightedBlock}
                    className="bg-[#0F172A] text-white rounded-lg px-2.5 py-1 text-xs font-medium flex items-center gap-1.5 hover:bg-[#1E293B] transition-colors whitespace-nowrap"
                  >
                    <img
                      src={getBlockSwatchUrl(highlightedBlockId)}
                      alt=""
                      className="w-3.5 h-3.5 rounded-xs"
                    />
                    <span className="hidden sm:inline">{VANILLA_BLOCKS[highlightedBlockId].name}</span>
                    <X className="w-3 h-3" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => currentStepIndex > 0 && onSelectStep(steps[currentStepIndex - 1].id)}
                  disabled={currentStepIndex <= 0}
                  aria-label="Previous step"
                  className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md border border-[#DCE4EE] text-[#334155] hover:bg-[#F6F8FB] disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Prev</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    currentStepIndex < steps.length - 1 && onSelectStep(steps[currentStepIndex + 1].id)
                  }
                  disabled={currentStepIndex >= steps.length - 1}
                  aria-label="Next step"
                  className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md border border-[#DCE4EE] text-[#334155] hover:bg-[#F6F8FB] disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap"
                >
                  <span className="hidden sm:inline">Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => onToggleStepComplete(currentStep.id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors whitespace-nowrap ${
                    isCurrentDone
                      ? 'bg-[#059669] border-[#059669] text-white hover:bg-[#047857]'
                      : 'bg-white border-[#CBD5E1] text-[#0F172A] hover:border-[#0D9488] hover:text-[#0D9488]'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{isCurrentDone ? 'Built' : 'Mark Built'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPhasesOverlayOpen((prev) => !prev)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#DCE4EE] bg-[#F8FAFC] text-xs font-medium text-[#334155] hover:text-[#0F172A] transition-colors whitespace-nowrap"
                >
                  {phasesOverlayOpen ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                  <span>{phasesOverlayOpen ? 'Hide Phases' : 'Phases & Steps'}</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleFullscreen}
                  title="Exit full screen (Esc)"
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B] transition-colors whitespace-nowrap"
                >
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span>Exit Full Screen</span>
                </button>
              </div>
            </div>

            {/* Expandable Dynamic Phase & Step Matrix */}
            {phasesOverlayOpen && (
              <div
                className={`px-3.5 pb-3 pt-2 border-t border-[#E2E8F0] grid grid-cols-1 gap-3 ${
                  phaseGroups.length > 1 ? 'lg:grid-cols-2' : ''
                }`}
              >
                {phaseGroups.map(({ phase, items }) => (
                  <div key={phase.id}>
                    <div className="flex items-center justify-between text-[11px] text-[#475569] mb-1.5">
                      <span className="font-semibold text-[#0F172A]">{phase.title}</span>
                      <span className="font-mono tabular-nums text-[#64748B]">{phase.stageRange}</span>
                    </div>
                    <div
                      className="grid gap-1.5"
                      style={{
                        gridTemplateColumns: `repeat(${Math.min(items.length, 4)}, minmax(0, 1fr))`,
                      }}
                    >
                      {items.map((step) => {
                        const isActive = step.id === currentStep.id;
                        const isDone = completedSteps.has(step.id);
                        const isBuilt = step.id <= currentStep.id;
                        return (
                          <button
                            key={step.id}
                            type="button"
                            onClick={() => onSelectStep(step.id)}
                            aria-current={isActive ? 'step' : undefined}
                            className={`flex flex-col items-start px-2.5 py-1.5 rounded-lg border text-left transition-colors ${
                              isActive
                                ? 'bg-[#0D9488] border-[#0D9488] text-white shadow-xs'
                                : isDone
                                ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46] hover:border-[#0D9488]'
                                : isBuilt
                                ? 'bg-[#F1F5FA] border-[#CBD5E1] text-[#0F172A] hover:border-[#0D9488]'
                                : 'bg-white border-[#E2E8F0] text-[#475569] hover:border-[#94A3B8] hover:text-[#0F172A]'
                            }`}
                          >
                            <div className="w-full flex items-center justify-between gap-1">
                              <span
                                className={`font-mono text-[11px] font-semibold tabular-nums ${
                                  isActive ? 'text-white' : isDone ? 'text-[#059669]' : 'text-[#64748B]'
                                }`}
                              >
                                {String(step.id).padStart(2, '0')}
                              </span>
                              {isDone && (
                                <Check
                                  className={`w-3 h-3 shrink-0 ${isActive ? 'text-white' : 'text-[#059669]'}`}
                                />
                              )}
                            </div>
                            <span className="text-[11px] font-medium truncate w-full mt-0.5">
                              {step.shortLabel}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Inspected Voxel Popover (appears only when user clicks a specific block) */}
      {inspected && (
        <div
          className={`absolute left-3.5 z-20 bg-white/95 border border-[#DCE4EE] rounded-lg p-3 shadow-md max-w-[270px] ${
            isFullscreen ? (phasesOverlayOpen ? 'top-36' : 'top-16') : 'top-14'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={getBlockSwatchUrl(inspected.blockId)}
                alt={inspected.blockName}
                className="w-8 h-8 rounded-sm border border-[#DCE4EE] shrink-0"
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#0F172A] truncate">{inspected.blockName}</p>
                <p className="font-mono text-[11px] text-[#64748B] truncate">{inspected.mcId}</p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Close block inspector"
              onClick={() => {
                setInspected(null);
                if (threeRef.current) {
                  threeRef.current.selectionBox.visible = false;
                  threeRef.current.requestRender();
                }
              }}
              className="text-[#64748B] hover:text-[#0F172A] p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="mt-2.5 pt-2 border-t border-[#E2E8F0] grid grid-cols-3 gap-1.5 text-center font-mono text-[11px] tabular-nums">
            <div className="bg-[#F6F8FB] rounded px-1.5 py-1">
              <span className="text-[#64748B]">X </span>
              <span className="font-semibold text-[#0F172A]">{inspected.x}</span>
            </div>
            <div className="bg-[#F6F8FB] rounded px-1.5 py-1">
              <span className="text-[#64748B]">Y </span>
              <span className="font-semibold text-[#0F172A]">{inspected.y}</span>
            </div>
            <div className="bg-[#F6F8FB] rounded px-1.5 py-1">
              <span className="text-[#64748B]">Z </span>
              <span className="font-semibold text-[#0F172A]">{inspected.z}</span>
            </div>
          </div>

          <div className="mt-2 flex items-center justify-between text-[11px] text-[#475569]">
            <span className="truncate">{inspected.label ?? 'Vanilla Block'}</span>
            {inspected.stepId !== currentStep.id ? (
              <button
                type="button"
                onClick={() => onSelectStep(inspected.stepId)}
                className="text-[#0D9488] font-medium hover:underline whitespace-nowrap ml-2"
              >
                Go to Step {inspected.stepId}
              </button>
            ) : (
              <span className="font-mono text-[#64748B] ml-2 whitespace-nowrap">Step {inspected.stepId}</span>
            )}
          </div>
        </div>
      )}

      {/* Unified Collapsible Bottom Dock (zero viewport occlusion in center) */}
      <div
        className={`absolute bottom-3.5 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center ${
          isFullscreen ? 'w-[min(95%,920px)]' : 'w-[min(94%,740px)]'
        }`}
      >
        {/* Optional Fullscreen Quick Step Parts & Instructions Drawer (above bottom dock) */}
        {isFullscreen && stepDetailsOpen && (
          <div className="w-full mb-2 bg-white/95 border border-[#DCE4EE] rounded-xl p-3.5 shadow-md max-h-[34vh] overflow-y-auto grid grid-cols-1 md:grid-cols-[1fr_1.15fr] gap-4">
            {/* Parts in Step */}
            <div>
              <p className="text-xs font-semibold text-[#0F172A] mb-2">
                Parts for Step {currentStep.id} (click to highlight)
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {currentStepBlocks.map(({ blockId, count }) => {
                  const def = VANILLA_BLOCKS[blockId];
                  if (!def) return null;
                  const selected = highlightedBlockId === blockId;
                  return (
                    <button
                      key={blockId}
                      type="button"
                      onClick={() => onToggleHighlightBlock(blockId)}
                      className={`flex items-center gap-2 p-1.5 rounded-md border text-left transition-colors ${
                        selected
                          ? 'bg-[#0F172A] border-[#0F172A] text-white'
                          : 'bg-[#F8FAFC] border-[#DCE4EE] text-[#0F172A] hover:border-[#0D9488]'
                      }`}
                    >
                      <img
                        src={getBlockSwatchUrl(blockId)}
                        alt={def.name}
                        className="w-6 h-6 rounded-xs border border-black/10 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-medium truncate">{def.name}</p>
                        <p
                          className={`font-mono text-[10px] tabular-nums ${
                            selected ? 'text-[#94A3B8]' : 'text-[#64748B]'
                          }`}
                        >
                          ×{count} ({formatStacks(count)})
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Concise Instructions + Kid Co-op Job */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#0F172A]">Build Notes & Coordinates</p>
              <ol className="space-y-1.5 text-xs text-[#334155]">
                {currentStep.instructions.map((ins, i) => (
                  <li key={i} className="leading-snug">
                    <span className="font-semibold text-[#0F172A]">{i + 1}. {ins.title}</span>{' '}
                    <span className="font-mono text-[11px] text-[#0D9488] tabular-nums">({ins.coords})</span>
                    <span className="text-[#475569]"> — {ins.detail}</span>
                  </li>
                ))}
              </ol>
              <p className="text-[11px] text-[#0F766E] pt-1 border-t border-[#E2E8F0]">
                <strong className="font-semibold">Kid Job:</strong> {currentStep.kidJob}
              </p>
            </div>
          </div>
        )}

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setDockOpen((prev) => !prev)}
            className="bg-white/95 border border-b-0 border-[#DCE4EE] rounded-t-lg px-3 py-1 text-[11px] font-medium text-[#475569] hover:text-[#0F172A] flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            <span>{dockOpen ? 'Hide 3D Controls' : 'Show 3D Controls'}</span>
          </button>

          {isFullscreen && (
            <button
              type="button"
              onClick={() => setStepDetailsOpen((prev) => !prev)}
              className={`border border-b-0 rounded-t-lg px-3 py-1 text-[11px] font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                stepDetailsOpen
                  ? 'bg-[#0D9488] border-[#0D9488] text-white'
                  : 'bg-white/95 border-[#DCE4EE] text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              <ListChecks className="w-3.5 h-3.5" />
              <span>{stepDetailsOpen ? 'Hide Parts & Notes' : 'Step Parts & Notes'}</span>
            </button>
          )}
        </div>

        {dockOpen && (
          <div className="w-full bg-white/95 border border-[#DCE4EE] rounded-xl px-4 py-2.5 shadow-sm flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
            {/* Layer Y Slicer */}
            <div className="flex items-center gap-2.5 min-w-[175px] flex-1">
              <Layers className="w-4 h-4 text-[#0D9488] shrink-0" />
              <label htmlFor="layer-slicer" className="text-xs font-medium text-[#334155] whitespace-nowrap">
                Layer Y: <span className="font-mono tabular-nums text-[#0F172A] font-semibold">{maxLayerY}</span>
              </label>
              <input
                id="layer-slicer"
                type="range"
                min={0}
                max={stepMaxY}
                value={Math.min(maxLayerY, stepMaxY)}
                onChange={(e) => setMaxLayerY(Number(e.target.value))}
                className="manual-slider flex-1 min-w-[70px]"
              />
              {maxLayerY < stepMaxY && (
                <button
                  type="button"
                  onClick={() => setMaxLayerY(stepMaxY)}
                  title="Show full height"
                  className="text-[#475569] hover:text-[#0F172A] p-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Highlight Mode Segmented Control */}
            <div className="flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-[#64748B] shrink-0 hidden sm:block" />
              <div className="flex items-center bg-[#EFF4F9] p-0.5 rounded-lg border border-[#DCE4EE]">
                {(
                  [
                    { id: 'focus-new', label: 'Focus New' },
                    { id: 'full', label: 'Full Color' },
                    { id: 'step-only', label: 'Step Only' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setViewMode(item.id)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                      viewMode === item.id
                        ? 'bg-white text-[#0F172A] shadow-xs'
                        : 'text-[#475569] hover:text-[#0F172A]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Camera View Presets */}
            <div className="flex items-center gap-1">
              <Compass className="w-3.5 h-3.5 text-[#64748B] shrink-0 hidden sm:block mr-0.5" />
              <button
                type="button"
                onClick={() => handlePreset('step')}
                className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                  activePreset === 'step'
                    ? 'bg-[#0D9488] text-white'
                    : 'text-[#475569] hover:bg-[#EFF4F9] hover:text-[#0F172A]'
                }`}
              >
                Step Focus
              </button>
              {project.cameraPresets.map((preset) => (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => handlePreset(preset.key)}
                  className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                    activePreset === preset.key
                      ? 'bg-[#0D9488] text-white'
                      : 'text-[#475569] hover:bg-[#EFF4F9] hover:text-[#0F172A]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
