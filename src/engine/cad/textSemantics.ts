import type { CadText } from "./types";

/**
 * CAD 文字语义识别：管径标注 / 标高 / 回风夹道 / 房间名。
 * 只做「识别与关联」，不生成图纸没有的构件。
 */

export type DuctSizeAnnotation = {
  system: "supply" | "fresh" | "return" | "exhaust";
  /** 截面宽（mm，图纸单位换算后由调用方处理） */
  w: number;
  /** 截面高（mm） */
  h: number;
};

/** "SA 900×1000" / "OA 500×400" / "RA 800×630" / "EA ..." */
export function parseDuctSize(text: string): DuctSizeAnnotation | null {
  const m = String(text ?? "").match(
    /^\s*(SA|OA|RA|EA)\s*(\d{2,4})\s*[×xX*]\s*(\d{2,4})\s*$/i
  );
  if (!m) return null;
  const sys = m[1].toUpperCase();
  return {
    system:
      sys === "SA"
        ? "supply"
        : sys === "OA"
          ? "fresh"
          : sys === "RA"
            ? "return"
            : "exhaust",
    w: Number(m[2]),
    h: Number(m[3]),
  };
}

/** "FL+3.50" → 3500（mm）；图纸单位 m */
export function parseElevation(text: string): number | null {
  const m = String(text ?? "").match(/^\s*FL\s*\+\s*([\d.]+)\s*$/i);
  if (!m) return null;
  const v = Number(m[1]);
  if (!Number.isFinite(v) || v <= 0 || v > 20) return null;
  return v * 1000;
}

/** "RAC" / "Return Air Chase" → 回风夹道标注 */
export function isRacLabel(text: string): boolean {
  const t = String(text ?? "");
  return /^\s*RAC\s*$/i.test(t) || /return\s*air\s*chase/i.test(t);
}

/** 轴号 / 尺寸 / 标高 / 管径等「非房间名」文字 */
function isAnnotationText(text: string): boolean {
  const t = String(text ?? "").trim();
  if (!t) return true;
  if (parseDuctSize(t) || parseElevation(t) || isRacLabel(t)) return true;
  if (/^\d+$/.test(t)) return true; // 轴号数字
  if (/^[A-Z]$/.test(t)) return true; // 轴号字母
  if (/^\d{2,4}\s*[×xX*]\s*\d{2,4}/.test(t)) return true; // 尺寸
  if (/^\d+[,.]\d{3}/.test(t)) return true; // "2,000x2,400"
  if (/^(UP|DN|DOWN)$/i.test(t)) return true;
  if (/mm|thickness|Rockwool|Sandwich/i.test(t)) return true; // 材料说明
  if (/platform|height|steel/i.test(t)) return true; // 钢平台说明
  return false;
}

/** 房间名候选：非标注、长度合理、含字母或中文 */
export function isRoomNameCandidate(text: string): boolean {
  const t = String(text ?? "").trim();
  if (t.length < 2 || t.length > 40) return false;
  if (isAnnotationText(t)) return false;
  return /[A-Za-z一-鿿]/.test(t);
}

export type ClassifiedTexts = {
  ductSizes: Array<CadText & { size: DuctSizeAnnotation }>;
  elevations: Array<CadText & { elevationMm: number }>;
  racLabels: CadText[];
  roomNames: CadText[];
};

export function classifyTexts(texts: CadText[]): ClassifiedTexts {
  const ductSizes: ClassifiedTexts["ductSizes"] = [];
  const elevations: ClassifiedTexts["elevations"] = [];
  const racLabels: CadText[] = [];
  const roomNames: CadText[] = [];
  for (const t of texts) {
    const text = String((t as CadText).text ?? "");
    const size = parseDuctSize(text);
    if (size) {
      ductSizes.push({ ...t, text, size });
      continue;
    }
    const elev = parseElevation(text);
    if (elev != null) {
      elevations.push({ ...t, text, elevationMm: elev });
      continue;
    }
    if (isRacLabel(text)) {
      racLabels.push({ ...t, text });
      continue;
    }
    if (isRoomNameCandidate(text)) roomNames.push({ ...t, text });
  }
  return { ductSizes, elevations, racLabels, roomNames };
}
