import type { CadInsert } from "./types";

/** 从 LibreDwg entities 抽取 INSERT（块名 + 插入点） */
export function insertsFromDwgEntities(entities: readonly unknown[]): CadInsert[] {
  const out: CadInsert[] = [];
  for (const raw of entities) {
    const e = raw as Record<string, unknown>;
    if (e.isInPaperSpace) continue;
    const type = String(e.type ?? "");
    if (type !== "INSERT" && type !== "BLOCK") continue;
    const layer = String(e.layer ?? "0");
    const p = (e.insertionPoint || e.position) as
      | { x?: number; y?: number }
      | undefined;
    const x = Number(p?.x);
    const y = Number(p?.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    out.push({
      x,
      y,
      layer,
      name: String(e.name || e.blockName || ""),
      rotation: Number(e.rotation ?? 0) || 0,
      sx: Number(e.xScale ?? e.scaleX ?? 1) || 1,
      sy: Number(e.yScale ?? e.scaleY ?? 1) || 1,
    });
  }
  return out;
}
