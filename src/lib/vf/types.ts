import {
  DEFAULT_FINISHES,
  DEFAULT_LIGHTING,
  type VfFinishes,
  type VfLighting,
  type VfMaterialId,
} from "./materials";
import type { VfCatalogId } from "./catalog";

export type VfProjectKind =
  | "home"
  | "commercial"
  | "scene3d"
  | "garden"
  | "wedding"
  | "exhibition"
  | "villa";

export type VfWall = {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  /** 画布单位；未设置时跟随楼层默认墙厚 */
  thickness?: number;
  /** 画布单位；未设置时跟随楼层默认层高 */
  height?: number;
  /** 未设置时跟随楼层墙面材质 */
  materialId?: VfMaterialId;
};

export type VfTool = "select" | "wall" | "door" | "window" | "item" | "light";

export type VfOpeningKind = "door" | "window";

export type VfOpening = {
  id: string;
  kind: VfOpeningKind;
  wallId: string;
  /** 沿墙中心线从 start 到洞口中点的距离，画布单位 */
  offset: number;
  /** 洞口宽度，画布单位 */
  width: number;
  /** 洞口高度，画布单位 */
  height: number;
  /** 窗台高/门底高，画布单位 */
  sill: number;
  /** 门合页所在端；默认 start */
  hinge?: "start" | "end";
  /** 门扇开向；默认 in */
  swing?: "in" | "out";
  /** 门套/窗框；默认 true */
  frame?: boolean;
  /** 窗竖向分格数；默认 0 */
  mullions?: number;
  /** 门/窗样式 */
  style?: "single" | "double" | "sliding" | "casement" | "fixed";
};

export type VfItemCatalogId = VfCatalogId | "imported";

export type VfItem = {
  id: string;
  catalogId: VfItemCatalogId;
  /** 本地 GLB 素材 ID；存在时 3D 优先加载该素材 */
  assetId?: string;
  /** 成组 ID；同组家具一起选择/变换 */
  groupId?: string;
  name: string;
  x: number;
  y: number;
  /** 绕竖直轴旋转，弧度 */
  rotation: number;
  width: number;
  depth: number;
  height: number;
  color: string;
  accent: string;
  /** 参数化柜体/楼梯 */
  params?: {
    doors?: number;
    drawers?: number;
    steps?: number;
    holeWidth?: number;
    holeHeight?: number;
    holeOffset?: number;
    /** 参数化矩形风管变径；均为画布单位 */
    ductLength?: number;
    ductInletWidth?: number;
    ductInletHeight?: number;
    ductOutletWidth?: number;
    ductOutletHeight?: number;
    ductOffsetWidth?: number;
    ductOffsetHeight?: number;
  };
  /** 离地高度，画布单位；结构梁等悬空构件使用 */
  elevation?: number;
  /** 悬空构件不参与平面碰撞检测 */
  overhead?: boolean;
};

export type VfAsset = {
  id: string;
  name: string;
  widthMm: number;
  depthMm: number;
  heightMm: number;
  /** PNG data URL；缩略图生成失败时为 null */
  thumbnail: string | null;
  createdAt: string;
};

export type VfAssetRecord = VfAsset & {
  blob: Blob;
};

export type VfRoom = {
  id: string;
  name: string;
  wallIds: string[];
  polygon: Array<{ x: number; y: number }>;
  /** mm² */
  areaMm2: number;
  /** 用于重算时保留名称 */
  fingerprint: string;
};

/** 非当前楼层的完整快照，随工程一起保存 */
export type VfFloorSnapshot = {
  id: string;
  name: string;
  level: number;
  walls: VfWall[];
  openings: VfOpening[];
  items: VfItem[];
  rooms: VfRoom[];
  cameras: VfCamera[];
  lights: VfLight[];
  finishes: VfFinishes;
  lighting: VfLighting;
};

export type VfVec3 = {
  x: number;
  y: number;
  z: number;
};

export const COSTING_CATEGORIES = [
  "墙面",
  "地面",
  "吊顶",
  "踢脚线",
  "门",
  "窗",
  "家具",
  "灯具",
] as const;

export const LOSS_CATEGORIES: string[] = ["墙面", "地面", "吊顶", "踢脚线"];

export type VfCosting = {
  /** 分类参考单价，元 */
  prices: Record<string, number>;
  /** 材料损耗率 0–0.5 */
  lossRate: number;
  /** 税率 0–0.3 */
  taxRate: number;
};

export const DEFAULT_COSTING: VfCosting = {
  prices: {
    墙面: 120,
    地面: 180,
    吊顶: 160,
    踢脚线: 35,
    门: 1500,
    窗: 900,
    家具: 800,
    灯具: 300,
  },
  lossRate: 0.05,
  taxRate: 0.09,
};

export type VfCamera = {
  id: string;
  name: string;
  position: VfVec3;
  target: VfVec3;
  /** 垂直视场角，度 */
  fov: number;
  /** 两点透视：锁定水平视线，垂直线保持垂直 */
  twoPoint?: boolean;
  /** 投影方式，默认透视 */
  projection?: "perspective" | "ortho";
  /** 正交相机缩放，默认 1 */
  zoom?: number;
  /** 正交相机垂直半高（画布单位），用于跨刷新恢复构图 */
  orthoSize?: number;
};

export type VfLightKind = "point" | "spot" | "area";

/** IES 配光摘要；当前用主光束/场角近似为射灯锥角 */
export type VfIesProfile = {
  name: string;
  /** 峰值光强，cd */
  maxCandela: number;
  /** 50% 峰值半角，度 */
  beamAngle: number;
  /** 10% 峰值半角，度 */
  fieldAngle: number;
  lumens?: number;
  watts?: number;
};

export type VfLight = {
  id: string;
  kind: VfLightKind;
  name: string;
  /** 平面 X/Y，画布单位 */
  x: number;
  y: number;
  /** 距地高度，画布单位 */
  height: number;
  /** 相对强度 */
  intensity: number;
  color: string;
  /** 照射距离，画布单位 */
  distance: number;
  /** 射灯锥角，度 */
  angle: number;
  /** 射灯边缘柔化 0–1 */
  penumbra: number;
  /** 面光/灯带宽度，画布单位 */
  width: number;
  /** 面光/灯带深度，画布单位 */
  depth: number;
  /** 面光/灯带平面旋转，弧度 */
  rotation: number;
  /** 是否启用 */
  enabled: boolean;
  /** 灯组名称；同组灯光可统一开关 */
  group?: string;
  /** 是否投射阴影 */
  shadow: boolean;
  /** IES 配光摘要（射灯近似使用） */
  ies?: VfIesProfile;
};

export type VfProject = {
  schemaVersion: 1;
  id: string;
  name: string;
  kind: VfProjectKind;
  createdAt: string;
  updatedAt: string;
  walls: VfWall[];
  openings: VfOpening[];
  items: VfItem[];
  rooms: VfRoom[];
  cameras: VfCamera[];
  lights: VfLight[];
  finishes: VfFinishes;
  lighting: VfLighting;
  meta: {
    floorHeight: number;
    wallThickness: number;
    slabThickness: number;
    floorName: string;
    /** 家具移动/旋转时阻止新增重叠 */
    collisionEnabled: boolean;
    /** 实时渲染质量档位 */
    renderQuality: "low" | "medium" | "high";
    /** 计价规则 */
    costing?: VfCosting;
    /** 当前楼层标识与层数 */
    activeFloorId?: string;
    floorLevel?: number;
    /** 其它楼层的完整快照 */
    floors?: VfFloorSnapshot[];
  };
};

export const PROJECT_KIND_LABEL: Record<VfProjectKind, string> = {
  home: "家装设计",
  commercial: "公装设计",
  scene3d: "3D场景创作",
  garden: "花园设计",
  wedding: "婚礼设计",
  exhibition: "陈列设计",
  villa: "别墅设计",
};

export function createEmptyProject(
  name: string,
  kind: VfProjectKind = "commercial"
): VfProject {
  const now = new Date().toISOString();
  return {
    schemaVersion: 1,
    id: makeId(),
    name,
    kind,
    createdAt: now,
    updatedAt: now,
    walls: [],
    openings: [],
    items: [],
    rooms: [],
    cameras: [],
    lights: [],
    finishes: { ...DEFAULT_FINISHES },
    lighting: { ...DEFAULT_LIGHTING },
    meta: {
      floorHeight: 2800,
      wallThickness: 120,
      slabThickness: 120,
      floorName: "1F",
      floorLevel: 1,
      activeFloorId: makeId(),
      floors: [],
      collisionEnabled: true,
      renderQuality: "medium",
      costing: {
        ...DEFAULT_COSTING,
        prices: { ...DEFAULT_COSTING.prices },
      },
    },
  };
}

export function makeId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `vf_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}
