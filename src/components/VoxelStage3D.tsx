import React, { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Crosshair, Eye, LocateFixed, Maximize2, X } from 'lucide-react';
import { VANILLA_BLOCKS, drawBlockCanvas, getBlockSwatchUrl } from '../data/blocks';
import type { Voxel } from '../data/cathedralVoxels';
import type { ManualStep } from '../data/manualSteps';
import type { BuildProject } from '../types/project';
import { FocusHud } from './FocusHud';
import { CameraBar, type CameraView } from './CameraBar';

const FOCUS_IDLE_MS = 4000;

/** 'spotlight': every step shown, the current one lit and the rest muted (a pack's Megabuild). */
export type ViewportViewMode = 'current-step' | 'ghost' | 'layer' | 'isolate' | 'completed' | 'spotlight';
export type ViewportTool = 'orbit' | 'pan';

export interface ViewportCameraHandle {
  snapView: (view: 'front' | 'side' | 'top' | 'inside' | 'reset') => void;
  zoomBy: (factor: number) => void;
}

interface VoxelStage3DProps {
  project: BuildProject;
  voxels: Voxel[];
  currentStep: ManualStep;
  currentStepBlocks: { blockId: string; count: number }[];
  completedSteps: Set<number>;
  checkedSubSteps: Set<string>;
  highlightedBlockId: string | null;
  theme: 'dark' | 'light';
  viewMode: ViewportViewMode;
  onChangeViewMode: (mode: ViewportViewMode) => void;
  showPreviousSteps: boolean;
  onToggleShowPrevious: () => void;
  isFocusMode: boolean;
  onToggleFocusMode: () => void;
  uiHidden: boolean;
  onToggleUiHidden: () => void;
  onToggleStepComplete: (stepId: number) => void;
  onToggleSubStep: (key: string) => void;
  onToggleHighlightBlock: (blockId: string) => void;
  onClearHighlightedBlock: () => void;
  onSelectStep: (stepId: number) => void;
  /** Mark this step done and go to the next (Focus mode's main button). */
  onDoneNext?: () => void;
  /** Focus mode's step card folded down to the progress bar. */
  focusFolded?: boolean;
  onToggleFocusFolded?: () => void;
  onOpenMobileDrawer?: (side: 'left' | 'right') => void;
  cameraHandleRef?: React.RefObject<ViewportCameraHandle | null>;
  /** Phone layout: compact view switch and a full-screen button instead of camera presets. */
  compact?: boolean;
  /** Just the 3D view, no overlays (Import and AI previews). */
  bare?: boolean;
  /** A click on a block picks its step instead of opening the block inspector (a pack's builds). */
  onPickStep?: (stepId: number) => void;
  /** Keep the camera where the visitor put it when the step changes (a pack's Megabuild). */
  holdCamera?: boolean;
}

interface InspectedVoxel extends Voxel {
  blockName: string;
  mcId: string;
}

interface AxisScreenVec {
  x: number;
  y: number;
  z: number;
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
const _invQuat = new THREE.Quaternion();
const _axX = new THREE.Vector3();
const _axY = new THREE.Vector3();
const _axZ = new THREE.Vector3();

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

/**
 * Builds a single merged LineSegments geometry for golden-amber edge outlines
 * around every active-step or active-layer voxel (matches the Build board).
 */
function buildAmberEdgesGeometry(activeVoxels: Voxel[]): THREE.BufferGeometry {
  const count = activeVoxels.length;
  // 12 edges per cube * 2 vertices per edge * 3 floats = 72 floats per voxel
  const positions = new Float32Array(count * 72);
  let ptr = 0;

  // Slightly oversized (+0.008) so wireframe edges sit cleanly on cube surfaces with zero z-fighting
  const h = 0.506;
  const edgePairs: [number, number, number, number, number, number][] = [
    // Bottom face
    [-h, -h, -h, h, -h, -h],
    [h, -h, -h, h, -h, h],
    [h, -h, h, -h, -h, h],
    [-h, -h, h, -h, -h, -h],
    // Top face
    [-h, h, -h, h, h, -h],
    [h, h, -h, h, h, h],
    [h, h, h, -h, h, h],
    [-h, h, h, -h, h, -h],
    // Vertical edges
    [-h, -h, -h, -h, h, -h],
    [h, -h, -h, h, h, -h],
    [h, -h, h, h, h, h],
    [-h, -h, h, -h, h, h],
  ];

  for (let i = 0; i < count; i++) {
    const v = activeVoxels[i];
    const def = VANILLA_BLOCKS[v.blockId];
    const shape = def?.shape ?? 'cube';
    const yOff = shape === 'flower' ? -0.34 : shape === 'fish' ? -0.26 : 0;
    const sx = shape === 'pillar' ? 0.58 : shape === 'lantern' ? 0.48 : shape === 'rod' ? 0.25 : 1;
    const sy = shape === 'flower' ? 0.34 : shape === 'fish' ? 0.28 : shape === 'lantern' ? 0.64 : 1;
    const sz =
      shape === 'door'
        ? v.facing === 'x'
          ? 0.98
          : 0.26
        : shape === 'pillar'
        ? 0.58
        : shape === 'lantern'
        ? 0.48
        : shape === 'rod'
        ? 0.25
        : 1;
    const rx = shape === 'door' && v.facing === 'x' ? 0.26 : sx;

    for (let e = 0; e < 12; e++) {
      const [x1, y1, z1, x2, y2, z2] = edgePairs[e];
      positions[ptr++] = v.x + x1 * rx;
      positions[ptr++] = v.y + yOff + y1 * sy;
      positions[ptr++] = v.z + z1 * sz;
      positions[ptr++] = v.x + x2 * rx;
      positions[ptr++] = v.y + yOff + y2 * sy;
      positions[ptr++] = v.z + z2 * sz;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  return geo;
}

export const VoxelStage3D: React.FC<VoxelStage3DProps> = ({
  project,
  voxels,
  currentStep,
  currentStepBlocks,
  completedSteps,
  checkedSubSteps,
  highlightedBlockId,
  theme,
  viewMode,
  onChangeViewMode,
  showPreviousSteps,
  onToggleShowPrevious,
  isFocusMode,
  onToggleFocusMode,
  uiHidden,
  onToggleUiHidden,
  onToggleStepComplete,
  onToggleSubStep,
  onToggleHighlightBlock,
  onClearHighlightedBlock,
  onSelectStep,
  onDoneNext,
  focusFolded = false,
  onToggleFocusFolded,
  onOpenMobileDrawer,
  cameraHandleRef,
  compact = false,
  bare = false,
  onPickStep,
  holdCamera = false,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [tool, setTool] = useState<ViewportTool>('orbit');
  const [activeLayerY, setActiveLayerY] = useState<number>(1);
  const [inspected, setInspected] = useState<InspectedVoxel | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [axesState, setAxesState] = useState<{
    x: AxisScreenVec;
    y: AxisScreenVec;
    z: AxisScreenVec;
  }>({
    x: { x: 0.82, y: -0.32, z: 0.45 },
    y: { x: 0, y: 0.94, z: 0.25 },
    z: { x: -0.78, y: -0.35, z: 0.48 },
  });

  // Focus mode: panels fade after a few idle seconds (desktop), unless the pointer is on one
  const [focusInactiveHidden, setFocusInactiveHidden] = useState<boolean>(false);
  const focusHoveringHudRef = useRef<boolean>(false);

  // Compute Y bounds for the build up through currentStep (or full build)
  const { minBuildY, stepMaxY, fullMaxY } = useMemo(() => {
    let minY = 999;
    let sMax = 1;
    let fMax = 1;
    for (const v of voxels) {
      if (v.y < minY) minY = v.y;
      if (v.y > fMax) fMax = v.y;
      if (v.stepId <= currentStep.id && v.y > sMax) sMax = v.y;
    }
    return {
      minBuildY: minY === 999 ? 0 : minY,
      stepMaxY: Math.max(1, sMax),
      fullMaxY: Math.max(1, fMax),
    };
  }, [voxels, currentStep.id]);

  // Reset layer Y & inspected block when step or project changes
  useEffect(() => {
    setActiveLayerY(currentStep.yRange ? currentStep.yRange[1] : stepMaxY);
    setInspected(null);
  }, [project.id, currentStep.id, currentStep.yRange, stepMaxY]);

  useEffect(() => {
    if (!isFocusMode) setFocusInactiveHidden(false);
  }, [isFocusMode]);

  // Fade the Focus mode panels after 4 s without the mouse moving (not on a phone, not while hovered)
  useEffect(() => {
    if (!isFocusMode || compact) {
      setFocusInactiveHidden(false);
      return;
    }
    let timer = window.setTimeout(() => {
      if (!focusHoveringHudRef.current) setFocusInactiveHidden(true);
    }, FOCUS_IDLE_MS);

    const wake = () => {
      setFocusInactiveHidden(false);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (!focusHoveringHudRef.current) setFocusInactiveHidden(true);
      }, FOCUS_IDLE_MS);
    };

    window.addEventListener('pointermove', wake, { passive: true });
    window.addEventListener('pointerdown', wake, { passive: true });
    window.addEventListener('wheel', wake, { passive: true });
    window.addEventListener('keydown', wake);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pointermove', wake);
      window.removeEventListener('pointerdown', wake);
      window.removeEventListener('wheel', wake);
      window.removeEventListener('keydown', wake);
    };
  }, [isFocusMode, compact]);

  // Three.js persistent refs
  const pickStepRef = useRef(onPickStep);
  pickStepRef.current = onPickStep;
  const threeRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    voxelGroup: THREE.Group;
    amberEdges: THREE.LineSegments | null;
    selectionBox: THREE.LineSegments;
    groundPlane: THREE.Mesh;
    grid: THREE.GridHelper;
    shadowPlane: THREE.Mesh;
    hemiLight: THREE.HemisphereLight;
    keyLight: THREE.DirectionalLight;
    geometries: Record<string, THREE.BufferGeometry>;
    textures: Map<string, THREE.CanvasTexture>;
    materials: Map<string, THREE.MeshStandardMaterial>;
    meshLookup: Map<THREE.InstancedMesh, Voxel[]>;
    isSoftwareGl: boolean;
    requestRender: () => void;
    glideTo: (pos: [number, number, number], target: [number, number, number]) => void;
    focusOnPoint: (x: number, y: number, z: number, distance?: number) => void;
    zoomBy: (factor: number) => void;
    /** Keep the build in the open space between panels at the top and bottom (px). */
    setFrameInsets: (top: number, bottom: number) => void;
  } | null>(null);

  // Initialize Three.js WebGL context once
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
      setWebglError('WebGL is unavailable in this browser. Use the 2D Blueprints screen to inspect layers.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const initW = Math.max(container.clientWidth, 320);
    const initH = Math.max(container.clientHeight, 320);
    renderer.setSize(initW, initH, false);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initBg = theme === 'dark' ? '#0F0F11' : '#EBEBED';
    scene.background = new THREE.Color(initBg);
    scene.fog = new THREE.Fog(initBg, 190, 480);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, initW / initH, 0.08, 680);
    camera.position.set(...currentStep.cameraPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 0.15;
    controls.maxDistance = 210;
    controls.zoomSpeed = 1.4;
    controls.zoomToCursor = true;
    controls.minPolarAngle = 0.04;
    controls.maxPolarAngle = Math.PI * 0.94;
    controls.screenSpacePanning = true;
    controls.target.set(...currentStep.cameraTarget);
    controls.update();

    const hemiLight = new THREE.HemisphereLight('#FAFAFA', theme === 'dark' ? '#2E2E32' : '#71717A', 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFF7EB', 1.6);
    keyLight.position.set(-42, 68, -36);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(2048, 2048);
      keyLight.shadow.camera.left = -45;
      keyLight.shadow.camera.right = 45;
      keyLight.shadow.camera.top = 55;
      keyLight.shadow.camera.bottom = -45;
      keyLight.shadow.camera.near = 10;
      keyLight.shadow.camera.far = 310;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.025;
    }
    scene.add(keyLight);
    scene.add(keyLight.target);

    const rimLight = new THREE.DirectionalLight('#E4E4E7', 0.45);
    rimLight.position.set(48, 38, 62);
    scene.add(rimLight);

    // Subtle CAD floor disc + isometric architectural grid
    const groundGeo = new THREE.CircleGeometry(220, 48);
    groundGeo.rotateX(-Math.PI / 2);
    const groundMat = new THREE.MeshStandardMaterial({
      color: theme === 'dark' ? '#111113' : '#E4E4E7',
      roughness: 0.96,
      metalness: 0.0,
    });
    const groundPlane = new THREE.Mesh(groundGeo, groundMat);
    groundPlane.position.set(0, -0.56, 20);
    groundPlane.receiveShadow = true;
    scene.add(groundPlane);

    const grid = new THREE.GridHelper(
      140,
      70,
      theme === 'dark' ? '#36363B' : '#A1A1AA',
      theme === 'dark' ? '#232327' : '#D4D4D8'
    );
    grid.position.set(0, -0.53, 20);
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = theme === 'dark' ? 0.72 : 0.7;
    scene.add(grid);

    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sctx = shadowCanvas.getContext('2d')!;
    const grad = sctx.createRadialGradient(64, 64, 12, 64, 64, 62);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.30)');
    grad.addColorStop(0.65, 'rgba(0, 0, 0, 0.11)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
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

    const geometries: Record<string, THREE.BufferGeometry> = {
      cube: new THREE.BoxGeometry(0.996, 0.996, 0.996),
      pillar: new THREE.BoxGeometry(0.56, 0.996, 0.56),
      lantern: new THREE.BoxGeometry(0.46, 0.62, 0.46),
      rod: new THREE.BoxGeometry(0.22, 0.996, 0.22),
      flower: new THREE.BoxGeometry(0.84, 0.32, 0.84),
      fish: new THREE.BoxGeometry(0.74, 0.26, 0.32),
      door: new THREE.BoxGeometry(0.96, 0.996, 0.24),
    };

    const selEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.08, 1.08, 1.08));
    const selectionBox = new THREE.LineSegments(
      selEdges,
      new THREE.LineBasicMaterial({ color: '#F59E0B' })
    );
    selectionBox.visible = false;
    scene.add(selectionBox);

    const voxelGroup = new THREE.Group();
    scene.add(voxelGroup);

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

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;
    let gliding = false;
    let lastTime = performance.now();
    let lastAxesEmit = 0;

    function syncAxesIndicator() {
      const now = performance.now();
      if (now - lastAxesEmit < 45) return;
      lastAxesEmit = now;
      _invQuat.copy(camera.quaternion).invert();
      _axX.set(1, 0, 0).applyQuaternion(_invQuat);
      _axY.set(0, 1, 0).applyQuaternion(_invQuat);
      _axZ.set(0, 0, 1).applyQuaternion(_invQuat);
      setAxesState({
        x: { x: _axX.x, y: _axX.y, z: _axX.z },
        y: { x: _axY.x, y: _axY.y, z: _axY.z },
        z: { x: _axZ.x, y: _axZ.y, z: _axZ.z },
      });
    }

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
        syncAxesIndicator();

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

    function focusOnPoint(x: number, y: number, z: number, distance = 5.5) {
      const dir = new THREE.Vector3().subVectors(camera.position, controls.target);
      if (dir.lengthSq() < 0.001) dir.set(-1, 0.5, -1);
      dir.normalize();
      glideTo(
        [x + dir.x * distance, Math.max(1.2, y + dir.y * distance), z + dir.z * distance],
        [x, y, z]
      );
    }

    function zoomBy(factor: number) {
      gliding = false;
      const offset = new THREE.Vector3().subVectors(camera.position, controls.target);
      const nextLen = THREE.MathUtils.clamp(
        offset.length() * factor,
        controls.minDistance + 0.1,
        controls.maxDistance
      );
      offset.setLength(nextLen);
      camera.position.copy(controls.target).add(offset);
      controls.update();
      requestRender();
    }

    const onControlStart = () => {
      gliding = false;
    };
    const onControlChange = () => {
      requestRender();
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', onControlChange);

    // Seamless scroll-through dolly so users can inspect interiors without zoom lock
    const onWheelPush = (e: WheelEvent) => {
      if (e.deltaY >= 0) return;
      const dist = camera.position.distanceTo(controls.target);
      if (dist < 2.6) {
        camera.getWorldDirection(_moveForward);
        const push = Math.max(0.8, 2.2 - dist * 0.6);
        controls.target.addScaledVector(_moveForward, push);
        controls.update();
        requestRender();
      }
    };
    renderer.domElement.addEventListener('wheel', onWheelPush, { passive: true });

    const raycastVoxelAt = (clientX: number, clientY: number): Voxel | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_pointer, camera);

      const meshes = Array.from(meshLookup.keys());
      const hits = _raycaster.intersectObjects(meshes, false);
      if (hits.length > 0 && hits[0].instanceId !== undefined) {
        const hitMesh = hits[0].object as THREE.InstancedMesh;
        const list = meshLookup.get(hitMesh);
        return list?.[hits[0].instanceId] ?? null;
      }
      return null;
    };

    let downX = 0;
    let downY = 0;
    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const voxel = raycastVoxelAt(e.clientX, e.clientY);
      if (voxel && pickStepRef.current) {
        pickStepRef.current(voxel.stepId);
        return;
      }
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
      selectionBox.visible = false;
      setInspected(null);
      requestRender();
    };
    const onDoubleClick = (e: MouseEvent) => {
      const voxel = raycastVoxelAt(e.clientX, e.clientY);
      if (voxel) focusOnPoint(voxel.x, voxel.y, voxel.z, 5.2);
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('dblclick', onDoubleClick);

    // WASD / QE fly navigation preserved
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
      setWebglError('3D viewport paused. Click Reset View or refresh to resume.');
    };
    const onContextRestored = () => {
      setWebglError(null);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // Focus mode's panels cover the top and bottom of the view: shift the picture up
    // into the open space between them and widen it a little so the build still fits.
    let viewW = Math.max(1, container.clientWidth);
    let viewH = Math.max(1, container.clientHeight);
    const insets = { top: 0, bottom: 0 };
    function applyFrame() {
      const open = viewH - insets.top - insets.bottom;
      if ((insets.top || insets.bottom) && open > 160) {
        camera.setViewOffset(viewW, viewH, 0, (insets.bottom - insets.top) / 2, viewW, viewH);
        camera.zoom = THREE.MathUtils.clamp(open / viewH, 0.55, 1);
      } else {
        camera.clearViewOffset();
        camera.zoom = 1;
      }
      camera.updateProjectionMatrix();
    }
    function setFrameInsets(top: number, bottom: number) {
      if (insets.top === top && insets.bottom === bottom) return;
      insets.top = top;
      insets.bottom = bottom;
      applyFrame();
      requestRender();
    }

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(1, Math.floor(entry.contentRect.width));
        const h = Math.max(1, Math.floor(entry.contentRect.height));
        viewW = w;
        viewH = h;
        camera.aspect = w / h;
        applyFrame();
        renderer.setSize(w, h, false);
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
      amberEdges: null,
      selectionBox,
      groundPlane,
      grid,
      shadowPlane,
      hemiLight,
      keyLight,
      geometries,
      textures,
      materials,
      meshLookup,
      isSoftwareGl,
      requestRender,
      glideTo,
      focusOnPoint,
      zoomBy,
      setFrameInsets,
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
      renderer.domElement.removeEventListener('wheel', onWheelPush);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('dblclick', onDoubleClick);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      Object.values(geometries).forEach((g) => g.dispose());
      groundGeo.dispose();
      groundMat.dispose();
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

  // Live theme sync (Neutral Gray/Black Dark vs Neutral Grey Light CAD viewport)
  useEffect(() => {
    const ctx = threeRef.current;
    if (!ctx) return;

    const bgHex = theme === 'dark' ? '#0F0F11' : '#EBEBED';
    const groundHex = theme === 'dark' ? '#111113' : '#E4E4E7';
    const majorHex = theme === 'dark' ? '#36363B' : '#B6BECA';
    const minorHex = theme === 'dark' ? '#232327' : '#D2D7E0';

    ctx.scene.background = new THREE.Color(bgHex);
    ctx.scene.fog = new THREE.Fog(bgHex, 190, 480);
    (ctx.groundPlane.material as THREE.MeshStandardMaterial).color.set(groundHex);
    ctx.hemiLight.groundColor.set(theme === 'dark' ? '#2E2E32' : '#71717A');
    ctx.hemiLight.intensity = theme === 'dark' ? 0.88 : 1.0;

    // Recreate GridHelper with matched CAD line colors
    const prevPos = ctx.grid.position.clone();
    ctx.scene.remove(ctx.grid);
    ctx.grid.geometry.dispose();
    if (Array.isArray(ctx.grid.material)) ctx.grid.material.forEach((m) => m.dispose());
    else ctx.grid.material.dispose();

    const nextGrid = new THREE.GridHelper(140, 70, majorHex, minorHex);
    nextGrid.position.copy(prevPos);
    (nextGrid.material as THREE.Material).transparent = true;
    (nextGrid.material as THREE.Material).opacity = theme === 'dark' ? 0.72 : 0.72;
    ctx.scene.add(nextGrid);
    ctx.grid = nextGrid;
    ctx.requestRender();
  }, [theme]);

  // Switch Orbit / Pan mouse mapping live
  useEffect(() => {
    const ctx = threeRef.current;
    if (!ctx) return;
    ctx.controls.mouseButtons.LEFT = tool === 'pan' ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE;
    ctx.controls.mouseButtons.RIGHT = tool === 'pan' ? THREE.MOUSE.ROTATE : THREE.MOUSE.PAN;
  }, [tool]);

  // Re-center ground & shadow bounds when switching projects
  useEffect(() => {
    const ctx = threeRef.current;
    if (!ctx) return;
    const [cx, cz] = project.footprintCenter;
    const rad = Math.max(12, project.footprintRadius);

    ctx.groundPlane.position.set(cx, -0.56, cz);
    ctx.grid.position.set(cx, -0.53, cz);
    ctx.shadowPlane.position.set(cx, -0.51, cz);
    const scaleFactor = Math.max(0.45, Math.min(2.2, rad / 28));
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
  const glidedFor = useRef<string | null>(null);
  useEffect(() => {
    const ctx = threeRef.current;
    if (!ctx) return;
    if (holdCamera && glidedFor.current === project.id) return;
    glidedFor.current = project.id;
    ctx.glideTo(currentStep.cameraPos, currentStep.cameraTarget);
  }, [project.id, currentStep, holdCamera]);

  // Camera snap views (`1` Front, `2` Side, `3` Top, `reset`)
  const snapView = useCallback(
    (view: 'front' | 'side' | 'top' | 'inside' | 'reset') => {
      const ctx = threeRef.current;
      if (!ctx) return;
      const [cx, cz] = project.footprintCenter;
      const rad = Math.max(14, project.footprintRadius);
      const midY = Math.max(4, Math.round(fullMaxY * 0.45));

      const inside = project.cameraPresets.find((p) => p.key === 'inside');
      if (view === 'reset') {
        ctx.glideTo(currentStep.cameraPos, currentStep.cameraTarget);
      } else if (view === 'inside' && inside) {
        ctx.glideTo(inside.pos, inside.target);
      } else if (view === 'front') {
        ctx.glideTo([cx, Math.max(8, midY + 4), cz - rad * 1.55], [cx, midY, cz]);
      } else if (view === 'side') {
        ctx.glideTo([cx + rad * 1.55, Math.max(8, midY + 4), cz], [cx, midY, cz]);
      } else if (view === 'top') {
        ctx.glideTo([cx, Math.max(26, fullMaxY + rad * 1.75), cz + 0.01], [cx, 2, cz]);
      }
    },
    [project.footprintCenter, project.footprintRadius, project.cameraPresets, fullMaxY, currentStep]
  );

  const zoomBy = useCallback((factor: number) => {
    threeRef.current?.zoomBy(factor);
  }, []);

  // Expose camera actions to App keyboard shortcuts (`1`, `2`, `3`)
  useImperativeHandle(
    cameraHandleRef,
    () => ({
      snapView,
      zoomBy,
    }),
    [snapView, zoomBy]
  );

  // Rebuild InstancedMeshes + Amber Active Wireframe whenever step, viewMode, layerY, showPrevious, or highlight changes
  useEffect(() => {
    const ctx = threeRef.current;
    if (!ctx) return;

    const { voxelGroup, geometries, textures, materials, meshLookup, isSoftwareGl, requestRender } = ctx;

    while (voxelGroup.children.length > 0) {
      voxelGroup.remove(voxelGroup.children[0]);
    }
    if (ctx.amberEdges) {
      ctx.scene.remove(ctx.amberEdges);
      ctx.amberEdges.geometry.dispose();
      (ctx.amberEdges.material as THREE.Material).dispose();
      ctx.amberEdges = null;
    }
    meshLookup.clear();

    type BucketMode = 'normal' | 'muted' | 'dim' | 'ghost' | 'amber-highlight';
    const buckets = new Map<string, { blockId: string; mode: BucketMode; list: Voxel[] }>();
    const amberOutlineVoxels: Voxel[] = [];

    for (const v of voxels) {
      let bucketMode: BucketMode = 'normal';
      let include = false;
      let outlineAmber = false;

      if (viewMode === 'completed') {
        include = true;
        bucketMode = 'normal';
      } else if (viewMode === 'spotlight') {
        include = true;
        if (v.stepId === currentStep.id) {
          bucketMode = 'normal';
          outlineAmber = true;
        } else bucketMode = 'dim';
      } else if (viewMode === 'isolate') {
        if (v.stepId === currentStep.id) {
          include = true;
          bucketMode = 'normal';
          outlineAmber = true;
        }
      } else if (viewMode === 'layer') {
        if (v.stepId <= currentStep.id && v.y <= activeLayerY) {
          if (v.y === activeLayerY) {
            include = true;
            bucketMode = 'normal';
            outlineAmber = true;
          } else if (showPreviousSteps) {
            include = true;
            bucketMode = 'muted';
          }
        }
      } else if (viewMode === 'ghost') {
        include = true;
        if (v.stepId > currentStep.id) {
          bucketMode = 'ghost';
        } else if (v.stepId === currentStep.id) {
          bucketMode = 'normal';
          outlineAmber = true;
        } else {
          bucketMode = showPreviousSteps ? 'normal' : 'ghost';
        }
      } else {
        // 'current-step' (primary mode)
        if (v.stepId === currentStep.id) {
          include = true;
          bucketMode = 'normal';
          outlineAmber = true;
        } else if (v.stepId < currentStep.id && showPreviousSteps) {
          include = true;
          bucketMode = 'normal';
        }
      }

      if (!include) continue;

      // Block-type highlight override (when user clicks a block in Required Blocks)
      if (highlightedBlockId) {
        if (v.blockId === highlightedBlockId) {
          bucketMode = 'amber-highlight';
          outlineAmber = true;
        } else {
          bucketMode = 'ghost';
          outlineAmber = false;
        }
      }

      if (outlineAmber) {
        amberOutlineVoxels.push(v);
      }

      const key = `${v.blockId}__${bucketMode}`;
      let entry = buckets.get(key);
      if (!entry) {
        entry = { blockId: v.blockId, mode: bucketMode, list: [] };
        buckets.set(key, entry);
      }
      entry.list.push(v);
    }

    const getMaterial = (blockId: string, mode: BucketMode) => {
      const matKey = `${blockId}__${mode}`;
      const existing = materials.get(matKey);
      if (existing) return existing;

      const def = VANILLA_BLOCKS[blockId];
      let tex = textures.get(blockId) ?? null;
      if (!tex && def) {
        // A block registered after the view started (from a file).
        tex = new THREE.CanvasTexture(drawBlockCanvas(def, 64));
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        textures.set(blockId, tex);
      }

      let mat: THREE.MeshStandardMaterial;
      if (mode === 'ghost') {
        mat = new THREE.MeshStandardMaterial({
          map: tex,
          color: new THREE.Color('#B8C4D8'),
          roughness: 0.85,
          metalness: 0.0,
          transparent: true,
          opacity: def?.transparent ? 0.14 : 0.22,
          depthWrite: false,
        });
      } else if (mode === 'dim') {
        // The other builds of a pack: there, but stepped back.
        mat = new THREE.MeshStandardMaterial({
          map: tex,
          color: new THREE.Color('#6F7581'),
          roughness: 0.9,
          metalness: 0.0,
          transparent: Boolean(def?.transparent),
          opacity: def?.transparent ? 0.35 : 1,
          depthWrite: !def?.transparent,
        });
      } else if (mode === 'muted') {
        mat = new THREE.MeshStandardMaterial({
          map: tex,
          color: new THREE.Color('#C8CED8'),
          roughness: 0.82,
          metalness: 0.0,
          transparent: Boolean(def?.transparent),
          opacity: def?.transparent ? 0.45 : 0.92,
          depthWrite: !def?.transparent,
        });
      } else if (mode === 'amber-highlight') {
        mat = new THREE.MeshStandardMaterial({
          map: tex,
          roughness: def?.roughness ?? 0.5,
          metalness: def?.metalness ?? 0.05,
          emissive: new THREE.Color('#D97706'),
          emissiveIntensity: 0.48,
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
        } else if (shape === 'door') {
          _dummy.rotation.set(0, v.facing === 'x' ? Math.PI / 2 : 0, 0);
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

    // Build signature golden-amber edge outlines around active step blocks (cap at 5000 voxels for instant perf)
    if (amberOutlineVoxels.length > 0 && amberOutlineVoxels.length <= 5000) {
      const edgeGeo = buildAmberEdgesGeometry(amberOutlineVoxels);
      const edgeMat = new THREE.LineBasicMaterial({
        color: '#F59E0B',
        transparent: true,
        opacity: 0.92,
      });
      const lines = new THREE.LineSegments(edgeGeo, edgeMat);
      lines.renderOrder = 3;
      ctx.scene.add(lines);
      ctx.amberEdges = lines;
    }

    ctx.selectionBox.visible = false;
    requestRender();
  }, [voxels, currentStep.id, viewMode, activeLayerY, showPreviousSteps, highlightedBlockId]);

  const cameraViews: CameraView[] = [
    'front',
    'side',
    'top',
    ...(project.cameraPresets.some((p) => p.key === 'inside') ? (['inside'] as const) : []),
  ];

  return (
    <div
      className={
        isFocusMode
          ? 'fixed inset-0 z-50 w-screen h-dvh bg-bedrock overflow-hidden flex flex-col'
          : 'relative flex-1 w-full h-full flex flex-col bg-bedrock overflow-hidden min-h-0'
      }
    >
      {/* Full-bleed 3D WebGL Canvas behind frosted glass toolbars & HUDs */}
      <div
        ref={mountRef}
        className={`absolute inset-0 z-0 ${tool === 'pan' ? 'cursor-move' : 'cursor-grab active:cursor-grabbing'}`}
      />

      {/* Interactive HUD Layer — pointer-events-none lets 3D canvas drag freely underneath */}
      <div className="relative z-10 flex-1 min-h-0 overflow-hidden pointer-events-none">
        {webglError && (
          <div className="pointer-events-auto absolute inset-0 flex flex-col items-center justify-center p-8 text-center bg-[#EBEBED] dark:bg-[#141416]">
            <p className="font-display text-lg font-semibold text-[#18181B] dark:text-[#F4F4F5] mb-2">
              3D Viewport Unavailable
            </p>
            <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF] max-w-md">{webglError}</p>
          </div>
        )}

        {/* Panels hidden (H): one quiet way back */}
        {uiHidden && (
          <button
            type="button"
            onClick={onToggleUiHidden}
            className="pointer-events-auto absolute top-3 z-30 inline-flex h-10 items-center gap-2 rounded-[10px] border border-line bg-panel/95 px-3 text-[13px] font-medium text-ink backdrop-blur-sm"
            style={{ right: 'calc(var(--cl-tb-right) + 16px)', top: isFocusMode && compact ? 'max(12px, env(safe-area-inset-top))' : undefined }}
          >
            <Eye className="h-4 w-4 text-now-light" />
            Show panels {!compact && <kbd className="font-mono text-[11px] text-faint">H</kbd>}
          </button>
        )}

        {/* Build board overlays: view switch (top centre), camera presets (bottom left), layer slider (right) */}
        {!isFocusMode && !uiHidden && !bare && (
          <>
            <div
              role="group"
              aria-label="What the stage shows"
              className={`pointer-events-auto absolute z-10 flex items-center gap-0.5 rounded-[10px] border border-line bg-panel/90 p-1 ${
                compact ? 'left-3 bottom-3' : 'top-3.5 left-1/2 -translate-x-1/2'
              }`}
            >
              {(compact
                ? ([
                    ['current-step', 'This step'],
                    ['ghost', 'Ghost'],
                    ['layer', 'Layer'],
                  ] as const)
                : ([
                    ['current-step', 'This step'],
                    ['ghost', 'Ghost the rest'],
                    ['layer', 'One layer'],
                    ['completed', 'Finished build'],
                  ] as const)
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={viewMode === mode}
                  {...(mode === 'ghost' ? { 'data-key': 'G', 'aria-keyshortcuts': 'G' } : mode === 'layer' ? { 'data-key': 'L', 'aria-keyshortcuts': 'L' } : {})}
                  onClick={() => onChangeViewMode(mode)}
                  className={`rounded-[7px] px-3 py-1.5 text-[13px] font-medium transition-colors ${
                    viewMode === mode ? 'bg-raised text-ink' : 'text-muted hover:text-ink'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {compact ? (
              <>
              <button
                type="button"
                onClick={() => snapView('reset')}
                aria-label="Recenter the view"
                className="pointer-events-auto absolute right-[60px] bottom-3 z-10 grid h-10 w-10 place-items-center rounded-[10px] border border-line bg-panel/90 text-ink"
              >
                <LocateFixed className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onToggleFocusMode}
                aria-label="Full screen"
                className="pointer-events-auto absolute right-3 bottom-3 z-10 grid h-10 w-10 place-items-center rounded-[10px] border border-line bg-panel/90 text-ink"
              >
                <Maximize2 className="h-4 w-4" />
              </button>
              </>
            ) : (
              <CameraBar
                views={cameraViews}
                onSnap={snapView}
                onRecenter={() => snapView('reset')}
                className="pointer-events-auto absolute bottom-3.5 left-4 z-10"
              />
            )}

            {viewMode === 'layer' && (
              <div
                className={`pointer-events-auto absolute z-10 flex flex-col items-center gap-2 rounded-[10px] border border-line bg-panel/90 px-1.5 py-2.5 ${
                  compact ? 'right-3 top-3 bottom-16' : 'right-4 top-[88px] bottom-[64px]'
                }`}
              >
                <span className="font-mono text-[11px] text-faint">Y</span>
                <input
                  type="range"
                  min={minBuildY}
                  max={stepMaxY}
                  value={activeLayerY}
                  onChange={(e) => setActiveLayerY(Number(e.target.value))}
                  aria-label="Layer height"
                  className="cl-vslider flex-1"
                />
                <span className="font-mono text-[12px] text-now-light tabular-nums">{activeLayerY}</span>
              </div>
            )}

            {highlightedBlockId && VANILLA_BLOCKS[highlightedBlockId] && (
              <button
                type="button"
                onClick={onClearHighlightedBlock}
                className={`pointer-events-auto absolute z-10 inline-flex items-center gap-1.5 rounded-[8px] border border-now/50 bg-now/15 px-2.5 py-1.5 text-[12px] font-medium text-now-light ${
                  compact ? 'top-3 left-3' : 'top-[64px] left-1/2 -translate-x-1/2'
                }`}
              >
                <img src={getBlockSwatchUrl(highlightedBlockId)} alt="" className="h-3.5 w-3.5 rounded-[2px]" />
                <span className="max-w-[160px] truncate">Lit: {VANILLA_BLOCKS[highlightedBlockId].name}</span>
                <X className="h-3 w-3" />
              </button>
            )}
          </>
        )}

        {/* Inspected Voxel Popover (Click any block in 3D) */}
        {inspected && !uiHidden && (
          <div
            className={`frosted-glass pointer-events-auto absolute bg-white/78 dark:bg-[#18181B]/75 border border-black/12 dark:border-white/12 rounded-xl p-3 w-[260px] ${
              isFocusMode ? 'top-[112px] left-4 z-30' : 'top-3 left-3 z-20'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={getBlockSwatchUrl(inspected.blockId)}
                  alt={inspected.blockName}
                  className="w-8 h-8 rounded border border-black/15 shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5] truncate">
                    {inspected.blockName}
                  </p>
                  <p className="font-mono text-[10px] text-[#6B7280] dark:text-[#A1A1AA] truncate">
                    {inspected.mcId}
                  </p>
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
                className="text-[#6B7280] hover:text-[#18181B] dark:hover:text-[#F4F4F5] p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="mt-2.5 pt-2 border-t border-[#E5E7EB] dark:border-[#303035] grid grid-cols-3 gap-1.5 text-center font-mono text-[11px] tabular-nums">
              <div className="bg-[#F4F4F5] dark:bg-[#222226] rounded px-1.5 py-1">
                <span className="text-[#6B7280] dark:text-[#A1A1AA]">X </span>
                <span className="font-semibold text-[#18181B] dark:text-[#F4F4F5]">{inspected.x}</span>
              </div>
              <div className="bg-[#F4F4F5] dark:bg-[#222226] rounded px-1.5 py-1">
                <span className="text-[#6B7280] dark:text-[#A1A1AA]">Y </span>
                <span className="font-semibold text-[#18181B] dark:text-[#F4F4F5]">{inspected.y}</span>
              </div>
              <div className="bg-[#F4F4F5] dark:bg-[#222226] rounded px-1.5 py-1">
                <span className="text-[#6B7280] dark:text-[#A1A1AA]">Z </span>
                <span className="font-semibold text-[#18181B] dark:text-[#F4F4F5]">{inspected.z}</span>
              </div>
            </div>

            <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-[#4B5563] dark:text-[#9CA3AF]">
              <span className="truncate">{inspected.label ?? 'Vanilla Block'}</span>
              {inspected.stepId !== currentStep.id ? (
                <button
                  type="button"
                  onClick={() => onSelectStep(inspected.stepId)}
                  className="text-amber-600 dark:text-amber-400 font-semibold hover:underline whitespace-nowrap"
                >
                  Step {inspected.stepId}
                </button>
              ) : (
                <span className="font-mono whitespace-nowrap">Step {inspected.stepId}</span>
              )}
            </div>

            <button
              type="button"
              onClick={() => threeRef.current?.focusOnPoint(inspected.x, inspected.y, inspected.z, 4.8)}
              className="mt-2.5 w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-semibold transition-colors"
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span>Zoom Close to Block</span>
            </button>
          </div>
        )}

        {isFocusMode && !uiHidden && !bare && (
          <FocusHud
            compact={compact}
            faded={!compact && focusInactiveHidden}
            project={project}
            currentStep={currentStep}
            currentStepBlocks={currentStepBlocks}
            completedSteps={completedSteps}
            checkedSubSteps={checkedSubSteps}
            highlightedBlockId={highlightedBlockId}
            viewMode={viewMode}
            onChangeViewMode={onChangeViewMode}
            onToggleHighlightBlock={onToggleHighlightBlock}
            onToggleSubStep={onToggleSubStep}
            onSelectStep={onSelectStep}
            onDoneNext={onDoneNext ?? (() => onToggleStepComplete(currentStep.id))}
            onExit={onToggleFocusMode}
            onHide={onToggleUiHidden}
            folded={focusFolded}
            onToggleFold={onToggleFocusFolded ?? (() => undefined)}
            cameraViews={cameraViews}
            onSnap={snapView}
            onRecenter={() => snapView('reset')}
            onFrame={(top, bottom) => threeRef.current?.setFrameInsets(top, bottom)}
            layer={
              viewMode === 'layer'
                ? { min: minBuildY, max: stepMaxY, value: activeLayerY, onChange: setActiveLayerY }
                : null
            }
            onHudHover={(h) => {
              focusHoveringHudRef.current = h;
            }}
          />
        )}
      </div>

    </div>
  );
};
