import type { ProjectMeta } from "@/types/project";

/** 预览环境预设 id */
export type PreviewEnvPresetId = "day" | "industrial" | "contrast";

export type PreviewEnvTone = PreviewEnvPresetId | "custom";

/**
 * 写入工程 meta 的 3D 预览光环境（随 JSON 导出）。
 * 数值为相对强度，由 View3D 映射到灯光 / toneMapping / Bloom。
 */
export interface PreviewEnv {
  /** 当前选用的预设；拖动滑条后变为 custom */
  tone: PreviewEnvTone;
  /** 曝光 0.6–1.8 */
  exposure: number;
  /** 环境/半球光强度 0.05–1.2 */
  ambient: number;
  /** 平行光（阳光）强度 0.1–1.5 */
  sun: number;
  /** 冷暖：-1 冷 … 0 中性 … +1 暖 */
  warmth: number;
  /** 是否启用弱 Bloom */
  bloom: boolean;
}

export const PREVIEW_ENV_PRESET_LABELS: Record<PreviewEnvPresetId, string> = {
  day: "日间洁净",
  industrial: "偏暗工业",
  contrast: "高对比",
};

export const PREVIEW_ENV_PRESETS: Record<PreviewEnvPresetId, PreviewEnv> = {
  day: {
    tone: "day",
    exposure: 1.2,
    ambient: 0.55,
    sun: 0.7,
    warmth: 0.05,
    bloom: true,
  },
  industrial: {
    tone: "industrial",
    exposure: 0.95,
    ambient: 0.28,
    sun: 0.45,
    warmth: -0.15,
    bloom: true,
  },
  contrast: {
    tone: "contrast",
    exposure: 1.1,
    ambient: 0.18,
    sun: 0.95,
    warmth: 0,
    bloom: true,
  },
};

export function defaultPreviewEnv(): PreviewEnv {
  return { ...PREVIEW_ENV_PRESETS.day };
}

export function resolvePreviewEnv(meta: ProjectMeta | undefined): PreviewEnv {
  const raw = meta?.previewEnv;
  if (!raw) return defaultPreviewEnv();
  const base =
    raw.tone && raw.tone !== "custom" && PREVIEW_ENV_PRESETS[raw.tone]
      ? PREVIEW_ENV_PRESETS[raw.tone]
      : defaultPreviewEnv();
  return {
    tone: raw.tone ?? base.tone,
    exposure: clamp(raw.exposure ?? base.exposure, 0.6, 1.8),
    ambient: clamp(raw.ambient ?? base.ambient, 0.05, 1.2),
    sun: clamp(raw.sun ?? base.sun, 0.1, 1.5),
    warmth: clamp(raw.warmth ?? base.warmth, -1, 1),
    bloom: raw.bloom ?? base.bloom,
  };
}

function clamp(n: number, a: number, b: number) {
  return Math.min(b, Math.max(a, n));
}

/** 冷暖 → 灯光色（线性近似） */
export function warmthColors(warmth: number): {
  hemiSky: number;
  hemiGround: number;
  ambient: number;
  sun: number;
} {
  const t = (warmth + 1) / 2; // 0..1
  const lerp = (c0: number, c1: number) => {
    const r0 = (c0 >> 16) & 0xff;
    const g0 = (c0 >> 8) & 0xff;
    const b0 = c0 & 0xff;
    const r1 = (c1 >> 16) & 0xff;
    const g1 = (c1 >> 8) & 0xff;
    const b1 = c1 & 0xff;
    const r = Math.round(r0 + (r1 - r0) * t);
    const g = Math.round(g0 + (g1 - g0) * t);
    const b = Math.round(b0 + (b1 - b0) * t);
    return (r << 16) | (g << 8) | b;
  };
  return {
    hemiSky: lerp(0xb8d0f0, 0xffe8d4),
    hemiGround: lerp(0x3a4550, 0x4a4038),
    ambient: lerp(0xc8d4e4, 0xf0e4d4),
    sun: lerp(0xe8f0ff, 0xffe4c0),
  };
}
