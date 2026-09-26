import type { ProjectDocument } from "@/types/project";
import { createEmptyDocument } from "@/types/project";
import { detectRooms } from "@/engine/geometry";

export function serializeDocument(doc: ProjectDocument): string {
  return JSON.stringify(doc, null, 2);
}

export function parseDocument(json: string): ProjectDocument {
  const raw = JSON.parse(json) as ProjectDocument;
  if (raw.version !== 1) {
    throw new Error("不支持的工程版本");
  }
  const base = createEmptyDocument(raw.name ?? "未命名户型");
  const merged: ProjectDocument = {
    ...base,
    ...raw,
    meta: { ...base.meta, ...raw.meta },
    corners: raw.corners ?? [],
    walls: raw.walls ?? [],
    items: raw.items ?? [],
    cameras: raw.cameras ?? [],
    activeCameraId: raw.activeCameraId ?? null,
    rooms: [],
  };
  merged.rooms = detectRooms(merged, raw.rooms ?? []);
  return merged;
}

export function cloneDocument(doc: ProjectDocument): ProjectDocument {
  return structuredClone(doc);
}
