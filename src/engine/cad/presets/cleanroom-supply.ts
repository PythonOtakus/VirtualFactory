import type { CadLayerMapping } from "../roles";

/**
 * 只读预设：针对洁净室平面 + 送风/吊顶类图层命名。
 * 用叶名/关键词匹配，避免把完整 xref 前缀写死进生成逻辑。
 */
type Rule = {
  test: RegExp;
  role: CadLayerMapping["role"];
  catalogHint?: string;
  system?: CadLayerMapping["system"];
  confidence: number;
  evidence: string;
};

const RULES: Rule[] = [
  {
    test: /WALL.*洁净壁板|洁净壁板|WALL-50/i,
    role: "wall",
    confidence: 0.95,
    evidence: "预设：洁净壁板墙",
  },
  {
    test: /A-METAL-S|金属壁|金属围护/i,
    role: "metal_enclosure",
    confidence: 0.9,
    evidence: "预设：金属围护",
  },
  {
    test: /DWXM-WIND|门窗|DOOR|WINDOW/i,
    role: "door_window",
    confidence: 0.9,
    evidence: "预设：门窗",
  },
  {
    test: /DUCT-送风中心线|送风中心线/i,
    role: "duct_centerline",
    catalogHint: "duct-main",
    system: "supply",
    confidence: 0.95,
    evidence: "预设：送风中心线",
  },
  {
    test: /DUCT-新风中心线|新风中心线/i,
    role: "duct_centerline",
    catalogHint: "duct-main",
    system: "fresh",
    confidence: 0.9,
    evidence: "预设：新风中心线",
  },
  {
    test: /DUCT-送风管(?!端|法|阀|中)/i,
    role: "supply_duct",
    system: "supply",
    confidence: 0.9,
    evidence: "预设：送风管轮廓",
  },
  {
    test: /DUCT-回风/i,
    role: "return_duct",
    catalogHint: "duct-return",
    system: "return",
    confidence: 0.85,
    evidence: "预设：回风管",
  },
  {
    test: /DUCT-新风管(?!中)/i,
    role: "fresh_duct",
    system: "fresh",
    confidence: 0.85,
    evidence: "预设：新风管轮廓",
  },
  {
    test: /送风阀门|阀门/i,
    role: "valve",
    confidence: 0.8,
    evidence: "预设：阀门",
  },
  {
    test: /法兰|管端线/i,
    role: "ignore",
    confidence: 0.85,
    evidence: "预设：法兰/端线示意",
  },
  {
    test: /吊顶|ceiling/i,
    role: "underlay",
    confidence: 0.8,
    evidence: "预设：吊顶→底图",
  },
  {
    test: /AXIS|轴线/i,
    role: "underlay",
    confidence: 0.75,
    evidence: "预设：轴线→底图",
  },
  {
    test: /DIM|尺寸|标注|LEAD|DOTE|_RDI|粗实线|AM_0|AM_5/i,
    role: "underlay",
    confidence: 0.7,
    evidence: "预设：辅助/标注→底图",
  },
  {
    test: /^0$/i,
    role: "ignore",
    confidence: 0.9,
    evidence: "预设：层0杂项忽略",
  },
  {
    test: /defpoints/i,
    role: "ignore",
    confidence: 1,
    evidence: "预设：Defpoints",
  },
];

function leafName(layer: string): string {
  const parts = layer.split("$");
  return parts[parts.length - 1] || layer;
}

/** 将图层名套用洁净室送风预设；未命中返回 null */
export function matchCleanroomSupplyPreset(
  layer: string
): CadLayerMapping | null {
  const leaf = leafName(layer);
  const hay = `${layer}\n${leaf}`;
  for (const r of RULES) {
    if (r.test.test(hay) || r.test.test(leaf)) {
      return {
        layer,
        role: r.role,
        catalogHint: r.catalogHint,
        system: r.system,
        confidence: r.confidence,
        evidence: r.evidence,
      };
    }
  }
  return null;
}

export const CLEANROOM_SUPPLY_PRESET_ID = "cleanroom-supply";
