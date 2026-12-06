import { makeId, type VfWall } from "./types";

type DxfPair = { code: number; value: string };

type RawSegment = {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  layer: string;
};

export type DxfFloorImport = {
  walls: VfWall[];
  layers: string[];
  unitLabel: string;
  bounds: { minX: number; minY: number; maxX: number; maxY: number };
  skipped: number;
  truncated: boolean;
};

const MAX_WALLS = 2000;
const GRID = 20;

function snap(value: number): number {
  return Math.round(value / GRID) * GRID;
}

function parsePairs(text: string): DxfPair[] {
  const lines = text.replace(/\r/g, "").replace(/^\uFEFF/, "").split("\n");
  const pairs: DxfPair[] = [];
  for (let index = 0; index + 1 < lines.length; index += 2) {
    const code = Number.parseInt(lines[index].trim(), 10);
    if (!Number.isFinite(code)) continue;
    pairs.push({ code, value: lines[index + 1].trim() });
  }
  return pairs;
}

function unitFactor(unitCode: number | null, bounds: { max: number }): {
  factor: number;
  label: string;
} {
  switch (unitCode) {
    case 1:
      return { factor: 25.4, label: "英寸" };
    case 2:
      return { factor: 304.8, label: "英尺" };
    case 4:
      return { factor: 1, label: "毫米" };
    case 5:
      return { factor: 10, label: "厘米" };
    case 6:
      return { factor: 1000, label: "米" };
    default:
      if (bounds.max > 0 && bounds.max < 500) {
        return { factor: 1000, label: "米（自动判断）" };
      }
      return { factor: 1, label: "毫米（自动判断）" };
  }
}

/**
 * 读取 DXF 中的 LINE / LWPOLYLINE / POLYLINE 线段，按墙体近似导入。
 * 只处理二维几何，不保留填充、块、标注或弧线（弧线按弦导入）。
 */
export function parseDxfFloorPlan(text: string): DxfFloorImport {
  const pairs = parsePairs(text);
  let unitCode: number | null = null;
  const raw: RawSegment[] = [];
  const layers = new Set<string>();
  let maxCoordinate = 0;

  for (let index = 0; index < pairs.length; index += 1) {
    const pair = pairs[index];
    if (pair.code === 9 && pair.value === "$INSUNITS") {
      const next = pairs[index + 1];
      if (next?.code === 70) unitCode = Number(next.value) || null;
      continue;
    }
    if (pair.code !== 0) continue;
    const kind = pair.value.toUpperCase();
    if (kind !== "LINE" && kind !== "LWPOLYLINE" && kind !== "POLYLINE") {
      continue;
    }

    let layer = "0";
    let x1: number | null = null;
    let y1: number | null = null;
    let x2: number | null = null;
    let y2: number | null = null;
    let closed = false;
    const vertices: Array<{ x: number; y: number }> = [];
    let cursor = index + 1;

    while (cursor < pairs.length && pairs[cursor].code !== 0) {
      const entry = pairs[cursor];
      if (entry.code === 8) layer = entry.value;
      if (kind === "LINE") {
        if (entry.code === 10) x1 = Number(entry.value);
        else if (entry.code === 20) y1 = Number(entry.value);
        else if (entry.code === 11) x2 = Number(entry.value);
        else if (entry.code === 21) y2 = Number(entry.value);
      } else if (entry.code === 10) {
        vertices.push({ x: Number(entry.value), y: 0 });
      } else if (entry.code === 20 && vertices.length > 0) {
        vertices[vertices.length - 1].y = Number(entry.value);
      } else if (entry.code === 70) {
        closed = (Number(entry.value) & 1) === 1;
      }
      cursor += 1;
    }
    index = cursor - 1;

    if (kind === "LINE") {
      if (
        x1 === null ||
        y1 === null ||
        x2 === null ||
        y2 === null ||
        !Number.isFinite(x1) ||
        !Number.isFinite(y1) ||
        !Number.isFinite(x2) ||
        !Number.isFinite(y2)
      ) {
        continue;
      }
      raw.push({ x1, y1, x2, y2, layer });
      layers.add(layer);
      maxCoordinate = Math.max(maxCoordinate, Math.abs(x1), Math.abs(y1), Math.abs(x2), Math.abs(y2));
    } else if (vertices.length >= 2) {
      const points = closed ? [...vertices, vertices[0]] : vertices;
      for (let vertex = 0; vertex < points.length - 1; vertex += 1) {
        const start = points[vertex];
        const end = points[vertex + 1];
        if (!Number.isFinite(start.x) || !Number.isFinite(start.y)) continue;
        if (!Number.isFinite(end.x) || !Number.isFinite(end.y)) continue;
        raw.push({
          x1: start.x,
          y1: start.y,
          x2: end.x,
          y2: end.y,
          layer,
        });
        maxCoordinate = Math.max(
          maxCoordinate,
          Math.abs(start.x),
          Math.abs(start.y),
          Math.abs(end.x),
          Math.abs(end.y)
        );
      }
      layers.add(layer);
    }
  }

  const { factor, label } = unitFactor(unitCode, { max: maxCoordinate });
  const layerList = Array.from(layers).sort();
  const wallLayers = layerList.filter((layer) =>
    /wall|墙|a-wall/i.test(layer)
  );
  const acceptedLayers = wallLayers.length > 0 ? new Set(wallLayers) : null;

  const seen = new Set<string>();
  const walls: VfWall[] = [];
  let skipped = 0;
  let truncated = false;

  for (const segment of raw) {
    if (acceptedLayers && !acceptedLayers.has(segment.layer)) {
      skipped += 1;
      continue;
    }
    const x1 = snap((segment.x1 * factor) / 10);
    const y1 = snap((segment.y1 * factor) / 10);
    const x2 = snap((segment.x2 * factor) / 10);
    const y2 = snap((segment.y2 * factor) / 10);
    if (Math.hypot(x2 - x1, y2 - y1) < 5) {
      skipped += 1;
      continue;
    }
    const first = `${x1},${y1}`;
    const second = `${x2},${y2}`;
    const key = first < second ? `${first}|${second}` : `${second}|${first}`;
    if (seen.has(key)) {
      skipped += 1;
      continue;
    }
    seen.add(key);
    if (walls.length >= MAX_WALLS) {
      truncated = true;
      break;
    }
    walls.push({ id: makeId(), x1, y1, x2, y2 });
  }

  const bounds = walls.reduce(
    (result, wall) => ({
      minX: Math.min(result.minX, wall.x1, wall.x2),
      minY: Math.min(result.minY, wall.y1, wall.y2),
      maxX: Math.max(result.maxX, wall.x1, wall.x2),
      maxY: Math.max(result.maxY, wall.y1, wall.y2),
    }),
    {
      minX: Number.POSITIVE_INFINITY,
      minY: Number.POSITIVE_INFINITY,
      maxX: Number.NEGATIVE_INFINITY,
      maxY: Number.NEGATIVE_INFINITY,
    }
  );

  return {
    walls,
    layers: wallLayers.length > 0 ? wallLayers : layerList,
    unitLabel: label,
    bounds: Number.isFinite(bounds.minX)
      ? bounds
      : { minX: 0, minY: 0, maxX: 0, maxY: 0 },
    skipped,
    truncated,
  };
}
