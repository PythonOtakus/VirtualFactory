"use client";

import { useEffect, useRef, useState } from "react";
import type { DragEvent as ReactDragEvent } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { TransformControls } from "three/examples/jsm/controls/TransformControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { EXRLoader } from "three/examples/jsm/loaders/EXRLoader.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { SSAOPass } from "three/examples/jsm/postprocessing/SSAOPass.js";
import { SMAAPass } from "three/examples/jsm/postprocessing/SMAAPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";

RectAreaLightUniformsLib.init();
import type {
  VfAsset,
  VfCamera,
  VfItem,
  VfLight,
  VfOpening,
  VfProject,
  VfWall,
} from "@/lib/vf/types";
import {
  openingSegment,
  wallLength,
  wallSegments,
} from "@/lib/vf/openings";
import { mmToUnits } from "@/lib/vf/units";
import {
  clampItemPosition,
  isCleanroomPanelItem,
  isCleanroomWindowItem,
  isPassBoxItem,
  itemFootprintsOverlap,
  itemsOverlap,
} from "@/lib/vf/items";
import { getPanelOpenings, type PanelOpening } from "@/lib/vf/panelOpenings";
import { getDraggedAssetId, setDraggedAssetId } from "@/lib/vf/assetDrag";
import {
  getMaterialDef,
  type VfMaterialDef,
  type VfMaterialId,
} from "@/lib/vf/materials";
import { createFurnitureGroup } from "@/components/vf/furniture3d";
import { isDuctReducerItem } from "@/lib/vf/ducts";
import {
  createAssetInstance,
  createAssetPlaceholder,
} from "@/components/vf/asset3d";
import { createPanelWithOpenings } from "@/components/vf/panel3d";

type CameraMode = "orbit" | "walk";

const DRAG_SNAP_GRID = 20;
const PASS_BOX_DROP_ELEVATION = 90;

const RENDER_SIZES = {
  "1080p": { label: "1080p", width: 1920, height: 1080 },
  "2k": { label: "2K", width: 2560, height: 1440 },
  "4k": { label: "4K", width: 3840, height: 2160 },
} as const;

type RenderSizeKey = keyof typeof RENDER_SIZES;

const VIDEO_SIZES = {
  "720p": { label: "720p", width: 1280, height: 720, bitrate: 5_000_000 },
  "1080p": { label: "1080p", width: 1920, height: 1080, bitrate: 10_000_000 },
} as const;

type VideoSizeKey = keyof typeof VIDEO_SIZES;
type VideoMode = "orbit" | "cameras";

type RenderView = {
  name: string;
  position: { x: number; y: number; z: number };
  target: { x: number; y: number; z: number };
  fov: number;
  projection: "perspective" | "ortho";
  zoom?: number;
  orthoSize?: number;
};

type RenderTaskStatus = "queued" | "running" | "done" | "failed" | "cancelled";

type RenderTask = {
  id: string;
  name: string;
  status: RenderTaskStatus;
  width: number;
  height: number;
  view: RenderView;
  dataUrl?: string;
  error?: string;
};

function safeFileName(value: string): string {
  return (
    value
      .replace(/[\\/:*?"<>|]/g, "-")
      .replace(/\s+/g, " ")
      .trim() || "render"
  );
}

const textureLoader = new THREE.TextureLoader();
const textureCache = new Map<string, THREE.Texture>();

function loadTexture(url: string, srgb: boolean): THREE.Texture {
  const cached = textureCache.get(url);
  if (cached) return cached;
  const texture = textureLoader.load(url);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  textureCache.set(url, texture);
  return texture;
}

function applyMaterialMaps(
  material: THREE.MeshStandardMaterial,
  def: VfMaterialDef
): void {
  if (!def.maps) return;
  const repeat = def.repeat ?? [1, 1];
  const { color, normal, roughness, metalness } = def.maps;
  if (color) {
    material.map = loadTexture(color, true);
    material.map.repeat.set(repeat[0], repeat[1]);
  }
  if (normal) {
    material.normalMap = loadTexture(normal, false);
    material.normalMap.repeat.set(repeat[0], repeat[1]);
  }
  if (roughness) {
    material.roughnessMap = loadTexture(roughness, false);
    material.roughnessMap.repeat.set(repeat[0], repeat[1]);
  }
  if (metalness) {
    material.metalnessMap = loadTexture(metalness, false);
    material.metalnessMap.repeat.set(repeat[0], repeat[1]);
  }
  material.needsUpdate = true;
}

type WalkKey = "w" | "a" | "s" | "d" | "shift";

function disposeObject(object: THREE.Object3D): void {
  object.traverse((child) => {
    if (!(child instanceof THREE.Mesh) && !(child instanceof THREE.LineSegments)) return;
    child.geometry.dispose();
    if (Array.isArray(child.material)) {
      child.material.forEach((material) => material.dispose());
    } else {
      child.material.dispose();
    }
  });
}

function distanceToSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function collisionSegments(walls: VfWall[], openings: VfOpening[]) {
  const segments: Array<{ x1: number; y1: number; x2: number; y2: number }> =
    [];
  for (const wall of walls) {
    segments.push(...wallSegments(wall, openings));
    for (const opening of openings) {
      if (opening.wallId !== wall.id || opening.kind !== "window") continue;
      const segment = openingSegment(wall, opening);
      if (segment) segments.push(segment);
    }
  }
  return segments;
}

export function Design3D({
  project,
  assets,
  selectedWallId,
  selectedItemIds,
  selectedOpeningId,
  selectedLightId,
  showCeiling,
  renderSignal,
  onSelectWall,
  onSelectItem,
  onSelectItems,
  onSelectOpening,
  onSelectLight,
  onUpdateItem,
  onUpdateItems,
  onBeginItemEdit,
  onSaveCamera,
  onDeleteCamera,
  onPlaceAsset,
}: {
  project: VfProject;
  assets: VfAsset[];
  selectedWallId: string | null;
  selectedItemIds: string[];
  selectedOpeningId: string | null;
  selectedLightId: string | null;
  showCeiling: boolean;
  renderSignal?: number;
  onSelectWall: (id: string | null) => void;
  onSelectItem: (id: string | null, additive?: boolean) => void;
  onSelectItems: (ids: string[], additive?: boolean) => void;
  onSelectOpening: (id: string | null) => void;
  onSelectLight: (id: string | null) => void;
  onUpdateItem: (id: string, patch: Partial<VfItem>) => boolean;
  onUpdateItems: (
    updates: Array<{ id: string; x: number; y: number; rotation: number }>
  ) => boolean;
  onBeginItemEdit: () => void;
  onSaveCamera: (camera: Omit<VfCamera, "id" | "name">) => void;
  onDeleteCamera: (id: string) => void;
  onPlaceAsset: (
    assetId: string,
    x: number,
    y: number,
    rotation: number,
    elevation?: number
  ) => void;
}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<
    THREE.PerspectiveCamera | THREE.OrthographicCamera | null
  >(null);
  const perspCameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const orthoCameraRef = useRef<THREE.OrthographicCamera | null>(null);
  const renderPassRef = useRef<RenderPass | null>(null);
  const ssaoPassRef = useRef<SSAOPass | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const contentRef = useRef<THREE.Group | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const composerRef = useRef<EffectComposer | null>(null);
  const bloomRef = useRef<UnrealBloomPass | null>(null);
  const roomEnvRef = useRef<THREE.Texture | null>(null);
  const hdrEnvRef = useRef<THREE.Texture | null>(null);
  const hdrBackgroundRef = useRef<THREE.Texture | null>(null);
  const exrEnvRef = useRef<THREE.Texture | null>(null);
  const exrBackgroundRef = useRef<THREE.Texture | null>(null);
  const backgroundVisibleRef = useRef(false);
  const environmentRef = useRef<"studio" | "studio-exr" | "procedural">(
    "studio"
  );
  const hemiRef = useRef<THREE.HemisphereLight | null>(null);
  const sunRef = useRef<THREE.DirectionalLight | null>(null);
  const fillRef = useRef<THREE.DirectionalLight | null>(null);
  const fittedRef = useRef(false);
  const modeRef = useRef<CameraMode>("orbit");
  const keysRef = useRef<Set<WalkKey>>(new Set());
  const draggingRef = useRef(false);
  const lastPointerRef = useRef({ x: 0, y: 0 });
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const dragDistanceRef = useRef(0);
  const boxSelectRef = useRef<{
    startX: number;
    startY: number;
    currentX: number;
    currentY: number;
    moved: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);
  const onSelectWallRef = useRef(onSelectWall);
  const onSelectItemRef = useRef(onSelectItem);
  const onSelectItemsRef = useRef(onSelectItems);
  const onSelectOpeningRef = useRef(onSelectOpening);
  const onSelectLightRef = useRef(onSelectLight);
  const onUpdateItemRef = useRef(onUpdateItem);
  const onUpdateItemsRef = useRef(onUpdateItems);
  const onBeginItemEditRef = useRef(onBeginItemEdit);
  const transformRef = useRef<TransformControls | null>(null);
  const transformHelperRef = useRef<THREE.Object3D | null>(null);
  const gridRef = useRef<THREE.GridHelper | null>(null);
  const itemGroupsRef = useRef<Map<string, THREE.Group>>(new Map());
  const lightGroupsRef = useRef<Map<string, THREE.Group>>(new Map());
  const selectionRingsRef = useRef<THREE.Mesh[]>([]);
  const multiPivotRef = useRef<THREE.Group | null>(null);
  const multiDragStartRef = useRef<{
    items: Array<{ id: string; x: number; z: number; rotation: number }>;
    pivotX: number;
    pivotZ: number;
    pivotRotation: number;
  } | null>(null);
  const selectedItemIdsRef = useRef(selectedItemIds);
  const transformHistoryRef = useRef(false);
  const singleDragStartRef = useRef<{
    id: string;
    x: number;
    y: number;
    z: number;
    rotation: number;
  } | null>(null);
  const wallMountedPlaneRef = useRef<{
    panel: VfItem;
    item: VfItem;
  } | null>(null);
  const orbitStateRef = useRef<{
    position: THREE.Vector3;
    target: THREE.Vector3;
    fov: number;
  } | null>(null);
  const wallsRef = useRef<VfWall[]>([]);
  const openingsRef = useRef<VfOpening[]>([]);
  const wallThicknessRef = useRef(12);
  const walkStartRef = useRef({ x: 0, z: 0, yaw: 0 });
  const wallGroupsRef = useRef<
    Array<{
      group: THREE.Group;
      mx: number;
      mz: number;
      nx: number;
      nz: number;
      ghosted?: boolean;
    }>
  >([]);
  const updateCutawayRef = useRef<() => void>(() => {});
  const renderSolidWallsRef = useRef(false);
  const buildingCenterRef = useRef(new THREE.Vector3());
  const cutawayRef = useRef(true);
  const ceilingMeshesRef = useRef<THREE.Mesh[]>([]);
  const dragGhostRef = useRef<{
    assetId: string;
    group: THREE.Group;
    material: THREE.MeshStandardMaterial;
    disposed: boolean;
    ready: boolean;
  } | null>(null);
  const dragCandidateRef = useRef<{
    assetId: string;
    x: number;
    y: number;
    rotation: number;
    elevation: number;
    overlap: boolean;
  } | null>(null);

  const [mode, setMode] = useState<CameraMode>("orbit");
  const [boxSelectRect, setBoxSelectRect] = useState<{
    x: number;
    y: number;
    width: number;
    height: number;
  } | null>(null);
  const [gizmoMode, setGizmoMode] = useState<"translate" | "rotate">(
    "translate"
  );
  const [cutaway, setCutaway] = useState(true);
  const [sectionEnabled, setSectionEnabled] = useState(false);
  const [sectionPosition, setSectionPosition] = useState(0.45);
  const [cameraPanelOpen, setCameraPanelOpen] = useState(false);
  const [renderPanelOpen, setRenderPanelOpen] = useState(false);
  const [renderSize, setRenderSize] = useState<RenderSizeKey>("1080p");
  const [renderCameraIds, setRenderCameraIds] = useState<string[]>([]);
  const [renderIncludeCurrent, setRenderIncludeCurrent] = useState(true);
  const [renderTasks, setRenderTasks] = useState<RenderTask[]>([]);
  const [renderBusy, setRenderBusy] = useState(false);
  const [renderNotice, setRenderNotice] = useState<string | null>(null);
  const renderCancelRef = useRef<{ cancelled: boolean } | null>(null);

  useEffect(() => {
    if (renderSignal && renderSignal > 0) {
      setRenderPanelOpen(true);
    }
  }, [renderSignal]);
  const [videoMode, setVideoMode] = useState<VideoMode>("orbit");
  const [videoSize, setVideoSize] = useState<VideoSizeKey>("720p");
  const [videoBusy, setVideoBusy] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);
  const [videoNotice, setVideoNotice] = useState<string | null>(null);
  const videoCameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const [twoPoint, setTwoPoint] = useState(false);
  const [projection, setProjection] = useState<"perspective" | "ortho">(
    "perspective"
  );
  const projectionRef = useRef<"perspective" | "ortho">("perspective");

  const assetFromDrag = (event: ReactDragEvent<HTMLElement>): VfAsset | null => {
    const direct = event.dataTransfer.getData("application/x-vf-asset");
    const text = event.dataTransfer.getData("text/plain");
    const assetId =
      direct ||
      (text.startsWith("vf-asset:") ? text.slice("vf-asset:".length) : "") ||
      getDraggedAssetId();
    return assetId ? assets.find((asset) => asset.id === assetId) ?? null : null;
  };

  const isAssetDrag = (event: ReactDragEvent<HTMLElement>): boolean => {
    if (getDraggedAssetId()) return true;
    return Array.from(event.dataTransfer.types).includes(
      "application/x-vf-asset"
    );
  };

  const clearDragGhost = () => {
    const ghost = dragGhostRef.current;
    if (!ghost) return;
    ghost.disposed = true;
    sceneRef.current?.remove(ghost.group);
    ghost.group.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
      }
    });
    ghost.material.dispose();
    dragGhostRef.current = null;
    dragCandidateRef.current = null;
  };

  const ensureDragGhost = (asset: VfAsset) => {
    const current = dragGhostRef.current;
    if (current?.assetId === asset.id) return current;
    clearDragGhost();
    const scene = sceneRef.current;
    if (!scene) return null;
    const material = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      emissive: 0x3b82f6,
      emissiveIntensity: 0.18,
      roughness: 0.55,
      metalness: 0.05,
      transparent: true,
      opacity: 0.33,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const group = new THREE.Group();
    group.visible = false;
    group.renderOrder = 999;
    group.userData.editorHelper = true;
    scene.add(group);
    const ghost = {
      assetId: asset.id,
      group,
      material,
      disposed: false,
      ready: false,
    };
    dragGhostRef.current = ghost;

    const previewItem: VfItem = {
      id: "__drag-preview__",
      catalogId: "imported",
      assetId: asset.id,
      name: asset.name,
      x: 0,
      y: 0,
      rotation: 0,
      width: mmToUnits(asset.widthMm),
      depth: mmToUnits(asset.depthMm),
      height: mmToUnits(asset.heightMm),
      color: "#8d9199",
      accent: "#5c636e",
      elevation: 0,
    };
    void createAssetInstance(previewItem)
      .then((instance) => {
        if (ghost.disposed) {
          instance.traverse((child) => {
            if (child instanceof THREE.Mesh) {
              child.geometry.dispose();
              if (Array.isArray(child.material)) {
                child.material.forEach((entry) => entry.dispose());
              } else {
                child.material.dispose();
              }
            }
          });
          return;
        }
        instance.position.set(0, 0, 0);
        instance.rotation.set(0, 0, 0);
        instance.traverse((child) => {
          if (!(child instanceof THREE.Mesh)) return;
          const original = child.material;
          if (Array.isArray(original)) {
            original.forEach((entry) => entry.dispose());
          } else {
            original.dispose();
          }
          child.material = material;
          child.castShadow = false;
          child.receiveShadow = false;
          child.renderOrder = 999;
          child.raycast = () => undefined;
        });
        group.add(instance);
        ghost.ready = true;
        group.visible = true;
      })
      .catch(() => {
        // 素材加载失败时不显示方块，保持空幽灵；项目仍可正常拖放。
      });
    return ghost;
  };

  const groundPointFromDrag = (
    event: ReactDragEvent<HTMLElement>
  ): { x: number; z: number } | null => {
    const renderer = rendererRef.current;
    const camera = cameraRef.current;
    if (!renderer || !camera) return null;
    const rect = renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const ndc = new THREE.Vector2(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1
    );
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(ndc, camera);
    const point = new THREE.Vector3();
    const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.04);
    if (!raycaster.ray.intersectPlane(floorPlane, point)) return null;
    return { x: point.x, z: point.z };
  };

  const snapDragCandidate = (
    asset: VfAsset,
    point: { x: number; z: number }
  ): NonNullable<typeof dragCandidateRef.current> => {
    let x = Math.round(point.x / DRAG_SNAP_GRID) * DRAG_SNAP_GRID;
    let y = Math.round(point.z / DRAG_SNAP_GRID) * DRAG_SNAP_GRID;
    let rotation = 0;
    const panel = isCleanroomPanelItem(asset);
    const passBox = isPassBoxItem(asset);
    const window = isCleanroomWindowItem(asset);
    const elevation = passBox
      ? PASS_BOX_DROP_ELEVATION
      : window
        ? 100
        : 0;

    // 彩钢板与观察窗/传递窗互吸到同一中心，便于直接形成嵌墙关系。
    if (panel || passBox || window) {
      let best: { item: VfItem; distance: number } | null = null;
      for (const item of project.items) {
        const paired =
          (panel && (isPassBoxItem(item) || isCleanroomWindowItem(item))) ||
          ((passBox || window) && isCleanroomPanelItem(item));
        if (!paired) continue;
        const distance = Math.hypot(item.x - x, item.y - y);
        if (distance <= 80 && (!best || distance < best.distance)) {
          best = { item, distance };
        }
      }
      if (best) {
        x = best.item.x;
        y = best.item.y;
        rotation = best.item.rotation;
      }
    }

    const candidate: VfItem = {
      id: "__drag-preview__",
      catalogId: "imported",
      assetId: asset.id,
      name: asset.name,
      x,
      y,
      rotation,
      width: mmToUnits(asset.widthMm),
      depth: mmToUnits(asset.depthMm),
      height: mmToUnits(asset.heightMm),
      color: "#8d9199",
      accent: "#5c636e",
      elevation,
    };
    const clamped = clampItemPosition(candidate, project.walls);
    const finalCandidate: VfItem = { ...candidate, ...clamped };
    const overlap = project.items.some((item) =>
      itemsOverlap(finalCandidate, item)
    );
    return {
      assetId: asset.id,
      x: finalCandidate.x,
      y: finalCandidate.y,
      rotation: finalCandidate.rotation,
      elevation: finalCandidate.elevation ?? 0,
      overlap,
    };
  };

  const updateDragPreview = (event: ReactDragEvent<HTMLElement>) => {
    if (!isAssetDrag(event)) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
    const asset = assetFromDrag(event);
    if (!asset) return;
    const point = groundPointFromDrag(event);
    if (!point) return;
    const ghost = ensureDragGhost(asset);
    if (!ghost) return;
    const candidate = snapDragCandidate(asset, point);
    const color = candidate.overlap ? 0xef4444 : 0x3b82f6;
    ghost.material.color.setHex(color);
    ghost.material.emissive.setHex(color);
    ghost.group.position.set(
      candidate.x,
      0.04 + candidate.elevation,
      candidate.y
    );
    ghost.group.rotation.y = candidate.rotation;
    ghost.group.visible = true;
    dragCandidateRef.current = candidate;
  };

  const finishDrag = () => {
    clearDragGhost();
    setDraggedAssetId(null);
  };

  useEffect(() => {
    const onDragEnd = () => finishDrag();
    window.addEventListener("dragend", onDragEnd);
    return () => {
      window.removeEventListener("dragend", onDragEnd);
      clearDragGhost();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let alive = true;

    const width = Math.max(1, mount.clientWidth);
    const height = Math.max(1, mount.clientHeight);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#090f17");
    scene.fog = new THREE.Fog("#090f17", 2200, 9000);

    const perspCamera = new THREE.PerspectiveCamera(
      42,
      width / height,
      1,
      30000
    );
    perspCamera.position.set(700, 650, 900);
    perspCamera.rotation.order = "YXZ";
    const orthoCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 30000);
    orthoCamera.position.copy(perspCamera.position);
    const camera = perspCamera;

    const quality = project.meta.renderQuality ?? "medium";
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    const maxPixelRatio =
      quality === "low" ? 1 : quality === "medium" ? 1.5 : 2;
    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, maxPixelRatio)
    );
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = quality !== "low";
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(renderer.domElement);
    renderer.domElement.style.touchAction = "none";

    const roomPmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new RoomEnvironment();
    const roomEnv = roomPmrem.fromScene(envScene, 0.04).texture;
    roomPmrem.dispose();
    roomEnvRef.current = roomEnv;
    environmentRef.current = project.lighting.environment;
    backgroundVisibleRef.current = project.lighting.showEnvironmentBackground;
    scene.environment = roomEnv;

    const rgbeLoader = new RGBELoader();
    rgbeLoader.load(
      "/hdr/studio_small_09_1k.hdr",
      (texture) => {
        texture.mapping = THREE.EquirectangularReflectionMapping;
        const hdrPmrem = new THREE.PMREMGenerator(renderer);
        const hdrEnv = hdrPmrem.fromEquirectangular(texture).texture;
        hdrPmrem.dispose();
        if (!alive) {
          hdrEnv.dispose();
          texture.dispose();
          return;
        }
        hdrEnvRef.current = hdrEnv;
        hdrBackgroundRef.current = texture;
        if (environmentRef.current === "studio") {
          scene.environment = hdrEnv;
          if (backgroundVisibleRef.current) {
            scene.background = texture;
          }
        }
      }
    );

    const exrLoader = new EXRLoader();
    exrLoader.load(
      "/hdr/studio_small_09_1k.exr",
      (texture) => {
        texture.mapping = THREE.EquirectangularReflectionMapping;
        const exrPmrem = new THREE.PMREMGenerator(renderer);
        const exrEnv = exrPmrem.fromEquirectangular(texture).texture;
        exrPmrem.dispose();
        if (!alive) {
          exrEnv.dispose();
          texture.dispose();
          return;
        }
        exrEnvRef.current = exrEnv;
        exrBackgroundRef.current = texture;
        if (environmentRef.current === "studio-exr") {
          scene.environment = exrEnv;
          if (backgroundVisibleRef.current) {
            scene.background = texture;
          }
        }
      }
    );

    const composer = new EffectComposer(renderer);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(width, height);
    const renderPass = new RenderPass(scene, camera);
    renderPassRef.current = renderPass;
    composer.addPass(renderPass);
    if (quality === "high") {
      const ssao = new SSAOPass(scene, camera, width, height);
      ssao.kernelRadius = 8;
      ssao.minDistance = 0.5;
      ssao.maxDistance = 20;
      ssaoPassRef.current = ssao;
      composer.addPass(ssao);
    }
    const bloom = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      quality === "high" ? 0.14 : 0.08,
      0.35,
      0.9
    );
    composer.addPass(bloom);
    composer.addPass(new SMAAPass());
    composer.addPass(new OutputPass());
    composerRef.current = composer;
    bloomRef.current = bloom;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.screenSpacePanning = true;
    controls.zoomToCursor = true;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.minDistance = 40;
    controls.maxDistance = 12000;
    controls.mouseButtons.LEFT = null;
    controls.mouseButtons.MIDDLE = THREE.MOUSE.PAN;
    controls.mouseButtons.RIGHT = THREE.MOUSE.ROTATE;

    const transform = new TransformControls(camera, renderer.domElement);
    transform.setSize(0.8);
    transform.setSpace("world");
    transform.setTranslationSnap(10);
    transform.setRotationSnap(Math.PI / 12);
    transform.showY = false;
    const transformHelper = transform.getHelper();
    transformHelperRef.current = transformHelper;
    scene.add(transformHelper);
    transformRef.current = transform;
    const multiPivot = new THREE.Group();
    multiPivot.visible = false;
    scene.add(multiPivot);
    multiPivotRef.current = multiPivot;

    let transformHistory = false;
    const onTransformChange = () => {
      const object = transform.object;
      if (!object) return;
      if (!transformHistory) {
        transformHistory = true;
        onBeginItemEditRef.current();
      }
      const wallPlane = wallMountedPlaneRef.current;
      if (
        wallPlane &&
        object.userData.itemId === wallPlane.item.id &&
        transform.mode === "translate"
      ) {
        const panel = wallPlane.panel;
        const panelElevation = panel.elevation ?? 0;
        const cos = Math.cos(panel.rotation);
        const sin = Math.sin(panel.rotation);
        const dx = object.position.x - panel.x;
        const dz = object.position.z - panel.y;
        const localX = cos * dx - sin * dz;
        const localY = object.position.y - 0.04 - panelElevation;
        object.position.x = panel.x + cos * localX;
        object.position.z = panel.y - sin * localX;
        object.position.y = 0.04 + panelElevation + Math.max(0, localY);
        // 只允许在板面 X/Y 平面滑动，深度始终落在板面上。
      }
      const start = multiDragStartRef.current;
      if (object === multiPivot && start) {
        if (transform.mode === "rotate") {
          const delta = multiPivot.rotation.y - start.pivotRotation;
          const cos = Math.cos(delta);
          const sin = Math.sin(delta);
          for (const item of start.items) {
            const group = itemGroupsRef.current.get(item.id);
            if (!group) continue;
            const ox = item.x - start.pivotX;
            const oz = item.z - start.pivotZ;
            group.position.x = start.pivotX + cos * ox + sin * oz;
            group.position.z = start.pivotZ - sin * ox + cos * oz;
            group.rotation.y = item.rotation + delta;
          }
        } else {
          const dx = multiPivot.position.x - start.pivotX;
          const dz = multiPivot.position.z - start.pivotZ;
          for (const item of start.items) {
            const group = itemGroupsRef.current.get(item.id);
            if (!group) continue;
            group.position.x = item.x + dx;
            group.position.z = item.z + dz;
          }
        }
      }
    };
    const onTransformDragging = (event: { value: unknown }) => {
      const dragging = Boolean(event.value);
      controls.enabled = !dragging;
      if (dragging) {
        transformHistory = false;
        singleDragStartRef.current = null;
        if (transform.object === multiPivot) {
          const items: Array<{
            id: string;
            x: number;
            z: number;
            rotation: number;
          }> = [];
          for (const id of selectedItemIdsRef.current) {
            const group = itemGroupsRef.current.get(id);
            if (!group) continue;
            items.push({
              id,
              x: group.position.x,
              z: group.position.z,
              rotation: group.rotation.y,
            });
          }
          multiDragStartRef.current = {
            items,
            pivotX: multiPivot.position.x,
            pivotZ: multiPivot.position.z,
            pivotRotation: multiPivot.rotation.y,
          };
        } else {
          multiDragStartRef.current = null;
          const singleObject = transform.object;
          if (
            singleObject &&
            typeof singleObject.userData.itemId === "string"
          ) {
            singleDragStartRef.current = {
              id: singleObject.userData.itemId,
              x: singleObject.position.x,
              y: singleObject.position.y,
              z: singleObject.position.z,
              rotation: singleObject.rotation.y,
            };
          } else {
            singleDragStartRef.current = null;
          }
        }
        return;
      }
      const object = transform.object;
      const start = multiDragStartRef.current;
      let accepted = true;
      if (
        transformHistory &&
        object === multiPivot &&
        start &&
        start.items.length > 0
      ) {
        const updates: Array<{
          id: string;
          x: number;
          y: number;
          rotation: number;
        }> = [];
        if (transform.mode === "rotate") {
          const delta = multiPivot.rotation.y - start.pivotRotation;
          const cos = Math.cos(delta);
          const sin = Math.sin(delta);
          for (const item of start.items) {
            const ox = item.x - start.pivotX;
            const oz = item.z - start.pivotZ;
            updates.push({
              id: item.id,
              x: start.pivotX + cos * ox + sin * oz,
              y: start.pivotZ - sin * ox + cos * oz,
              rotation: item.rotation + delta,
            });
          }
        } else {
          const dx = multiPivot.position.x - start.pivotX;
          const dz = multiPivot.position.z - start.pivotZ;
          for (const item of start.items) {
            updates.push({
              id: item.id,
              x: Math.round((item.x + dx) / 10) * 10,
              y: Math.round((item.z + dz) / 10) * 10,
              rotation: item.rotation,
            });
          }
        }
        accepted = onUpdateItemsRef.current(updates);
        if (!accepted) {
          for (const item of start.items) {
            const group = itemGroupsRef.current.get(item.id);
            if (!group) continue;
            group.position.x = item.x;
            group.position.z = item.z;
            group.rotation.y = item.rotation;
          }
        }
        multiDragStartRef.current = null;
      } else if (
        transformHistory &&
        object &&
        typeof object.userData.itemId === "string"
      ) {
        const mode = transform.mode;
        if (mode === "rotate") {
          const rotationStep = Math.PI / 12;
          const rotation =
            ((Math.round(object.rotation.y / rotationStep) * rotationStep) %
              (Math.PI * 2) +
              Math.PI * 2) %
            (Math.PI * 2);
          accepted = onUpdateItemRef.current(object.userData.itemId, {
            rotation,
          });
        } else {
          const wallPlane = wallMountedPlaneRef.current;
          const isWallMounted =
            wallPlane &&
            object.userData.itemId === wallPlane.item.id &&
            transform.mode === "translate";
          const snap = 10;
          accepted = onUpdateItemRef.current(object.userData.itemId, {
            x: Math.round(object.position.x / snap) * snap,
            y: Math.round(object.position.z / snap) * snap,
            ...(isWallMounted
              ? {
                  elevation:
                    Math.round(
                      (Math.max(0, object.position.y - 0.04) / snap)
                    ) * snap,
                }
              : {}),
          });
        }
        if (!accepted && singleDragStartRef.current) {
          object.position.x = singleDragStartRef.current.x;
          object.position.y = singleDragStartRef.current.y;
          object.position.z = singleDragStartRef.current.z;
          object.rotation.y = singleDragStartRef.current.rotation;
        }
      }
      singleDragStartRef.current = null;
      const hadHistory = transformHistory;
      transformHistory = false;
      if (hadHistory && accepted) {
        transform.detach();
        multiPivot.visible = false;
      }
    };
    transform.addEventListener("objectChange", onTransformChange);
    transform.addEventListener("dragging-changed", onTransformDragging);

    const onGizmoHover = () => {
      if (modeRef.current === "walk") return;
      renderer.domElement.style.cursor = transform.axis ? "grab" : "default";
    };
    renderer.domElement.addEventListener("pointermove", onGizmoHover);

    const hemi = new THREE.HemisphereLight(0xd7e8ff, 0x141b24, 1.4);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffffff, 2.4);
    sun.position.set(700, 1200, 500);
    sun.castShadow = quality !== "low";
    sun.shadow.mapSize.set(quality === "high" ? 2048 : 1024, quality === "high" ? 2048 : 1024);
    sun.shadow.camera.left = -2200;
    sun.shadow.camera.right = 2200;
    sun.shadow.camera.top = 2200;
    sun.shadow.camera.bottom = -2200;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 5000;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 1.5;
    scene.add(sun);

    const fill = new THREE.DirectionalLight(0x7aa8ff, 0.7);
    fill.position.set(-600, 500, -400);
    scene.add(fill);

    const grid = new THREE.GridHelper(6000, 120, 0x1c2634, 0x111a26);
    grid.position.y = -5;
    gridRef.current = grid;
    scene.add(grid);

    const content = new THREE.Group();
    scene.add(content);

    sceneRef.current = scene;
    cameraRef.current = camera;
    perspCameraRef.current = perspCamera;
    orthoCameraRef.current = orthoCamera;
    controlsRef.current = controls;
    contentRef.current = content;
    rendererRef.current = renderer;
    hemiRef.current = hemi;
    sunRef.current = sun;
    fillRef.current = fill;

    const activeCamera = (): THREE.Camera => cameraRef.current ?? camera;

    const isVisible = (object: THREE.Object3D): boolean => {
      let node: THREE.Object3D | null = object;
      while (node) {
        if (!node.visible) return false;
        node = node.parent;
      }
      return true;
    };

    const selectItemsInScreenBox = (
      minX: number,
      minY: number,
      maxX: number,
      maxY: number
    ) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const ids: string[] = [];
      const vector = new THREE.Vector3();
      for (const [id, group] of itemGroupsRef.current) {
        if (!isVisible(group)) continue;
        const box = new THREE.Box3().setFromObject(group);
        if (box.isEmpty()) continue;
        let itemMinX = Infinity;
        let itemMinY = Infinity;
        let itemMaxX = -Infinity;
        let itemMaxY = -Infinity;
        for (const x of [box.min.x, box.max.x]) {
          for (const y of [box.min.y, box.max.y]) {
            for (const z of [box.min.z, box.max.z]) {
              vector.set(x, y, z).project(activeCamera());
              const screenX = (vector.x * 0.5 + 0.5) * rect.width;
              const screenY = (-vector.y * 0.5 + 0.5) * rect.height;
              itemMinX = Math.min(itemMinX, screenX);
              itemMinY = Math.min(itemMinY, screenY);
              itemMaxX = Math.max(itemMaxX, screenX);
              itemMaxY = Math.max(itemMaxY, screenY);
            }
          }
        }
        if (
          !(
            itemMaxX < minX ||
            itemMinX > maxX ||
            itemMaxY < minY ||
            itemMinY > maxY
          )
        ) {
          ids.push(id);
        }
      }
      onSelectItemsRef.current(ids, true);
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.button === 1) {
        // 阻止 Chromium 的中键自动滚动，让中键专用于平移。
        event.preventDefault();
      }
      if (
        modeRef.current === "orbit" &&
        event.shiftKey &&
        !transform.axis
      ) {
        const rect = renderer.domElement.getBoundingClientRect();
        boxSelectRef.current = {
          startX: event.clientX - rect.left,
          startY: event.clientY - rect.top,
          currentX: event.clientX - rect.left,
          currentY: event.clientY - rect.top,
          moved: false,
        };
        suppressClickRef.current = false;
        setBoxSelectRect(null);
        controls.enabled = false;
        return;
      }
      if (modeRef.current === "orbit") {
        suppressClickRef.current = false;
        pointerStartRef.current = { x: event.clientX, y: event.clientY };
        dragDistanceRef.current = 0;
        return;
      }
      if (modeRef.current !== "walk") return;
      draggingRef.current = true;
      lastPointerRef.current = { x: event.clientX, y: event.clientY };
      renderer.domElement.style.cursor = "grabbing";
      try {
        renderer.domElement.setPointerCapture(event.pointerId);
      } catch {
        // ignore synthetic capture failures
      }
    };
    const onPointerMove = (event: PointerEvent) => {
      if (boxSelectRef.current) {
        const rect = renderer.domElement.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        const box = boxSelectRef.current;
        box.currentX = x;
        box.currentY = y;
        if (Math.hypot(x - box.startX, y - box.startY) > 4) {
          box.moved = true;
        }
        if (box.moved) {
          setBoxSelectRect({
            x: Math.min(box.startX, x),
            y: Math.min(box.startY, y),
            width: Math.abs(x - box.startX),
            height: Math.abs(y - box.startY),
          });
        }
        return;
      }
      if (modeRef.current === "orbit") {
        const start = pointerStartRef.current;
        if (start) {
          dragDistanceRef.current = Math.max(
            dragDistanceRef.current,
            Math.hypot(event.clientX - start.x, event.clientY - start.y)
          );
        }
        return;
      }
      if (modeRef.current !== "walk" || !draggingRef.current) return;
      const dx = event.clientX - lastPointerRef.current.x;
      const dy = event.clientY - lastPointerRef.current.y;
      lastPointerRef.current = { x: event.clientX, y: event.clientY };
      camera.rotation.y -= dx * 0.0035;
      camera.rotation.x = Math.max(
        -1.15,
        Math.min(1.15, camera.rotation.x - dy * 0.0035)
      );
    };
    const onPointerUp = (event: PointerEvent) => {
      if (boxSelectRef.current) {
        const box = boxSelectRef.current;
        boxSelectRef.current = null;
        setBoxSelectRect(null);
        controls.enabled = true;
        if (box.moved) {
          suppressClickRef.current = true;
          const minX = Math.min(box.startX, box.currentX);
          const maxX = Math.max(box.startX, box.currentX);
          const minY = Math.min(box.startY, box.currentY);
          const maxY = Math.max(box.startY, box.currentY);
          selectItemsInScreenBox(minX, minY, maxX, maxY);
        }
        return;
      }
      pointerStartRef.current = null;
      draggingRef.current = false;
      if (modeRef.current === "walk") {
        renderer.domElement.style.cursor = "grab";
      }
      if (renderer.domElement.hasPointerCapture(event.pointerId)) {
        renderer.domElement.releasePointerCapture(event.pointerId);
      }
    };

    const raycaster = new THREE.Raycaster();
    const onClick = (event: MouseEvent) => {
      if (suppressClickRef.current) {
        suppressClickRef.current = false;
        return;
      }
      if (modeRef.current !== "orbit" || dragDistanceRef.current > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const ndc = new THREE.Vector2(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1
      );
      raycaster.setFromCamera(ndc, activeCamera());
      const hits = raycaster.intersectObjects(content.children, true);
      for (const hit of hits) {
        if (!isVisible(hit.object)) continue;
        let node: THREE.Object3D | null = hit.object;
        while (node) {
          if (typeof node.userData.itemId === "string") {
            onSelectItemRef.current(
              node.userData.itemId,
              event.shiftKey
            );
            return;
          }
          if (typeof node.userData.openingId === "string") {
            onSelectOpeningRef.current(node.userData.openingId);
            return;
          }
          if (typeof node.userData.lightId === "string") {
            onSelectLightRef.current(node.userData.lightId);
            return;
          }
          if (typeof node.userData.wallId === "string") {
            onSelectWallRef.current(node.userData.wallId);
            return;
          }
          node = node.parent;
        }
        break;
      }
      onSelectWallRef.current(null);
      onSelectItemRef.current(null);
      onSelectOpeningRef.current(null);
      onSelectLightRef.current(null);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.key === "Escape") {
        setMode("orbit");
        return;
      }
      const key = event.key.toLowerCase();
      if (key === "w" || key === "a" || key === "s" || key === "d") {
        keysRef.current.add(key);
      }
      if (key === "shift") keysRef.current.add("shift");
    };
    const onKeyUp = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (key === "w" || key === "a" || key === "s" || key === "d") {
        keysRef.current.delete(key);
      }
      if (key === "shift") keysRef.current.delete("shift");
    };
    const onBlur = () => {
      keysRef.current.clear();
      draggingRef.current = false;
      if (boxSelectRef.current) {
        boxSelectRef.current = null;
        setBoxSelectRect(null);
        controls.enabled = true;
      }
    };
    const onMouseDown = (event: MouseEvent) => {
      if (event.button === 1) event.preventDefault();
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerup", onPointerUp);
    renderer.domElement.addEventListener("pointercancel", onPointerUp);
    renderer.domElement.addEventListener("mousedown", onMouseDown);
    renderer.domElement.addEventListener("click", onClick);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);

    const resize = () => {
      const w = Math.max(1, mount.clientWidth);
      const h = Math.max(1, mount.clientHeight);
      renderer.setSize(w, h);
      composer.setPixelRatio(renderer.getPixelRatio());
      composer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const persp = perspCameraRef.current;
      persp?.updateProjectionMatrix();
      const ortho = orthoCameraRef.current;
      if (ortho) {
        const halfHeight = Math.max(1, (ortho.top - ortho.bottom) / 2);
        ortho.left = -halfHeight * (w / h);
        ortho.right = halfHeight * (w / h);
        ortho.top = halfHeight;
        ortho.bottom = -halfHeight;
        ortho.updateProjectionMatrix();
      }
    };
    const observer = new ResizeObserver(resize);
    observer.observe(mount);

    const clock = new THREE.Clock();
    const forward = new THREE.Vector3();
    const right = new THREE.Vector3();
    const move = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    const eyeHeight = mmToUnits(1600);
    const ghostWallMaterial = new THREE.MeshStandardMaterial({
      color: 0xf2f6fb,
      roughness: 0.86,
      metalness: 0,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const updateCutaway = () => {
      const center = buildingCenterRef.current;
      const cam = videoCameraRef.current ?? activeCamera();
      const hideNear =
        !renderSolidWallsRef.current &&
        cutawayRef.current &&
        modeRef.current === "orbit";
      for (const entry of wallGroupsRef.current) {
        const cameraSide =
          (cam.position.x - entry.mx) * entry.nx +
          (cam.position.z - entry.mz) * entry.nz;
        const centerSide =
          (center.x - entry.mx) * entry.nx +
          (center.z - entry.mz) * entry.nz;
        const hidden = hideNear && cameraSide * centerSide < 0;
        if (entry.ghosted === hidden) continue;
        entry.ghosted = hidden;
        entry.group.traverse((object) => {
          if (!(object instanceof THREE.Mesh)) return;
          if (!object.userData.vfWallOriginalMaterial) {
            object.userData.vfWallOriginalMaterial = object.material;
            object.userData.vfWallOriginalCastShadow = object.castShadow;
          }
          const original = object.userData.vfWallOriginalMaterial as
            | THREE.Material
            | THREE.Material[];
          if (hidden) {
            object.material = Array.isArray(original)
              ? original.map(() => ghostWallMaterial)
              : ghostWallMaterial;
            object.castShadow = false;
          } else {
            object.material = original;
            object.castShadow =
              object.userData.vfWallOriginalCastShadow === true;
          }
        });
      }
      const cameraAboveCeiling =
        cam.position.y >
        Math.max(1, mmToUnits(project.meta.floorHeight) || 280) - 0.45;
      for (const ceiling of ceilingMeshesRef.current) {
        ceiling.visible = !hideNear || !cameraAboveCeiling;
      }
    };
    updateCutawayRef.current = updateCutaway;

    renderer.setAnimationLoop(() => {
      const dt = Math.min(clock.getDelta(), 0.05);
      if (modeRef.current === "walk") {
        camera.getWorldDirection(forward);
        forward.y = 0;
        if (forward.lengthSq() < 1e-6) forward.set(0, 0, -1);
        forward.normalize();
        right.crossVectors(forward, up).normalize();
        move.set(0, 0, 0);
        const keys = keysRef.current;
        if (keys.has("w")) move.add(forward);
        if (keys.has("s")) move.sub(forward);
        if (keys.has("d")) move.add(right);
        if (keys.has("a")) move.sub(right);
        if (move.lengthSq() > 0) {
          move.normalize().multiplyScalar((keys.has("shift") ? 320 : 170) * dt);
          const segments = collisionSegments(
            wallsRef.current,
            openingsRef.current
          );
          const threshold = wallThicknessRef.current / 2 + 9;
          const collides = (x: number, z: number) =>
            segments.some(
              (segment) =>
                distanceToSegment(
                  x,
                  z,
                  segment.x1,
                  segment.y1,
                  segment.x2,
                  segment.y2
                ) < threshold
            );
          const nextX = camera.position.x + move.x;
          const nextZ = camera.position.z + move.z;
          if (!collides(nextX, camera.position.z)) {
            camera.position.x = nextX;
          }
          if (!collides(camera.position.x, nextZ)) {
            camera.position.z = nextZ;
          }
        }
        camera.position.y = eyeHeight;
      } else {
        controls.update();
      }
      updateCutaway();
      if (quality === "low") {
        renderer.render(scene, videoCameraRef.current ?? activeCamera());
      } else {
        composer.render();
      }
    });

    return () => {
      alive = false;
      observer.disconnect();
      renderer.setAnimationLoop(null);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointercancel", onPointerUp);
      renderer.domElement.removeEventListener("mousedown", onMouseDown);
      renderer.domElement.removeEventListener("click", onClick);
      renderer.domElement.removeEventListener("pointermove", onGizmoHover);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      transform.removeEventListener("objectChange", onTransformChange);
      transform.removeEventListener("dragging-changed", onTransformDragging);
      transform.detach();
      transform.dispose();
      scene.remove(transformHelper);
      scene.remove(multiPivot);
      transformRef.current = null;
      transformHelperRef.current = null;
      gridRef.current = null;
      multiPivotRef.current = null;
      multiDragStartRef.current = null;
      itemGroupsRef.current.clear();
      selectionRingsRef.current = [];
      controls.dispose();
      composer.dispose();
      bloom.dispose();
      roomEnvRef.current?.dispose();
      hdrEnvRef.current?.dispose();
      hdrBackgroundRef.current?.dispose();
      exrEnvRef.current?.dispose();
      exrBackgroundRef.current?.dispose();
      roomEnvRef.current = null;
      hdrEnvRef.current = null;
      hdrBackgroundRef.current = null;
      exrEnvRef.current = null;
      exrBackgroundRef.current = null;
      content.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.geometry.dispose();
          if (Array.isArray(child.material)) {
            child.material.forEach((material) => material.dispose());
          } else {
            child.material.dispose();
          }
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentElement === mount) {
        mount.removeChild(renderer.domElement);
      }
      scene.clear();
      sceneRef.current = null;
      cameraRef.current = null;
      perspCameraRef.current = null;
      orthoCameraRef.current = null;
      renderPassRef.current = null;
      ssaoPassRef.current = null;
      controlsRef.current = null;
      contentRef.current = null;
      rendererRef.current = null;
      composerRef.current = null;
      bloomRef.current = null;
      hemiRef.current = null;
      sunRef.current = null;
      fillRef.current = null;
    };
  }, []);

  const syncGizmo = () => {
    const transform = transformRef.current;
    const setRingVisible = (visible: boolean) => {
      for (const ring of selectionRingsRef.current) {
        ring.visible = visible;
      }
    };
    const configure = (wallMounted = false) => {
      if (!transform) return;
      transform.setMode(gizmoMode);
      transform.setSpace(wallMounted ? "local" : "world");
      transform.setSize(wallMounted ? 1.15 : 0.8);
      if (gizmoMode === "translate") {
        transform.showX = true;
        transform.showY = wallMounted;
        transform.showZ = !wallMounted;
      } else {
        transform.showX = false;
        transform.showY = true;
        transform.showZ = false;
      }
    };
    if (!transform) return;
    const pivot = multiPivotRef.current;
    if (modeRef.current !== "orbit" || selectedItemIds.length === 0) {
      wallMountedPlaneRef.current = null;
      transform.detach();
      if (pivot) pivot.visible = false;
      setRingVisible(true);
      return;
    }
    if (selectedItemIds.length > 1) {
      wallMountedPlaneRef.current = null;
      if (!pivot) return;
      const groups = selectedItemIds
        .map((id) => itemGroupsRef.current.get(id))
        .filter((group): group is THREE.Group => Boolean(group));
      if (groups.length === 0) {
        transform.detach();
        pivot.visible = false;
        setRingVisible(true);
        return;
      }
      const center = groups.reduce(
        (sum, group) => {
          sum.x += group.position.x;
          sum.z += group.position.z;
          return sum;
        },
        { x: 0, z: 0 }
      );
      pivot.position.set(
        center.x / groups.length,
        0.04,
        center.z / groups.length
      );
      pivot.rotation.y = 0;
      pivot.visible = true;
      configure(false);
      if (transform.object !== pivot) transform.attach(pivot);
      setRingVisible(false);
      return;
    }
    const group = itemGroupsRef.current.get(selectedItemIds[0]);
    if (!group) {
      wallMountedPlaneRef.current = null;
      transform.detach();
      if (pivot) pivot.visible = false;
      setRingVisible(true);
      return;
    }
    const selectedItem = project.items.find(
      (item) => item.id === selectedItemIds[0]
    );
    let wallPanel: VfItem | undefined;
    if (
      selectedItem &&
      (isCleanroomWindowItem(selectedItem) || isPassBoxItem(selectedItem))
    ) {
      wallPanel = project.items
        .filter(
          (item) =>
            isCleanroomPanelItem(item) &&
            itemFootprintsOverlap(item, selectedItem, 0)
        )
        .sort(
          (a, b) =>
            Math.hypot(a.x - selectedItem.x, a.y - selectedItem.y) -
            Math.hypot(b.x - selectedItem.x, b.y - selectedItem.y)
        )[0];
    }
    wallMountedPlaneRef.current =
      selectedItem && wallPanel
        ? { panel: wallPanel, item: selectedItem }
        : null;
    if (pivot) pivot.visible = false;
    configure(Boolean(wallPanel));
    if (transform.object !== group) transform.attach(group);
    setRingVisible(false);
  };

  useEffect(() => {
    onSelectWallRef.current = onSelectWall;
    onSelectItemRef.current = onSelectItem;
    onSelectItemsRef.current = onSelectItems;
    onSelectOpeningRef.current = onSelectOpening;
    onSelectLightRef.current = onSelectLight;
    onUpdateItemRef.current = onUpdateItem;
    onUpdateItemsRef.current = onUpdateItems;
    onBeginItemEditRef.current = onBeginItemEdit;
  }, [
    onSelectWall,
    onSelectItem,
    onSelectItems,
    onSelectOpening,
    onSelectLight,
    onUpdateItem,
    onUpdateItems,
    onBeginItemEdit,
  ]);

  useEffect(() => {
    selectedItemIdsRef.current = selectedItemIds;
  }, [selectedItemIds]);

  useEffect(() => {
    syncGizmo();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, selectedItemIds, gizmoMode, project.items]);

  useEffect(() => {
    cutawayRef.current = cutaway;
  }, [cutaway]);

  useEffect(() => {
    const renderer = rendererRef.current;
    const hemi = hemiRef.current;
    const sun = sunRef.current;
    const fill = fillRef.current;
    if (!renderer || !hemi || !sun || !fill) return;

    const {
      exposure,
      ambient,
      sun: sunIntensity,
      warmth,
      ibl,
    } = project.lighting;
    renderer.toneMappingExposure = exposure;
    hemi.intensity = ambient;
    sun.intensity = sunIntensity;
    if (sceneRef.current) {
      sceneRef.current.environmentIntensity = ibl;
    }

    const t = Math.max(0, Math.min(1, (warmth + 1) / 2));
    const warm = new THREE.Color("#ffd2a1");
    const cool = new THREE.Color("#bcd8ff");
    sun.color.lerpColors(cool, warm, t);
    fill.color.lerpColors(warm, cool, t);
  }, [project.lighting]);

  useEffect(() => {
    environmentRef.current = project.lighting.environment;
    const scene = sceneRef.current;
    if (!scene) return;
    if (
      project.lighting.environment === "procedural" &&
      roomEnvRef.current
    ) {
      scene.environment = roomEnvRef.current;
    } else if (
      project.lighting.environment === "studio" &&
      hdrEnvRef.current
    ) {
      scene.environment = hdrEnvRef.current;
    } else if (
      project.lighting.environment === "studio-exr" &&
      exrEnvRef.current
    ) {
      scene.environment = exrEnvRef.current;
    }
  }, [project.lighting.environment]);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    const rotation = THREE.MathUtils.degToRad(
      project.lighting.environmentRotation
    );
    scene.environmentRotation.y = rotation;
    scene.backgroundRotation.y = rotation;
    scene.backgroundIntensity = project.lighting.backgroundIntensity;
    scene.backgroundBlurriness = project.lighting.backgroundBlurriness;
    backgroundVisibleRef.current =
      project.lighting.showEnvironmentBackground;
    if (
      project.lighting.showEnvironmentBackground &&
      project.lighting.environment === "studio" &&
      hdrBackgroundRef.current
    ) {
      scene.background = hdrBackgroundRef.current;
    } else if (
      project.lighting.showEnvironmentBackground &&
      project.lighting.environment === "studio-exr" &&
      exrBackgroundRef.current
    ) {
      scene.background = exrBackgroundRef.current;
    } else {
      scene.background = new THREE.Color("#090f17");
    }
  }, [
    project.lighting.environmentRotation,
    project.lighting.showEnvironmentBackground,
    project.lighting.environment,
    project.lighting.backgroundIntensity,
    project.lighting.backgroundBlurriness,
  ]);

  useEffect(() => {
    const active = cameraRef.current;
    const controls = controlsRef.current;
    const renderer = rendererRef.current;
    const persp = perspCameraRef.current;
    if (!active || !controls || !renderer || !persp) return;
    if (mode === "walk" && !(active instanceof THREE.PerspectiveCamera)) {
      setMode("orbit");
      return;
    }
    modeRef.current = mode;
    const perspective =
      active instanceof THREE.PerspectiveCamera ? active : persp;

    if (mode === "walk") {
      orbitStateRef.current = {
        position: perspective.position.clone(),
        target: controls.target.clone(),
        fov: perspective.fov,
      };
      controls.enabled = false;
      perspective.fov = 62;
      perspective.updateProjectionMatrix();
      perspective.position.set(
        walkStartRef.current.x,
        mmToUnits(1600),
        walkStartRef.current.z
      );
      perspective.rotation.set(0, walkStartRef.current.yaw, 0, "YXZ");
      renderer.domElement.style.cursor = "grab";
    } else {
      controls.enabled = true;
      perspective.fov = orbitStateRef.current?.fov ?? 42;
      perspective.updateProjectionMatrix();
      if (orbitStateRef.current) {
        perspective.position.copy(orbitStateRef.current.position);
        controls.target.copy(orbitStateRef.current.target);
      }
      perspective.rotation.set(0, 0, 0, "YXZ");
      controls.update();
      renderer.domElement.style.cursor = "default";
      orbitStateRef.current = null;
    }

    const content = contentRef.current;
    content?.traverse((child) => {
      if (
        child instanceof THREE.Mesh &&
        child.userData.kind === "door-panel"
      ) {
        child.visible = mode !== "walk";
      }
    });
    if (mode === "walk") {
      keysRef.current.clear();
      transformRef.current?.detach();
      for (const ring of selectionRingsRef.current) {
        ring.visible = true;
      }
    } else {
      syncGizmo();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  useEffect(() => {
    const renderer = rendererRef.current;
    if (!renderer) return;
    if (!sectionEnabled || project.walls.length === 0) {
      renderer.clippingPlanes = [];
      return;
    }
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const wall of project.walls) {
      minZ = Math.min(minZ, wall.y1, wall.y2);
      maxZ = Math.max(maxZ, wall.y1, wall.y2);
    }
    if (!Number.isFinite(minZ) || !Number.isFinite(maxZ)) {
      renderer.clippingPlanes = [];
      return;
    }
    const cutZ = minZ + (maxZ - minZ) * sectionPosition;
    renderer.clippingPlanes = [
      new THREE.Plane(new THREE.Vector3(0, 0, -1), cutZ),
    ];
  }, [sectionEnabled, sectionPosition, project.walls]);

  useEffect(() => {
    const content = contentRef.current;
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!content || !camera || !controls) return;

    transformRef.current?.detach();
    selectionRingsRef.current = [];
    const itemGroups = new Map<string, THREE.Group>();
    itemGroupsRef.current = itemGroups;

    for (const child of [...content.children]) {
      content.remove(child);
      disposeObject(child);
    }

    const group = new THREE.Group();
    let cancelled = false;
    const wallHeight = Math.max(1, mmToUnits(project.meta.floorHeight) || 280);
    const wallThickness = Math.max(1, mmToUnits(project.meta.wallThickness) || 12);
    wallsRef.current = project.walls;
    openingsRef.current = project.openings;
    wallThicknessRef.current = wallThickness;
    wallGroupsRef.current = [];
    ceilingMeshesRef.current = [];

    const floorDef = getMaterialDef(project.finishes.floor);
    const ceilingDef = getMaterialDef(project.finishes.ceiling);
    const doorDef: VfMaterialDef = {
      id: "walnut-wood",
      name: "门胡桃木",
      color: "#ffffff",
      roughness: 0.58,
      metalness: 0,
      maps: {
        color: "/textures/door-walnut/color.jpg",
        normal: "/textures/door-walnut/normal.jpg",
        roughness: "/textures/door-walnut/roughness.jpg",
      },
      repeat: [1, 1.5],
    };
    const frameDef = getMaterialDef("metal-brushed");

    const wallMaterialCache = new Map<VfMaterialId, THREE.MeshStandardMaterial>();
    const getWallMaterial = (id: VfMaterialId) => {
      const cached = wallMaterialCache.get(id);
      if (cached) return cached;
      const def = getMaterialDef(id);
      const material = new THREE.MeshStandardMaterial({
        color: def.color,
        roughness: def.roughness,
        metalness: def.metalness,
        side: THREE.DoubleSide,
      });
      applyMaterialMaps(material, def);
      wallMaterialCache.set(id, material);
      return material;
    };
    const selectedWallMaterial = new THREE.MeshStandardMaterial({
      color: 0xffd166,
      roughness: 0.8,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    const floorMaterial = new THREE.MeshStandardMaterial({
      color: floorDef.color,
      roughness: floorDef.roughness,
      metalness: floorDef.metalness,
      side: THREE.DoubleSide,
    });
    const ceilingMaterial = showCeiling
      ? new THREE.MeshStandardMaterial({
          color: ceilingDef.color,
          roughness: ceilingDef.roughness,
          metalness: ceilingDef.metalness,
          side: THREE.DoubleSide,
        })
      : null;
    const skyTexture = loadTexture("/textures/glass-sky/color.jpg", true);
    const glassMaterial = new THREE.MeshBasicMaterial({
      map: skyTexture,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const doorMaterial = new THREE.MeshStandardMaterial({
      color: doorDef.color,
      roughness: doorDef.roughness,
      metalness: doorDef.metalness,
    });
    applyMaterialMaps(doorMaterial, doorDef);
    const selectedGlassMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xffd166,
      roughness: 0.12,
      metalness: 0,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const selectedDoorMaterial = new THREE.MeshStandardMaterial({
      color: 0xffd166,
      roughness: 0.72,
      metalness: 0.02,
    });
    const doorHandleMaterial = new THREE.MeshStandardMaterial({
      color: 0x2b3038,
      roughness: 0.3,
      metalness: 0.75,
    });
    const frameMaterial = new THREE.MeshStandardMaterial({
      color: 0x59616a,
      roughness: 0.42,
      metalness: 0.62,
    });
    applyMaterialMaps(frameMaterial, frameDef);
    const selectedFrameMaterial = new THREE.MeshStandardMaterial({
      color: 0xffd166,
      roughness: 0.6,
      metalness: 0.02,
    });

    applyMaterialMaps(floorMaterial, floorDef);
    if (ceilingMaterial) applyMaterialMaps(ceilingMaterial, ceilingDef);

    const addBox = (
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      bottom: number,
      top: number,
      thickness: number,
      material: THREE.Material,
      target: THREE.Group = group
    ) => {
      const dx = x2 - x1;
      const dz = y2 - y1;
      const length = Math.hypot(dx, dz);
      const h = top - bottom;
      if (length < 0.05 || h <= 0.05) return null;
      const geometry = new THREE.BoxGeometry(length, h, thickness);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set((x1 + x2) / 2, bottom + h / 2, (y1 + y2) / 2);
      mesh.rotation.y = -Math.atan2(dz, dx);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      target.add(mesh);
      return mesh;
    };

    const addOrientedBox = (
      width: number,
      height: number,
      depth: number,
      x: number,
      y: number,
      z: number,
      rotation: number,
      material: THREE.Material,
      target: THREE.Group,
      openingId: string
    ) => {
      if (width <= 0 || height <= 0 || depth <= 0) return null;
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(width, height, depth),
        material
      );
      mesh.position.set(x, y, z);
      mesh.rotation.y = rotation;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData.openingId = openingId;
      target.add(mesh);
      return mesh;
    };

    // Floors and ceilings from detected rooms.
    for (const room of project.rooms) {
      if (room.polygon.length < 3) continue;
      const shape = new THREE.Shape();
      room.polygon.forEach((point, index) => {
        if (index === 0) shape.moveTo(point.x, point.y);
        else shape.lineTo(point.x, point.y);
      });
      shape.closePath();
      const geometry = new THREE.ShapeGeometry(shape);
      const uv = geometry.attributes.uv;
      const minX = Math.min(...room.polygon.map((point) => point.x));
      const maxX = Math.max(...room.polygon.map((point) => point.x));
      const minY = Math.min(...room.polygon.map((point) => point.y));
      const maxY = Math.max(...room.polygon.map((point) => point.y));
      const spanX = maxX - minX || 1;
      const spanY = maxY - minY || 1;
      for (let index = 0; index < uv.count; index += 1) {
        uv.setXY(
          index,
          (uv.getX(index) - minX) / spanX,
          (uv.getY(index) - minY) / spanY
        );
      }
      uv.needsUpdate = true;
      const mesh = new THREE.Mesh(geometry, floorMaterial);
      mesh.rotation.x = Math.PI / 2;
      mesh.position.y = 0.04;
      mesh.receiveShadow = true;
      group.add(mesh);

      if (showCeiling && ceilingMaterial) {
        const ceiling = new THREE.Mesh(geometry.clone(), ceilingMaterial);
        ceiling.rotation.x = Math.PI / 2;
        ceiling.position.y = wallHeight - 0.4;
        ceiling.receiveShadow = true;
        ceilingMeshesRef.current.push(ceiling);
        group.add(ceiling);
      }
    }

    // Walls and opening pieces.
    const roomCenter =
      project.rooms.length > 0
        ? (() => {
            let x = 0;
            let y = 0;
            let count = 0;
            for (const room of project.rooms) {
              for (const point of room.polygon) {
                x += point.x;
                y += point.y;
                count += 1;
              }
            }
            return count > 0 ? { x: x / count, y: y / count } : null;
          })()
        : null;
    for (const wall of project.walls) {
      const selected = wall.id === selectedWallId;
      const currentWallHeight = Math.max(
        1,
        wall.height ?? mmToUnits(project.meta.floorHeight)
      );
      const currentWallThickness = Math.max(
        1,
        wall.thickness ?? mmToUnits(project.meta.wallThickness)
      );
      const material = selected
        ? selectedWallMaterial
        : getWallMaterial(wall.materialId ?? project.finishes.wall);
      const dx = wall.x2 - wall.x1;
      const dz = wall.y2 - wall.y1;
      const length = Math.hypot(dx, dz);
      const wallGroup = new THREE.Group();
      wallGroup.userData.kind = "wall";
      wallGroup.userData.wallId = wall.id;
      group.add(wallGroup);
      if (length > 0.001) {
        wallGroupsRef.current.push({
          group: wallGroup,
          mx: (wall.x1 + wall.x2) / 2,
          mz: (wall.y1 + wall.y2) / 2,
          nx: -dz / length,
          nz: dx / length,
        });
      }
      const segments = wallSegments(wall, project.openings);
      for (const segment of segments) {
        addBox(
          segment.x1,
          segment.y1,
          segment.x2,
          segment.y2,
          0,
          currentWallHeight,
          currentWallThickness,
          material,
          wallGroup
        );
      }

      for (const opening of project.openings.filter(
        (item) => item.wallId === wall.id
      )) {
        const segment = openingSegment(wall, opening);
        if (!segment) continue;
        const openingSelected = opening.id === selectedOpeningId;
        const sill = Math.min(Math.max(opening.sill, 0), currentWallHeight);
        const top = Math.min(
          Math.max(opening.sill + opening.height, 0),
          currentWallHeight
        );
        const openingMaterial =
          selected || openingSelected ? selectedWallMaterial : material;

        if (sill > 0.05) {
          const mesh = addBox(
            segment.x1,
            segment.y1,
            segment.x2,
            segment.y2,
            0,
            sill,
            currentWallThickness,
            openingMaterial,
            wallGroup
          );
          if (mesh) mesh.userData.openingId = opening.id;
        }
        if (top < currentWallHeight - 0.05) {
          const mesh = addBox(
            segment.x1,
            segment.y1,
            segment.x2,
            segment.y2,
            top,
            currentWallHeight,
            currentWallThickness,
            openingMaterial,
            wallGroup
          );
          if (mesh) mesh.userData.openingId = opening.id;
        }

        const rotation = -Math.atan2(dz, dx);
        const nx = length > 0 ? -dz / length : 0;
        const nz = length > 0 ? dx / length : 0;
        const wallCenterX = (wall.x1 + wall.x2) / 2;
        const wallCenterZ = (wall.y1 + wall.y2) / 2;
        const insideSign = roomCenter
          ? nx * (roomCenter.x - wallCenterX) +
              nz * (roomCenter.y - wallCenterZ) >=
            0
            ? 1
            : -1
          : 1;
        const swingSign =
          (opening.swing === "out" ? -1 : 1) * insideSign;
        const frame = opening.frame !== false;
        const frameMat = openingSelected
          ? selectedFrameMaterial
          : frameMaterial;
        const centerX = (segment.x1 + segment.x2) / 2;
        const centerZ = (segment.y1 + segment.y2) / 2;
        const openingHeight = Math.max(0.1, top - sill);

        if (frame) {
          const jambWidth = 2;
          const depth = currentWallThickness + 2;
          addOrientedBox(
            jambWidth,
            openingHeight,
            depth,
            segment.x1,
            sill + openingHeight / 2,
            segment.y1,
            rotation,
            frameMat,
            wallGroup,
            opening.id
          );
          addOrientedBox(
            jambWidth,
            openingHeight,
            depth,
            segment.x2,
            sill + openingHeight / 2,
            segment.y2,
            rotation,
            frameMat,
            wallGroup,
            opening.id
          );
          addOrientedBox(
            opening.width,
            2,
            depth,
            centerX,
            Math.min(top - 1, currentWallHeight - 1),
            centerZ,
            rotation,
            frameMat,
            wallGroup,
            opening.id
          );
          if (opening.kind === "window" && sill > 0.05) {
            addOrientedBox(
              opening.width,
              2,
              depth,
              centerX,
              sill + 1,
              centerZ,
              rotation,
              frameMat,
              wallGroup,
              opening.id
            );
          }
        }

        if (opening.kind === "window") {
          const geometry = new THREE.PlaneGeometry(
            opening.width,
            openingHeight
          );
          const mesh = new THREE.Mesh(
            geometry,
            openingSelected ? selectedGlassMaterial : glassMaterial
          );
          mesh.position.set(centerX, sill + openingHeight / 2, centerZ);
          mesh.rotation.y = rotation;
          mesh.userData.openingId = opening.id;
          wallGroup.add(mesh);

          const mullions = Math.max(
            opening.style === "sliding" ? 1 : 0,
            Math.min(4, opening.mullions ?? 0)
          );
          for (let index = 1; index <= mullions; index += 1) {
            const t = index / (mullions + 1);
            addOrientedBox(
              1.5,
              Math.max(1, openingHeight - 4),
              2,
              segment.x1 + (segment.x2 - segment.x1) * t,
              sill + openingHeight / 2,
              segment.y1 + (segment.y2 - segment.y1) * t,
              rotation,
              frameMat,
              wallGroup,
              opening.id
            );
          }
        } else if (top > sill) {
          const style =
            opening.style === "double" || opening.style === "sliding"
              ? opening.style
              : "single";
          const panelMaterial = openingSelected
            ? selectedDoorMaterial
            : doorMaterial;
          if (style === "sliding") {
            const panelWidth = Math.max(0.1, (opening.width / 2) * 0.98);
            const panelHeight = Math.max(0.1, openingHeight - 4);
            const ux = length > 0 ? dx / length : 0;
            const uz = length > 0 ? dz / length : 0;
            for (const [ratio, normal] of [
              [0.25, 1],
              [0.75, -1],
            ] as const) {
              const panelX =
                segment.x1 + ux * opening.width * ratio + nx * 2 * normal;
              const panelZ =
                segment.y1 + uz * opening.width * ratio + nz * 2 * normal;
              const mesh = addOrientedBox(
                panelWidth,
                panelHeight,
                1.4,
                panelX,
                sill + 1 + panelHeight / 2,
                panelZ,
                rotation,
                panelMaterial,
                wallGroup,
                opening.id
              );
              if (mesh) mesh.userData.kind = "door-panel";
            }
          } else {
            const hingeEnds =
              style === "double"
                ? [false, true]
                : [opening.hinge === "end"];
            const panelWidth = Math.max(
              0.1,
              (style === "double" ? opening.width / 2 : opening.width) * 0.92
            );
            const panelHeight = Math.max(0.1, openingHeight - 4);
            for (const hingeEnd of hingeEnds) {
              const hingeX = hingeEnd ? segment.x2 : segment.x1;
              const hingeZ = hingeEnd ? segment.y2 : segment.y1;
              const baseRotation = rotation + (hingeEnd ? Math.PI : 0);
              const localOpenSign = hingeEnd ? -swingSign : swingSign;
              const pivot = new THREE.Group();
              pivot.position.set(hingeX, sill, hingeZ);
              pivot.rotation.y =
                baseRotation - localOpenSign * (Math.PI / 6);
              pivot.userData.openingId = opening.id;

              const panel = new THREE.Mesh(
                new THREE.BoxGeometry(panelWidth, panelHeight, 1.4),
                panelMaterial
              );
              panel.position.set(panelWidth / 2, 1 + panelHeight / 2, 0);
              panel.castShadow = true;
              panel.receiveShadow = true;
              panel.userData.kind = "door-panel";
              panel.userData.openingId = opening.id;
              pivot.add(panel);

              for (const side of [-1, 1]) {
                const handle = new THREE.Mesh(
                  new THREE.BoxGeometry(2.5, 12, 3),
                  openingSelected ? selectedFrameMaterial : doorHandleMaterial
                );
                handle.position.set(panelWidth / 2 - 7, 0, side * 2);
                handle.castShadow = true;
                handle.userData.openingId = opening.id;
                panel.add(handle);
              }
              wallGroup.add(pivot);
            }
          }
        }
      }
    }

    // Furniture.
    const panelOpeningsById = new Map<string, PanelOpening[]>();
    for (const item of project.items) {
      if (!isCleanroomPanelItem(item)) continue;
      const openings = getPanelOpenings(item, project.items);
      if (openings.length > 0) panelOpeningsById.set(item.id, openings);
    }
    for (const item of project.items) {
      let itemGroup: THREE.Group;
      if (isDuctReducerItem(item)) {
        itemGroup = createFurnitureGroup(item);
        group.add(itemGroup);
        itemGroups.set(item.id, itemGroup);
      } else if (
        isCleanroomPanelItem(item) &&
        panelOpeningsById.has(item.id)
      ) {
        itemGroup = createPanelWithOpenings(
          item,
          panelOpeningsById.get(item.id) ?? []
        );
        group.add(itemGroup);
        itemGroups.set(item.id, itemGroup);
      } else if (item.assetId) {
        const placeholder = createAssetPlaceholder(item);
        itemGroup = placeholder;
        group.add(placeholder);
        itemGroups.set(item.id, placeholder);
        void createAssetInstance(item)
          .then((instance) => {
            if (cancelled) {
              disposeObject(instance);
              return;
            }
            group.remove(placeholder);
            disposeObject(placeholder);
            group.add(instance);
            itemGroups.set(item.id, instance);
            if (transformRef.current?.object === placeholder) {
              transformRef.current.attach(instance);
            }
          })
          .catch(() => {
            // Keep the placeholder when a local asset cannot be loaded.
          });
      } else {
        itemGroup = createFurnitureGroup(item);
        group.add(itemGroup);
        itemGroups.set(item.id, itemGroup);
      }
      if (selectedItemIds.includes(item.id)) {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(
            Math.max(item.width, item.depth) / 2 + 4,
            Math.max(item.width, item.depth) / 2 + 8,
            32
          ),
          new THREE.MeshBasicMaterial({
            color: 0xffd166,
            transparent: true,
            opacity: 0.75,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(item.x, 0.2, item.y);
        ring.userData.itemId = item.id;
        selectionRingsRef.current.push(ring);
        group.add(ring);
      }
    }

    content.add(group);
    syncGizmo();

    const box = new THREE.Box3();
    for (const wall of project.walls) {
      box.expandByPoint(new THREE.Vector3(wall.x1, 0, wall.y1));
      box.expandByPoint(new THREE.Vector3(wall.x2, wallHeight, wall.y2));
    }
    if (!box.isEmpty()) {
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      buildingCenterRef.current.copy(center);
      const inset = Math.max(
        24,
        Math.min(60, size.x / 4 || 40, size.z / 4 || 40)
      );
      const startX = box.min.x + inset;
      const startZ = box.min.z + inset;
      const targetX = box.max.x - inset;
      const targetZ = box.max.z - inset;
      walkStartRef.current = {
        x: startX,
        z: startZ,
        yaw: Math.atan2(-(targetX - startX), -(targetZ - startZ)),
      };
      if (!fittedRef.current) {
        const radius = Math.sqrt(
          (size.x / 2) ** 2 + (size.z / 2) ** 2 + (wallHeight / 2) ** 2
        );
        const fitCamera = perspCameraRef.current;
        const verticalFov = THREE.MathUtils.degToRad(fitCamera?.fov ?? 42);
        const horizontalFov =
          2 *
          Math.atan(
            Math.tan(verticalFov / 2) * Math.max(0.5, fitCamera?.aspect ?? 1)
          );
        const fitDistance =
          Math.max(
            radius / Math.sin(verticalFov / 2),
            radius / Math.sin(horizontalFov / 2)
          ) * 1.12;
        const direction = new THREE.Vector3(1, 1.05, 1).normalize();
        camera.position.set(
          center.x + direction.x * fitDistance,
          center.y + direction.y * fitDistance,
          center.z + direction.z * fitDistance
        );
        controls.target.set(center.x, wallHeight * 0.28, center.z);
        controls.update();
        fittedRef.current = true;
      }
    }

    return () => {
      cancelled = true;
      transformRef.current?.detach();
      content.remove(group);
      disposeObject(group);
    };
  }, [
    project.walls,
    project.openings,
    project.items,
    project.rooms,
    project.meta,
    project.finishes,
    selectedWallId,
    selectedItemIds,
    selectedOpeningId,
    showCeiling,
  ]);

  useEffect(() => {
    const content = contentRef.current;
    if (!content) return;
    for (const group of lightGroupsRef.current.values()) {
      content.remove(group);
      group.traverse((child) => {
        if (
          child instanceof THREE.Mesh ||
          child instanceof THREE.LineSegments
        ) {
          child.geometry.dispose();
          if (Array.isArray(child.material)) {
            child.material.forEach((material) => material.dispose());
          } else {
            child.material.dispose();
          }
        }
      });
    }
    lightGroupsRef.current.clear();

    const maxHeight = Math.max(10, mmToUnits(project.meta.floorHeight) - 10);
    const shadowBudget =
      project.meta.renderQuality === "low"
        ? 0
        : project.meta.renderQuality === "high"
          ? 4
          : 2;
    const shadowAllowed = new Set(
      project.lights
        .filter(
          (light) =>
            light.enabled !== false &&
            light.shadow &&
            (light.kind === "point" || light.kind === "spot")
        )
        .sort((a, b) => b.intensity - a.intensity)
        .slice(0, shadowBudget)
        .map((light) => light.id)
    );
    for (const light of project.lights) {
      const selected = light.id === selectedLightId;
      const active = light.enabled !== false;
      const group = new THREE.Group();
      group.userData.kind = "light";
      group.userData.lightId = light.id;
      group.position.set(
        light.x,
        Math.min(maxHeight, Math.max(0, light.height)),
        light.y
      );
      if (light.kind === "area") {
        group.rotation.y = light.rotation;
      }

      const color = new THREE.Color(light.color);
      const displayColor = active ? color : new THREE.Color("#59616b");

      if (light.kind === "area") {
        // 线性灯带：浅色金属灯槽 + 内嵌发光扩散板，不再使用中心灯泡。
        const width = Math.max(8, light.width);
        const depth = Math.max(4, light.depth);
        const housingWidth = width + 2.4;
        const housingDepth = depth + 2.4;
        const housingHeight = 4.5;
        const housing = new THREE.Mesh(
          new THREE.BoxGeometry(housingWidth, housingHeight, housingDepth),
          new THREE.MeshStandardMaterial({
            color: "#c7cfd4",
            roughness: 0.42,
            metalness: 0.45,
          })
        );
        housing.position.y = 1 + housingHeight / 2;
        housing.userData.lightId = light.id;
        housing.userData.editorHelper = true;
        group.add(housing);

        const diffuser = new THREE.Mesh(
          new THREE.BoxGeometry(
            Math.max(2, width - 4),
            1.2,
            Math.max(1.2, depth - 4)
          ),
          new THREE.MeshStandardMaterial({
            color: active ? color : displayColor,
            emissive: active ? color : new THREE.Color("#1a1f24"),
            emissiveIntensity: active ? 1.35 : 0.04,
            roughness: 0.28,
            metalness: 0,
          })
        );
        diffuser.position.y = 0.6;
        diffuser.userData.lightId = light.id;
        diffuser.userData.editorHelper = true;
        group.add(diffuser);

        if (selected) {
          const outline = new THREE.LineSegments(
            new THREE.EdgesGeometry(
              new THREE.BoxGeometry(
                housingWidth + 0.6,
                housingHeight + 0.6,
                housingDepth + 0.6
              )
            ),
            new THREE.LineBasicMaterial({
              color: 0xffd166,
              transparent: true,
              opacity: 0.95,
            })
          );
          outline.position.y = housing.position.y;
          outline.userData.lightId = light.id;
          outline.userData.editorHelper = true;
          group.add(outline);
        }

        if (active) {
          const area = new THREE.RectAreaLight(
            color,
            light.intensity,
            width,
            depth
          );
          area.rotation.x = Math.PI / 2;
          area.position.y = 0.02;
          area.userData.lightId = light.id;
          group.add(area);
        }
      } else {
        const emitterMaterial = new THREE.MeshStandardMaterial({
          color: displayColor,
          emissive: displayColor,
          emissiveIntensity: active ? 1.6 : 0.05,
          roughness: 0.4,
        });
        const emitter = new THREE.Mesh(
          new THREE.SphereGeometry(selected ? 7 : 5, 16, 12),
          emitterMaterial
        );
        emitter.userData.lightId = light.id;
        emitter.userData.editorHelper = true;
        group.add(emitter);

        const ring = new THREE.Mesh(
          new THREE.RingGeometry(
            selected ? 10 : 8,
            selected ? 13 : 10,
            32
          ),
          new THREE.MeshBasicMaterial({
            color: selected ? 0xffd166 : displayColor,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: selected ? 0.95 : active ? 0.45 : 0.15,
          })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.userData.lightId = light.id;
        ring.userData.editorHelper = true;
        group.add(ring);

        if (active && light.kind === "point") {
          const point = new THREE.PointLight(
            color,
            light.intensity,
            light.distance,
            2
          );
          point.userData.lightId = light.id;
          const shadowsEnabled = shadowAllowed.has(light.id);
          point.castShadow = shadowsEnabled;
          if (shadowsEnabled) {
            const size = project.meta.renderQuality === "high" ? 1024 : 512;
            point.shadow.mapSize.set(size, size);
            point.shadow.camera.near = 1;
            point.shadow.camera.far = Math.max(10, light.distance);
            point.shadow.bias = -0.0008;
            point.shadow.normalBias = 0.5;
          }
          group.add(point);
        } else if (active && light.kind === "spot") {
          const spot = new THREE.SpotLight(
            color,
            light.intensity,
            light.distance,
            THREE.MathUtils.degToRad(light.angle),
            light.penumbra,
            2
          );
          spot.target.position.set(0, -light.height, 0);
          spot.userData.lightId = light.id;
          const shadowsEnabled = shadowAllowed.has(light.id);
          spot.castShadow = shadowsEnabled;
          if (shadowsEnabled) {
            const size = project.meta.renderQuality === "high" ? 1024 : 512;
            spot.shadow.mapSize.set(size, size);
            spot.shadow.camera.near = 1;
            spot.shadow.camera.far = Math.max(10, light.distance);
            spot.shadow.bias = -0.0006;
            spot.shadow.normalBias = 0.5;
          }
          group.add(spot);
          group.add(spot.target);
        }
      }

      content.add(group);
      lightGroupsRef.current.set(light.id, group);
    }
  }, [
    project.lights,
    selectedLightId,
    project.meta.floorHeight,
    project.meta.renderQuality,
  ]);

  const currentRenderView = (): RenderView | null => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return null;
    const isOrtho = camera instanceof THREE.OrthographicCamera;
    const target = controls.target.clone();
    if (modeRef.current === "walk") {
      const direction = new THREE.Vector3();
      camera.getWorldDirection(direction);
      target.copy(camera.position).addScaledVector(direction, 1000);
    }
    return {
      name: "当前视角",
      position: {
        x: camera.position.x,
        y: camera.position.y,
        z: camera.position.z,
      },
      target: {
        x: target.x,
        y: target.y,
        z: target.z,
      },
      fov:
        camera instanceof THREE.PerspectiveCamera
          ? camera.fov
          : perspCameraRef.current?.fov ?? 42,
      projection: isOrtho ? "ortho" : "perspective",
      zoom: isOrtho ? camera.zoom : 1,
      orthoSize: isOrtho ? (camera.top - camera.bottom) / 2 : undefined,
    };
  };

  const savedRenderView = (saved: VfCamera): RenderView => ({
    name: saved.name,
    position: saved.position,
    target: saved.target,
    fov: saved.fov,
    projection: saved.projection === "ortho" ? "ortho" : "perspective",
    zoom: saved.zoom,
    orthoSize: saved.orthoSize,
  });

  const buildRenderCamera = (view: RenderView, aspect: number) => {
    if (view.projection === "ortho") {
      const halfHeight = Math.max(1, view.orthoSize ?? 500);
      const camera = new THREE.OrthographicCamera(
        -halfHeight * aspect,
        halfHeight * aspect,
        halfHeight,
        -halfHeight,
        1,
        30000
      );
      camera.zoom = view.zoom ?? 1;
      camera.position.set(view.position.x, view.position.y, view.position.z);
      camera.lookAt(view.target.x, view.target.y, view.target.z);
      camera.updateProjectionMatrix();
      return camera;
    }
    const camera = new THREE.PerspectiveCamera(
      view.fov || 42,
      aspect,
      1,
      30000
    );
    camera.position.set(view.position.x, view.position.y, view.position.z);
    camera.lookAt(view.target.x, view.target.y, view.target.z);
    camera.updateProjectionMatrix();
    return camera;
  };

  const hideEditorHelpers = () => {
    const hidden: Array<{ object: THREE.Object3D; visible: boolean }> = [];
    const hide = (object: THREE.Object3D | null) => {
      if (!object) return;
      hidden.push({ object, visible: object.visible });
      object.visible = false;
    };
    hide(gridRef.current);
    hide(transformHelperRef.current);
    hide(multiPivotRef.current);
    for (const ring of selectionRingsRef.current) hide(ring);
    sceneRef.current?.traverse((object) => {
      if (object.userData.editorHelper === true) hide(object);
    });
    return () => {
      for (const entry of hidden) entry.object.visible = entry.visible;
    };
  };

  const setRenderSolidWalls = (solid: boolean) => {
    renderSolidWallsRef.current = solid;
    updateCutawayRef.current();
  };

  const renderViewToDataUrl = (
    view: RenderView,
    width: number,
    height: number
  ): string | null => {
    const renderer = rendererRef.current;
    const scene = sceneRef.current;
    const composer = composerRef.current;
    const active = cameraRef.current;
    if (!renderer || !scene || !active) return null;
    const camera = buildRenderCamera(view, width / height);
    const usePost = project.meta.renderQuality !== "low" && composer;
    const previousSize = new THREE.Vector2();
    renderer.getSize(previousSize);
    const previousPixelRatio = renderer.getPixelRatio();
    const renderPass = renderPassRef.current;
    const ssaoPass = ssaoPassRef.current;
    const previousRenderCamera = renderPass?.camera ?? null;
    const previousSsaoCamera = ssaoPass?.camera ?? null;
    setRenderSolidWalls(true);
    const restoreHelpers = hideEditorHelpers();

    try {
      if (renderPass) renderPass.camera = camera;
      if (ssaoPass) ssaoPass.camera = camera;
      renderer.setPixelRatio(1);
      renderer.setSize(width, height, false);
      if (usePost) {
        composer.setPixelRatio(1);
        composer.setSize(width, height);
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
      return renderer.domElement.toDataURL("image/png");
    } finally {
      renderer.setPixelRatio(previousPixelRatio);
      renderer.setSize(previousSize.x, previousSize.y, false);
      if (composer) {
        composer.setPixelRatio(previousPixelRatio);
        composer.setSize(previousSize.x, previousSize.y);
      }
      if (renderPass) renderPass.camera = previousRenderCamera ?? active;
      if (ssaoPass) ssaoPass.camera = previousSsaoCamera ?? active;
      restoreHelpers();
      setRenderSolidWalls(false);
      if (usePost) {
        composer.render();
      } else {
        renderer.render(scene, active);
      }
    }
  };

  const capture = (width?: number, height?: number, suffix = "3d") => {
    const renderer = rendererRef.current;
    const scene = sceneRef.current;
    const camera = cameraRef.current;
    const composer = composerRef.current;
    if (!renderer || !scene || !camera) return;
    const usePost = project.meta.renderQuality !== "low" && composer;
    const renderFrame = () => {
      if (usePost) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
    };
    if (!width || !height) {
      setRenderSolidWalls(true);
      renderFrame();
      const dataUrl = renderer.domElement.toDataURL("image/png");
      setRenderSolidWalls(false);
      renderFrame();
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = `${project.name || "virtual-factory"}-${suffix}.png`;
      link.click();
      return;
    }
    const view = currentRenderView();
    if (!view) return;
    const dataUrl = renderViewToDataUrl(view, width, height);
    if (!dataUrl) return;
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `${project.name || "virtual-factory"}-${suffix}.png`;
    link.click();
  };

  const capturePanorama = () => {
    const renderer = rendererRef.current;
    const scene = sceneRef.current;
    const camera = cameraRef.current;
    if (!renderer || !scene || !camera) return;
    const width = 2048;
    const height = 1024;
    const cubeRT = new THREE.WebGLCubeRenderTarget(1024, {
      type: THREE.HalfFloatType,
      generateMipmaps: false,
    });
    const cubeCamera = new THREE.CubeCamera(1, 30000, cubeRT);
    if (project.walls.length > 0) {
      cubeCamera.position.set(
        buildingCenterRef.current.x,
        mmToUnits(1600),
        buildingCenterRef.current.z
      );
    } else {
      cubeCamera.position.copy(camera.position);
    }

    const hidden: Array<{ object: THREE.Object3D; visible: boolean }> = [];
    const hide = (object: THREE.Object3D | null) => {
      if (!object) return;
      hidden.push({ object, visible: object.visible });
      object.visible = false;
    };
    hide(transformRef.current?.getHelper() ?? null);
    hide(multiPivotRef.current);
    for (const ring of selectionRingsRef.current) hide(ring);

    setRenderSolidWalls(true);
    try {
      cubeCamera.update(renderer, scene);
    } finally {
      setRenderSolidWalls(false);
    }
    for (const entry of hidden) entry.object.visible = entry.visible;

    const rt = new THREE.WebGLRenderTarget(width, height, {
      type: THREE.UnsignedByteType,
      colorSpace: THREE.SRGBColorSpace,
    });
    const quadScene = new THREE.Scene();
    const quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const material = new THREE.ShaderMaterial({
      uniforms: { tCube: { value: cubeRT.texture } },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: `
        uniform samplerCube tCube;
        varying vec2 vUv;
        void main() {
          float phi = (vUv.x * 2.0 - 1.0) * 3.141592653589793;
          float theta = (vUv.y - 0.5) * 3.141592653589793;
          vec3 dir = vec3(
            cos(theta) * sin(phi),
            sin(theta),
            cos(theta) * cos(phi)
          );
          vec3 color = textureCube(tCube, dir).rgb;
          color = color / (color + vec3(1.0));
          color = pow(color, vec3(1.0 / 2.2));
          gl_FragColor = vec4(color, 1.0);
        }
      `,
      depthTest: false,
      depthWrite: false,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    quadScene.add(quad);
    renderer.setRenderTarget(rt);
    renderer.render(quadScene, quadCamera);
    renderer.setRenderTarget(null);

    const pixels = new Uint8Array(width * height * 4);
    renderer.readRenderTargetPixels(rt, 0, 0, width, height, pixels);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      quad.geometry.dispose();
      material.dispose();
      rt.dispose();
      cubeRT.dispose();
      return;
    }
    const image = ctx.createImageData(width, height);
    for (let y = 0; y < height; y += 1) {
      const source = (height - 1 - y) * width * 4;
      image.data.set(pixels.subarray(source, source + width * 4), y * width * 4);
    }
    ctx.putImageData(image, 0, 0);
    const dataUrl = canvas.toDataURL("image/png");
    quad.geometry.dispose();
    material.dispose();
    rt.dispose();
    cubeRT.dispose();
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `${project.name || "virtual-factory"}-panorama.png`;
    link.click();
  };

  const setProjectionMode = (next: "perspective" | "ortho") => {
    if (next === projectionRef.current) return;
    const controls = controlsRef.current;
    const transform = transformRef.current;
    const persp = perspCameraRef.current;
    const ortho = orthoCameraRef.current;
    const active = cameraRef.current;
    if (!controls || !persp || !ortho || !active) return;
    const target = controls.target.clone();
    const position = active.position.clone();
    const quaternion = active.quaternion.clone();

    if (next === "ortho") {
      if (twoPoint) setTwoPointMode(false);
      const distance = Math.max(1, position.distanceTo(target));
      const halfHeight = Math.max(
        1,
        Math.tan(THREE.MathUtils.degToRad(persp.fov / 2)) * distance
      );
      const canvas = rendererRef.current?.domElement;
      const aspect =
        canvas && canvas.clientHeight > 0
          ? canvas.clientWidth / canvas.clientHeight
          : 1;
      ortho.left = -halfHeight * aspect;
      ortho.right = halfHeight * aspect;
      ortho.top = halfHeight;
      ortho.bottom = -halfHeight;
      ortho.near = 1;
      ortho.far = 30000;
      ortho.zoom = 1;
      ortho.position.copy(position);
      ortho.quaternion.copy(quaternion);
      ortho.updateProjectionMatrix();
      controls.object = ortho;
      if (transform) transform.camera = ortho;
      cameraRef.current = ortho;
    } else {
      persp.position.copy(position);
      persp.quaternion.copy(quaternion);
      controls.object = persp;
      if (transform) transform.camera = persp;
      cameraRef.current = persp;
    }

    controls.target.copy(target);
    if (renderPassRef.current) renderPassRef.current.camera = cameraRef.current;
    if (ssaoPassRef.current) ssaoPassRef.current.camera = cameraRef.current;
    projectionRef.current = next;
    setProjection(next);
    controls.update();
  };

  const setTwoPointMode = (enabled: boolean, snap = true) => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    if (enabled && projectionRef.current === "ortho") {
      setTwoPoint(false);
      return;
    }
    setTwoPoint(enabled);
    if (enabled) {
      controls.minPolarAngle = Math.PI / 2;
      controls.maxPolarAngle = Math.PI / 2;
      if (snap) {
        const eye = mmToUnits(1600);
        const direction = new THREE.Vector3();
        camera.getWorldDirection(direction);
        direction.y = 0;
        if (direction.lengthSq() < 1e-6) direction.set(0, 0, -1);
        direction.normalize();
        const distance = Math.max(
          controls.minDistance,
          camera.position.distanceTo(controls.target)
        );
        controls.target.set(
          camera.position.x + direction.x * distance,
          eye,
          camera.position.z + direction.z * distance
        );
        camera.position.y = eye;
      }
    } else {
      controls.minPolarAngle = 0;
      controls.maxPolarAngle = Math.PI / 2 - 0.03;
    }
    controls.update();
  };

  const saveCurrentCamera = () => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    const isOrtho = camera instanceof THREE.OrthographicCamera;
    onSaveCamera({
      position: {
        x: camera.position.x,
        y: camera.position.y,
        z: camera.position.z,
      },
      target: {
        x: controls.target.x,
        y: controls.target.y,
        z: controls.target.z,
      },
      fov:
        camera instanceof THREE.PerspectiveCamera
          ? camera.fov
          : perspCameraRef.current?.fov ?? 42,
      twoPoint: !isOrtho && twoPoint,
      projection: isOrtho ? "ortho" : "perspective",
      zoom: isOrtho ? camera.zoom : 1,
      orthoSize: isOrtho ? (camera.top - camera.bottom) / 2 : undefined,
    });
  };

  const applyCamera = (saved: VfCamera) => {
    const controls = controlsRef.current;
    if (!controls) return;
    setMode("orbit");
    const savedProjection = saved.projection === "ortho" ? "ortho" : "perspective";
    if (savedProjection !== projectionRef.current) {
      setProjectionMode(savedProjection);
    }
    const savedTwoPoint =
      savedProjection === "perspective" && saved.twoPoint === true;
    setTwoPoint(savedTwoPoint);
    controls.minPolarAngle = savedTwoPoint ? Math.PI / 2 : 0;
    controls.maxPolarAngle = savedTwoPoint
      ? Math.PI / 2
      : Math.PI / 2 - 0.03;
    const target = new THREE.Vector3(
      saved.target.x,
      saved.target.y,
      saved.target.z
    );
    if (savedProjection === "ortho") {
      const ortho = orthoCameraRef.current;
      if (ortho) {
        const halfHeight =
          Number.isFinite(saved.orthoSize) && Number(saved.orthoSize) > 0
            ? Number(saved.orthoSize)
            : (ortho.top - ortho.bottom) / 2;
        const canvas = rendererRef.current?.domElement;
        const aspect =
          canvas && canvas.clientHeight > 0
            ? canvas.clientWidth / canvas.clientHeight
            : 1;
        ortho.top = halfHeight;
        ortho.bottom = -halfHeight;
        ortho.left = -halfHeight * aspect;
        ortho.right = halfHeight * aspect;
        ortho.position.set(saved.position.x, saved.position.y, saved.position.z);
        ortho.zoom = Number.isFinite(saved.zoom) ? Number(saved.zoom) : 1;
        ortho.lookAt(target);
        ortho.updateProjectionMatrix();
      }
    } else {
      const persp = perspCameraRef.current;
      if (persp) {
        persp.position.set(saved.position.x, saved.position.y, saved.position.z);
        persp.fov = saved.fov;
        persp.updateProjectionMatrix();
      }
    }
    controls.target.copy(target);
    controls.update();
    setCameraPanelOpen(false);
  };

  const toggleRenderPanel = () => {
    const next = !renderPanelOpen;
    setRenderPanelOpen(next);
    if (next) {
      setCameraPanelOpen(false);
      if (renderCameraIds.length === 0 && project.cameras.length > 0) {
        setRenderCameraIds(project.cameras.map((camera) => camera.id));
      }
    }
  };

  const processRenderQueue = async (
    tasks: RenderTask[],
    width: number,
    height: number
  ) => {
    const token = { cancelled: false };
    renderCancelRef.current = token;
    setRenderBusy(true);
    for (let index = 0; index < tasks.length; index += 1) {
      if (token.cancelled) {
        setRenderTasks((previous) =>
          previous.map((task, taskIndex) =>
            taskIndex >= index && task.status === "queued"
              ? { ...task, status: "cancelled" }
              : task
          )
        );
        break;
      }
      setRenderTasks((previous) =>
        previous.map((task, taskIndex) =>
          taskIndex === index ? { ...task, status: "running" } : task
        )
      );
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => resolve())
      );
      try {
        const dataUrl = renderViewToDataUrl(tasks[index].view, width, height);
        if (!dataUrl) throw new Error("没有可用的 3D 场景");
        setRenderTasks((previous) =>
          previous.map((task, taskIndex) =>
            taskIndex === index
              ? {
                  ...task,
                  status: token.cancelled ? "cancelled" : "done",
                  dataUrl: token.cancelled ? undefined : dataUrl,
                }
              : task
          )
        );
        if (token.cancelled) {
          setRenderTasks((previous) =>
            previous.map((task, taskIndex) =>
              taskIndex > index && task.status === "queued"
                ? { ...task, status: "cancelled" }
                : task
            )
          );
          break;
        }
      } catch (error) {
        setRenderTasks((previous) =>
          previous.map((task, taskIndex) =>
            taskIndex === index
              ? {
                  ...task,
                  status: "failed",
                  error: error instanceof Error ? error.message : "渲染失败",
                }
              : task
          )
        );
      }
      await new Promise<void>((resolve) => setTimeout(resolve, 30));
    }
    setRenderBusy(false);
    renderCancelRef.current = null;
  };

  const startRenderQueue = () => {
    if (renderBusy) return;
    const size = RENDER_SIZES[renderSize];
    const views: RenderView[] = [];
    if (renderIncludeCurrent) {
      const view = currentRenderView();
      if (view) views.push(view);
    }
    for (const camera of project.cameras) {
      if (renderCameraIds.includes(camera.id)) {
        views.push(savedRenderView(camera));
      }
    }
    if (views.length === 0) {
      setRenderNotice("请选择当前视角或至少一个保存相机");
      return;
    }
    const limited = views.slice(0, 8);
    const maxViews = renderSize === "4k" ? 4 : 8;
    const capped = limited.slice(0, maxViews);
    setRenderNotice(
      views.length > maxViews
        ? `单次最多渲染 ${maxViews} 个视角，已截取前 ${maxViews} 个`
        : null
    );
    const tasks: RenderTask[] = capped.map((view, index) => ({
      id: `${Date.now()}-${index}`,
      name: view.name,
      status: "queued",
      width: size.width,
      height: size.height,
      view,
    }));
    setRenderTasks(tasks);
    void processRenderQueue(tasks, size.width, size.height);
  };

  const cancelRenderQueue = () => {
    if (renderCancelRef.current) {
      renderCancelRef.current.cancelled = true;
    }
  };

  const retryRenderTask = async (task: RenderTask) => {
    if (renderBusy) return;
    const token = { cancelled: false };
    renderCancelRef.current = token;
    setRenderBusy(true);
    setRenderTasks((previous) =>
      previous.map((entry) =>
        entry.id === task.id
          ? { ...entry, status: "running", error: undefined, dataUrl: undefined }
          : entry
      )
    );
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    try {
      const dataUrl = renderViewToDataUrl(task.view, task.width, task.height);
      if (!dataUrl) throw new Error("没有可用的 3D 场景");
      setRenderTasks((previous) =>
        previous.map((entry) =>
          entry.id === task.id
            ? { ...entry, status: "done", dataUrl }
            : entry
        )
      );
    } catch (error) {
      setRenderTasks((previous) =>
        previous.map((entry) =>
          entry.id === task.id
            ? {
                ...entry,
                status: "failed",
                error: error instanceof Error ? error.message : "渲染失败",
              }
            : entry
        )
      );
    }
    setRenderBusy(false);
    renderCancelRef.current = null;
  };

  const downloadRenderTask = (task: RenderTask) => {
    if (!task.dataUrl) return;
    const link = document.createElement("a");
    link.href = task.dataUrl;
    link.download = `${safeFileName(project.name)}-${safeFileName(
      task.name
    )}-${task.width}x${task.height}.png`;
    link.click();
  };

  const downloadAllRenders = async () => {
    const doneTasks = renderTasks.filter(
      (task) => task.status === "done" && task.dataUrl
    );
    if (doneTasks.length === 0) return;
    const { default: JSZip } = await import("jszip");
    const zip = new JSZip();
    for (const task of doneTasks) {
      const base64 = task.dataUrl?.split(",")[1];
      if (!base64) continue;
      zip.file(
        `${safeFileName(project.name)}-${safeFileName(task.name)}-${task.width}x${task.height}.png`,
        base64,
        { base64: true }
      );
    }
    const blob = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${safeFileName(project.name)}-renders.zip`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 10000);
  };

  const exportVideo = async () => {
    if (renderBusy || videoBusy) return;
    const size = VIDEO_SIZES[videoSize];
    const perspectiveCameras = project.cameras.filter(
      (camera) => camera.projection !== "ortho"
    );
    if (videoMode === "cameras" && perspectiveCameras.length < 2) {
      setVideoNotice("相机路径至少需要两个透视相机");
      return;
    }
    const renderer = rendererRef.current;
    const scene = sceneRef.current;
    const composer = composerRef.current;
    const controls = controlsRef.current;
    if (!renderer || !scene || !controls) return;

    const center = buildingCenterRef.current.clone();
    const wallHeight = Math.max(10, mmToUnits(project.meta.floorHeight));
    const orbitTarget = new THREE.Vector3(
      center.x,
      wallHeight * 0.3,
      center.z
    );
    const startPosition =
      cameraRef.current?.position.clone() ??
      new THREE.Vector3(center.x + 900, wallHeight * 1.8, center.z + 900);
    const radius = Math.max(
      200,
      Math.hypot(startPosition.x - center.x, startPosition.z - center.z)
    );
    const height = Math.max(startPosition.y, orbitTarget.y + 200);
    const startAngle = Math.atan2(
      startPosition.x - center.x,
      startPosition.z - center.z
    );
    const startFov =
      cameraRef.current instanceof THREE.PerspectiveCamera
        ? cameraRef.current.fov
        : 42;
    const views =
      videoMode === "cameras" ? perspectiveCameras.map(savedRenderView) : [];
    const camera = new THREE.PerspectiveCamera(
      views[0]?.fov ?? startFov,
      size.width / size.height,
      1,
      30000
    );
    if (views[0]) {
      camera.position.set(
        views[0].position.x,
        views[0].position.y,
        views[0].position.z
      );
      camera.lookAt(
        views[0].target.x,
        views[0].target.y,
        views[0].target.z
      );
    } else {
      camera.position.set(
        center.x + Math.sin(startAngle) * radius,
        height,
        center.z + Math.cos(startAngle) * radius
      );
      camera.lookAt(orbitTarget);
    }
    camera.updateProjectionMatrix();

    const previousSize = new THREE.Vector2();
    renderer.getSize(previousSize);
    const previousPixelRatio = renderer.getPixelRatio();
    const renderPass = renderPassRef.current;
    const ssaoPass = ssaoPassRef.current;
    const previousRenderCamera = renderPass?.camera ?? null;
    const previousSsaoCamera = ssaoPass?.camera ?? null;
    const controlsEnabled = controls.enabled;
    const restoreHelpers = hideEditorHelpers();
    controls.enabled = false;
    videoCameraRef.current = camera;
    if (renderPass) renderPass.camera = camera;
    if (ssaoPass) ssaoPass.camera = camera;
    renderer.setPixelRatio(1);
    renderer.setSize(size.width, size.height, false);
    if (composer) {
      composer.setPixelRatio(1);
      composer.setSize(size.width, size.height);
    }
    setVideoBusy(true);
    setVideoProgress(0);
    setVideoNotice(null);
    setRenderSolidWalls(true);

    let stream: MediaStream | null = null;
    let recorder: MediaRecorder | null = null;
    let raf = 0;
    try {
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => resolve())
      );
      stream = renderer.domElement.captureStream(30);
      const mimeType = MediaRecorder.isTypeSupported(
        "video/webm;codecs=vp9"
      )
        ? "video/webm;codecs=vp9"
        : MediaRecorder.isTypeSupported("video/webm;codecs=vp8")
          ? "video/webm;codecs=vp8"
          : "video/webm";
      recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: size.bitrate,
      });
      const chunks: BlobPart[] = [];
      const done = new Promise<Blob>((resolve, reject) => {
        if (!recorder) {
          reject(new Error("浏览器不支持视频录制"));
          return;
        }
        recorder.ondataavailable = (event) => {
          if (event.data.size > 0) chunks.push(event.data);
        };
        recorder.onerror = () => reject(new Error("视频录制失败"));
        recorder.onstop = () =>
          resolve(new Blob(chunks, { type: mimeType }));
      });
      recorder.start(250);
      const duration = 4000;
      const start = performance.now();
      const animate = () => {
        const elapsed = performance.now() - start;
        const raw = Math.min(1, elapsed / duration);
        setVideoProgress(Math.round(raw * 100));
        if (videoMode === "orbit") {
          const angle = startAngle + raw * Math.PI * 2;
          camera.position.set(
            center.x + Math.sin(angle) * radius,
            height,
            center.z + Math.cos(angle) * radius
          );
          camera.lookAt(orbitTarget);
        } else if (views.length >= 2) {
          const segments = views.length - 1;
          const scaled = raw * segments;
          const segment = Math.min(segments - 1, Math.floor(scaled));
          const localRaw = Math.min(1, scaled - segment);
          const local = localRaw * localRaw * (3 - 2 * localRaw);
          const from = views[segment];
          const to = views[segment + 1];
          camera.position.set(
            from.position.x + (to.position.x - from.position.x) * local,
            from.position.y + (to.position.y - from.position.y) * local,
            from.position.z + (to.position.z - from.position.z) * local
          );
          const target = new THREE.Vector3(
            from.target.x + (to.target.x - from.target.x) * local,
            from.target.y + (to.target.y - from.target.y) * local,
            from.target.z + (to.target.z - from.target.z) * local
          );
          camera.fov = from.fov + (to.fov - from.fov) * local;
          camera.lookAt(target);
          camera.updateProjectionMatrix();
        }
        if (raw < 1) {
          raf = requestAnimationFrame(animate);
        } else {
          window.setTimeout(() => {
            if (recorder && recorder.state !== "inactive") recorder.stop();
          }, 120);
        }
      };
      raf = requestAnimationFrame(animate);
      const blob = await done;
      if (blob.size === 0) throw new Error("视频数据为空");
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${safeFileName(project.name)}-${
        videoMode === "orbit" ? "orbit" : "path"
      }-${size.width}x${size.height}.webm`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 10000);
      setVideoNotice(
        `已导出 ${Math.round(blob.size / 1024)} KB · ${
          videoMode === "orbit" ? "环绕" : "相机路径"
        }`
      );
    } catch (error) {
      setVideoNotice(
        error instanceof Error ? error.message : "视频导出失败"
      );
    } finally {
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((track) => track.stop());
      videoCameraRef.current = null;
      controls.enabled = controlsEnabled;
      renderer.setPixelRatio(previousPixelRatio);
      renderer.setSize(previousSize.x, previousSize.y, false);
      if (composer) {
        composer.setPixelRatio(previousPixelRatio);
        composer.setSize(previousSize.x, previousSize.y);
      }
      if (renderPass) renderPass.camera = previousRenderCamera ?? cameraRef.current ?? camera;
      if (ssaoPass) ssaoPass.camera = previousSsaoCamera ?? cameraRef.current ?? camera;
      restoreHelpers();
      setRenderSolidWalls(false);
      setVideoBusy(false);
      setVideoProgress(0);
      if (composer) {
        composer.render();
      } else {
        renderer.render(scene, cameraRef.current ?? camera);
      }
    }
  };

  const shadowQuality = project.meta.renderQuality ?? "medium";
  const shadowBudget =
    shadowQuality === "low" ? 0 : shadowQuality === "high" ? 4 : 2;
  const shadowLightCount = project.lights.filter(
    (light) =>
      light.enabled !== false &&
      light.shadow &&
      (light.kind === "point" || light.kind === "spot")
  ).length;
  const shadowDemoted =
    shadowQuality === "low"
      ? 0
      : Math.max(0, shadowLightCount - shadowBudget);
  const renderDoneCount = renderTasks.filter(
    (task) => task.status === "done"
  ).length;
  const selectedWallItem =
    selectedItemIds.length === 1
      ? project.items.find((item) => item.id === selectedItemIds[0])
      : undefined;
  const selectedOnPanel = Boolean(
    selectedWallItem &&
      (isCleanroomWindowItem(selectedWallItem) ||
        isPassBoxItem(selectedWallItem)) &&
      project.items.some(
        (item) =>
          isCleanroomPanelItem(item) &&
          itemFootprintsOverlap(item, selectedWallItem, 0)
      )
  );

  return (
    <div
      className="relative h-full w-full"
      onDragEnter={(event) => {
        if (!isAssetDrag(event)) return;
        updateDragPreview(event);
      }}
      onDragOver={(event) => {
        if (!isAssetDrag(event)) return;
        updateDragPreview(event);
      }}
      onDragLeave={(event) => {
        if (!isAssetDrag(event)) return;
        if (
          event.relatedTarget instanceof Node &&
          event.currentTarget.contains(event.relatedTarget)
        ) {
          return;
        }
        clearDragGhost();
      }}
      onDrop={(event) => {
        if (!isAssetDrag(event)) return;
        event.preventDefault();
        const asset = assetFromDrag(event);
        let candidate = dragCandidateRef.current;
        if (!candidate && asset) {
          const point = groundPointFromDrag(event);
          if (point) candidate = snapDragCandidate(asset, point);
        }
        if (candidate) {
          onPlaceAsset(
            candidate.assetId,
            candidate.x,
            candidate.y,
            candidate.rotation,
            candidate.elevation || undefined
          );
        }
        finishDrag();
      }}
    >
      <div ref={mountRef} className="h-full w-full" />

      {boxSelectRect && (
        <div
          className="pointer-events-none absolute z-10 border border-[#6ea8ff] bg-[#2f6bff]/10"
          style={{
            left: boxSelectRect.x,
            top: boxSelectRect.y,
            width: boxSelectRect.width,
            height: boxSelectRect.height,
          }}
        />
      )}

      {renderBusy && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-[#090f17]/60 text-center">
          <div className="rounded-md border border-white/10 bg-[#0d131a]/95 px-4 py-3 text-[11px] text-slate-300 shadow-xl">
            批量渲染 {renderDoneCount}/{renderTasks.length}
            <div className="mt-1 text-[9px] text-slate-500">
              正在生成 PNG 序列，请勿切换页面
            </div>
          </div>
        </div>
      )}

      {videoBusy && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-[#090f17]/60 text-center">
          <div className="rounded-md border border-white/10 bg-[#0d131a]/95 px-4 py-3 text-[11px] text-slate-300 shadow-xl">
            正在录制视频 {videoProgress}%
            <div className="mt-1 text-[9px] text-slate-500">
              4 秒 WebM，请勿切换页面
            </div>
          </div>
        </div>
      )}

      <div className="absolute left-1/2 top-3 z-20 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-md border border-white/10 bg-[#0d131a]/90 p-1 text-[10px] text-slate-400 shadow-lg backdrop-blur">
        <button
          type="button"
          className={`rounded px-2 py-1 ${
            mode === "orbit" ? "bg-[#238dfa] text-white" : "hover:bg-white/10"
          }`}
          onClick={() => setMode("orbit")}
        >
          环绕
        </button>
        <button
          type="button"
          className={`rounded px-2 py-1 ${
            mode === "walk" ? "bg-[#238dfa] text-white" : "hover:bg-white/10"
          } disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent`}
          disabled={projection === "ortho"}
          title={
            projection === "ortho"
              ? "正交视图下不可漫游，请先切回透视"
              : "第一人称漫游"
          }
          onClick={() => {
            setTwoPointMode(false);
            setMode("walk");
          }}
        >
          漫游
        </button>
        <div className="mx-1 h-4 w-px bg-white/10" />
        <button
          type="button"
          className={`rounded px-2 py-1 ${
            cutaway ? "bg-[#238dfa] text-white" : "hover:bg-white/10"
          }`}
          title="靠近相机的墙体半透明，关闭后显示实体墙"
          onClick={() => setCutaway((value) => !value)}
        >
          剖墙
        </button>
        <button
          type="button"
          className={`rounded px-2 py-1 ${
            sectionEnabled ? "bg-[#238dfa] text-white" : "hover:bg-white/10"
          }`}
          onClick={() => setSectionEnabled((value) => !value)}
        >
          剖切
        </button>
        {sectionEnabled && (
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(sectionPosition * 100)}
            onChange={(event) =>
              setSectionPosition(Number(event.target.value) / 100)
            }
            className="h-1 w-20 accent-[#4c8dff]"
          />
        )}
        <button
          type="button"
          className={`rounded px-2 py-1 ${
            twoPoint ? "bg-[#238dfa] text-white" : "hover:bg-white/10"
          } disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent`}
          disabled={projection === "ortho"}
          title={
            projection === "ortho"
              ? "正交投影下不需要两点透视"
              : "两点透视：锁定水平视线，垂直线保持垂直"
          }
          onClick={() => setTwoPointMode(!twoPoint)}
        >
          两点
        </button>
        <button
          type="button"
          className={`rounded px-2 py-1 ${
            projection === "ortho"
              ? "bg-[#238dfa] text-white"
              : "hover:bg-white/10"
          } disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent`}
          disabled={mode === "walk"}
          title={
            mode === "walk"
              ? "漫游模式下不可切换正交"
              : "正交投影：无透视收敛，适合平面/立面检查"
          }
          onClick={() =>
            setProjectionMode(
              projection === "ortho" ? "perspective" : "ortho"
            )
          }
        >
          正交
        </button>
        {selectedItemIds.length > 0 && mode === "orbit" && (
          <>
            <div className="mx-1 h-4 w-px bg-white/10" />
            <button
              type="button"
              className={`rounded px-2 py-1 ${
                gizmoMode === "translate"
                  ? "bg-[#238dfa] text-white"
                  : "hover:bg-white/10"
              }`}
              onClick={() => setGizmoMode("translate")}
            >
              移动
            </button>
            <button
              type="button"
              className={`rounded px-2 py-1 ${
                gizmoMode === "rotate"
                  ? "bg-[#238dfa] text-white"
                  : "hover:bg-white/10"
              }`}
              onClick={() => setGizmoMode("rotate")}
            >
              旋转
            </button>
          </>
        )}
        <div className="mx-1 h-4 w-px bg-white/10" />
        <button
          type="button"
          className={`rounded px-2 py-1 ${
            cameraPanelOpen ? "bg-[#238dfa] text-white" : "hover:bg-white/10"
          }`}
          onClick={() => {
            setCameraPanelOpen((value) => !value);
            setRenderPanelOpen(false);
          }}
        >
          相机
        </button>
        <button
          type="button"
          className="rounded px-2 py-1 hover:bg-white/10"
          onClick={() => capture()}
        >
          截图
        </button>
        <button
          type="button"
          className="rounded px-2 py-1 hover:bg-white/10"
          title="导出 1920×1080 PNG 效果图"
          onClick={() => capture(1920, 1080, "1080p")}
        >
          1080p
        </button>
        <button
          type="button"
          className="rounded px-2 py-1 hover:bg-white/10"
          title="导出 2048×1024 全景 PNG"
          onClick={capturePanorama}
        >
          全景
        </button>
        <button
          type="button"
          className={`rounded px-2 py-1 ${
            renderPanelOpen ? "bg-[#238dfa] text-white" : "hover:bg-white/10"
          }`}
          title="批量渲染与任务队列"
          onClick={toggleRenderPanel}
        >
          渲染
        </button>
      </div>

      {cameraPanelOpen && (
        <div className="absolute right-3 top-14 z-30 w-56 rounded-md border border-white/10 bg-[#0d131a]/95 p-2 text-[10px] text-slate-300 shadow-xl backdrop-blur">
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-400">相机</span>
            <button
              type="button"
              className="rounded border border-[#4c8dff]/40 bg-[#1b2b42] px-2 py-1 text-[9px] text-[#8fc0ff] hover:bg-[#20344f]"
              onClick={saveCurrentCamera}
            >
              保存当前视角
            </button>
          </div>
          <div className="mt-2 space-y-1">
            {project.cameras.length === 0 ? (
              <div className="rounded border border-white/10 bg-[#111a24] px-2 py-2 text-[9px] text-slate-500">
                还没有保存相机
              </div>
            ) : (
              project.cameras.map((saved) => (
                <div
                  key={saved.id}
                  className="flex items-center gap-1 rounded border border-white/10 bg-[#1b232e] px-2 py-1"
                >
                  <button
                    type="button"
                    className="min-w-0 flex-1 truncate text-left text-[10px] text-slate-300 hover:text-white"
                    onClick={() => applyCamera(saved)}
                  >
                    {saved.name}
                  </button>
                  {(saved.projection === "ortho" || saved.twoPoint) && (
                    <span className="shrink-0 rounded bg-white/5 px-1 text-[8px] text-slate-500">
                      {saved.projection === "ortho" ? "正交" : "两点"}
                    </span>
                  )}
                  <button
                    type="button"
                    className="px-1 text-slate-500 hover:text-red-300"
                    title="删除相机"
                    onClick={() => onDeleteCamera(saved.id)}
                  >
                    ×
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {renderPanelOpen && (
        <div className="absolute right-3 top-14 z-30 max-h-[72%] w-72 overflow-auto rounded-md border border-white/10 bg-[#0d131a]/95 p-2 text-[10px] text-slate-300 shadow-xl backdrop-blur">
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-400">批量渲染</span>
            <button
              type="button"
              className="px-1 text-slate-500 hover:text-slate-200"
              onClick={() => setRenderPanelOpen(false)}
            >
              ×
            </button>
          </div>

          <div className="mt-2 text-[9px] text-slate-500">输出尺寸</div>
          <div className="mt-1 grid grid-cols-3 gap-1">
            {(Object.keys(RENDER_SIZES) as RenderSizeKey[]).map((key) => (
              <button
                key={key}
                type="button"
                className={`h-7 rounded border text-[9px] ${
                  renderSize === key
                    ? "border-[#4c8dff] bg-[#1b2b42] text-[#cfe0ff]"
                    : "border-white/10 bg-[#1b232e] text-slate-400 hover:bg-[#202a36]"
                }`}
                onClick={() => setRenderSize(key)}
              >
                {RENDER_SIZES[key].label}
              </button>
            ))}
          </div>

          <div className="mt-2 flex items-center justify-between text-[9px] text-slate-500">
            <span>视角</span>
            <span>
              {renderIncludeCurrent ? 1 : 0} 当前 + {renderCameraIds.length} 相机
            </span>
          </div>
          <div className="mt-1 space-y-1">
            <label className="flex h-7 items-center gap-2 rounded border border-white/10 bg-[#1b232e] px-2">
              <input
                type="checkbox"
                className="h-3 w-3 accent-[#4c8dff]"
                checked={renderIncludeCurrent}
                disabled={renderBusy || videoBusy}
                onChange={(event) =>
                  setRenderIncludeCurrent(event.target.checked)
                }
              />
              <span className="truncate text-slate-300">当前视角</span>
            </label>
            {project.cameras.map((camera) => (
              <label
                key={camera.id}
                className="flex h-7 items-center gap-2 rounded border border-white/10 bg-[#1b232e] px-2"
              >
                <input
                  type="checkbox"
                  className="h-3 w-3 accent-[#4c8dff]"
                  checked={renderCameraIds.includes(camera.id)}
                  disabled={renderBusy || videoBusy}
                  onChange={(event) =>
                    setRenderCameraIds((previous) =>
                      event.target.checked
                        ? [...previous, camera.id]
                        : previous.filter((id) => id !== camera.id)
                    )
                  }
                />
                <span className="min-w-0 flex-1 truncate text-slate-300">
                  {camera.name}
                </span>
                {camera.projection === "ortho" && (
                  <span className="rounded bg-white/5 px-1 text-[8px] text-slate-500">
                    正交
                  </span>
                )}
              </label>
            ))}
            {project.cameras.length === 0 && (
              <div className="rounded border border-dashed border-white/10 px-2 py-2 text-[9px] text-slate-600">
                还没有保存相机，可只渲染当前视角
              </div>
            )}
          </div>

          {renderNotice && (
            <div className="mt-2 rounded border border-amber-400/20 bg-amber-500/10 px-2 py-1 text-[9px] text-amber-300/90">
              {renderNotice}
            </div>
          )}

          <div className="mt-2 flex gap-1">
            <button
              type="button"
              className="h-8 flex-1 rounded border border-[#4c8dff]/40 bg-[#1b2b42] text-[10px] text-[#8fc0ff] hover:bg-[#20344f] disabled:cursor-not-allowed disabled:opacity-40"
              disabled={renderBusy || videoBusy}
              onClick={startRenderQueue}
            >
              开始渲染
            </button>
            {renderBusy && (
              <button
                type="button"
                className="h-8 rounded border border-red-400/20 bg-red-400/10 px-2 text-[10px] text-red-300 hover:bg-red-400/20"
                onClick={cancelRenderQueue}
              >
                取消
              </button>
            )}
          </div>

          <div className="mt-3 border-t border-white/10 pt-2">
            <div className="flex items-center justify-between text-[9px] text-slate-500">
              <span>视频</span>
              <span>4 秒 · WebM</span>
            </div>
            <div className="mt-1 grid grid-cols-2 gap-1">
              {(
                [
                  ["orbit", "环绕"],
                  ["cameras", "相机路径"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className={`h-7 rounded border text-[9px] ${
                    videoMode === value
                      ? "border-[#4c8dff] bg-[#1b2b42] text-[#cfe0ff]"
                      : "border-white/10 bg-[#1b232e] text-slate-400 hover:bg-[#202a36]"
                  }`}
                  disabled={renderBusy || videoBusy}
                  onClick={() => {
                    setVideoMode(value);
                    setVideoNotice(null);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="mt-1 grid grid-cols-2 gap-1">
              {(Object.keys(VIDEO_SIZES) as VideoSizeKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  className={`h-7 rounded border text-[9px] ${
                    videoSize === key
                      ? "border-[#4c8dff] bg-[#1b2b42] text-[#cfe0ff]"
                      : "border-white/10 bg-[#1b232e] text-slate-400 hover:bg-[#202a36]"
                  }`}
                  disabled={renderBusy || videoBusy}
                  onClick={() => {
                    setVideoSize(key);
                    setVideoNotice(null);
                  }}
                >
                  {VIDEO_SIZES[key].label}
                </button>
              ))}
            </div>
            {videoMode === "cameras" && (
              <div className="mt-1 text-[9px] leading-4 text-slate-600">
                按保存顺序插值透视相机，至少需要 2 个
              </div>
            )}
            {videoNotice && (
              <div className="mt-1 rounded border border-white/10 bg-[#111a24] px-2 py-1 text-[9px] text-slate-400">
                {videoNotice}
              </div>
            )}
            <button
              type="button"
              className="mt-1 h-8 w-full rounded border border-[#4c8dff]/40 bg-[#1b2b42] text-[10px] text-[#8fc0ff] hover:bg-[#20344f] disabled:cursor-not-allowed disabled:opacity-40"
              disabled={renderBusy || videoBusy}
              onClick={() => void exportVideo()}
            >
              导出 WebM
            </button>
          </div>

          {renderTasks.length > 0 && (
            <div className="mt-2">
              <div className="flex items-center justify-between text-[9px] text-slate-500">
                <span>
                  任务 {renderDoneCount}/{renderTasks.length}
                </span>
                <div className="flex items-center gap-2">
                  {renderDoneCount > 0 && (
                    <button
                      type="button"
                      className="text-[#8fc0ff] hover:text-white"
                      onClick={() => void downloadAllRenders()}
                    >
                      下载 ZIP
                    </button>
                  )}
                  {!renderBusy && (
                    <button
                      type="button"
                      className="text-slate-500 hover:text-slate-300"
                      onClick={() => setRenderTasks([])}
                    >
                      清空
                    </button>
                  )}
                </div>
              </div>
              <div className="mt-1 space-y-1">
                {renderTasks.map((task) => (
                  <div
                    key={task.id}
                    className="rounded border border-white/10 bg-[#1b232e] px-2 py-1"
                  >
                    <div className="flex items-center gap-1">
                      <span className="min-w-0 flex-1 truncate text-[9px] text-slate-300">
                        {task.name}
                      </span>
                      <span
                        className={`shrink-0 text-[8px] ${
                          task.status === "done"
                            ? "text-emerald-300/80"
                            : task.status === "failed"
                              ? "text-red-300/80"
                              : task.status === "cancelled"
                                ? "text-slate-500"
                                : "text-[#8fc0ff]/80"
                        }`}
                      >
                        {{
                          queued: "排队",
                          running: "渲染中",
                          done: "完成",
                          failed: "失败",
                          cancelled: "已取消",
                        }[task.status]}
                      </span>
                      {task.status === "done" && (
                        <button
                          type="button"
                          className="rounded bg-white/5 px-1 text-[8px] text-slate-400 hover:text-white"
                          onClick={() => downloadRenderTask(task)}
                        >
                          PNG
                        </button>
                      )}
                      {(task.status === "failed" ||
                        task.status === "cancelled") &&
                        !renderBusy && (
                          <button
                            type="button"
                            className="rounded bg-white/5 px-1 text-[8px] text-slate-400 hover:text-white"
                            onClick={() => void retryRenderTask(task)}
                          >
                            重试
                          </button>
                        )}
                    </div>
                    <div className="text-[8px] text-slate-600">
                      {task.width}×{task.height}
                      {task.error ? ` · ${task.error}` : ""}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="pointer-events-none absolute left-3 top-3 rounded bg-black/25 px-2 py-1 text-[11px] text-slate-500">
        {mode === "walk"
          ? "漫游模式 · 拖拽视角 · WASD 移动 · Shift 加速 · Esc 退出"
          : selectedOnPanel
            ? "3D 视图 · 观察窗/传递窗沿彩钢板平面拖动 · 控制柄锁定板面"
            : selectedItemIds.length > 0
              ? "3D 视图 · 拖动控制柄移动/旋转 · Shift+拖拽框选 · 点击空白取消"
              : "3D 视图 · 左键选择 · 中键平移 · 右键旋转 · 滚轮缩放 · 拖入素材显示半透明原始模型并自动吸附"}
      </div>
      {shadowDemoted > 0 && (
        <div
          className="pointer-events-none absolute left-3 top-9 rounded border border-amber-400/20 bg-amber-500/10 px-2 py-1 text-[10px] text-amber-300/90"
          title={`当前质量阴影预算 ${shadowBudget} 盏，超出预算的灯已自动关闭阴影`}
        >
          阴影预算 {shadowBudget}/{shadowLightCount} · 已自动关闭{" "}
          {shadowDemoted} 盏灯阴影
        </div>
      )}
    </div>
  );
}
