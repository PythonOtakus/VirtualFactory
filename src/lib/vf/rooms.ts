import { makeId, type VfProject, type VfRoom, type VfWall } from "./types";
import { areaUnitsToMm2 } from "./units";

type Node = { key: string; x: number; y: number };
type AdjEdge = { to: string; wallId: string };

const MIN_AREA_UNITS = 4;

function keyOf(x: number, y: number): string {
  return `${Math.round(x * 2) / 2},${Math.round(y * 2) / 2}`;
}

function polygonArea(points: Array<{ x: number; y: number }>): number {
  if (points.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const j = (i + 1) % points.length;
    sum += points[i].x * points[j].y - points[j].x * points[i].y;
  }
  return Math.abs(sum) / 2;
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

function buildGraph(walls: VfWall[]): {
  nodes: Map<string, Node>;
  adj: Map<string, AdjEdge[]>;
} {
  const nodes = new Map<string, Node>();
  const adj = new Map<string, AdjEdge[]>();
  const add = (from: string, to: string, wallId: string) => {
    const list = adj.get(from) ?? [];
    list.push({ to, wallId });
    adj.set(from, list);
  };
  for (const wall of walls) {
    const aKey = keyOf(wall.x1, wall.y1);
    const bKey = keyOf(wall.x2, wall.y2);
    if (aKey === bKey) continue;
    if (!nodes.has(aKey)) {
      nodes.set(aKey, { key: aKey, x: wall.x1, y: wall.y1 });
    }
    if (!nodes.has(bKey)) {
      nodes.set(bKey, { key: bKey, x: wall.x2, y: wall.y2 });
    }
    add(aKey, bKey, wall.id);
    add(bKey, aKey, wall.id);
  }
  return { nodes, adj };
}

function nextLeftTurn(
  fromId: string,
  atId: string,
  adj: Map<string, AdjEdge[]>,
  nodes: Map<string, Node>
): AdjEdge | null {
  const at = nodes.get(atId);
  const from = nodes.get(fromId);
  if (!at || !from) return null;
  const inAngle = Math.atan2(at.y - from.y, at.x - from.x);
  const neighbors = (adj.get(atId) ?? []).filter((edge) => edge.to !== fromId);
  if (!neighbors.length) return null;

  let best: AdjEdge | null = null;
  let bestDelta = -Infinity;
  const seen = new Set<string>();
  for (const edge of neighbors) {
    if (seen.has(edge.to)) continue;
    seen.add(edge.to);
    const to = nodes.get(edge.to);
    if (!to) continue;
    const outAngle = Math.atan2(to.y - at.y, to.x - at.x);
    let delta = outAngle - inAngle;
    while (delta <= -Math.PI) delta += Math.PI * 2;
    while (delta > Math.PI) delta -= Math.PI * 2;
    if (delta > bestDelta) {
      bestDelta = delta;
      best = edge;
    }
  }
  return best;
}

function edgeFor(
  adj: Map<string, AdjEdge[]>,
  from: string,
  to: string
): string | null {
  return (adj.get(from) ?? []).find((edge) => edge.to === to)?.wallId ?? null;
}

export function computeRooms(
  walls: VfWall[],
  previous: VfRoom[] = []
): VfRoom[] {
  if (walls.length < 4) return [];
  const { nodes, adj } = buildGraph(walls);
  const seen = new Set<string>();
  const rooms: VfRoom[] = [];
  const previousByFingerprint = new Map(
    previous.map((room) => [room.fingerprint, room] as const)
  );

  for (const wall of walls) {
    const aKey = keyOf(wall.x1, wall.y1);
    const bKey = keyOf(wall.x2, wall.y2);
    for (const [start, next] of [
      [aKey, bKey],
      [bKey, aKey],
    ] as const) {
      if (!nodes.has(start) || !nodes.has(next)) continue;
      const path: string[] = [start, next];
      let from = start;
      let at = next;
      let guard = 0;
      while (guard++ < 512) {
        const step = nextLeftTurn(from, at, adj, nodes);
        if (!step) break;
        if (step.to === path[0]) {
          path.push(step.to);
          break;
        }
        if (path.includes(step.to)) break;
        path.push(step.to);
        from = at;
        at = step.to;
      }
      if (path.length < 4 || path[0] !== path[path.length - 1]) continue;
      const ids = path.slice(0, -1);
      const fingerprint = cycleKey(ids);
      if (!fingerprint || seen.has(fingerprint)) continue;

      const points = ids
        .map((id) => nodes.get(id))
        .filter((node): node is Node => !!node)
        .map((node) => ({ x: node.x, y: node.y }));
      const area = polygonArea(points);
      if (area < MIN_AREA_UNITS) continue;
      seen.add(fingerprint);

      const wallIds = ids
        .map((id, index) => edgeFor(adj, id, ids[(index + 1) % ids.length]))
        .filter((id): id is string => !!id);
      const old = previousByFingerprint.get(fingerprint);
      rooms.push({
        id: old?.id ?? makeId(),
        name: old?.name ?? `房间${rooms.length + 1}`,
        wallIds,
        polygon: points,
        areaMm2: areaUnitsToMm2(area),
        fingerprint,
      });
    }
  }

  // 去掉建筑外轮廓：比其余房间大很多或接近包围盒的环。
  if (rooms.length > 1) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const node of nodes.values()) {
      minX = Math.min(minX, node.x);
      minY = Math.min(minY, node.y);
      maxX = Math.max(maxX, node.x);
      maxY = Math.max(maxY, node.y);
    }
    const bboxArea = Math.max(1, maxX - minX) * Math.max(1, maxY - minY);
    const sorted = [...rooms].sort((a, b) => a.areaMm2 - b.areaMm2);
    const largest = sorted[sorted.length - 1];
    const rest = sorted.slice(0, -1);
    const sumRest = rest.reduce((sum, room) => sum + room.areaMm2, 0);
    const wrapsBbox = largest.areaMm2 > areaUnitsToMm2(bboxArea) * 0.8;
    const wrapsRest = sumRest > 0 && largest.areaMm2 > sumRest * 2.5;
    if (wrapsBbox || wrapsRest) {
      return rest.map((room, index) => ({
        ...room,
        name: room.name.startsWith("房间") ? `房间${index + 1}` : room.name,
      }));
    }
  }

  return rooms;
}

export function withRooms(project: VfProject): VfProject {
  return {
    ...project,
    rooms: computeRooms(project.walls, project.rooms ?? []),
  };
}
