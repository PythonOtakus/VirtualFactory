import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

const cache = new Map<string, Promise<THREE.Group>>();
const loader = new GLTFLoader();

export function loadCatalogModel(url: string): Promise<THREE.Group> {
  const hit = cache.get(url);
  if (hit) return hit.then((g) => g.clone(true));

  const pending = new Promise<THREE.Group>((resolve, reject) => {
    loader.load(
      url,
      (gltf) => {
        const root = new THREE.Group();
        root.add(gltf.scene);
        root.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
          }
        });
        cache.set(url, Promise.resolve(root));
        resolve(root.clone(true));
      },
      undefined,
      reject
    );
  });
  cache.set(url, pending);
  return pending;
}
