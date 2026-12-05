import { matchCleanroomSupplyPreset } from "./presets/cleanroom-supply";
import {
  type CadLayerMapping,
  type CadLayerRole,
  isCadLayerRole,
} from "./roles";
import type { CadLayerInfo } from "./types";

/** 通用层名规则（弱于预设，防过拟合） */
function ruleRole(name: string): CadLayerMapping | null {
  const n = name.trim();
  const leaf = n.includes("$") ? n.split("$").pop()! : n;

  if (!n || n === "0" || /defpoints/i.test(n)) {
    return {
      layer: n || "0",
      role: "ignore",
      confidence: 0.9,
      evidence: "规则：默认层/Defpoints",
    };
  }
  if (/duct|hvac|pipe|送风|回风|排风|新风|法兰|阀门|中心线/i.test(n)) {
    if (/中心线/i.test(n)) {
      const system = /回风/i.test(n)
        ? "return"
        : /新风/i.test(n)
          ? "fresh"
          : "supply";
      return {
        layer: n,
        role: "duct_centerline",
        catalogHint: system === "return" ? "duct-return" : "duct-main",
        system,
        confidence: 0.7,
        evidence: "规则：风管中心线",
      };
    }
    if (/阀门/i.test(n)) {
      return { layer: n, role: "valve", confidence: 0.65, evidence: "规则：阀门" };
    }
    if (/法兰|端线/i.test(n)) {
      return { layer: n, role: "ignore", confidence: 0.7, evidence: "规则：法兰/端线" };
    }
    if (/回风/i.test(n)) {
      return {
        layer: n,
        role: "return_duct",
        system: "return",
        confidence: 0.65,
        evidence: "规则：回风轮廓",
      };
    }
    if (/新风/i.test(n)) {
      return {
        layer: n,
        role: "fresh_duct",
        system: "fresh",
        confidence: 0.65,
        evidence: "规则：新风轮廓",
      };
    }
    return {
      layer: n,
      role: "supply_duct",
      system: "supply",
      confidence: 0.6,
      evidence: "规则：送风轮廓",
    };
  }
  if (/wall|墙|壁板|围护|partition|洁净.?壁/i.test(n) || /壁板/i.test(leaf)) {
    return { layer: n, role: "wall", confidence: 0.75, evidence: "规则：墙/壁板" };
  }
  if (/金属壁|METAL-S/i.test(n)) {
    return {
      layer: n,
      role: "metal_enclosure",
      confidence: 0.7,
      evidence: "规则：金属围护",
    };
  }
  if (/门窗|DOOR|WINDOW|WIND/i.test(n)) {
    return {
      layer: n,
      role: "door_window",
      confidence: 0.65,
      evidence: "规则：门窗",
    };
  }
  if (/吊顶|ceiling/i.test(n)) {
    return { layer: n, role: "ceiling", confidence: 0.7, evidence: "规则：吊顶" };
  }
  if (/(?:^|[^a-z])axis(?:$|[^a-z])|轴线/i.test(n)) {
    return { layer: n, role: "axis", confidence: 0.6, evidence: "规则：轴线" };
  }
  if (/dim|尺寸|标注|leader/i.test(n)) {
    return { layer: n, role: "dim", confidence: 0.65, evidence: "规则：标注" };
  }
  if (/text|anno|文字/i.test(n)) {
    return {
      layer: n,
      role: "text_label",
      confidence: 0.55,
      evidence: "规则：文字",
    };
  }
  return null;
}

/** 预设优先，否则通用规则，否则 underlay（弱）/ ignore */
export function buildDefaultMappings(layers: CadLayerInfo[]): CadLayerMapping[] {
  return layers.map((l) => {
    const preset = matchCleanroomSupplyPreset(l.name);
    if (preset) return preset;
    const ruled = ruleRole(l.name);
    if (ruled) return ruled;
    return {
      layer: l.name,
      role: "underlay" as CadLayerRole,
      confidence: 0.3,
      evidence: "未识别→底图",
    };
  });
}

/** 墙网快速模式：哪些层建议勾选 */
export function wallLayersFromMappings(mappings: CadLayerMapping[]): string[] {
  return mappings
    .filter((m) => m.role === "wall" || m.role === "metal_enclosure")
    .map((m) => m.layer);
}

export function sanitizeMappings(
  raw: unknown[],
  layerNames: string[]
): CadLayerMapping[] {
  const allowed = new Set(layerNames);
  const catalogOk = new Set([
    "duct-main",
    "duct-branch",
    "duct-return",
    "duct-elbow",
    "duct-cap",
    "door",
    "window",
    "equipment-placeholder",
    "hepa-unit",
    "return-grille",
  ]);
  const out: CadLayerMapping[] = [];
  for (const row of raw) {
    if (!row || typeof row !== "object") continue;
    const o = row as Record<string, unknown>;
    const layer = String(o.layer ?? "");
    if (!allowed.has(layer)) continue;
    const role = String(o.role ?? "");
    if (!isCadLayerRole(role)) continue;
    const hint = o.catalogHint ? String(o.catalogHint) : undefined;
    out.push({
      layer,
      role,
      catalogHint: hint && catalogOk.has(hint) ? hint : undefined,
      system:
        o.system === "supply" || o.system === "return" || o.system === "fresh"
          ? o.system
          : undefined,
      confidence: Math.min(1, Math.max(0, Number(o.confidence) || 0.5)),
      evidence: o.evidence ? String(o.evidence).slice(0, 80) : "LLM",
    });
  }
  return out;
}
