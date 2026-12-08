import React, { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Box,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Crosshair,
  Eye,
  EyeOff,
  GripHorizontal,
  Hand,
  Layers,
  Minimize2,
  Minus,
  Orbit,
  PanelLeftOpen,
  PanelRightOpen,
  Pin,
  PinOff,
  Plus,
  X,
} from 'lucide-react';
import { VANILLA_BLOCKS, drawBlockCanvas, formatStacks, getBlockSwatchUrl } from '../data/blocks';
import type { Voxel } from '../data/cathedralVoxels';
import type { ManualStep } from '../data/manualSteps';
import type { BuildProject } from '../types/project';
import { StepTimelineBar } from './StepTimelineBar';

export type ViewportViewMode = 'current-step' | 'ghost' | 'layer' | 'isolate' | 'completed';
export type ViewportTool = 'orbit' | 'pan';

export interface ViewportCameraHandle {
  snapView: (view: 'front' | 'side' | 'top' | 'reset') => void;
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
  onOpenMobileDrawer?: (side: 'left' | 'right') => void;
  cameraHandleRef?: React.RefObject<ViewportCameraHandle | null>;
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
 * around every active-step or active-layer voxel (matches Blockplan mockup signature).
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

/**
 * Lightweight hook for draggable (repositionable) floating panels in Focus Mode.
 */
function usePanelDrag() {
  const [offsets, setOffsets] = useState<Record<string, { x: number; y: number }>>({});
  const dragState = useRef<{
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const startDrag = useCallback(
    (id: string) => (e: React.PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const cur = offsets[id] ?? { x: 0, y: 0 };
      dragState.current = {
        id,
        startX: e.clientX,
        startY: e.clientY,
        origX: cur.x,
        origY: cur.y,
      };
      const onMove = (ev: PointerEvent) => {
        if (!dragState.current) return;
        const dx = ev.clientX - dragState.current.startX;
        const dy = ev.clientY - dragState.current.startY;
        const panelId = dragState.current.id;
        setOffsets((prev) => ({
          ...prev,
          [panelId]: { x: dragState.current!.origX + dx, y: dragState.current!.origY + dy },
        }));
      };
      const onUp = () => {
        dragState.current = null;
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    },
    [offsets]
  );

  const resetOffsets = useCallback(() => setOffsets({}), []);

  return { offsets, startDrag, resetOffsets };
}

/**
 * Interactive 3D XYZ Orientation Axes SVG synced with camera quaternion.
 */
const OrientationAxesSvg: React.FC<{
  axes: { x: AxisScreenVec; y: AxisScreenVec; z: AxisScreenVec };
  size?: number;
}> = ({ axes, size = 56 }) => {
  const cx = size / 2;
  const cy = size / 2;
  const len = size * 0.34;
  const items = [
    { key: 'X', vec: axes.x, color: '#EF4444' },
    { key: 'Y', vec: axes.y, color: '#22C55E' },
    { key: 'Z', vec: axes.z, color: '#3B82F6' },
  ].sort((a, b) => a.vec.z - b.vec.z);

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="select-none overflow-visible">
      <circle cx={cx} cy={cy} r={2.2} className="fill-[#9CA3AF] dark:fill-[#787880]" />
      {items.map(({ key, vec, color }) => {
        const ex = cx + vec.x * len;
        const ey = cy - vec.y * len;
        const lx = cx + vec.x * (len + 9);
        const ly = cy - vec.y * (len + 9);
        return (
          <g key={key}>
            <line x1={cx} y1={cy} x2={ex} y2={ey} stroke={color} strokeWidth={2} strokeLinecap="round" />
            <circle cx={ex} cy={ey} r={2.2} fill={color} />
            <text
              x={lx}
              y={ly}
              textAnchor="middle"
              dominantBaseline="central"
              fill={color}
              fontSize="10"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
            >
              {key}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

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
  onOpenMobileDrawer,
  cameraHandleRef,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const steps = project.steps;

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

  // Focus Mode HUD state: collapsible instructions, auto-hide inactivity, draggable panels
  const [focusInstructionsOpen, setFocusInstructionsOpen] = useState<boolean>(true);
  const [focusPinned, setFocusPinned] = useState<boolean>(false);
  const [focusInactiveHidden, setFocusInactiveHidden] = useState<boolean>(false);
  const focusHoveringHudRef = useRef<boolean>(false);
  const { offsets, startDrag, resetOffsets } = usePanelDrag();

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

  // Reset floating panel positions when exiting Focus Mode
  useEffect(() => {
    if (!isFocusMode) {
      resetOffsets();
      setFocusInactiveHidden(false);
    }
  }, [isFocusMode, resetOffsets]);

  // Auto-hide Focus Mode floating panels after 6.5s of inactivity (unless pinned or hovered)
  useEffect(() => {
    if (!isFocusMode || focusPinned) {
      setFocusInactiveHidden(false);
      return;
    }
    let timer = window.setTimeout(() => {
      if (!focusHoveringHudRef.current) setFocusInactiveHidden(true);
    }, 6500);

    const wake = () => {
      setFocusInactiveHidden(false);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (!focusHoveringHudRef.current) setFocusInactiveHidden(true);
      }, 6500);
    };

    window.addEventListener('pointermove', wake, { passive: true });
    window.addEventListener('pointerdown', wake, { passive: true });
    window.addEventListener('keydown', wake);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pointermove', wake);
      window.removeEventListener('pointerdown', wake);
      window.removeEventListener('keydown', wake);
    };
  }, [isFocusMode, focusPinned]);

  // Three.js persistent refs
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
    const initBg = theme === 'dark' ? '#151517' : '#EBEBED';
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

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(1, Math.floor(entry.contentRect.width));
        const h = Math.max(1, Math.floor(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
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

    const bgHex = theme === 'dark' ? '#151517' : '#EBEBED';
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
  useEffect(() => {
    const ctx = threeRef.current;
    if (!ctx) return;
    ctx.glideTo(currentStep.cameraPos, currentStep.cameraTarget);
  }, [project.id, currentStep]);

  // Camera snap views (`1` Front, `2` Side, `3` Top, `reset`)
  const snapView = useCallback(
    (view: 'front' | 'side' | 'top' | 'reset') => {
      const ctx = threeRef.current;
      if (!ctx) return;
      const [cx, cz] = project.footprintCenter;
      const rad = Math.max(14, project.footprintRadius);
      const midY = Math.max(4, Math.round(fullMaxY * 0.45));

      if (view === 'reset') {
        ctx.glideTo(currentStep.cameraPos, currentStep.cameraTarget);
      } else if (view === 'front') {
        ctx.glideTo([cx, Math.max(8, midY + 4), cz - rad * 1.55], [cx, midY, cz]);
      } else if (view === 'side') {
        ctx.glideTo([cx + rad * 1.55, Math.max(8, midY + 4), cz], [cx, midY, cz]);
      } else if (view === 'top') {
        ctx.glideTo([cx, Math.max(26, fullMaxY + rad * 1.75), cz + 0.01], [cx, 2, cz]);
      }
    },
    [project.footprintCenter, project.footprintRadius, fullMaxY, currentStep]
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

    type BucketMode = 'normal' | 'muted' | 'ghost' | 'amber-highlight';
    const buckets = new Map<string, { blockId: string; mode: BucketMode; list: Voxel[] }>();
    const amberOutlineVoxels: Voxel[] = [];

    for (const v of voxels) {
      let bucketMode: BucketMode = 'normal';
      let include = false;
      let outlineAmber = false;

      if (viewMode === 'completed') {
        include = true;
        bucketMode = 'normal';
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
        // 'current-step' (Blockplan primary mode)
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
      const tex = textures.get(blockId) ?? null;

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

  const isCurrentDone = completedSteps.has(currentStep.id);
  const completedCount = completedSteps.size;
  const progressPct = Math.round((completedCount / Math.max(1, steps.length)) * 100);
  const currentPhase = project.phases.find((p) => p.id === currentStep.phase);

  // Determine whether floating overlays should be hidden
  const hideFocusChrome = uiHidden || (isFocusMode && focusInactiveHidden);

  // Reusable Viewport Toolbar Controls (used in Workspace Top Bar & Focus Mode Top-Centre Floating Bar)
  const renderViewportControls = (inFocus: boolean) => (
    <div className="flex flex-wrap items-center gap-1.5">
      {/* Orbit | Pan segmented toggle */}
      <div className="inline-flex rounded-md border border-black/10 dark:border-white/12 bg-black/[0.04] dark:bg-white/[0.05] p-0.5">
        <button
          type="button"
          onClick={() => setTool('orbit')}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-colors ${
            tool === 'orbit'
              ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/50'
              : 'text-[#4B5563] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#F4F4F5] border border-transparent'
          }`}
        >
          <Orbit className="w-3.5 h-3.5" />
          <span>Orbit</span>
        </button>
        <button
          type="button"
          onClick={() => setTool('pan')}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-colors ${
            tool === 'pan'
              ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/50'
              : 'text-[#4B5563] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#F4F4F5] border border-transparent'
          }`}
        >
          <Hand className="w-3.5 h-3.5" />
          <span>Pan</span>
        </button>
      </div>

      {/* Layers quick toggle (L) */}
      <button
        type="button"
        onClick={() => onChangeViewMode(viewMode === 'layer' ? 'current-step' : 'layer')}
        title="Toggle Layer mode (L)"
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors ${
          viewMode === 'layer'
            ? 'bg-amber-500/15 border-amber-500/60 text-amber-700 dark:text-amber-300'
            : 'bg-white/65 dark:bg-white/[0.06] border-black/10 dark:border-white/12 text-[#374151] dark:text-[#D4D4D8] hover:border-amber-500/50'
        }`}
      >
        <Layers className="w-3.5 h-3.5" />
        <span>Layers</span>
      </button>

      {/* Isolate quick toggle */}
      <button
        type="button"
        onClick={() => onChangeViewMode(viewMode === 'isolate' ? 'current-step' : 'isolate')}
        title="Isolate current construction step"
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors ${
          viewMode === 'isolate'
            ? 'bg-amber-500/15 border-amber-500/60 text-amber-700 dark:text-amber-300'
            : 'bg-white/65 dark:bg-white/[0.06] border-black/10 dark:border-white/12 text-[#374151] dark:text-[#D4D4D8] hover:border-amber-500/50'
        }`}
      >
        <Box className="w-3.5 h-3.5" />
        <span>Isolate</span>
      </button>

      {/* View Mode Dropdown (all 5 modes) */}
      <div className="inline-flex items-center gap-1.5 pl-1">
        <span className="text-[11px] font-medium text-[#6B7280] dark:text-[#A1A1AA] hidden sm:inline">
          View:
        </span>
        <select
          aria-label="3D viewing mode"
          value={viewMode}
          onChange={(e) => onChangeViewMode(e.target.value as ViewportViewMode)}
          className="px-2.5 py-1.5 rounded-md text-xs font-medium bg-white/75 dark:bg-[#1E1E21]/90 border border-black/10 dark:border-white/12 text-[#18181B] dark:text-[#F4F4F5] focus:outline-none focus:border-amber-500 cursor-pointer"
        >
          <option value="current-step">Current step</option>
          <option value="ghost">Ghost mode</option>
          <option value="layer">Layer mode</option>
          <option value="isolate">Isolate mode</option>
          <option value="completed">Completed build</option>
        </select>
      </div>

      {/* Inline Layer Y-Slice Stepper when Layer mode is active */}
      {viewMode === 'layer' && (
        <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md border border-amber-500/50 bg-amber-500/10 text-xs">
          <button
            type="button"
            onClick={() => setActiveLayerY((y) => Math.max(minBuildY, y - 1))}
            className="p-0.5 rounded hover:bg-amber-500/20 text-amber-700 dark:text-amber-300"
            aria-label="Layer down"
          >
            <Minus className="w-3 h-3" />
          </button>
          <span className="font-mono font-semibold tabular-nums text-amber-800 dark:text-amber-200 min-w-[38px] text-center">
            Y {activeLayerY}
          </span>
          <input
            type="range"
            min={minBuildY}
            max={stepMaxY}
            value={activeLayerY}
            onChange={(e) => setActiveLayerY(Number(e.target.value))}
            className="manual-slider w-16 sm:w-20"
            aria-label="Active layer height"
          />
          <button
            type="button"
            onClick={() => setActiveLayerY((y) => Math.min(stepMaxY, y + 1))}
            className="p-0.5 rounded hover:bg-amber-500/20 text-amber-700 dark:text-amber-300"
            aria-label="Layer up"
          >
            <Plus className="w-3 h-3" />
          </button>
        </div>
      )}

      {!inFocus && highlightedBlockId && VANILLA_BLOCKS[highlightedBlockId] && (
        <button
          type="button"
          onClick={onClearHighlightedBlock}
          className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-amber-600 text-white text-xs font-medium hover:bg-amber-500 transition-colors"
        >
          <img src={getBlockSwatchUrl(highlightedBlockId)} alt="" className="w-3.5 h-3.5 rounded-xs" />
          <span className="max-w-[110px] truncate">{VANILLA_BLOCKS[highlightedBlockId].name}</span>
          <X className="w-3 h-3" />
        </button>
      )}
    </div>
  );

  return (
    <div
      className={
        isFocusMode
          ? 'fixed inset-0 z-50 w-screen h-dvh bg-[#EBEBED] dark:bg-[#141416] overflow-hidden flex flex-col'
          : 'relative flex-1 w-full h-full flex flex-col bg-[#EBEBED] dark:bg-[#141416] overflow-hidden min-h-0'
      }
    >
      {/* Full-bleed 3D WebGL Canvas behind frosted glass toolbars & HUDs */}
      <div
        ref={mountRef}
        className={`absolute inset-0 z-0 ${tool === 'pan' ? 'cursor-move' : 'cursor-grab active:cursor-grabbing'}`}
      />

      {/* WORKSPACE MODE: Frosted Glass Top Viewport Toolbar */}
      {!isFocusMode && !uiHidden && (
        <div className="frosted-panel relative z-10 shrink-0 px-3 py-2 border-b border-black/10 dark:border-white/[0.1] bg-white/74 dark:bg-[#141416]/72 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {onOpenMobileDrawer && (
              <button
                type="button"
                onClick={() => onOpenMobileDrawer('left')}
                title="Open Build Phases (left panel)"
                className="lg:hidden inline-flex items-center gap-1 px-2 py-1.5 mr-0.5 rounded-md border border-black/10 dark:border-white/12 bg-white/65 dark:bg-white/[0.06] text-xs font-medium text-[#18181B] dark:text-[#E5E7EB] hover:border-amber-500 transition-colors"
              >
                <PanelLeftOpen className="w-3.5 h-3.5 text-amber-500" />
                <span className="hidden sm:inline">Phases</span>
              </button>
            )}
            {renderViewportControls(false)}
          </div>

          {/* Right Viewport Controls: Reset Camera, Zoom +/-, and Right Drawer Trigger on Tablet */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => snapView('reset')}
              title="Center & reset camera"
              className="p-1.5 rounded-md border border-black/10 dark:border-white/12 bg-white/65 dark:bg-white/[0.06] text-[#374151] dark:text-[#D4D4D8] hover:border-amber-500 hover:text-amber-600 dark:hover:text-amber-400 transition-colors"
            >
              <Crosshair className="w-3.5 h-3.5" />
            </button>
            <div className="inline-flex rounded-md border border-black/10 dark:border-white/12 bg-white/65 dark:bg-white/[0.06] overflow-hidden">
              <button
                type="button"
                onClick={() => zoomBy(0.78)}
                title="Zoom in"
                className="p-1.5 text-[#374151] dark:text-[#D4D4D8] hover:bg-black/5 dark:hover:bg-white/[0.1] transition-colors border-r border-black/10 dark:border-white/12"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => zoomBy(1.26)}
                title="Zoom out"
                className="p-1.5 text-[#374151] dark:text-[#D4D4D8] hover:bg-black/5 dark:hover:bg-white/[0.1] transition-colors"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
            </div>
            {onOpenMobileDrawer && (
              <button
                type="button"
                onClick={() => onOpenMobileDrawer('right')}
                title="Open Instructions & Required Blocks (right panel)"
                className="lg:hidden inline-flex items-center gap-1 px-2 py-1.5 rounded-md border border-black/10 dark:border-white/12 bg-white/65 dark:bg-white/[0.06] text-xs font-medium text-[#18181B] dark:text-[#E5E7EB] hover:border-amber-500 transition-colors"
              >
                <span className="hidden sm:inline">Blocks</span>
                <PanelRightOpen className="w-3.5 h-3.5 text-amber-500" />
              </button>
            )}
          </div>
        </div>
      )}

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

        {/* Restore UI Floating Hint when H (Hide Interface) is active */}
        {uiHidden && (
          <button
            type="button"
            onClick={onToggleUiHidden}
            className="frosted-glass pointer-events-auto absolute top-3 right-3 z-30 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#18181B]/78 text-[#F4F4F5] border border-white/12 text-xs font-medium hover:border-amber-500 transition-colors"
          >
            <Eye className="w-3.5 h-3.5 text-amber-400" />
            <span>Show Interface (H)</span>
          </button>
        )}

        {/* WORKSPACE MODE: Bottom-Left Interactive XYZ Orientation Gizmo */}
        {!isFocusMode && !uiHidden && (
          <div className="pointer-events-auto absolute bottom-3 left-3 z-10 flex items-end gap-2">
            <div className="frosted-glass p-1.5 rounded-lg bg-white/70 dark:bg-[#18181B]/72 border border-black/10 dark:border-white/12">
              <OrientationAxesSvg axes={axesState} size={52} />
            </div>
            <div className="frosted-glass hidden sm:flex items-center gap-1 bg-white/75 dark:bg-[#18181B]/72 border border-black/10 dark:border-white/12 rounded-md p-0.5 text-[11px] font-mono">
              <button
                type="button"
                onClick={() => snapView('front')}
                title="Front View (1)"
                className="px-1.5 py-0.5 rounded text-[#4B5563] dark:text-[#A1A1AA] hover:bg-amber-500/15 hover:text-amber-600 dark:hover:text-amber-300"
              >
                1·Front
              </button>
              <button
                type="button"
                onClick={() => snapView('side')}
                title="Side View (2)"
                className="px-1.5 py-0.5 rounded text-[#4B5563] dark:text-[#A1A1AA] hover:bg-amber-500/15 hover:text-amber-600 dark:hover:text-amber-300"
              >
                2·Side
              </button>
              <button
                type="button"
                onClick={() => snapView('top')}
                title="Top View (3)"
                className="px-1.5 py-0.5 rounded text-[#4B5563] dark:text-[#A1A1AA] hover:bg-amber-500/15 hover:text-amber-600 dark:hover:text-amber-300"
              >
                3·Top
              </button>
            </div>
          </div>
        )}

        {/* Inspected Voxel Popover (Click any block in 3D) */}
        {inspected && !uiHidden && (
          <div
            className={`frosted-glass pointer-events-auto absolute bg-white/78 dark:bg-[#18181B]/75 border border-black/12 dark:border-white/12 rounded-xl p-3 w-[260px] ${
              isFocusMode ? 'top-36 left-3.5 z-30' : 'top-3 left-3 z-20'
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

        {/* ================================================================= */}
        {/* FOCUS MODE — 5 Repositionable Floating Panels + Auto-Hide on Idle */}
        {/* ================================================================= */}
        {isFocusMode && (
          <div
            className={`transition-opacity duration-300 pointer-events-none ${
              hideFocusChrome ? 'opacity-0' : 'opacity-100'
            }`}
          >
            {/* 1. TOP-LEFT: Project info, current phase & overall progress */}
            <div
              onMouseEnter={() => {
                focusHoveringHudRef.current = true;
              }}
              onMouseLeave={() => {
                focusHoveringHudRef.current = false;
              }}
              style={{
                transform: `translate3d(${offsets.topLeft?.x ?? 0}px, ${offsets.topLeft?.y ?? 0}px, 0)`,
              }}
              className={`frosted-glass absolute top-3.5 left-3.5 z-20 w-[260px] rounded-xl bg-white/74 dark:bg-[#161618]/72 border border-black/10 dark:border-white/12 overflow-hidden ${
                hideFocusChrome ? 'pointer-events-none' : 'pointer-events-auto'
              }`}
            >
              <div
                onPointerDown={startDrag('topLeft')}
                title="Drag to reposition"
                className="px-3 py-1.5 bg-black/[0.03] dark:bg-white/[0.04] border-b border-black/8 dark:border-white/10 flex items-center justify-between cursor-grab active:cursor-grabbing"
              >
                <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  Focus Mode · {currentPhase?.title.split('·')[0].trim() ?? `Phase ${currentStep.phase}`}
                </span>
                <GripHorizontal className="w-3.5 h-3.5 text-[#9CA3AF]" />
              </div>
              <div className="p-3">
                <p className="font-display text-sm font-bold text-[#18181B] dark:text-[#F4F4F5] truncate">
                  {project.title}
                </p>
                <div className="mt-2 flex items-center justify-between text-[11px] font-mono tabular-nums text-[#4B5563] dark:text-[#A1A1AA]">
                  <span>
                    {completedCount} / {steps.length} steps
                  </span>
                  <span className="text-amber-600 dark:text-amber-400 font-semibold">{progressPct}%</span>
                </div>
                <div className="mt-1.5 h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-amber-500 transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* 2. TOP-CENTRE: Floating 3D Viewport Tools */}
            <div
              onMouseEnter={() => {
                focusHoveringHudRef.current = true;
              }}
              onMouseLeave={() => {
                focusHoveringHudRef.current = false;
              }}
              style={{
                transform: `translate3d(calc(-50% + ${offsets.topCenter?.x ?? 0}px), ${
                  offsets.topCenter?.y ?? 0
                }px, 0)`,
              }}
              className={`frosted-glass hidden lg:flex absolute top-3.5 left-1/2 z-20 items-center gap-2 px-2.5 py-1.5 rounded-xl bg-white/74 dark:bg-[#161618]/72 border border-black/10 dark:border-white/12 ${
                hideFocusChrome ? 'pointer-events-none' : 'pointer-events-auto'
              }`}
            >
              <button
                type="button"
                onPointerDown={startDrag('topCenter')}
                title="Drag toolbar"
                className="p-1 text-[#9CA3AF] hover:text-[#18181B] dark:hover:text-[#F4F4F5] cursor-grab active:cursor-grabbing"
              >
                <GripHorizontal className="w-3.5 h-3.5" />
              </button>
              {renderViewportControls(true)}
            </div>

            {/* 3. TOP-RIGHT: Orientation Cube, Zoom, Pin, Exit Fullscreen */}
            <div
              onMouseEnter={() => {
                focusHoveringHudRef.current = true;
              }}
              onMouseLeave={() => {
                focusHoveringHudRef.current = false;
              }}
              style={{
                transform: `translate3d(${offsets.topRight?.x ?? 0}px, ${offsets.topRight?.y ?? 0}px, 0)`,
              }}
              className={`frosted-glass absolute top-3.5 right-3.5 z-20 rounded-xl bg-white/74 dark:bg-[#161618]/72 border border-black/10 dark:border-white/12 overflow-hidden ${
                hideFocusChrome ? 'pointer-events-none' : 'pointer-events-auto'
              }`}
            >
              <div className="px-2.5 py-1.5 bg-black/[0.03] dark:bg-white/[0.04] border-b border-black/8 dark:border-white/10 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onPointerDown={startDrag('topRight')}
                  title="Drag panel"
                  className="text-[#9CA3AF] hover:text-[#18181B] dark:hover:text-[#F4F4F5] cursor-grab active:cursor-grabbing"
                >
                  <GripHorizontal className="w-3.5 h-3.5" />
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setFocusPinned((p) => !p)}
                    title={focusPinned ? 'Unpin panels (auto-hide on idle)' : 'Pin panels (keep always visible)'}
                    className={`p-1 rounded text-xs transition-colors ${
                      focusPinned
                        ? 'text-amber-600 dark:text-amber-400 bg-amber-500/15'
                        : 'text-[#6B7280] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#F4F4F5]'
                    }`}
                  >
                    {focusPinned ? <Pin className="w-3.5 h-3.5" /> : <PinOff className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={onToggleUiHidden}
                    title="Hide interface (H)"
                    className="p-1 rounded text-[#6B7280] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#F4F4F5]"
                  >
                    <EyeOff className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={onToggleFocusMode}
                    title="Exit Focus Mode (Esc)"
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-semibold transition-colors"
                  >
                    <Minimize2 className="w-3 h-3" />
                    <span>Exit</span>
                  </button>
                </div>
              </div>

              <div className="p-2.5 flex items-center gap-3">
                <OrientationAxesSvg axes={axesState} size={50} />
                <div className="flex flex-col gap-1">
                  <div className="grid grid-cols-3 gap-1 text-[10px] font-mono">
                    <button
                      type="button"
                      onClick={() => snapView('front')}
                      className="px-1.5 py-1 rounded bg-[#F4F4F5] dark:bg-[#222226] border border-[#DCDCE0] dark:border-[#38383E] hover:border-amber-500 text-[#18181B] dark:text-[#E5E7EB]"
                    >
                      1·F
                    </button>
                    <button
                      type="button"
                      onClick={() => snapView('side')}
                      className="px-1.5 py-1 rounded bg-[#F4F4F5] dark:bg-[#222226] border border-[#DCDCE0] dark:border-[#38383E] hover:border-amber-500 text-[#18181B] dark:text-[#E5E7EB]"
                    >
                      2·S
                    </button>
                    <button
                      type="button"
                      onClick={() => snapView('top')}
                      className="px-1.5 py-1 rounded bg-[#F4F4F5] dark:bg-[#222226] border border-[#DCDCE0] dark:border-[#38383E] hover:border-amber-500 text-[#18181B] dark:text-[#E5E7EB]"
                    >
                      3·T
                    </button>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => zoomBy(0.78)}
                      title="Zoom in"
                      className="flex-1 inline-flex items-center justify-center py-1 rounded bg-[#F4F4F5] dark:bg-[#222226] border border-[#DCDCE0] dark:border-[#38383E] hover:border-amber-500 text-[#18181B] dark:text-[#E5E7EB]"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => zoomBy(1.26)}
                      title="Zoom out"
                      className="flex-1 inline-flex items-center justify-center py-1 rounded bg-[#F4F4F5] dark:bg-[#222226] border border-[#DCDCE0] dark:border-[#38383E] hover:border-amber-500 text-[#18181B] dark:text-[#E5E7EB]"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => snapView('reset')}
                      title="Center model"
                      className="flex-1 inline-flex items-center justify-center py-1 rounded bg-[#F4F4F5] dark:bg-[#222226] border border-[#DCDCE0] dark:border-[#38383E] hover:border-amber-500 text-[#18181B] dark:text-[#E5E7EB]"
                    >
                      <Crosshair className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* 4. BOTTOM-RIGHT: Collapsible Instructions, Placement Coordinates & Required Blocks */}
            <div
              onMouseEnter={() => {
                focusHoveringHudRef.current = true;
              }}
              onMouseLeave={() => {
                focusHoveringHudRef.current = false;
              }}
              style={{
                transform: `translate3d(${offsets.bottomRight?.x ?? 0}px, ${
                  offsets.bottomRight?.y ?? 0
                }px, 0)`,
              }}
              className={`frosted-glass absolute bottom-[132px] 2xl:bottom-4 right-3.5 z-20 w-[308px] sm:w-[350px] rounded-xl bg-white/74 dark:bg-[#161618]/72 border border-black/10 dark:border-white/12 overflow-hidden flex flex-col ${
                hideFocusChrome ? 'pointer-events-none' : 'pointer-events-auto'
              }`}
            >
              <div className="px-3 py-2 bg-black/[0.03] dark:bg-white/[0.04] border-b border-black/8 dark:border-white/10 flex items-center justify-between gap-2 shrink-0">
                <div
                  onPointerDown={startDrag('bottomRight')}
                  className="flex items-center gap-2 min-w-0 cursor-grab active:cursor-grabbing flex-1"
                >
                  <GripHorizontal className="w-3.5 h-3.5 text-[#9CA3AF] shrink-0" />
                  <span className="font-display text-xs font-bold text-[#18181B] dark:text-[#F4F4F5] truncate">
                    <span className="text-amber-600 dark:text-amber-400">{currentStep.id}</span> /{' '}
                    {currentStep.shortLabel}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setFocusInstructionsOpen((o) => !o)}
                  className="p-0.5 text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#18181B] dark:hover:text-[#F4F4F5]"
                  aria-label="Toggle instructions panel"
                >
                  {focusInstructionsOpen ? (
                    <ChevronDown className="w-4 h-4" />
                  ) : (
                    <ChevronUp className="w-4 h-4" />
                  )}
                </button>
              </div>

              {focusInstructionsOpen && (
                <>
                  <div className="p-3 max-h-[calc(100dvh-330px)] 2xl:max-h-[calc(100dvh-220px)] overflow-y-auto space-y-3.5">
                    <div>
                      <p className="text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5]">
                        {currentStep.title}
                      </p>
                      <p className="text-[11px] leading-relaxed text-[#4B5563] dark:text-[#9CA3AF] mt-0.5">
                        {currentStep.subtitle}
                      </p>
                      <p className="font-mono text-[10px] text-[#6B7280] dark:text-[#8A8A93] mt-1">
                        {currentStep.dimensions}
                      </p>
                    </div>

                    {/* Required Blocks */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#A1A1AA]">
                          Required Blocks
                        </p>
                        <span className="text-[10px] text-[#6B7280] dark:text-[#8A8A93]">
                          Click to highlight
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        {currentStepBlocks.map(({ blockId, count }) => {
                          const def = VANILLA_BLOCKS[blockId];
                          if (!def) return null;
                          const active = highlightedBlockId === blockId;
                          return (
                            <button
                              key={blockId}
                              type="button"
                              onClick={() => onToggleHighlightBlock(blockId)}
                              className={`w-full flex items-center gap-2.5 p-1.5 rounded-lg border text-left transition-colors ${
                                active
                                  ? 'bg-amber-500/15 border-amber-500 text-amber-800 dark:text-amber-200'
                                  : 'bg-[#F4F4F5] dark:bg-[#222226] border-[#DCDCE0] dark:border-[#35353A] text-[#18181B] dark:text-[#F4F4F5] hover:border-amber-500/50'
                              }`}
                            >
                              <img
                                src={getBlockSwatchUrl(blockId)}
                                alt={def.name}
                                className="w-7 h-7 rounded border border-black/15 shrink-0"
                                style={{ imageRendering: 'pixelated' }}
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-medium truncate">
                                  <strong className="font-mono tabular-nums">{count} ×</strong> {def.name}
                                </p>
                                <p className="font-mono text-[10px] text-[#6B7280] dark:text-[#A1A1AA] truncate">
                                  {count >= 64 ? `${formatStacks(count)} · ` : ''}
                                  {def.mcId}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Placement Coordinates Checklist */}
                    {currentStep.instructions.length > 0 && (
                      <div className="pt-2.5 border-t border-[#E5E7EB] dark:border-[#2B2B30]">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#A1A1AA] mb-1.5">
                          Placement Coordinates ({currentStep.instructions.length})
                        </p>
                        <div className="space-y-1.5">
                          {currentStep.instructions.map((item, idx) => {
                            const key = `${currentStep.id}-${idx}`;
                            const checked = checkedSubSteps.has(key);
                            return (
                              <button
                                key={key}
                                type="button"
                                onClick={() => onToggleSubStep(key)}
                                className={`w-full flex items-start gap-2 p-2 rounded-md border text-left transition-colors ${
                                  checked
                                    ? 'bg-emerald-500/10 border-emerald-500/30 opacity-75'
                                    : 'bg-[#F9FAFB] dark:bg-[#1E1E21] border-[#E5E7EB] dark:border-[#2F2F34] hover:border-amber-500/50'
                                }`}
                              >
                                <span
                                  className={`mt-0.5 w-3.5 h-3.5 rounded-xs flex items-center justify-center border shrink-0 ${
                                    checked
                                      ? 'bg-emerald-500 border-emerald-500 text-white'
                                      : 'border-[#9CA3AF] dark:border-[#4B5563]'
                                  }`}
                                >
                                  {checked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                                </span>
                                <div className="min-w-0 flex-1">
                                  <p
                                    className={`text-[11px] font-semibold leading-snug ${
                                      checked
                                        ? 'line-through text-[#6B7280]'
                                        : 'text-[#18181B] dark:text-[#F4F4F5]'
                                    }`}
                                  >
                                    {item.title}
                                  </p>
                                  <p className="text-[11px] text-[#4B5563] dark:text-[#9CA3AF] mt-0.5 leading-snug">
                                    {item.detail}
                                  </p>
                                  <p className="font-mono text-[10px] text-amber-700 dark:text-amber-400 mt-1">
                                    {item.coords}
                                  </p>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Alignment Tip & Co-op Note */}
                    {(currentStep.symmetryTip || currentStep.kidJob) && (
                      <div className="pt-2.5 border-t border-[#E5E7EB] dark:border-[#2B2B30] space-y-1.5 text-[11px]">
                        {currentStep.symmetryTip && (
                          <div className="p-2 rounded-md bg-[#F9FAFB] dark:bg-[#1E1E21] border border-[#E5E7EB] dark:border-[#2F2F34]">
                            <p className="font-semibold text-[#18181B] dark:text-[#F4F4F5] flex items-center gap-1.5 mb-0.5">
                              <Compass className="w-3 h-3 text-amber-500" />
                              <span>Alignment Tip</span>
                            </p>
                            <p className="text-[#4B5563] dark:text-[#9CA3AF] leading-snug">
                              {currentStep.symmetryTip}
                            </p>
                          </div>
                        )}
                        {currentStep.kidJob && (
                          <div className="p-2 rounded-md bg-amber-500/10 border border-amber-500/30">
                            <p className="font-semibold text-amber-800 dark:text-amber-300 mb-0.5">
                              Co-op Builder Task
                            </p>
                            <p className="text-amber-900/90 dark:text-amber-100/90 leading-snug">
                              {currentStep.kidJob}
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Sticky Panel Footer Controls */}
                  <div className="px-3 py-2 border-t border-black/8 dark:border-white/10 bg-black/[0.03] dark:bg-white/[0.04] flex items-center justify-between gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleStepComplete(currentStep.id)}
                      className="inline-flex items-center gap-2 text-xs font-medium text-[#18181B] dark:text-[#E5E7EB]"
                    >
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center border transition-colors ${
                          isCurrentDone
                            ? 'bg-emerald-500 border-emerald-500 text-white'
                            : 'border-[#9CA3AF] dark:border-[#52525B]'
                        }`}
                      >
                        {isCurrentDone && <Check className="w-3 h-3 stroke-[3]" />}
                      </span>
                      <span>Complete (Space)</span>
                    </button>

                    <button
                      type="button"
                      onClick={onToggleShowPrevious}
                      className={`text-[11px] font-medium px-2 py-0.5 rounded border transition-colors ${
                        showPreviousSteps
                          ? 'border-amber-500/50 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          : 'border-black/10 dark:border-white/12 text-[#6B7280] dark:text-[#A1A1AA]'
                      }`}
                    >
                      Prev: {showPreviousSteps ? 'On' : 'Off'}
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* 5. BOTTOM-CENTRE: Floating Construction Timeline & Step Navigation */}
            <div
              onMouseEnter={() => {
                focusHoveringHudRef.current = true;
              }}
              onMouseLeave={() => {
                focusHoveringHudRef.current = false;
              }}
              style={{
                transform: `translate3d(calc(-50% + ${offsets.bottomCenter?.x ?? 0}px), ${
                  offsets.bottomCenter?.y ?? 0
                }px, 0)`,
              }}
              className={`frosted-glass absolute bottom-3.5 left-1/2 z-20 w-[min(94vw,660px)] rounded-xl bg-white/74 dark:bg-[#161618]/72 border border-black/10 dark:border-white/12 overflow-hidden ${
                hideFocusChrome ? 'pointer-events-none' : 'pointer-events-auto'
              }`}
            >
              <div
                onPointerDown={startDrag('bottomCenter')}
                title="Drag timeline"
                className="h-3 flex items-center justify-center bg-black/[0.03] dark:bg-white/[0.04] border-b border-black/8 dark:border-white/10 cursor-grab active:cursor-grabbing"
              >
                <GripHorizontal className="w-3.5 h-3 text-[#9CA3AF]" />
              </div>
              <StepTimelineBar
                steps={steps}
                currentStepId={currentStep.id}
                completedSteps={completedSteps}
                onSelectStep={onSelectStep}
                compact
              />
            </div>
          </div>
        )}
      </div>

      {/* WORKSPACE MODE: Frosted Glass Bottom Construction Timeline */}
      {!isFocusMode && !uiHidden && (
        <div className="relative z-10 shrink-0">
          <StepTimelineBar
            steps={steps}
            currentStepId={currentStep.id}
            completedSteps={completedSteps}
            onSelectStep={onSelectStep}
          />
        </div>
      )}
    </div>
  );
};
