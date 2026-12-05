import * as THREE from "three";

const loader = new THREE.TextureLoader();
const texCache = new Map<string, Promise<THREE.Texture>>();

function loadTex(
  url: string,
  colorSpace: typeof THREE.SRGBColorSpace | typeof THREE.NoColorSpace,
  repeatU: number,
  repeatV: number
): Promise<THREE.Texture> {
  const key = `${url}|${repeatU}|${repeatV}|${colorSpace}`;
  const hit = texCache.get(key);
  if (hit) return hit;

  const pending = new Promise<THREE.Texture>((resolve, reject) => {
    loader.load(
      url,
      (tex) => {
        tex.colorSpace = colorSpace;
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(repeatU, repeatV);
        tex.anisotropy = 2;
        resolve(tex);
      },
      undefined,
      reject
    );
  });
  texCache.set(key, pending);
  return pending;
}

export type PreviewMaterials = {
  steel: THREE.MeshStandardMaterial;
  roof: THREE.MeshStandardMaterial;
  wall: THREE.MeshStandardMaterial;
  floor: THREE.MeshStandardMaterial;
  led: THREE.MeshStandardMaterial;
};

let matsPromise: Promise<PreviewMaterials> | null = null;

/** 加载预览用 PBR 材质（失败时回退纯色）。 */
export function loadPreviewMaterials(): Promise<PreviewMaterials> {
  if (matsPromise) return matsPromise;

  matsPromise = (async () => {
    // 无 env map 时高 metalness 会发黑；配合 RoomEnvironment 仍保持中等金属度
    const steelFallback = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      metalness: 0.55,
      roughness: 0.42,
    });
    const roofFallback = new THREE.MeshStandardMaterial({
      color: 0x4a5a6e,
      metalness: 0.35,
      roughness: 0.55,
    });
    const wallFallback = new THREE.MeshStandardMaterial({
      color: 0xe8ebef,
      metalness: 0.02,
      roughness: 0.72,
    });
    const floorFallback = new THREE.MeshStandardMaterial({
      color: 0xd5d8dc,
      roughness: 0.88,
      metalness: 0.02,
    });
    const led = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffffff,
      emissiveIntensity: 1.35,
      roughness: 0.4,
      metalness: 0,
      toneMapped: false,
    });

    try {
      const [sCol, sRough, sNorm, rCol, rRough, rNorm, fCol] =
        await Promise.all([
          loadTex(
            "/textures/steel_yellow/Metal008_1K-JPG_Color.jpg",
            THREE.SRGBColorSpace,
            0.4,
            0.4
          ),
          loadTex(
            "/textures/steel_yellow/Metal008_1K-JPG_Roughness.jpg",
            THREE.NoColorSpace,
            0.4,
            0.4
          ),
          loadTex(
            "/textures/steel_yellow/Metal008_1K-JPG_NormalGL.jpg",
            THREE.NoColorSpace,
            0.4,
            0.4
          ),
          loadTex(
            "/textures/roof_blue/Metal006_1K-JPG_Color.jpg",
            THREE.SRGBColorSpace,
            0.6,
            2.0
          ),
          loadTex(
            "/textures/roof_blue/Metal006_1K-JPG_Roughness.jpg",
            THREE.NoColorSpace,
            0.6,
            2.0
          ),
          loadTex(
            "/textures/roof_blue/Metal006_1K-JPG_NormalGL.jpg",
            THREE.NoColorSpace,
            0.6,
            2.0
          ),
          loadTex(
            "/textures/floor_epoxy/Concrete034_1K-JPG_Color.jpg",
            THREE.SRGBColorSpace,
            0.12,
            0.12
          ),
        ]);

      return {
        steel: new THREE.MeshStandardMaterial({
          map: sCol,
          roughnessMap: sRough,
          normalMap: sNorm,
          normalScale: new THREE.Vector2(0.45, 0.45),
          color: 0xe8c020,
          metalness: 0.55,
          roughness: 0.4,
          envMapIntensity: 0.85,
        }),
        roof: new THREE.MeshStandardMaterial({
          map: rCol,
          roughnessMap: rRough,
          normalMap: rNorm,
          normalScale: new THREE.Vector2(0.7, 0.7),
          color: 0x7a8a9c,
          metalness: 0.4,
          roughness: 0.48,
          envMapIntensity: 0.6,
        }),
        // 洁净室彩钢：平滑浅灰，不用粗糙石膏法线（避免墙面「麻点」）
        wall: new THREE.MeshStandardMaterial({
          color: 0xe6e9ed,
          metalness: 0.04,
          roughness: 0.68,
          envMapIntensity: 0.25,
        }),
        floor: new THREE.MeshStandardMaterial({
          map: fCol,
          color: 0xf2f3f5,
          roughness: 0.86,
          metalness: 0.02,
        }),
        led,
      };
    } catch {
      return {
        steel: steelFallback,
        roof: roofFallback,
        wall: wallFallback,
        floor: floorFallback,
        led,
      };
    }
  })();

  return matsPromise;
}

/** 压暗风管 GLB 材质，贴近哑光保温。 */
export function darkenDuctMaterials(root: THREE.Object3D) {
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh) || !obj.material) return;
    const list = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (let i = 0; i < list.length; i++) {
      const m = list[i];
      if (!(m instanceof THREE.MeshStandardMaterial)) continue;
      const c = m.clone();
      c.color.multiplyScalar(0.4);
      c.roughness = Math.max(c.roughness, 0.85);
      c.metalness = Math.min(c.metalness, 0.15);
      list[i] = c;
    }
    obj.material = Array.isArray(obj.material) ? list : list[0];
  });
}

/** 强化 LED GLB 自发光。 */
export function boostLedEmissive(root: THREE.Object3D) {
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh) || !obj.material) return;
    const list = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (let i = 0; i < list.length; i++) {
      const m = list[i];
      if (!(m instanceof THREE.MeshStandardMaterial)) continue;
      const c = m.clone();
      c.emissive.set(0xffffff);
      c.emissiveIntensity = Math.max(c.emissiveIntensity, 1.2);
      c.color.set(0xffffff);
      c.toneMapped = false;
      list[i] = c;
    }
    obj.material = Array.isArray(obj.material) ? list : list[0];
  });
}
