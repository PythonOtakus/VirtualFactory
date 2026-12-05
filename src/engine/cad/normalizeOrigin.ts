import { documentBounds } from "@/engine/viewFit";
import type { ProjectDocument } from "@/types/project";

/** 将几何平移到靠近原点，避免 CAD 大坐标偏移导致画布空白 */
export function normalizeDocumentOrigin(
  doc: ProjectDocument,
  marginMm = 2000
): { dx: number; dy: number } {
  const b = documentBounds(doc);
  if (!b) return { dx: 0, dy: 0 };
  const dx = b.minX - marginMm;
  const dy = b.minY - marginMm;
  if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return { dx: 0, dy: 0 };
  for (const c of doc.corners) {
    c.x -= dx;
    c.y -= dy;
  }
  for (const it of doc.items) {
    it.x -= dx;
    it.y -= dy;
  }
  for (const cam of doc.cameras) {
    cam.x -= dx;
    cam.y -= dy;
  }
  const under = doc.meta.cadUnderlay;
  if (under?.segments?.length) {
    for (const s of under.segments) {
      s.x0 -= dx;
      s.y0 -= dy;
      s.x1 -= dx;
      s.y1 -= dy;
    }
  }
  return { dx, dy };
}
