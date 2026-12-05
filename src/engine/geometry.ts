import type { Corner, ProjectDocument, Room, Wall } from "@/types/project";

const EPS = 0.5;

export function snap(value: number, grid: number): number {
  if (grid <= 0) return value;
  return Math.round(value / grid) * grid;
}

export function dist(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(bx - ax, by - ay);
}

export function isOrthogonal(a: Corner, b: Corner): boolean {
  return Math.abs(a.x - b.x) < EPS || Math.abs(a.y - b.y) < EPS;
}

export function wallLength(doc: ProjectDocument, wall: Wall): number {
  const a = doc.corners.find((c) => c.id === wall.startId);
  const b = doc.corners.find((c) => c.id === wall.endId);
  if (!a || !b) return 0;
  return dist(a.x, a.y, b.x, b.y);
}

export function findCornerAt(
  corners: Corner[],
  x: number,
  y: number,
  tolerance: number
): Corner | undefined {
  return corners.find((c) => dist(c.x, c.y, x, y) <= tolerance);
}

/** 多边形面积（mm²），鞋带公式取绝对值 */
export function polygonArea(points: { x: number; y: number }[]): number {
  if (points.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const j = (i + 1) % points.length;
    sum += points[i].x * points[j].y - points[j].x * points[i].y;
  }
  return Math.abs(sum) / 2;
}

export function polygonCentroid(points: { x: number; y: number }[]): {
  x: number;
  y: number;
} {
  if (!points.length) return { x: 0, y: 0 };
  let x = 0;
  let y = 0;
  for (const p of points) {
    x += p.x;
    y += p.y;
  }
  return { x: x / points.length, y: y / points.length };
}

export function pointInPolygon(
  x: number,
  y: number,
  pts: { x: number; y: number }[]
): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i].x;
    const yi = pts[i].y;
    const xj = pts[j].x;
    const yj = pts[j].y;
    const intersect =
      yi > y !== yj > y &&
      x < ((xj - xi) * (y - yi)) / (yj - yi + Number.EPSILON) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function distToSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

export function minDistToEdges(
  x: number,
  y: number,
  pts: { x: number; y: number }[]
): number {
  let min = Infinity;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    min = Math.min(min, distToSegment(x, y, a.x, a.y, b.x, b.y));
  }
  return min;
}

/**
 * 房间标签锚点：多边形内距边界最远的点（近似 visual center），
 * 避免落在 L 型凹角或贴墙位置。
 */
export function visualCenter(
  pts: { x: number; y: number }[],
  _clearance = 0
): { x: number; y: number } {
  if (pts.length < 3) return polygonCentroid(pts);
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  }

  let best = polygonCentroid(pts);
  let bestScore = pointInPolygon(best.x, best.y, pts)
    ? minDistToEdges(best.x, best.y, pts)
    : -1;

  const refine = (
    cx: number,
    cy: number,
    halfW: number,
    halfH: number,
    steps: number
  ) => {
    for (let iy = 0; iy <= steps; iy++) {
      for (let ix = 0; ix <= steps; ix++) {
        const x = cx - halfW + (halfW * 2 * ix) / steps;
        const y = cy - halfH + (halfH * 2 * iy) / steps;
        if (!pointInPolygon(x, y, pts)) continue;
        const d = minDistToEdges(x, y, pts);
        if (d > bestScore) {
          bestScore = d;
          best = { x, y };
        }
      }
    }
  };

  const w = Math.max(maxX - minX, 1);
  const h = Math.max(maxY - minY, 1);
  refine((minX + maxX) / 2, (minY + maxY) / 2, w / 2, h / 2, 28);
  refine(best.x, best.y, w / 8, h / 8, 12);
  refine(best.x, best.y, w / 24, h / 24, 8);
  return best;
}

type AdjEdge = { to: string; wallId: string };

function buildAdjacency(doc: ProjectDocument): Map<string, AdjEdge[]> {
  const map = new Map<string, AdjEdge[]>();
  const add = (from: string, to: string, wallId: string) => {
    const list = map.get(from) ?? [];
    list.push({ to, wallId });
    map.set(from, list);
  };
  for (const w of doc.walls) {
    add(w.startId, w.endId, w.id);
    add(w.endId, w.startId, w.id);
  }
  return map;
}

function cornerMap(doc: ProjectDocument): Map<string, Corner> {
  return new Map(doc.corners.map((c) => [c.id, c]));
}

/** 从 from→at 进入 at 后，选左转（CCW）最大的下一条边，用于绕房间外环 */
function nextLeftTurn(
  fromId: string,
  atId: string,
  adj: Map<string, AdjEdge[]>,
  corners: Map<string, Corner>
): AdjEdge | null {
  const at = corners.get(atId);
  const from = corners.get(fromId);
  if (!at || !from) return null;
  const inAngle = Math.atan2(at.y - from.y, at.x - from.x);
  const neighbors = (adj.get(atId) ?? []).filter((e) => e.to !== fromId);
  if (!neighbors.length) return null;

  let best: AdjEdge | null = null;
  let bestDelta = -Infinity;
  for (const n of neighbors) {
    const to = corners.get(n.to);
    if (!to) continue;
    const outAngle = Math.atan2(to.y - at.y, to.x - at.x);
    let delta = outAngle - inAngle;
    while (delta <= -Math.PI) delta += Math.PI * 2;
    while (delta > Math.PI) delta -= Math.PI * 2;
    // 左转优先：delta 越大越「左」（在标准数学角下）
    if (delta > bestDelta) {
      bestDelta = delta;
      best = n;
    }
  }
  return best;
}

function cycleKey(ids: string[]): string {
  if (!ids.length) return "";
  const n = ids.length;
  const norms: string[] = [];
  for (let start = 0; start < n; start++) {
    const fwd = Array.from({ length: n }, (_, i) => ids[(start + i) % n]);
    const rev = Array.from({ length: n }, (_, i) => ids[(start - i + n) % n]);
    norms.push(fwd.join(","), rev.join(","));
  }
  norms.sort();
  return norms[0];
}

/**
 * 正交墙网闭环房间检测（借鉴 Corner–Wall 图遍历思路的 clean-room 实现）。
 * 保留旧房间同指纹的名称。
 */
export function detectRooms(
  doc: ProjectDocument,
  previous: Room[] = []
): Room[] {
  const adj = buildAdjacency(doc);
  const corners = cornerMap(doc);
  const seen = new Set<string>();
  const rooms: Room[] = [];
  const prevByKey = new Map(
    previous.map((r) => [cycleKey(r.cornerIds), r] as const)
  );

  for (const wall of doc.walls) {
    for (const [a, b] of [
      [wall.startId, wall.endId],
      [wall.endId, wall.startId],
    ] as const) {
      const path: string[] = [a, b];
      let from = a;
      let at = b;
      let guard = 0;
      while (guard++ < 256) {
        const next = nextLeftTurn(from, at, adj, corners);
        if (!next) break;
        if (next.to === path[0]) {
          path.push(next.to);
          break;
        }
        if (path.includes(next.to)) break;
        path.push(next.to);
        from = at;
        at = next.to;
      }

      if (path.length < 4 || path[0] !== path[path.length - 1]) continue;
      const cornerIds = path.slice(0, -1);
      const key = cycleKey(cornerIds);
      if (seen.has(key)) continue;

      const pts = cornerIds
        .map((id) => corners.get(id))
        .filter((c): c is Corner => !!c);
      const area = polygonArea(pts);
      // 过滤外轮廓极大环：用面积上限启发式；外环通常最大
      if (area < 1000) continue;
      seen.add(key);

      const old = prevByKey.get(key);
      rooms.push({
        id: old?.id ?? crypto.randomUUID(),
        name: old?.name ?? `房间${rooms.length + 1}`,
        cornerIds,
        areaMm2: area,
      });
    }
  }

  // 去掉最大环（建筑外轮廓）：接近包围盒或明显包住其余房间时才丢
  if (rooms.length > 1 && corners.size > 0) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const c of corners.values()) {
      minX = Math.min(minX, c.x);
      minY = Math.min(minY, c.y);
      maxX = Math.max(maxX, c.x);
      maxY = Math.max(maxY, c.y);
    }
    const bboxArea = Math.max(1, maxX - minX) * Math.max(1, maxY - minY);
    rooms.sort((a, b) => a.areaMm2 - b.areaMm2);
    const largest = rooms[rooms.length - 1];
    const rest = rooms.slice(0, -1);
    const sumRest = rest.reduce((s, r) => s + r.areaMm2, 0);
    const wrapsBbox = largest.areaMm2 > bboxArea * 0.8;
    const wrapsRest = sumRest > 0 && largest.areaMm2 > sumRest * 2.5;
    if (wrapsBbox || wrapsRest) {
      return rest.map((r, i) => ({
        ...r,
        name: r.name.startsWith("房间") ? `房间${i + 1}` : r.name,
      }));
    }
  }

  return rooms.map((r, i) => ({
    ...r,
    name: previous.find((p) => p.id === r.id)?.name ?? r.name ?? `房间${i + 1}`,
  }));
}

export function ensureOrthogonalWall(
  start: Corner,
  endX: number,
  endY: number
): { x: number; y: number } {
  const dx = Math.abs(endX - start.x);
  const dy = Math.abs(endY - start.y);
  if (dx >= dy) return { x: endX, y: start.y };
  return { x: start.x, y: endY };
}

/** 删除未挂接任何墙的角点（避免画布残留蓝点） */
export function pruneOrphanCorners(doc: ProjectDocument): void {
  const used = new Set<string>();
  for (const w of doc.walls) {
    used.add(w.startId);
    used.add(w.endId);
  }
  doc.corners = doc.corners.filter((c) => used.has(c.id));
}

/** 判断墙是否水平（进深相同） */
export function isHorizontalWall(a: Corner, b: Corner): boolean {
  return Math.abs(a.y - b.y) <= EPS;
}

export function isVerticalWall(a: Corner, b: Corner): boolean {
  return Math.abs(a.x - b.x) <= EPS;
}

/**
 * 将正交墙沿法线移到指针位置：水平墙改 y，竖直墙改 x。
 * 两端点为共享角点，邻边随之拉伸并保持连接；随后把与端点相连的边重新正交对齐。
 */
export function moveWallAlongNormal(
  doc: ProjectDocument,
  wallId: string,
  worldX: number,
  worldY: number,
  grid: number
): void {
  const wall = doc.walls.find((w) => w.id === wallId);
  if (!wall) return;
  const a = doc.corners.find((c) => c.id === wall.startId);
  const b = doc.corners.find((c) => c.id === wall.endId);
  if (!a || !b) return;

  if (isHorizontalWall(a, b)) {
    const y = snap(worldY, grid);
    a.y = y;
    b.y = y;
  } else if (isVerticalWall(a, b)) {
    const x = snap(worldX, grid);
    a.x = x;
    b.x = x;
  } else {
    return;
  }

  realignIncidentWalls(doc, a.id);
  realignIncidentWalls(doc, b.id);
}

/** 以角点为枢，把相连墙拉回正交（邻边自动对齐） */
function realignIncidentWalls(doc: ProjectDocument, cornerId: string): void {
  const pivot = doc.corners.find((c) => c.id === cornerId);
  if (!pivot) return;
  for (const wall of doc.walls) {
    if (wall.startId !== cornerId && wall.endId !== cornerId) continue;
    const otherId = wall.startId === cornerId ? wall.endId : wall.startId;
    const other = doc.corners.find((c) => c.id === otherId);
    if (!other) continue;
    const dx = Math.abs(other.x - pivot.x);
    const dy = Math.abs(other.y - pivot.y);
    if (dx >= dy) {
      other.y = pivot.y;
    } else {
      other.x = pivot.x;
    }
  }
}
