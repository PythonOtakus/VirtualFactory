/** CAD 导入：通用线段 / 图层，不绑定特定图纸图层名。 */

export type CadUnit = "mm" | "m";

export type CadSegment = {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  layer: string;
};

export type CadInsert = {
  x: number;
  y: number;
  layer: string;
  name: string;
  rotation: number;
  sx: number;
  sy: number;
};

/** CAD 文字（TEXT / MTEXT）：内容 + 插入点 */
export type CadText = {
  x: number;
  y: number;
  layer: string;
  text: string;
  /** 字高（图纸单位） */
  height: number;
};

export type CadLayerInfo = {
  name: string;
  segmentCount: number;
  insertCount?: number;
  /** 启发式建议勾选（快速户型） */
  suggested: boolean;
  reason: string;
};

export type CadParseResult = {
  layers: CadLayerInfo[];
  segments: CadSegment[];
  inserts: CadInsert[];
  texts: CadText[];
  warnings: string[];
};

export type CadImportOptions = {
  unit: CadUnit;
  selectedLayers: string[];
  /** 近正交角度阈值（度） */
  orthoDeg?: number;
  /** 端点合并容差（导入单位，乘系数前） */
  mergeTol?: number;
  minLength?: number;
  /** 双线墙合并间距（mm，乘单位系数后） */
  doubleLineGap?: number;
  /** 交点延伸闭合距离（mm） */
  extendTol?: number;
  /** 全局墙厚（mm，乘单位系数前）；双线测厚优先，缺省用图层默认 */
  wallThickness?: number;
};

export type CadBuildReport = {
  walls: number;
  corners: number;
  rooms: number;
  keptSegments: number;
  discardedSlanted: number;
  discardedShort: number;
  /** 墙线预处理后段数 */
  cleanedSegments?: number;
  extendedJoints?: number;
  /** 实际采用墙厚（mm） */
  wallThickness?: number;
  /** 墙厚来源：双线测厚 / 图层默认 / 全局 */
  wallThicknessSource?: "measured" | "layer-default" | "global";
};

export type CadBuildFullReport = CadBuildReport & {
  ducts: number;
  openings: number;
  equipment: number;
  underlaySegments: number;
  /** CAD 识别 HEPA 台数 */
  hepa?: number;
  /** CAD 识别回风口数 */
  returnGrille?: number;
  warnings: string[];
};
