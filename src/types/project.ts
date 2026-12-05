/** 工程文档与实体类型。平面坐标：x 横向，y 进深，单位 mm。 */

export type EditorTool = "move" | "draw" | "delete";
export type AppMode = "edit" | "camera";
export type ViewMode = "2d" | "3d";
export type CatalogCategory =
  | "enclosure"
  | "opening"
  | "duct"
  | "filter"
  | "return"
  | "lighting"
  | "hang"
  | "equipment"
  | "cameras";

/** CAD 参考底图（不参与捕捉/房间检测） */
export type CadUnderlay = {
  visible: boolean;
  segments: Array<{ x0: number; y0: number; x1: number; y1: number }>;
  /** 标注类底图：默认隐藏，可手动开 */
  hiddenSegments?: Array<{ x0: number; y0: number; x1: number; y1: number }>;
};

export interface Corner {
  id: string;
  x: number;
  y: number;
}

export interface Wall {
  id: string;
  startId: string;
  endId: string;
}

export interface Room {
  id: string;
  name: string;
  /** 有序角点 id，逆时针或顺时针闭环 */
  cornerIds: string[];
  areaMm2: number;
}

export interface Item {
  id: string;
  catalogId: string;
  name: string;
  category: CatalogCategory;
  x: number;
  y: number;
  /** 绕竖直轴旋转，弧度 */
  rotation: number;
  width: number;
  depth: number;
  height: number;
  color: string;
  /** 底部标高 mm；吊装/风管用。缺省 0 */
  elevation?: number;
  /** 沿局部 X 的额外缩放（直管拉长） */
  scaleX?: number;
  /** 如 CAD 新风 `fresh` */
  tags?: string[];
}

export interface CameraPoint {
  id: string;
  name: string;
  x: number;
  y: number;
  /** 朝向，弧度；0 = +x */
  yaw: number;
  height: number;
  fov: number;
}

export interface ProjectMeta {
  wallHeight: number;
  wallThickness: number;
  gridSize: number;
  /** 3D 预览光环境；缺省按日间洁净 */
  previewEnv?: import("@/engine/previewEnv").PreviewEnv;
  /** CAD 全量导入留下的参考底图 */
  cadUnderlay?: CadUnderlay;
}

export interface ProjectDocument {
  version: 1;
  name: string;
  meta: ProjectMeta;
  corners: Corner[];
  walls: Wall[];
  rooms: Room[];
  items: Item[];
  cameras: CameraPoint[];
  activeCameraId: string | null;
}

export interface CatalogItemDef {
  id: string;
  name: string;
  category: CatalogCategory;
  width: number;
  depth: number;
  height: number;
  color: string;
  /** 放入场景时是否创建 CameraPoint 而非 Item */
  isCamera?: boolean;
  glb?: string;
  thumb?: string;
  anchor?: "bottom" | "center";
  /** GLB 局部朝向修正（绕 Y，弧度）；用于长轴不在局部 X 的导出件 */
  glbYawOffset?: number;
}

export function createEmptyDocument(name = "未命名户型"): ProjectDocument {
  return {
    version: 1,
    name,
    meta: {
      wallHeight: 3200,
      wallThickness: 120,
      gridSize: 100,
      previewEnv: {
        tone: "day",
        exposure: 1.2,
        ambient: 0.55,
        sun: 0.7,
        warmth: 0.05,
        bloom: true,
      },
    },
    corners: [],
    walls: [],
    rooms: [],
    items: [],
    cameras: [],
    activeCameraId: null,
  };
}
