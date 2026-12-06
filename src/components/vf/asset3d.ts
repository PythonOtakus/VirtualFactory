import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { VfItem } from "@/lib/vf/types";
import { getAssetRecord } from "@/lib/vf/storage";

const loader = new GLTFLoader();
const prototypeCache = new Map<string, Promise<THREE.Group>>();

function loadPrototype(assetId: string): Promise<THREE.Group> {
  const cached = prototypeCache.get(assetId);
  if (cached) return cached;
  const pending = (async () => {
    const record = await getAssetRecord(assetId);
    if (!record) throw new Error("素材不存在");
    const url = URL.createObjectURL(record.blob);
    try {
      const gltf = await loader.loadAsync(url);
      return gltf.scene;
    } finally {
      URL.revokeObjectURL(url);
    }
  })();
  prototypeCache.set(assetId, pending);
  pending.catch(() => prototypeCache.delete(assetId));
  return pending;
}

function cloneWithResources(source: THREE.Object3D): THREE.Object3D {
  const clone = source.clone(true);
  clone.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    child.geometry = child.geometry.clone();
    child.material = Array.isArray(child.material)
      ? child.material.map((material) => material.clone())
      : child.material.clone();
    child.castShadow = true;
    child.receiveShadow = true;
  });
  return clone;
}

export function createAssetPlaceholder(item: VfItem): THREE.Group {
  const group = new THREE.Group();
  group.position.set(item.x, 0.04 + (item.elevation ?? 0), item.y);
  group.rotation.y = item.rotation;
  group.userData.kind = "furniture-placeholder";
  group.userData.itemId = item.id;
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(item.width, item.height, item.depth),
    new THREE.MeshStandardMaterial({
      color: item.color,
      roughness: 0.85,
      transparent: true,
      opacity: 0.42,
    })
  );
  mesh.position.y = item.height / 2;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return group;
}

export async function createAssetInstance(item: VfItem): Promise<THREE.Group> {
  if (!item.assetId) throw new Error("缺少素材 ID");
  const prototype = await loadPrototype(item.assetId);
  const model = cloneWithResources(prototype);
  const extras: THREE.Object3D[] = [];
  model.traverse((child) => {
    if (child instanceof THREE.Light || child instanceof THREE.Camera) {
      extras.push(child);
    }
  });
  for (const extra of extras) extra.parent?.remove(extra);
  const box = new THREE.Box3().setFromObject(model);
  if (box.isEmpty()) throw new Error("素材为空");
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const scaleX = item.width / (size.x || 1);
  const scaleY = item.height / (size.y || 1);
  const scaleZ = item.depth / (size.z || 1);

  const scaler = new THREE.Group();
  scaler.add(model);
  scaler.scale.set(scaleX, scaleY, scaleZ);
  scaler.position.set(
    -center.x * scaleX,
    -box.min.y * scaleY,
    -center.z * scaleZ
  );

  const group = new THREE.Group();
  group.position.set(item.x, 0.04 + (item.elevation ?? 0), item.y);
  group.rotation.y = item.rotation;
  group.userData.kind = "furniture";
  group.userData.assetId = item.assetId;
  group.userData.itemId = item.id;
  group.add(scaler);
  return group;
}
