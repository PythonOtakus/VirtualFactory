import type { ProjectDocument } from "@/types/project";

export type DocBounds = {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  w: number;
  h: number;
};

export function documentBounds(doc: ProjectDocument): DocBounds | null {
  if (!doc.corners.length) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const c of doc.corners) {
    minX = Math.min(minX, c.x);
    minY = Math.min(minY, c.y);
    maxX = Math.max(maxX, c.x);
    maxY = Math.max(maxY, c.y);
  }
  if (!Number.isFinite(minX)) return null;
  return { minX, minY, maxX, maxY, w: Math.max(1, maxX - minX), h: Math.max(1, maxY - minY) };
}

export const ZOOM_MIN = 0.001;
export const ZOOM_MAX = 2;

/** 计算把文档包络适配进视口的 zoom / pan */
export function computeFitView(
  doc: ProjectDocument,
  viewportW: number,
  viewportH: number,
  pad = 56
): { zoom: number; panX: number; panY: number } | null {
  const b = documentBounds(doc);
  if (!b) return null;
  const zw = (Math.max(120, viewportW) - pad * 2) / b.w;
  const zh = (Math.max(120, viewportH) - pad * 2) / b.h;
  const zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.min(zw, zh) * 0.9));
  const cx = (b.minX + b.maxX) / 2;
  const cy = (b.minY + b.maxY) / 2;
  return {
    zoom,
    panX: viewportW / 2 - cx * zoom,
    panY: viewportH / 2 - cy * zoom,
  };
}
