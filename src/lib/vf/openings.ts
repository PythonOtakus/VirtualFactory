import { makeId, type VfOpening, type VfOpeningKind, type VfWall } from "./types";

export const DOOR_DEFAULT = {
  width: 90,
  height: 210,
  sill: 0,
  hinge: "start" as const,
  swing: "in" as const,
  frame: true,
  mullions: 0,
  style: "single" as const,
};
export const WINDOW_DEFAULT = {
  width: 120,
  height: 120,
  sill: 90,
  hinge: "start" as const,
  swing: "in" as const,
  frame: true,
  mullions: 1,
  style: "casement" as const,
};

export function wallLength(wall: VfWall): number {
  return Math.hypot(wall.x2 - wall.x1, wall.y2 - wall.y1);
}

export function clampOpening(
  wall: VfWall,
  opening: VfOpening
): VfOpening | null {
  const length = wallLength(wall);
  if (length < 8) return null;
  const width = Math.min(Math.max(opening.width, 8), length - 2);
  if (width < 8) return null;
  const offset = Math.min(
    Math.max(opening.offset, width / 2),
    length - width / 2
  );
  return {
    ...opening,
    width,
    offset,
    hinge: opening.hinge === "end" ? "end" : "start",
    swing: opening.swing === "out" ? "out" : "in",
    frame: opening.frame !== false,
    mullions: Math.min(4, Math.max(0, Math.round(opening.mullions ?? 0))),
    style:
      opening.kind === "door"
        ? opening.style === "double" || opening.style === "sliding"
          ? opening.style
          : "single"
        : opening.style === "sliding" || opening.style === "fixed"
          ? opening.style
          : "casement",
  };
}

export function clampOpenings(
  walls: VfWall[],
  openings: VfOpening[]
): VfOpening[] {
  const byId = new Map(walls.map((wall) => [wall.id, wall] as const));
  return openings.flatMap((opening) => {
    const wall = byId.get(opening.wallId);
    if (!wall) return [];
    const clamped = clampOpening(wall, opening);
    return clamped ? [clamped] : [];
  });
}

export function createOpening(
  kind: VfOpeningKind,
  wall: VfWall,
  offset: number
): VfOpening | null {
  const defaults = kind === "door" ? DOOR_DEFAULT : WINDOW_DEFAULT;
  return clampOpening(wall, {
    id: makeId(),
    kind,
    wallId: wall.id,
    offset,
    ...defaults,
  });
}

export type WallSegment = {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
};

/** 将墙按门窗洞口切成实体墙段（用于 2D 绘制和 3D 墙体生成）。 */
export function wallSegments(
  wall: VfWall,
  openings: VfOpening[]
): WallSegment[] {
  const length = wallLength(wall);
  if (length <= 0) return [];
  const ux = (wall.x2 - wall.x1) / length;
  const uy = (wall.y2 - wall.y1) / length;
  const at = (distance: number) => ({
    x: wall.x1 + ux * distance,
    y: wall.y1 + uy * distance,
  });
  const gaps = openings
    .filter((opening) => opening.wallId === wall.id)
    .map((opening) => ({
      start: Math.max(0, opening.offset - opening.width / 2),
      end: Math.min(length, opening.offset + opening.width / 2),
    }))
    .sort((a, b) => a.start - b.start);
  const segments: WallSegment[] = [];
  let cursor = 0;
  for (const gap of gaps) {
    if (gap.start > cursor + 0.1) {
      const start = at(cursor);
      const end = at(gap.start);
      segments.push({ x1: start.x, y1: start.y, x2: end.x, y2: end.y });
    }
    cursor = Math.max(cursor, gap.end);
  }
  if (cursor < length - 0.1) {
    const start = at(cursor);
    const end = at(length);
    segments.push({ x1: start.x, y1: start.y, x2: end.x, y2: end.y });
  }
  return segments;
}

export function openingSegment(
  wall: VfWall,
  opening: VfOpening
): { x1: number; y1: number; x2: number; y2: number } | null {
  const length = wallLength(wall);
  if (length <= 0) return null;
  const ux = (wall.x2 - wall.x1) / length;
  const uy = (wall.y2 - wall.y1) / length;
  const start = opening.offset - opening.width / 2;
  const end = opening.offset + opening.width / 2;
  return {
    x1: wall.x1 + ux * start,
    y1: wall.y1 + uy * start,
    x2: wall.x1 + ux * end,
    y2: wall.y1 + uy * end,
  };
}
