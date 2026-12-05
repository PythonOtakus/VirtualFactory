/** CAD 图层角色：封闭枚举，禁止 LLM 发明新类型 */

export const CAD_LAYER_ROLES = [
  "wall",
  "metal_enclosure",
  "door_window",
  "supply_duct",
  "return_duct",
  "fresh_duct",
  "duct_centerline",
  "valve",
  "equipment",
  "ceiling",
  "axis",
  "dim",
  "text_label",
  "ignore",
  "underlay",
] as const;

export type CadLayerRole = (typeof CAD_LAYER_ROLES)[number];

export const CAD_LAYER_ROLE_LABELS: Record<CadLayerRole, string> = {
  wall: "墙/壁板",
  metal_enclosure: "金属围护",
  door_window: "门窗",
  supply_duct: "送风管轮廓",
  return_duct: "回风管轮廓",
  fresh_duct: "新风管轮廓",
  duct_centerline: "风管中心线",
  valve: "阀门",
  equipment: "设备",
  ceiling: "吊顶",
  axis: "轴线",
  dim: "尺寸标注",
  text_label: "文字标注",
  ignore: "忽略",
  underlay: "参考底图",
};

export type CadDuctSystem = "supply" | "return" | "fresh";

export type CadLayerMapping = {
  layer: string;
  role: CadLayerRole;
  /** 仅允许现有 catalog id */
  catalogHint?: string;
  system?: CadDuctSystem;
  confidence: number;
  evidence?: string;
};

export function isCadLayerRole(v: string): v is CadLayerRole {
  return (CAD_LAYER_ROLES as readonly string[]).includes(v);
}

/** 底图类角色：默认可见（细线低透明） */
export const UNDERLAY_DEFAULT_VISIBLE_ROLES: ReadonlySet<CadLayerRole> = new Set([
  "underlay",
  "axis",
  "ceiling",
]);

/** 标注类角色：默认隐藏（避免全览文字挤在一起） */
export const UNDERLAY_DEFAULT_HIDDEN_ROLES: ReadonlySet<CadLayerRole> = new Set([
  "dim",
  "text_label",
]);
