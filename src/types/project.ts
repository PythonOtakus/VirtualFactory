/** 工程文档与实体类型。平面坐标：x 横向，y 进深，单位 mm。 */

export type EditorTool = "move" | "draw" | "delete";
export type AppMode = "edit" | "camera";
export type ViewMode = "2d" | "3d";
export type CatalogCategory = "openings" | "furniture" | "lights" | "cameras";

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
}

export function createEmptyDocument(name = "未命名户型"): ProjectDocument {
  return {
    version: 1,
    name,
    meta: {
      wallHeight: 3200,
      wallThickness: 120,
      gridSize: 100,
    },
    corners: [],
    walls: [],
    rooms: [],
    items: [],
    cameras: [],
    activeCameraId: null,
  };
}
