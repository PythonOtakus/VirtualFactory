import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export type GlbInspection = {
  widthMm: number;
  depthMm: number;
  heightMm: number;
  thumbnail: string | null;
};

export const GLB_MAX_BYTES = 20 * 1024 * 1024;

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

function renderThumbnail(model: THREE.Object3D): string | null {
  let renderer: THREE.WebGLRenderer | null = null;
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

    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });
    renderer.setPixelRatio(1);
    renderer.setSize(256, 256, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setClearColor(0x000000, 0);
    renderer.render(scene, camera);
    return renderer.domElement.toDataURL("image/png");
  } catch {
    return null;
  } finally {
    renderer?.dispose();
    renderer?.forceContextLoss();
  }
}

export async function inspectGlb(file: File): Promise<GlbInspection> {
  if (file.size > GLB_MAX_BYTES) {
    throw new Error("GLB 文件超过 20 MB");
  }
  if (!file.name.toLowerCase().endsWith(".glb")) {
    throw new Error("目前只支持 .glb 文件");
  }
  const buffer = await file.arrayBuffer();
  const loader = new GLTFLoader();
  const gltf = await loader.parseAsync(buffer, "");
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
