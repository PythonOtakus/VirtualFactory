import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export type GlbInspection = {
  widthMm: number;
  depthMm: number;
  heightMm: number;
  thumbnail: string | null;
};

export const GLB_MAX_BYTES = 20 * 1024 * 1024;
export const GLB_PARSE_TIMEOUT_MS = 20_000;

const THUMBNAIL_SIZE = 256;
const THUMBNAIL_IDLE_DISPOSE_MS = 15_000;

/**
 * One renderer is reused for every thumbnail in a batch. Creating a renderer
 * per file forces WebGL context creation and shader compilation for each
 * model, which is what made large multi-file imports stall the main thread.
 */
let thumbnailRenderer: THREE.WebGLRenderer | null = null;
let thumbnailIdleTimer: number | null = null;

function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  message: string
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

function clampDimension(value: number): number {
  if (!Number.isFinite(value)) return 1000;
  return Math.min(6000, Math.max(100, Math.round(value)));
}

function disposeObject(object: THREE.Object3D): void {
  object.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    child.geometry.dispose();
    const materials = Array.isArray(child.material)
      ? child.material
      : [child.material];
    for (const material of materials) {
      for (const value of Object.values(material)) {
        if (value instanceof THREE.Texture) value.dispose();
      }
      material.dispose();
    }
  });
}

function releaseThumbnailRenderer(): void {
  const renderer = thumbnailRenderer;
  thumbnailRenderer = null;
  if (thumbnailIdleTimer !== null && typeof window !== "undefined") {
    window.clearTimeout(thumbnailIdleTimer);
  }
  thumbnailIdleTimer = null;
  if (!renderer) return;
  try {
    renderer.dispose();
    renderer.forceContextLoss();
  } catch {
    // The context can already be gone after a GPU reset.
  }
}

function scheduleThumbnailRendererRelease(): void {
  if (typeof window === "undefined") return;
  if (thumbnailIdleTimer !== null) window.clearTimeout(thumbnailIdleTimer);
  thumbnailIdleTimer = window.setTimeout(() => {
    releaseThumbnailRenderer();
  }, THUMBNAIL_IDLE_DISPOSE_MS);
}

function getThumbnailRenderer(): THREE.WebGLRenderer | null {
  if (thumbnailRenderer) {
    try {
      if (!thumbnailRenderer.getContext().isContextLost()) {
        return thumbnailRenderer;
      }
    } catch {
      // Fall through and recreate.
    }
    releaseThumbnailRenderer();
  }
  try {
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });
    renderer.setPixelRatio(1);
    renderer.setSize(THUMBNAIL_SIZE, THUMBNAIL_SIZE, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setClearColor(0x000000, 0);
    thumbnailRenderer = renderer;
    return renderer;
  } catch {
    thumbnailRenderer = null;
    return null;
  }
}

function renderThumbnail(model: THREE.Object3D): string | null {
  const renderer = getThumbnailRenderer();
  if (!renderer) return null;
  try {
    const size = new THREE.Vector3();
    const box = new THREE.Box3().setFromObject(model);
    box.getSize(size);
    const maxDimension = Math.max(size.x, size.y, size.z) || 1;
    const scale = 2.2 / maxDimension;
    const center = box.getCenter(new THREE.Vector3());
    const wrapper = new THREE.Group();
    wrapper.add(model);
    wrapper.scale.setScalar(scale);
    wrapper.position.set(
      -center.x * scale,
      -box.min.y * scale,
      -center.z * scale
    );

    const scene = new THREE.Scene();
    scene.add(wrapper);
    scene.add(new THREE.HemisphereLight(0xe8f2ff, 0x1a2230, 2.2));
    const key = new THREE.DirectionalLight(0xffffff, 2.6);
    key.position.set(3, 5, 4);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x8fb6ff, 1.4);
    rim.position.set(-4, 2.5, -3);
    scene.add(rim);

    const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 100);
    camera.position.set(2.6, 2.1, 3.3);
    camera.lookAt(0, 0.82, 0);

    renderer.render(scene, camera);
    return renderer.domElement.toDataURL("image/png");
  } catch {
    return null;
  } finally {
    scheduleThumbnailRendererRelease();
  }
}

export async function inspectGlb(file: File): Promise<GlbInspection> {
  if (file.size > GLB_MAX_BYTES) {
    throw new Error("GLB 文件超过 20 MB");
  }
  if (!file.name.toLowerCase().endsWith(".glb")) {
    throw new Error("目前只支持 .glb 文件");
  }
  const buffer = await withTimeout(
    file.arrayBuffer(),
    GLB_PARSE_TIMEOUT_MS,
    "读取文件超时"
  );
  const loader = new GLTFLoader();
  const gltf = await withTimeout(
    loader.parseAsync(buffer, ""),
    GLB_PARSE_TIMEOUT_MS,
    "模型解析超时"
  );
  const model = gltf.scene;
  const box = new THREE.Box3().setFromObject(model);
  if (box.isEmpty()) {
    throw new Error("模型没有可显示的几何体");
  }
  const size = box.getSize(new THREE.Vector3());
  const thumbnail = renderThumbnail(model);
  disposeObject(model);
  return {
    widthMm: clampDimension(size.x * 1000),
    depthMm: clampDimension(size.z * 1000),
    heightMm: clampDimension(size.y * 1000),
    thumbnail,
  };
}

/** Let React paint progress between files instead of a single frozen task. */
export function yieldToMainThread(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}
