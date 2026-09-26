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

  // 去掉最大环（视为建筑外轮廓）若存在多个房间
  if (rooms.length > 1) {
    rooms.sort((a, b) => a.areaMm2 - b.areaMm2);
    const largest = rooms[rooms.length - 1];
    const rest = rooms.slice(0, -1);
    // 若最大环面积明显大于其余之和，视为外轮廓丢弃
    const sumRest = rest.reduce((s, r) => s + r.areaMm2, 0);
    if (largest.areaMm2 > sumRest * 0.9) {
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
