import type { CadSegment } from "./types";

type Pt = { x: number; y: number };

function pushSeg(
  out: CadSegment[],
  layer: string,
  x0: number,
  y0: number,
  x1: number,
  y1: number
) {
  if (!Number.isFinite(x0 + y0 + x1 + y1)) return;
  if (Math.hypot(x1 - x0, y1 - y0) < 1e-9) return;
  out.push({ x0, y0, x1, y1, layer: layer || "0" });
}

function chainVertices(
  out: CadSegment[],
  layer: string,
  verts: Pt[],
  closed: boolean
) {
  if (verts.length < 2) return;
  for (let i = 0; i < verts.length - 1; i++) {
    pushSeg(
      out,
      layer,
      verts[i].x,
      verts[i].y,
      verts[i + 1].x,
      verts[i + 1].y
    );
  }
  if (closed && verts.length > 2) {
    const a = verts[verts.length - 1];
    const b = verts[0];
    pushSeg(out, layer, a.x, a.y, b.x, b.y);
  }
}

/** 从 LibreDwg DwgDatabase.entities 抽取墙候选线段（LINE / 多段线） */
export function segmentsFromDwgEntities(entities: readonly unknown[]): CadSegment[] {
  const out: CadSegment[] = [];
  for (const raw of entities) {
    const e = raw as Record<string, unknown>;
    if (e.isInPaperSpace) continue;
    const layer = String(e.layer ?? "0");
    const type = String(e.type ?? "");

    if (type === "LINE") {
      const s = e.startPoint as Pt | undefined;
      const t = e.endPoint as Pt | undefined;
      if (s && t) pushSeg(out, layer, s.x, s.y, t.x, t.y);
      continue;
    }

    if (type === "LWPOLYLINE") {
      const verts = (e.vertices as Array<Pt & { bulge?: number }>) ?? [];
      const flag = Number(e.flag ?? 0);
      const closed = (flag & 1) === 1;
      chainVertices(
        out,
        layer,
        verts.map((v) => ({ x: v.x, y: v.y })),
        closed
      );
      continue;
    }

    if (type === "POLYLINE2D" || type === "POLYLINE3D") {
      const verts = (e.vertices as Pt[]) ?? [];
      const flag = Number(e.flag ?? 0);
      const closed = (flag & 1) === 1;
      chainVertices(
        out,
        layer,
        verts.map((v) => ({ x: v.x, y: v.y })),
        closed
      );
    }
  }
  return out;
}
