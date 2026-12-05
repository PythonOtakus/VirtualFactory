import type { CadText } from "./types";

/** 从 LibreDwg entities 抽取 TEXT / MTEXT（内容 + 插入点 + 字高） */
export function textsFromDwgEntities(entities: readonly unknown[]): CadText[] {
  const out: CadText[] = [];
  for (const raw of entities) {
    const e = raw as Record<string, unknown>;
    if (e.isInPaperSpace) continue;
    const type = String(e.type ?? "");
    if (type !== "TEXT" && type !== "MTEXT") continue;
    const layer = String(e.layer ?? "0");
    const p = (e.insertionPoint || e.startPoint) as
      | { x?: number; y?: number }
      | undefined;
    const x = Number(p?.x);
    const y = Number(p?.y);
    const text = String(e.text ?? "").trim();
    if (!Number.isFinite(x) || !Number.isFinite(y) || !text) continue;
    out.push({
      x,
      y,
      layer,
      text,
      height: Number(e.textHeight ?? 0) || 0,
    });
  }
  return out;
}
