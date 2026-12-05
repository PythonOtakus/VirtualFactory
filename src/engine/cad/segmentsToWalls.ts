import { cleanupWallSegments } from "@/engine/cad/cleanupWallSegments";
import {
  collapseDoubleLines,
  measureWallThickness,
} from "@/engine/cad/collapseDoubleLines";
import { normalizeDocumentOrigin } from "@/engine/cad/normalizeOrigin";
import { detectRooms } from "@/engine/geometry";
import {
  createEmptyDocument,
  type Corner,
  type ProjectDocument,
  type ProjectMeta,
  type Wall,
} from "@/types/project";
import type {
  CadBuildReport,
  CadImportOptions,
  CadSegment,
  CadUnit,
} from "./types";

function unitScale(unit: CadUnit): number {
  return unit === "m" ? 1000 : 1;
}

function orthoSnap(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  maxDeg: number
): { x0: number; y0: number; x1: number; y1: number } | null {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  if (len < 1e-6) return null;
  const ang = (Math.atan2(Math.abs(dy), Math.abs(dx)) * 180) / Math.PI;
  if (ang <= maxDeg) {
    const y = (y0 + y1) / 2;
    return { x0, y0: y, x1, y1: y };
  }
  if (ang >= 90 - maxDeg) {
    const x = (x0 + x1) / 2;
    return { x0: x, y0, x1: x, y1 };
  }
  return null;
}

function quantize(v: number, tol: number): number {
  return Math.round(v / tol) * tol;
}

/**
 * 图级缝合：多轮将悬空角点接到附近角点/正交墙，并沿轴延伸补 L/T。
 */
function stitchDanglingCorners(doc: ProjectDocument, maxDist: number) {
  const snapTol = Math.max(50, Math.min(100, maxDist / 10));

  for (let pass = 0; pass < 8; pass++) {
    const deg = degreeMap(doc);
    const cornerById = new Map(doc.corners.map((c) => [c.id, c]));
    const dangling = doc.corners.filter((c) => (deg.get(c.id) ?? 0) === 1);
    if (!dangling.length) break;
    let changed = false;

    for (const c of dangling) {
      if (!cornerById.has(c.id)) continue;
      const myWall = doc.walls.find(
        (w) => w.startId === c.id || w.endId === c.id
      );
      if (!myWall) continue;
      const otherId =
        myWall.startId === c.id ? myWall.endId : myWall.startId;
      const other = cornerById.get(otherId);
      if (!other) continue;

      const wallH = Math.abs(c.y - other.y) < 1e-6;
      const wallV = Math.abs(c.x - other.x) < 1e-6;

      // 1) 附近角点（禁止并到本墙另一端）
      let bestId: string | null = null;
      let bestD = maxDist;
      for (const o of doc.corners) {
        if (o.id === c.id || o.id === otherId) continue;
        const d = Math.hypot(o.x - c.x, o.y - c.y);
        if (d < bestD && d > 1e-6) {
          bestD = d;
          bestId = o.id;
        }
      }
      if (bestId) {
        remapCorner(doc, c.id, bestId);
        changed = true;
        continue;
      }

      // 2) 沿本墙轴向延伸，碰到正交墙则接到交点
      let axisHit: { wall: Wall; x: number; y: number; dist: number } | null =
        null;
      for (const w of doc.walls) {
        if (w === myWall) continue;
        const a = cornerById.get(w.startId);
        const b = cornerById.get(w.endId);
        if (!a || !b) continue;
        const targetH = Math.abs(a.y - b.y) < 1e-6;
        const targetV = Math.abs(a.x - b.x) < 1e-6;
        if (!targetH && !targetV) continue;

        if (wallH && targetV) {
          const ix = a.x;
          const iy = c.y;
          const y0 = Math.min(a.y, b.y);
          const y1 = Math.max(a.y, b.y);
          const along = Math.abs(ix - c.x);
          const pad = iy >= y0 - maxDist && iy <= y1 + maxDist;
          if (!pad || along > maxDist || along < 1e-6) continue;
          // 延伸方向须离开 other（或允许越过短距离回退）
          const dir = Math.sign(c.x - other.x) || Math.sign(ix - c.x);
          if (dir !== 0 && Math.sign(ix - c.x) !== 0 && Math.sign(ix - c.x) !== dir) {
            if (along > snapTol * 2) continue;
          }
          if (!axisHit || along < axisHit.dist) {
            axisHit = { wall: w, x: ix, y: iy, dist: along };
          }
        } else if (wallV && targetH) {
          const ix = c.x;
          const iy = a.y;
          const x0 = Math.min(a.x, b.x);
          const x1 = Math.max(a.x, b.x);
          const along = Math.abs(iy - c.y);
          const pad = ix >= x0 - maxDist && ix <= x1 + maxDist;
          if (!pad || along > maxDist || along < 1e-6) continue;
          const dir = Math.sign(c.y - other.y) || Math.sign(iy - c.y);
          if (dir !== 0 && Math.sign(iy - c.y) !== 0 && Math.sign(iy - c.y) !== dir) {
            if (along > snapTol * 2) continue;
          }
          if (!axisHit || along < axisHit.dist) {
            axisHit = { wall: w, x: ix, y: iy, dist: along };
          }
        }
      }
      if (axisHit) {
        joinAt(doc, myWall, c, axisHit.wall, axisHit.x, axisHit.y, snapTol);
        changed = true;
        continue;
      }

      // 3) 垂向投影到最近正交墙中线（补横向错位）
      let projHit: { wall: Wall; x: number; y: number; dist: number } | null =
        null;
      for (const w of doc.walls) {
        if (w === myWall) continue;
        const a = cornerById.get(w.startId);
        const b = cornerById.get(w.endId);
        if (!a || !b) continue;
        const targetH = Math.abs(a.y - b.y) < 1e-6;
        const targetV = Math.abs(a.x - b.x) < 1e-6;
        if (!targetH && !targetV) continue;
        let px = c.x;
        let py = c.y;
        let dist = Infinity;
        if (targetH) {
          const y = a.y;
          const x0 = Math.min(a.x, b.x) - maxDist;
          const x1 = Math.max(a.x, b.x) + maxDist;
          if (c.x < x0 || c.x > x1) continue;
          const cx = Math.max(Math.min(a.x, b.x), Math.min(Math.max(a.x, b.x), c.x));
          dist = Math.hypot(c.x - cx, c.y - y);
          px = cx;
          py = y;
        } else {
          const x = a.x;
          const y0 = Math.min(a.y, b.y) - maxDist;
          const y1 = Math.max(a.y, b.y) + maxDist;
          if (c.y < y0 || c.y > y1) continue;
          const cy = Math.max(Math.min(a.y, b.y), Math.min(Math.max(a.y, b.y), c.y));
          dist = Math.hypot(c.x - x, c.y - cy);
          px = x;
          py = cy;
        }
        if (dist <= maxDist && dist > 1e-6 && (!projHit || dist < projHit.dist)) {
          projHit = { wall: w, x: px, y: py, dist };
        }
      }
      if (projHit) {
        joinAt(doc, myWall, c, projHit.wall, projHit.x, projHit.y, snapTol);
        changed = true;
      }
    }

    pruneDegenerateWalls(doc);
    if (!changed) break;
  }
}

function degreeMap(doc: ProjectDocument): Map<string, number> {
  const deg = new Map<string, number>();
  for (const w of doc.walls) {
    deg.set(w.startId, (deg.get(w.startId) ?? 0) + 1);
    deg.set(w.endId, (deg.get(w.endId) ?? 0) + 1);
  }
  return deg;
}

function remapCorner(doc: ProjectDocument, fromId: string, toId: string) {
  if (fromId === toId) return;
  for (const w of doc.walls) {
    if (w.startId === fromId) w.startId = toId;
    if (w.endId === fromId) w.endId = toId;
  }
  doc.corners = doc.corners.filter((c) => c.id !== fromId);
}

function ensureLooseCorner(
  doc: ProjectDocument,
  x: number,
  y: number,
  tol: number
): Corner {
  const hit = doc.corners.find(
    (c) => Math.abs(c.x - x) <= tol && Math.abs(c.y - y) <= tol
  );
  if (hit) {
    hit.x = (hit.x + x) / 2;
    hit.y = (hit.y + y) / 2;
    return hit;
  }
  const c: Corner = { id: crypto.randomUUID(), x, y };
  doc.corners.push(c);
  return c;
}

/** 把悬空墙端接到 (x,y)，必要时打断目标墙 */
function joinAt(
  doc: ProjectDocument,
  myWall: Wall,
  dangling: Corner,
  target: Wall,
  x: number,
  y: number,
  tol: number
) {
  const nc = ensureLooseCorner(doc, x, y, tol);
  const a = target.startId;
  const b = target.endId;
  if (nc.id !== a && nc.id !== b) {
    target.endId = nc.id;
    doc.walls.push({
      id: crypto.randomUUID(),
      startId: nc.id,
      endId: b,
    });
  }
  if (myWall.startId === dangling.id) myWall.startId = nc.id;
  else myWall.endId = nc.id;
  if (dangling.id !== nc.id) {
    doc.corners = doc.corners.filter((c) => c.id !== dangling.id);
  }
}

function pruneDegenerateWalls(doc: ProjectDocument) {
  const seen = new Set<string>();
  doc.walls = doc.walls.filter((w) => {
    if (w.startId === w.endId) return false;
    const k = [w.startId, w.endId].sort().join("|");
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  const used = new Set<string>();
  for (const w of doc.walls) {
    used.add(w.startId);
    used.add(w.endId);
  }
  doc.corners = doc.corners.filter((c) => used.has(c.id));
}

/**
 * 图层名 → 默认墙厚（mm）。
 * 洁净壁板 50；金属围护 100；其它 120。
 */
function layerDefaultThickness(layers: string[]): number | null {
  for (const l of layers) {
    if (/WALL-50|洁净壁板/i.test(l)) return 50;
    if (/A-METAL-S|金属壁|金属围护/i.test(l)) return 100;
  }
  return 120;
}

/**
 * 将正交线段合并为 Corner/Wall 图，并 detectRooms。
 */
export function buildDocumentFromSegments(
  segments: CadSegment[],
  opts: CadImportOptions,
  metaKeep: ProjectMeta,
  name: string
): { doc: ProjectDocument; report: CadBuildReport; originShift: { dx: number; dy: number } } {
  const scale = unitScale(opts.unit);
  const orthoDeg = opts.orthoDeg ?? 7;
  const mergeTol = (opts.mergeTol ?? 50) * scale;
  const minLen = (opts.minLength ?? 80) * scale;
  const layerSet = new Set(opts.selectedLayers);

  let discardedSlanted = 0;
  let discardedShort = 0;
  const kept: { x0: number; y0: number; x1: number; y1: number }[] = [];

  for (const s of segments) {
    if (!layerSet.has(s.layer)) continue;
    const snapped = orthoSnap(
      s.x0 * scale,
      s.y0 * scale,
      s.x1 * scale,
      s.y1 * scale,
      orthoDeg
    );
    if (!snapped) {
      discardedSlanted++;
      continue;
    }
    const len = Math.hypot(snapped.x1 - snapped.x0, snapped.y1 - snapped.y0);
    if (len < minLen) {
      discardedShort++;
      continue;
    }
    kept.push(snapped);
  }

  // 双线墙 → 中线，再做交点闭合 / 共线合并 / 去冗余（行业碎线常态）
  // 洁净壁板常见 50mm；金属围护/风管井双线可达 200–400mm
  const gapTol = (opts.doubleLineGap ?? 400) * (opts.unit === "m" ? 1000 : 1);
  const extendTol = (opts.extendTol ?? 2000) * (opts.unit === "m" ? 1000 : 1);

  // 墙厚：双线测厚优先，否则图层默认，最后全局
  const measured = measureWallThickness(kept, gapTol);
  const layerDefault = layerDefaultThickness(opts.selectedLayers);
  const globalT = opts.wallThickness != null ? opts.wallThickness * scale : null;
  const wallThickness = measured ?? layerDefault ?? globalT ?? 120;
  const wallThicknessSource: "measured" | "layer-default" | "global" = measured
    ? "measured"
    : layerDefault
      ? "layer-default"
      : "global";

  const collapsed = collapseDoubleLines(kept, gapTol);
  const { segs: cleaned, report: cleanReport } = cleanupWallSegments(
    collapsed,
    {
      snapTol: mergeTol,
      extendTol,
      minLen,
    }
  );

  const key = (x: number, y: number) =>
    `${quantize(x, mergeTol)},${quantize(y, mergeTol)}`;

  const cornerMap = new Map<string, Corner>();
  const ensureCorner = (x: number, y: number): Corner => {
    const k = key(x, y);
    let c = cornerMap.get(k);
    if (c) return c;
    c = {
      id: crypto.randomUUID(),
      x: quantize(x, mergeTol),
      y: quantize(y, mergeTol),
    };
    cornerMap.set(k, c);
    return c;
  };

  const wallKeys = new Set<string>();
  const walls: Wall[] = [];
  for (const s of cleaned) {
    const a = ensureCorner(s.x0, s.y0);
    const b = ensureCorner(s.x1, s.y1);
    if (a.id === b.id) continue;
    const wk = [a.id, b.id].sort().join("|");
    if (wallKeys.has(wk)) continue;
    wallKeys.add(wk);
    walls.push({
      id: crypto.randomUUID(),
      startId: a.id,
      endId: b.id,
    });
  }

  const doc = createEmptyDocument(name);
  doc.meta = { ...metaKeep, wallThickness };
  doc.corners = [...cornerMap.values()];
  doc.walls = walls;
  doc.items = [];
  doc.cameras = [];
  doc.activeCameraId = null;
  stitchDanglingCorners(doc, Math.max(extendTol, mergeTol * 8));
  const originShift = normalizeDocumentOrigin(doc);
  // 只滤碎环 + 双线夹腔（<400mm）；勿删「非房间边」墙——会把右侧整列裁掉
  const minRoomMm2 = 0.8e6;
  const minCavitySide = 400;
  let rooms = detectRooms(doc, []).filter((r) => {
    if (r.areaMm2 < minRoomMm2) return false;
    const pts = r.cornerIds
      .map((id) => doc.corners.find((c) => c.id === id))
      .filter((c): c is Corner => !!c);
    if (pts.length < 3) return false;
    const xs = pts.map((p) => p.x);
    const ys = pts.map((p) => p.y);
    const w = Math.max(...xs) - Math.min(...xs);
    const h = Math.max(...ys) - Math.min(...ys);
    // 仅丢掉明显双线夹腔；回风井(~550–600)与正常隔间都保留
    if (Math.min(w, h) < minCavitySide && r.areaMm2 < 3e6) return false;
    return true;
  });
  // 丢掉真正的外轮廓：接近墙网包围盒面积，或明显大于其余总和。
  // 勿用 0.9×sumRest——会把洁净室主区误删，只剩一列隔间。
  if (rooms.length > 1 && doc.corners.length) {
    const xs = doc.corners.map((c) => c.x);
    const ys = doc.corners.map((c) => c.y);
    const bboxArea =
      (Math.max(...xs) - Math.min(...xs)) *
      (Math.max(...ys) - Math.min(...ys));
    rooms = [...rooms].sort((a, b) => a.areaMm2 - b.areaMm2);
    const largest = rooms[rooms.length - 1];
    const rest = rooms.slice(0, -1);
    const sumRest = rest.reduce((s, r) => s + r.areaMm2, 0);
    const wrapsBbox =
      bboxArea > 0 && largest.areaMm2 > bboxArea * 0.8;
    const wrapsRest = sumRest > 0 && largest.areaMm2 > sumRest * 2.5;
    if (wrapsBbox || wrapsRest) rooms = rest;
  }
  doc.rooms = rooms.map((r, i) => ({
    ...r,
    name: r.name.startsWith("房间") ? `房间${i + 1}` : r.name,
  }));

  return {
    doc,
    report: {
      walls: doc.walls.length,
      corners: doc.corners.length,
      rooms: doc.rooms.length,
      keptSegments: kept.length,
      discardedSlanted,
      discardedShort,
      cleanedSegments: cleanReport.after,
      extendedJoints: cleanReport.extended,
      wallThickness,
      wallThicknessSource,
    },
    originShift,
  };
}
