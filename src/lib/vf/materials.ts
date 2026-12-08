export type VfMaterialId =
  | "warm-white"
  | "light-gray"
  | "blue-gray"
  | "white-panel"
  | "oak"
  | "walnut"
  | "concrete"
  | "dark-stone"
  | "plaster-white"
  | "concrete-floor"
  | "pvc-floor"
  | "fabric-gray"
  | "metal-brushed"
  | "plastic-white"
  | "oak-floor"
  | "walnut-wood"
  | "carpet-wool"
  | "fabric-tweed"
  | "fabric-oatmeal"
  | "fabric-linen"
  | "travertine";

export type VfMaterialDef = {
  id: VfMaterialId;
  name: string;
  color: string;
  roughness: number;
  metalness: number;
  maps?: {
    color?: string;
    normal?: string;
    roughness?: string;
    metalness?: string;
  };
  repeat?: [number, number];
};

export const MATERIALS: VfMaterialDef[] = [
  {
    id: "warm-white",
    name: "暖白",
    color: "#e8e2d8",
    roughness: 0.9,
    metalness: 0,
  },
  {
    id: "light-gray",
    name: "浅灰",
    color: "#cbd5e1",
    roughness: 0.92,
    metalness: 0,
  },
  {
    id: "blue-gray",
    name: "蓝灰",
    color: "#8fa4bf",
    roughness: 0.9,
    metalness: 0.02,
  },
  {
    id: "white-panel",
    name: "白色墙板",
    color: "#f1f4f8",
    roughness: 0.86,
    metalness: 0,
  },
  {
    id: "oak",
    name: "橡木",
    color: "#b98b5e",
    roughness: 0.72,
    metalness: 0,
  },
  {
    id: "walnut",
    name: "胡桃木",
    color: "#6f4a34",
    roughness: 0.7,
    metalness: 0,
  },
  {
    id: "concrete",
    name: "水泥",
    color: "#9aa3ad",
    roughness: 0.96,
    metalness: 0,
  },
  {
    id: "dark-stone",
    name: "深色石材",
    color: "#4a5560",
    roughness: 0.55,
    metalness: 0.05,
  },
  {
    id: "plaster-white",
    name: "白色乳胶漆（贴图）",
    color: "#f1f1ed",
    roughness: 0.9,
    metalness: 0,
    maps: {
      color: "/textures/plaster-white/color.jpg",
      normal: "/textures/plaster-white/normal.jpg",
      roughness: "/textures/plaster-white/roughness.jpg",
    },
    repeat: [3, 2],
  },
  {
    id: "concrete-floor",
    name: "水泥地坪（贴图）",
    color: "#a7a39a",
    roughness: 0.96,
    metalness: 0,
    maps: {
      color: "/textures/concrete-floor/color.jpg",
      normal: "/textures/concrete-floor/normal.jpg",
      roughness: "/textures/concrete-floor/roughness.jpg",
    },
    repeat: [4, 4],
  },
  {
    id: "pvc-floor",
    name: "PVC 洁净地板",
    color: "#eef3f4",
    roughness: 0.62,
    metalness: 0.02,
    maps: {
      color: "/textures/pvc-floor/color.jpg",
      normal: "/textures/pvc-floor/normal.jpg",
      roughness: "/textures/pvc-floor/roughness.jpg",
    },
    repeat: [4, 4],
  },
  {
    id: "fabric-gray",
    name: "织物灰（贴图）",
    color: "#8d9199",
    roughness: 0.92,
    metalness: 0,
    maps: {
      color: "/textures/fabric-gray/color.jpg",
      normal: "/textures/fabric-gray/normal.jpg",
      roughness: "/textures/fabric-gray/roughness.jpg",
    },
    repeat: [2, 2],
  },
  {
    id: "metal-brushed",
    name: "拉丝金属（贴图）",
    color: "#c7c9cc",
    roughness: 0.38,
    metalness: 0.82,
    maps: {
      color: "/textures/metal-brushed/color.jpg",
      normal: "/textures/metal-brushed/normal.jpg",
      roughness: "/textures/metal-brushed/roughness.jpg",
      metalness: "/textures/metal-brushed/metalness.jpg",
    },
    repeat: [3, 2],
  },
  {
    id: "plastic-white",
    name: "白色塑料（贴图）",
    color: "#ececec",
    roughness: 0.62,
    metalness: 0,
    maps: {
      color: "/textures/plastic-white/color.jpg",
      normal: "/textures/plastic-white/normal.jpg",
      roughness: "/textures/plastic-white/roughness.jpg",
    },
    repeat: [2, 2],
  },
  {
    id: "oak-floor",
    name: "自然橡木地板",
    color: "#b58a5e",
    roughness: 0.58,
    metalness: 0,
    maps: {
      color: "/textures/oak-floor/color.jpg",
      normal: "/textures/oak-floor/normal.jpg",
      roughness: "/textures/oak-floor/roughness.jpg",
    },
    repeat: [6, 4],
  },
  {
    id: "walnut-wood",
    name: "深胡桃木饰面",
    color: "#5b3d2d",
    roughness: 0.56,
    metalness: 0,
    maps: {
      color: "/textures/walnut-wood/color.jpg",
      normal: "/textures/walnut-wood/normal.jpg",
      roughness: "/textures/walnut-wood/roughness.jpg",
    },
    repeat: [3, 3],
  },
  {
    id: "carpet-wool",
    name: "灰色羊毛地毯",
    color: "#989188",
    roughness: 0.98,
    metalness: 0,
    maps: {
      color: "/textures/carpet-wool/color.jpg",
      normal: "/textures/carpet-wool/normal.jpg",
      roughness: "/textures/carpet-wool/roughness.jpg",
    },
    repeat: [4, 4],
  },
  {
    id: "fabric-tweed",
    name: "灰色粗花呢",
    color: "#8e8b83",
    roughness: 0.94,
    metalness: 0,
    maps: {
      color: "/textures/fabric-tweed/color.jpg",
      normal: "/textures/fabric-tweed/normal.jpg",
      roughness: "/textures/fabric-tweed/roughness.jpg",
    },
    repeat: [3, 3],
  },
  {
    id: "fabric-oatmeal",
    name: "燕麦色织物",
    color: "#9b937f",
    roughness: 0.95,
    metalness: 0,
    maps: {
      color: "/textures/fabric-oatmeal/color.jpg",
      normal: "/textures/fabric-oatmeal/normal.jpg",
      roughness: "/textures/fabric-oatmeal/roughness.jpg",
    },
    repeat: [3, 3],
  },
  {
    id: "fabric-linen",
    name: "米白亚麻",
    color: "#c8b8a2",
    roughness: 0.93,
    metalness: 0,
    maps: {
      color: "/textures/fabric-linen/color.jpg",
      normal: "/textures/fabric-linen/normal.jpg",
      roughness: "/textures/fabric-linen/roughness.jpg",
    },
    repeat: [3, 3],
  },
  {
    id: "travertine",
    name: "浅色洞石",
    color: "#c8baa7",
    roughness: 0.58,
    metalness: 0.02,
    maps: {
      color: "/textures/travertine/color.jpg",
      normal: "/textures/travertine/normal.jpg",
      roughness: "/textures/travertine/roughness.jpg",
    },
    repeat: [3, 2],
  },
];

export function getMaterialDef(id: VfMaterialId): VfMaterialDef {
  return MATERIALS.find((material) => material.id === id) ?? MATERIALS[0];
}

export type VfFinishes = {
  wall: VfMaterialId;
  floor: VfMaterialId;
  ceiling: VfMaterialId;
};

export const DEFAULT_FINISHES: VfFinishes = {
  wall: "warm-white",
  floor: "oak",
  ceiling: "white-panel",
};

export type VfLighting = {
  exposure: number;
  ambient: number;
  sun: number;
  warmth: number;
  /** IBL 环境反射强度 */
  ibl: number;
  /** 环境贴图来源 */
  environment: "studio" | "studio-exr" | "procedural";
  /** 环境贴图旋转，度 */
  environmentRotation: number;
  /** 是否把环境贴图显示为背景 */
  showEnvironmentBackground: boolean;
  /** 背景强度 */
  backgroundIntensity: number;
  /** 背景模糊 0–1 */
  backgroundBlurriness: number;
};

export const DEFAULT_LIGHTING: VfLighting = {
  exposure: 1.05,
  ambient: 1.3,
  sun: 2.4,
  warmth: 0.05,
  ibl: 0.8,
  environment: "studio",
  environmentRotation: 0,
  showEnvironmentBackground: false,
  backgroundIntensity: 1,
  backgroundBlurriness: 0.15,
};
