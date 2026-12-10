import type { VfItem, VfRoom, VfWall } from "./types";

type Point = { x: number; y: number };

export function itemHalfExtent(
  item: Pick<VfItem, "width" | "depth">,
  rotation: number
): { halfX: number; halfY: number } {
  const cos = Math.abs(Math.cos(rotation));
  const sin = Math.abs(Math.sin(rotation));
  return {
    halfX: (cos * item.width + sin * item.depth) / 2,
    halfY: (sin * item.width + cos * item.depth) / 2,
  };
}

/**
 * Keep a placed item inside the wall bounding box. This is a coarse guard for
 * rectangular rooms; irregular rooms still rely on manual placement.
 */
export function clampItemPosition(
  item: Pick<VfItem, "x" | "y" | "width" | "depth" | "rotation">,
  walls: VfWall[]
): { x: number; y: number } {
  if (walls.length === 0) return { x: item.x, y: item.y };
  const { halfX, halfY } = itemHalfExtent(item, item.rotation);
  const margin = 6;
  const minX = Math.min(...walls.flatMap((wall) => [wall.x1, wall.x2]));
  const maxX = Math.max(...walls.flatMap((wall) => [wall.x1, wall.x2]));
  const minY = Math.min(...walls.flatMap((wall) => [wall.y1, wall.y2]));
  const maxY = Math.max(...walls.flatMap((wall) => [wall.y1, wall.y2]));
  const clampAxis = (value: number, min: number, max: number) =>
    min > max ? (min + max) / 2 : Math.min(Math.max(value, min), max);
  return {
    x: clampAxis(item.x, minX + halfX + margin, maxX - halfX - margin),
    y: clampAxis(item.y, minY + halfY + margin, maxY - halfY - margin),
  };
}

export type ItemSetBounds = {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
  centerX: number;
  centerY: number;
};

/** Axis-aligned bounds of one or more rotated furniture footprints. */
export function itemSetBounds(
  items: Array<Pick<VfItem, "x" | "y" | "width" | "depth" | "rotation">>
): ItemSetBounds | null {
  if (items.length === 0) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const item of items) {
    const { halfX, halfY } = itemHalfExtent(item, item.rotation);
    minX = Math.min(minX, item.x - halfX);
    minY = Math.min(minY, item.y - halfY);
    maxX = Math.max(maxX, item.x + halfX);
    maxY = Math.max(maxY, item.y + halfY);
  }
  return {
    minX,
    minY,
    maxX,
    maxY,
    width: maxX - minX,
    height: maxY - minY,
    centerX: (minX + maxX) / 2,
    centerY: (minY + maxY) / 2,
  };
}

/** Footprint corners in plan coordinates. Matches the 2D canvas rotation. */
export function itemCorners(
  item: Pick<VfItem, "x" | "y" | "width" | "depth" | "rotation">
): Point[] {
  const halfWidth = Math.max(0.5, item.width) / 2;
  const halfDepth = Math.max(0.5, item.depth) / 2;
  const cos = Math.cos(item.rotation);
  const sin = Math.sin(item.rotation);
  return [
    { x: -halfWidth, y: -halfDepth },
    { x: halfWidth, y: -halfDepth },
    { x: halfWidth, y: halfDepth },
    { x: -halfWidth, y: halfDepth },
  ].map((local) => ({
    x: item.x + cos * local.x + sin * local.y,
    y: item.y - sin * local.x + cos * local.y,
  }));
}

function polygonAxes(points: Point[]): Point[] {
  const axes: Point[] = [];
  for (let index = 0; index < points.length; index += 1) {
    const a = points[index];
    const b = points[(index + 1) % points.length];
    const edgeX = b.x - a.x;
    const edgeY = b.y - a.y;
    const length = Math.hypot(edgeX, edgeY);
    if (length > 1e-6) axes.push({ x: -edgeY / length, y: edgeX / length });
  }
  return axes;
}

function projectPolygon(points: Point[], axis: Point): { min: number; max: number } {
  let min = Infinity;
  let max = -Infinity;
  for (const point of points) {
    const value = point.x * axis.x + point.y * axis.y;
    min = Math.min(min, value);
    max = Math.max(max, value);
  }
  return { min, max };
}

/** Floor coverings sit under other furniture and must not block placement. */
export function isFloorCovering(
  item: Pick<VfItem, "catalogId" | "height">
): boolean {
  return item.catalogId === "rug" || item.height <= 4;
}

const CLEANROOM_PANEL_ASSET_ID = "cleanroom-03-cleanroom-panel";
const PASS_BOX_ASSET_ID = "cleanroom-11-pass-box";
const CLEANROOM_WINDOW_ASSET_ID = "cleanroom-19-cleanroom-window";

/** 彩钢板与传递窗/观察窗在施工中是“开洞嵌入”关系，设计期允许重叠。 */
export function isCleanroomPanelItem(item: {
  assetId?: string;
  name?: string;
}): boolean {
  return (
    item.assetId === CLEANROOM_PANEL_ASSET_ID ||
    /彩钢板|彩钢夹芯板|cleanroom panel/i.test(item.name ?? "")
  );
}

export function isPassBoxItem(item: {
  assetId?: string;
  name?: string;
}): boolean {
  return (
    item.assetId === PASS_BOX_ASSET_ID ||
    /传递窗|pass\s*box|pass-box/i.test(item.name ?? "")
  );
}

export function isCleanroomWindowItem(item: {
  assetId?: string;
  name?: string;
}): boolean {
  return (
    item.assetId === CLEANROOM_WINDOW_ASSET_ID ||
    /观察窗|cleanroom\s*window|cleanroom-window/i.test(item.name ?? "")
  );
}

export function allowsEmbeddedOverlap(
  first: { assetId?: string; name?: string },
  second: { assetId?: string; name?: string }
): boolean {
  const firstPanel = isCleanroomPanelItem(first);
  const secondPanel = isCleanroomPanelItem(second);
  return (
    (firstPanel &&
      (isPassBoxItem(second) || isCleanroomWindowItem(second))) ||
    (secondPanel &&
      (isPassBoxItem(first) || isCleanroomWindowItem(first)))
  );
}

type OverlapItem = Pick<
  VfItem,
  | "x"
  | "y"
  | "width"
  | "depth"
  | "rotation"
  | "catalogId"
  | "height"
  | "overhead"
> & {
  assetId?: string;
  name?: string;
};

/** Separating-axis overlap test for two rotated footprints, before role exemptions. */
export function itemFootprintsOverlap(
  first: Pick<VfItem, "x" | "y" | "width" | "depth" | "rotation">,
  second: Pick<VfItem, "x" | "y" | "width" | "depth" | "rotation">,
  shrink = 0.75
): boolean {
  const a = itemCorners({
    ...first,
    width: Math.max(1, first.width - shrink * 2),
    depth: Math.max(1, first.depth - shrink * 2),
  });
  const b = itemCorners({
    ...second,
    width: Math.max(1, second.width - shrink * 2),
    depth: Math.max(1, second.depth - shrink * 2),
  });
  const axes = [...polygonAxes(a), ...polygonAxes(b)];
  for (const axis of axes) {
    const pa = projectPolygon(a, axis);
    const pb = projectPolygon(b, axis);
    if (pa.max <= pb.min + 1e-6 || pb.max <= pa.min + 1e-6) return false;
  }
  return true;
}

/** Separating-axis overlap test for two rotated furniture footprints. */
export function itemsOverlap(
  first: OverlapItem,
  second: OverlapItem,
  shrink = 0.75
): boolean {
  if (first.overhead || second.overhead) return false;
  if (isFloorCovering(first) || isFloorCovering(second)) return false;
  if (allowsEmbeddedOverlap(first, second)) return false;
  return itemFootprintsOverlap(first, second, shrink);
}

export function findOverlappingItemIds(items: VfItem[]): Set<string> {
  const ids = new Set<string>();
  for (let i = 0; i < items.length; i += 1) {
    for (let j = i + 1; j < items.length; j += 1) {
      if (itemsOverlap(items[i], items[j])) {
        ids.add(items[i].id);
        ids.add(items[j].id);
      }
    }
  }
  return ids;
}

export function pointInPolygon(point: Point, polygon: Point[]): boolean {
  if (polygon.length < 3) return false;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const a = polygon[i];
    const b = polygon[j];
    if (
      a.y > point.y !== b.y > point.y &&
      point.x <
        ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y || 1e-9) + a.x
    ) {
      inside = !inside;
    }
  }
  return inside;
}

/** Center-point check against detected rooms. Empty room sets are permissive. */
export function isItemInsideRooms(
  item: Pick<VfItem, "x" | "y">,
  rooms: VfRoom[]
): boolean {
  if (rooms.length === 0) return true;
  return rooms.some((room) => pointInPolygon(item, room.polygon));
}
