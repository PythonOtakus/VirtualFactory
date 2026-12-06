import fs from "node:fs";
import path from "node:path";

const OUT = path.join(process.cwd(), "public", "samples", "villa-sample.vf.json");
const BUNDLE_OUT = path.join(
  process.cwd(),
  "public",
  "samples",
  "villa-sample.vfz"
);
const ASSET_ROOT = path.join(process.cwd(), "public", "assets", "realistic");
const manifest = JSON.parse(
  fs.readFileSync(path.join(ASSET_ROOT, "manifest.json"), "utf8")
);
const assetsById = new Map(manifest.assets.map((asset) => [asset.id, asset]));
let glbSeq = 0;

function dataUrl(relative) {
  const file = path.join(ASSET_ROOT, relative);
  const mime = file.endsWith(".png") ? "image/png" : "image/jpeg";
  return `data:${mime};base64,${fs.readFileSync(file).toString("base64")}`;
}

function glbItem(assetId, name, x, y, rotation = 0, id = null) {
  const asset = assetsById.get(assetId);
  if (!asset) throw new Error(`Missing realistic asset ${assetId}`);
  return {
    id: id ?? `villa-real-item-${String(++glbSeq).padStart(3, "0")}`,
    catalogId: assetId === "realistic-rug" ? "rug" : "imported",
    assetId,
    name,
    x,
    y,
    rotation,
    width: Number((asset.widthMm / 10).toFixed(2)),
    depth: Number((asset.depthMm / 10).toFixed(2)),
    height: Number((asset.heightMm / 10).toFixed(2)),
    color: "#8b7b6b",
    accent: "#3d342c",
  };
}

const rooms = [
  { name: "玄关", x1: 100, y1: 950, x2: 450, y2: 1500 },
  { name: "客厅", x1: 450, y1: 950, x2: 1100, y2: 1500 },
  { name: "餐厅", x1: 1100, y1: 950, x2: 1450, y2: 1250 },
  { name: "厨房", x1: 1450, y1: 950, x2: 1900, y2: 1250 },
  { name: "客卫", x1: 1100, y1: 1250, x2: 1300, y2: 1500 },
  { name: "楼梯间", x1: 1300, y1: 1250, x2: 1650, y2: 1500 },
  { name: "家政间", x1: 1650, y1: 1250, x2: 1900, y2: 1500 },
  { name: "走廊", x1: 100, y1: 800, x2: 1900, y2: 950 },
  { name: "主卧", x1: 100, y1: 100, x2: 650, y2: 800 },
  { name: "主卫", x1: 650, y1: 100, x2: 900, y2: 400 },
  { name: "衣帽间", x1: 650, y1: 400, x2: 900, y2: 800 },
  { name: "次卧", x1: 900, y1: 100, x2: 1300, y2: 800 },
  { name: "次卫", x1: 1300, y1: 100, x2: 1550, y2: 400 },
  { name: "卧室三", x1: 1550, y1: 100, x2: 1900, y2: 400 },
  { name: "书房", x1: 1300, y1: 400, x2: 1900, y2: 800 },
];

const xs = [...new Set(rooms.flatMap((room) => [room.x1, room.x2]))].sort(
  (a, b) => a - b
);
const ys = [...new Set(rooms.flatMap((room) => [room.y1, room.y2]))].sort(
  (a, b) => a - b
);

const edges = new Map();
function addEdge(x1, y1, x2, y2) {
  if (y1 === y2) {
    const start = Math.min(x1, x2);
    const end = Math.max(x1, x2);
    const points = [start, ...xs.filter((x) => x > start && x < end), end];
    for (let index = 0; index < points.length - 1; index += 1) {
      const a = points[index];
      const b = points[index + 1];
      const outer = y1 === 100 || y1 === 1500;
      const key = `h:${a}:${b}:${y1}`;
      if (!edges.has(key)) edges.set(key, { x1: a, y1, x2: b, y2: y1, outer });
    }
    return;
  }
  const start = Math.min(y1, y2);
  const end = Math.max(y1, y2);
  const points = [start, ...ys.filter((y) => y > start && y < end), end];
  for (let index = 0; index < points.length - 1; index += 1) {
    const a = points[index];
    const b = points[index + 1];
    const outer = x1 === 100 || x1 === 1900;
    const key = `v:${x1}:${a}:${b}`;
    if (!edges.has(key)) edges.set(key, { x1, y1: a, x2: x1, y2: b, outer });
  }
}

for (const room of rooms) {
  addEdge(room.x1, room.y1, room.x2, room.y1);
  addEdge(room.x1, room.y2, room.x2, room.y2);
  addEdge(room.x1, room.y1, room.x1, room.y2);
  addEdge(room.x2, room.y1, room.x2, room.y2);
}

const walls = [...edges.values()].map((edge, index) => ({
  id: `villa-wall-${String(index + 1).padStart(3, "0")}`,
  x1: edge.x1,
  y1: edge.y1,
  x2: edge.x2,
  y2: edge.y2,
  thickness: edge.outer ? 24 : 12,
}));

function roundKey(value) {
  return Math.round(value * 2) / 2;
}

function nodeKey(x, y) {
  return `${roundKey(x)},${roundKey(y)}`;
}

function polygonArea(points) {
  if (points.length < 3) return 0;
  let sum = 0;
  for (let index = 0; index < points.length; index += 1) {
    const next = (index + 1) % points.length;
    sum += points[index].x * points[next].y - points[next].x * points[index].y;
  }
  return Math.abs(sum) / 2;
}

function cycleKey(ids) {
  if (!ids.length) return "";
  const count = ids.length;
  const normalized = [];
  for (let start = 0; start < count; start += 1) {
    const forward = Array.from(
      { length: count },
      (_, index) => ids[(start + index) % count]
    );
    const reverse = Array.from(
      { length: count },
      (_, index) => ids[(start - index + count) % count]
    );
    normalized.push(forward.join(","), reverse.join(","));
  }
  normalized.sort();
  return normalized[0];
}

function buildGraph(sourceWalls) {
  const nodes = new Map();
  const adjacency = new Map();
  const add = (from, to, wallId) => {
    const list = adjacency.get(from) ?? [];
    list.push({ to, wallId });
    adjacency.set(from, list);
  };
  for (const wall of sourceWalls) {
    const start = nodeKey(wall.x1, wall.y1);
    const end = nodeKey(wall.x2, wall.y2);
    if (start === end) continue;
    if (!nodes.has(start)) nodes.set(start, { key: start, x: wall.x1, y: wall.y1 });
    if (!nodes.has(end)) nodes.set(end, { key: end, x: wall.x2, y: wall.y2 });
    add(start, end, wall.id);
    add(end, start, wall.id);
  }
  return { nodes, adjacency };
}

function nextLeftTurn(fromId, atId, adjacency, nodes) {
  const at = nodes.get(atId);
  const from = nodes.get(fromId);
  if (!at || !from) return null;
  const incomingAngle = Math.atan2(at.y - from.y, at.x - from.x);
  const neighbors = (adjacency.get(atId) ?? []).filter(
    (edge) => edge.to !== fromId
  );
  if (!neighbors.length) return null;
  let best = null;
  let bestDelta = -Infinity;
  const seen = new Set();
  for (const edge of neighbors) {
    if (seen.has(edge.to)) continue;
    seen.add(edge.to);
    const target = nodes.get(edge.to);
    if (!target) continue;
    const outgoingAngle = Math.atan2(target.y - at.y, target.x - at.x);
    let delta = outgoingAngle - incomingAngle;
    while (delta <= -Math.PI) delta += Math.PI * 2;
    while (delta > Math.PI) delta -= Math.PI * 2;
    if (delta > bestDelta) {
      bestDelta = delta;
      best = edge;
    }
  }
  return best;
}

function edgeFor(adjacency, from, to) {
  return (adjacency.get(from) ?? []).find((edge) => edge.to === to)?.wallId ?? null;
}

function computeRooms(sourceWalls) {
  if (sourceWalls.length < 4) return [];
  const { nodes, adjacency } = buildGraph(sourceWalls);
  const seen = new Set();
  const result = [];
  for (const wall of sourceWalls) {
    const startKey = nodeKey(wall.x1, wall.y1);
    const endKey = nodeKey(wall.x2, wall.y2);
    for (const [start, next] of [
      [startKey, endKey],
      [endKey, startKey],
    ]) {
      if (!nodes.has(start) || !nodes.has(next)) continue;
      const path = [start, next];
      let from = start;
      let at = next;
      let guard = 0;
      while (guard++ < 512) {
        const step = nextLeftTurn(from, at, adjacency, nodes);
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
        .filter(Boolean)
        .map((node) => ({ x: node.x, y: node.y }));
      const areaUnits = polygonArea(points);
      if (areaUnits < 4) continue;
      seen.add(fingerprint);
      const wallIds = ids
        .map((id, index) => edgeFor(adjacency, id, ids[(index + 1) % ids.length]))
        .filter(Boolean);
      result.push({
        polygon: points,
        areaUnits,
        areaMm2: areaUnits * 100,
        wallIds,
        fingerprint,
      });
    }
  }

  if (result.length > 1) {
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
    const sorted = [...result].sort((a, b) => a.areaUnits - b.areaUnits);
    const largest = sorted[sorted.length - 1];
    const rest = sorted.slice(0, -1);
    const restArea = rest.reduce((sum, room) => sum + room.areaUnits, 0);
    const wrapsBox = largest.areaUnits > bboxArea * 0.8;
    const wrapsRest = restArea > 0 && largest.areaUnits > restArea * 2.5;
    if (wrapsBox || wrapsRest) return rest;
  }
  return result;
}

const intendedRooms = rooms.map((room) => ({
  name: room.name,
  cx: (room.x1 + room.x2) / 2,
  cy: (room.y1 + room.y2) / 2,
  areaUnits: (room.x2 - room.x1) * (room.y2 - room.y1),
}));

const detectedRooms = computeRooms(walls);
const namedRooms = detectedRooms.map((room, index) => {
  const cx =
    room.polygon.reduce((sum, point) => sum + point.x, 0) / room.polygon.length;
  const cy =
    room.polygon.reduce((sum, point) => sum + point.y, 0) / room.polygon.length;
  let best = intendedRooms[0];
  let bestScore = Infinity;
  for (const candidate of intendedRooms) {
    const score =
      Math.hypot(candidate.cx - cx, candidate.cy - cy) +
      Math.abs(candidate.areaUnits - room.areaUnits) / 100;
    if (score < bestScore) {
      bestScore = score;
      best = candidate;
    }
  }
  return {
    id: `villa-room-${String(index + 1).padStart(3, "0")}`,
    name: best?.name ?? `房间${index + 1}`,
    wallIds: room.wallIds,
    polygon: room.polygon,
    areaMm2: room.areaMm2,
    fingerprint: room.fingerprint,
  };
});

function findWall(orientation, fixed, along) {
  return walls.find((wall) => {
    if (orientation === "h") {
      return (
        Math.abs(wall.y1 - fixed) < 0.01 &&
        Math.abs(wall.y2 - fixed) < 0.01 &&
        along > Math.min(wall.x1, wall.x2) + 1 &&
        along < Math.max(wall.x1, wall.x2) - 1
      );
    }
    return (
      Math.abs(wall.x1 - fixed) < 0.01 &&
      Math.abs(wall.x2 - fixed) < 0.01 &&
      along > Math.min(wall.y1, wall.y2) + 1 &&
      along < Math.max(wall.y1, wall.y2) - 1
    );
  });
}

let openingSeq = 0;
function addOpening(orientation, fixed, along, options) {
  const wall = findWall(orientation, fixed, along);
  if (!wall) {
    console.warn("No wall for opening", orientation, fixed, along);
    return null;
  }
  const offset =
    orientation === "h"
      ? Math.abs(along - wall.x1)
      : Math.abs(along - wall.y1);
  return {
    id: `villa-opening-${String(++openingSeq).padStart(3, "0")}`,
    kind: options.kind,
    wallId: wall.id,
    offset,
    width: options.width,
    height: options.height,
    sill: options.sill ?? 0,
    hinge: options.hinge ?? "start",
    swing: options.swing ?? "in",
    frame: true,
    mullions: options.mullions ?? 0,
    style: options.style ?? (options.kind === "door" ? "single" : "casement"),
  };
}

const openings = [
  addOpening("h", 1500, 275, { kind: "door", width: 180, height: 230, style: "double" }),
  addOpening("v", 450, 1150, { kind: "door", width: 100, height: 220 }),
  addOpening("h", 950, 250, { kind: "door", width: 100, height: 220 }),
  addOpening("h", 950, 750, { kind: "door", width: 180, height: 230, style: "sliding" }),
  addOpening("h", 950, 1200, { kind: "door", width: 100, height: 220 }),
  addOpening("h", 950, 1750, { kind: "door", width: 90, height: 220 }),
  addOpening("v", 1450, 1100, { kind: "door", width: 100, height: 220, style: "sliding" }),
  addOpening("h", 1250, 1200, { kind: "door", width: 80, height: 210, swing: "out" }),
  addOpening("h", 1250, 1400, { kind: "door", width: 90, height: 220, style: "sliding" }),
  addOpening("h", 1250, 1725, { kind: "door", width: 90, height: 220 }),
  addOpening("h", 800, 375, { kind: "door", width: 100, height: 220 }),
  addOpening("h", 800, 775, { kind: "door", width: 90, height: 220 }),
  addOpening("h", 800, 1175, { kind: "door", width: 100, height: 220 }),
  addOpening("h", 800, 1725, { kind: "door", width: 100, height: 220 }),
  addOpening("v", 650, 250, { kind: "door", width: 80, height: 210 }),
  addOpening("v", 650, 600, { kind: "door", width: 80, height: 210 }),
  addOpening("v", 1300, 250, { kind: "door", width: 80, height: 210 }),
  addOpening("h", 400, 1725, { kind: "door", width: 90, height: 210, swing: "out" }),

  addOpening("h", 1500, 775, { kind: "window", width: 200, height: 180, sill: 60, mullions: 2, style: "sliding" }),
  addOpening("h", 1500, 1200, { kind: "window", width: 80, height: 80, sill: 120 }),
  addOpening("h", 1500, 1725, { kind: "window", width: 100, height: 100, sill: 100 }),
  addOpening("v", 1900, 1100, { kind: "window", width: 120, height: 120, sill: 100 }),
  addOpening("v", 1900, 600, { kind: "window", width: 160, height: 160, sill: 70, mullions: 1 }),
  addOpening("v", 100, 300, { kind: "window", width: 140, height: 150, sill: 90, mullions: 2 }),
  addOpening("v", 100, 600, { kind: "window", width: 140, height: 150, sill: 90, mullions: 2 }),
  addOpening("h", 100, 1000, { kind: "window", width: 160, height: 150, sill: 90, mullions: 1 }),
  addOpening("h", 100, 775, { kind: "window", width: 80, height: 80, sill: 120 }),
  addOpening("h", 100, 1400, { kind: "window", width: 80, height: 80, sill: 120 }),
  addOpening("h", 100, 1725, { kind: "window", width: 120, height: 130, sill: 90, mullions: 1 }),
].filter(Boolean);

const CATALOG = {
  sofa: { name: "三人沙发", width: 210, depth: 90, height: 80, color: "#c8b8a2", accent: "#8a6a4f" },
  armchair: { name: "单人沙发", width: 85, depth: 85, height: 78, color: "#5c636e", accent: "#8a6a4f" },
  "coffee-table": { name: "茶几", width: 120, depth: 60, height: 40, color: "#c8baa7", accent: "#8a6a4f" },
  "dining-table": { name: "餐桌", width: 160, depth: 80, height: 75, color: "#c8baa7", accent: "#8a6a4f" },
  chair: { name: "餐椅", width: 46, depth: 50, height: 88, color: "#8a6248", accent: "#4f3426" },
  cabinet: { name: "储物柜", width: 120, depth: 45, height: 180, color: "#e6e0d6", accent: "#8a6a4f", params: { doors: 2, drawers: 0 } },
  bed: { name: "双人床", width: 180, depth: 200, height: 110, color: "#d9d2c6", accent: "#8a6a4f" },
  "floor-lamp": { name: "落地灯", width: 40, depth: 40, height: 160, color: "#e6e6e6", accent: "#c9a45c" },
  wardrobe: { name: "双门衣柜", width: 200, depth: 60, height: 220, color: "#e6e0d6", accent: "#8a6a4f", params: { doors: 2, drawers: 0 } },
  "tv-cabinet": { name: "电视柜", width: 180, depth: 40, height: 45, color: "#8a6248", accent: "#4f3426", params: { doors: 2, drawers: 1 } },
  sideboard: { name: "餐边柜", width: 140, depth: 45, height: 85, color: "#8a6248", accent: "#4f3426", params: { doors: 2, drawers: 1 } },
  desk: { name: "书桌", width: 140, depth: 70, height: 75, color: "#c9a071", accent: "#7a5438" },
  rug: { name: "地毯", width: 240, depth: 160, height: 2, color: "#989188", accent: "#6f6a62" },
  plant: { name: "绿植", width: 60, depth: 60, height: 140, color: "#7d8a6a", accent: "#4f5a40" },
  stairs: { name: "直跑楼梯", width: 100, depth: 260, height: 280, color: "#9aa3ad", accent: "#5f6670", params: { doors: 0, drawers: 0, steps: 14 } },
  screen: { name: "造型隔断", width: 200, depth: 10, height: 220, color: "#e6e0d6", accent: "#8a6a4f", params: { doors: 0, drawers: 0, holeWidth: 80, holeHeight: 120, holeOffset: 50 } },
};

let itemSeq = 0;
function item(catalogId, x, y, rotation = 0, overrides = {}) {
  const base = CATALOG[catalogId];
  if (!base) throw new Error(`Unknown catalog id ${catalogId}`);
  return {
    id: `villa-item-${String(++itemSeq).padStart(3, "0")}`,
    catalogId,
    name: overrides.name ?? base.name,
    x,
    y,
    rotation,
    width: overrides.width ?? base.width,
    depth: overrides.depth ?? base.depth,
    height: overrides.height ?? base.height,
    color: overrides.color ?? base.color,
    accent: overrides.accent ?? base.accent,
    params: overrides.params ?? (base.params ? { ...base.params } : undefined),
  };
}

let items = [
  // 玄关
  item("sideboard", 136, 1320, Math.PI / 2, { width: 160 }),
  item("plant", 150, 1450, 0),
  item("screen", 275, 1220, 0, { width: 180, height: 220 }),

  // 客厅
  item("sofa", 950, 1425, Math.PI, { width: 220, depth: 95, color: "#c8b8a2", accent: "#8a6a4f" }),
  item("coffee-table", 950, 1290, 0, { width: 130, depth: 65 }),
  item("tv-cabinet", 950, 1000, 0, { width: 200 }),
  item("rug", 950, 1245, 0, { width: 280, depth: 180 }),
  item("plant", 1060, 1110, 0),
  item("floor-lamp", 1050, 1340, 0),
  item("armchair", 780, 1300, Math.PI / 2),

  // 餐厅
  item("dining-table", 1295, 1100, 0, { width: 120, depth: 80 }),
  item("chair", 1275, 1025, 0),
  item("chair", 1330, 1025, 0),
  item("chair", 1275, 1175, Math.PI),
  item("chair", 1330, 1175, Math.PI),
  item("sideboard", 1129, 1110, Math.PI / 2, { width: 130 }),
  item("rug", 1295, 1100, 0, { width: 220, depth: 140 }),
  item("plant", 1415, 995, 0, { width: 40 }),

  // 厨房
  item("cabinet", 1520, 980, 0, { width: 120, height: 85, name: "厨房地柜" }),
  item("cabinet", 1650, 980, 0, { width: 100, height: 85, name: "厨房地柜" }),
  item("cabinet", 1840, 980, 0, { width: 80, height: 85, name: "厨房地柜" }),
  item("sideboard", 1675, 1100, 0, { width: 150, depth: 50 }),
  item("wardrobe", 1486, 1200, Math.PI / 2, { width: 80, depth: 60, name: "厨房高柜", color: "#e6e0d6", accent: "#8a6a4f" }),
  item("plant", 1855, 1200, 0, { width: 40, depth: 40 }),

  // 客卫
  item("cabinet", 1270, 1360, -Math.PI / 2, { width: 100, height: 85, name: "浴室柜" }),
  item("rug", 1200, 1400, 0, { width: 80, depth: 50 }),
  item("plant", 1270, 1460, 0, { width: 40, depth: 40 }),

  // 楼梯间
  item("stairs", 1480, 1390, Math.PI / 2, { width: 100, depth: 230, height: 300, params: { doors: 0, drawers: 0, steps: 16 } }),
  item("plant", 1328, 1285, 0, { width: 40, depth: 40 }),

  // 家政间
  item("cabinet", 1828, 1280, 0, { width: 110 }),
  item("cabinet", 1865, 1360, -Math.PI / 2, { width: 100 }),
  item("sideboard", 1810, 1450, Math.PI, { width: 120 }),

  // 走廊
  item("sideboard", 500, 830, 0, { width: 120 }),
  item("sideboard", 1000, 830, 0, { width: 120 }),
  item("sideboard", 1450, 830, 0, { width: 120 }),
  item("plant", 1850, 875, 0, { width: 40, depth: 40 }),

  // 主卧
  item("bed", 375, 220, 0, { width: 180, depth: 200 }),
  item("cabinet", 260, 150, 0, { width: 40, depth: 40, height: 50, name: "床头柜" }),
  item("cabinet", 490, 150, 0, { width: 40, depth: 40, height: 50, name: "床头柜" }),
  item("coffee-table", 375, 365, 0, { width: 120, depth: 45, name: "床尾凳" }),
  item("rug", 375, 400, 0, { width: 240, depth: 160 }),
  item("wardrobe", 202, 764, Math.PI, { width: 180 }),
  item("sideboard", 136, 450, Math.PI / 2, { width: 140, depth: 45, name: "五斗柜" }),
  item("armchair", 540, 450, -Math.PI / 2, { width: 85, depth: 85 }),
  item("floor-lamp", 600, 360, 0),
  item("plant", 610, 720, 0),

  // 主卫
  item("cabinet", 775, 360, Math.PI, { width: 120, height: 85, name: "浴室柜" }),
  item("screen", 870, 240, Math.PI / 2, { width: 120, height: 200 }),
  item("rug", 740, 300, 0, { width: 80, depth: 50 }),
  item("plant", 680, 140, 0, { width: 40, depth: 40 }),

  // 衣帽间
  item("wardrobe", 770, 436, 0, { width: 180 }),
  item("wardrobe", 864, 650, -Math.PI / 2, { width: 160 }),
  item("plant", 870, 760, 0, { width: 40, depth: 40 }),
  item("rug", 775, 600, 0, { width: 120, depth: 80 }),

  // 次卧
  item("bed", 1050, 220, 0, { width: 160, depth: 200 }),
  item("cabinet", 940, 150, 0, { width: 40, depth: 40, height: 50, name: "床头柜" }),
  item("cabinet", 1160, 150, 0, { width: 40, depth: 40, height: 50, name: "床头柜" }),
  item("wardrobe", 936, 300, Math.PI / 2, { width: 180 }),
  item("desk", 1250, 500, -Math.PI / 2, { width: 120 }),
  item("chair", 1180, 500, Math.PI / 2),
  item("rug", 1050, 400, 0, { width: 220, depth: 140 }),
  item("floor-lamp", 1260, 150, 0),
  item("plant", 960, 700, 0),

  // 次卫
  item("cabinet", 1425, 360, Math.PI, { width: 100, height: 85, name: "浴室柜" }),
  item("screen", 1538, 240, Math.PI / 2, { width: 100, height: 200 }),
  item("rug", 1390, 300, 0, { width: 70, depth: 50 }),
  item("plant", 1520, 140, 0, { width: 40, depth: 40 }),

  // 卧室三
  item("bed", 1685, 220, 0, { width: 120, depth: 180 }),
  item("cabinet", 1780, 150, 0, { width: 40, depth: 40, height: 50, name: "床头柜" }),
  item("wardrobe", 1581, 250, Math.PI / 2, { width: 160, depth: 50 }),
  item("desk", 1858, 300, -Math.PI / 2, { width: 100, depth: 60 }),
  item("chair", 1795, 300, Math.PI / 2),
  item("plant", 1600, 370, 0, { width: 40, depth: 40 }),

  // 书房
  item("desk", 1853, 600, -Math.PI / 2, { width: 140, depth: 70 }),
  item("chair", 1775, 600, Math.PI / 2),
  item("cabinet", 1370, 431, 0, { width: 100, name: "书柜" }),
  item("cabinet", 1490, 431, 0, { width: 100, name: "书柜" }),
  item("cabinet", 1610, 431, 0, { width: 100, name: "书柜" }),
  item("armchair", 1820, 740, -Math.PI / 2),
  item("rug", 1740, 650, 0, { width: 220, depth: 160 }),
  item("floor-lamp", 1860, 450, 0),
  item("plant", 1350, 750, 0),
];

// 真实素材替换：保留原项目结构，只把主要家具/洁具换成 ASSETMCP 的 GLB。
// 位置按各房间墙体和家具间距重新排过，validator 会检查墙/洞口/家具碰撞。
const upgrades = {
  // 玄关
  "villa-item-001": { assetId: "modern-sideboard", name: "胡桃木餐边柜", x: 140, y: 1320, rotation: Math.PI / 2 },
  "villa-item-002": { assetId: "realistic-plant-small", name: "小型陶盆绿植", x: 150, y: 1450 },
  // 客厅
  "villa-item-004": { assetId: "modern-sofa", name: "黑色真皮双人沙发", x: 950, y: 1425, rotation: Math.PI },
  "villa-item-005": { assetId: "realistic-coffee-table", name: "石面橡木茶几", x: 950, y: 1290, rotation: Math.PI / 2 },
  "villa-item-006": { assetId: "realistic-media-console", name: "胡桃木电视柜", x: 950, y: 1000 },
  "villa-item-007": { assetId: "realistic-rug", name: "灰色羊毛地毯", x: 930, y: 1300 },
  "villa-item-008": { assetId: "realistic-plant", name: "陶盆绿植", x: 1010, y: 1100 },
  "villa-item-009": { assetId: "realistic-floor-lamp", name: "亚麻罩落地灯", x: 1050, y: 1340 },
  "villa-item-010": { assetId: "realistic-armchair", name: "橡木黑皮单人椅", x: 780, y: 1300, rotation: Math.PI / 2 },
  // 餐厅（1.2 m 紧凑餐桌 + 真实皮餐椅）
  "villa-item-011": { assetId: "modern-dining-table-compact", name: "洞石橡木餐桌", x: 1295, y: 1100 },
  "villa-item-012": { assetId: "realistic-dining-chair", name: "棕色皮餐椅", x: 1275, y: 1026.2 },
  "villa-item-013": { assetId: "realistic-dining-chair", name: "棕色皮餐椅", x: 1330, y: 1026.2 },
  "villa-item-014": { assetId: "realistic-dining-chair", name: "棕色皮餐椅", x: 1275, y: 1168.8, rotation: Math.PI },
  "villa-item-015": { assetId: "realistic-dining-chair", name: "棕色皮餐椅", x: 1330, y: 1168.8, rotation: Math.PI },
  "villa-item-017": { assetId: "realistic-rug", name: "灰色羊毛地毯", x: 1288, y: 1100 },
  "villa-item-018": { assetId: "realistic-plant-small", name: "小型陶盆绿植", x: 1415, y: 995 },
  // 厨房
  "villa-item-019": { assetId: "modern-sideboard-compact", name: "胡桃木地柜", x: 1525, y: 981 },
  "villa-item-022": { assetId: "modern-kitchen-island", name: "洞石中岛台", x: 1675, y: 1100 },
  "villa-item-024": { assetId: "realistic-plant-small", name: "小型陶盆绿植", x: 1855, y: 1200 },
  "villa-item-027": { assetId: "realistic-plant-small", name: "小型陶盆绿植", x: 1270, y: 1460 },
  "villa-item-029": { assetId: "realistic-plant-small", name: "小型陶盆绿植", x: 1328, y: 1285 },
  "villa-item-032": { assetId: "modern-sideboard-compact", name: "胡桃木餐边柜", x: 1810, y: 1450, rotation: Math.PI },
  "villa-item-033": { assetId: "modern-sideboard-compact", name: "胡桃木餐边柜", x: 500, y: 835 },
  "villa-item-034": { assetId: "modern-sideboard-compact", name: "胡桃木餐边柜", x: 1000, y: 835 },
  "villa-item-035": { assetId: "modern-sideboard-compact", name: "胡桃木餐边柜", x: 1450, y: 835 },
  "villa-item-036": { assetId: "realistic-plant-small", name: "小型陶盆绿植", x: 1850, y: 875 },
  // 主卫
  // 主卧
  "villa-item-037": { assetId: "modern-bed", name: "米白软包双人床", x: 375, y: 225 },
  "villa-item-038": { assetId: "modern-nightstand", name: "胡桃木床头柜", x: 245, y: 155 },
  "villa-item-039": { assetId: "modern-nightstand", name: "胡桃木床头柜", x: 505, y: 155 },
  "villa-item-040": { assetId: "realistic-coffee-table", name: "床尾凳", x: 375, y: 365, rotation: Math.PI / 2 },
  "villa-item-041": { assetId: "realistic-rug", name: "灰色羊毛地毯", x: 375, y: 420 },
  "villa-item-042": { assetId: "modern-wardrobe", name: "胡桃木格栅衣柜", x: 214, y: 748, rotation: Math.PI },
  "villa-item-043": { assetId: "modern-sideboard", name: "胡桃木餐边柜", x: 140, y: 450, rotation: Math.PI / 2 },
  "villa-item-044": { assetId: "realistic-armchair", name: "橡木黑皮单人椅", x: 540, y: 450, rotation: -Math.PI / 2 },
  "villa-item-045": { assetId: "realistic-floor-lamp", name: "亚麻罩落地灯", x: 600, y: 360 },
  "villa-item-046": { assetId: "realistic-plant", name: "陶盆绿植", x: 590, y: 720 },
  "villa-item-047": { assetId: "modern-vanity", name: "洞石浴室柜", x: 775, y: 360, rotation: Math.PI },
  "villa-item-050": { assetId: "realistic-plant-small", name: "小型陶盆绿植", x: 680, y: 140 },
  // 衣帽间
  "villa-item-051": { assetId: "modern-wardrobe", name: "胡桃木格栅衣柜", x: 770, y: 450 },
  "villa-item-052": { assetId: "modern-wardrobe", name: "胡桃木格栅衣柜", x: 850, y: 600, rotation: Math.PI / 2 },
  "villa-item-053": { assetId: "realistic-plant-small", name: "小型陶盆绿植", x: 870, y: 760 },
  // 次卧
  "villa-item-055": { assetId: "modern-bed-160", name: "米白软包双人床", x: 1070, y: 225 },
  "villa-item-056": { assetId: "modern-nightstand", name: "胡桃木床头柜", x: 940, y: 155 },
  "villa-item-057": { assetId: "modern-nightstand", name: "胡桃木床头柜", x: 1210, y: 155 },
  "villa-item-058": { assetId: "modern-wardrobe", name: "胡桃木格栅衣柜", x: 950, y: 450, rotation: Math.PI / 2 },
  "villa-item-061": { assetId: "realistic-rug", name: "灰色羊毛地毯", x: 1070, y: 420 },
  "villa-item-062": { assetId: "realistic-floor-lamp", name: "亚麻罩落地灯", x: 1260, y: 150 },
  "villa-item-063": { assetId: "realistic-plant", name: "陶盆绿植", x: 960, y: 700 },
  "villa-item-067": { assetId: "realistic-plant-small", name: "小型陶盆绿植", x: 1520, y: 140 },
  "villa-item-068": { assetId: "modern-bed-120", name: "米白软包双人床", x: 1685, y: 210 },
  "villa-item-069": { assetId: "modern-nightstand", name: "胡桃木床头柜", x: 1780, y: 150 },
  "villa-item-073": { assetId: "realistic-plant-small", name: "小型陶盆绿植", x: 1600, y: 370 },
  // 书房
  "villa-item-076": { assetId: "modern-bookshelf", name: "胡桃木书架", x: 1375, y: 431 },
  "villa-item-077": { assetId: "modern-bookshelf", name: "胡桃木书架", x: 1495, y: 431 },
  "villa-item-079": { assetId: "realistic-armchair", name: "橡木黑皮单人椅", x: 1838, y: 730, rotation: -Math.PI / 2 },
  "villa-item-081": { assetId: "realistic-floor-lamp", name: "亚麻罩落地灯", x: 1860, y: 450 },
  "villa-item-082": { assetId: "realistic-plant", name: "陶盆绿植", x: 1350, y: 750 },
};

items = items.map((entry) => {
  const upgrade = upgrades[entry.id];
  if (!upgrade) return entry;
  if (!upgrade.assetId) return { ...entry, ...upgrade };
  return glbItem(
    upgrade.assetId,
    upgrade.name ?? entry.name,
    upgrade.x ?? entry.x,
    upgrade.y ?? entry.y,
    upgrade.rotation ?? entry.rotation,
    entry.id
  );
});

items.push(
  glbItem("modern-toilet", "白色坐便器", 820, 300, Math.PI / 2, "villa-real-item-001")
);

// 弃用低配程序化模型：项目家具/软装只保留带缩略图的 GLB 素材。
// 书桌、餐边柜、厨房高柜/部分低柜、洗衣房柜、客卫柜、程序化地毯、
// 楼梯和隔断全部从样板移除（墙体/门窗仍保留建筑结构）。
items = items.filter((entry) => Boolean(entry.assetId));

let lightSeq = 0;
function light(kind, x, y, group, options = {}) {
  return {
    id: `villa-light-${String(++lightSeq).padStart(3, "0")}`,
    kind,
    name: options.name ?? (kind === "point" ? "筒灯" : kind === "spot" ? "射灯" : "灯带"),
    x,
    y,
    height: options.height ?? 285,
    intensity: options.intensity ?? 80,
    color: options.color ?? "#ffd8a8",
    distance: options.distance ?? 700,
    angle: options.angle ?? 55,
    penumbra: options.penumbra ?? 0.5,
    width: options.width ?? 120,
    depth: options.depth ?? 10,
    rotation: options.rotation ?? 0,
    enabled: true,
    group,
    shadow: options.shadow ?? false,
  };
}

const lights = [
  light("area", 950, 1250, "客厅", { intensity: 12, width: 220, depth: 12, color: "#ffd8a8" }),
  light("point", 760, 1200, "客厅", { intensity: 95, shadow: true }),
  light("point", 950, 1350, "客厅", { intensity: 80 }),
  light("spot", 950, 1000, "客厅", { height: 300, intensity: 70, angle: 50, shadow: true, name: "电视墙射灯" }),
  light("point", 1295, 1100, "餐厅", { intensity: 85 }),
  light("area", 1295, 1100, "餐厅", { height: 300, intensity: 8, width: 160, depth: 10 }),
  light("area", 1530, 1000, "厨房", { height: 300, intensity: 9, width: 110, depth: 10, color: "#dbeafe" }),
  light("area", 1800, 1000, "厨房", { height: 300, intensity: 9, width: 110, depth: 10, color: "#dbeafe" }),
  light("point", 275, 1200, "玄关", { intensity: 70 }),
  light("point", 375, 500, "主卧", { intensity: 90, shadow: true }),
  light("point", 775, 600, "衣帽间", { intensity: 65 }),
  light("point", 775, 250, "主卫", { intensity: 55 }),
  light("point", 1100, 500, "次卧", { intensity: 80 }),
  light("point", 1425, 250, "次卫", { intensity: 50 }),
  light("point", 1725, 250, "卧室三", { intensity: 60 }),
  light("point", 1600, 600, "书房", { intensity: 80, shadow: true }),
  light("point", 1200, 1350, "客卫", { intensity: 50 }),
  light("point", 1425, 1375, "楼梯间", { intensity: 70 }),
  light("point", 1725, 1375, "家政间", { intensity: 60 }),
  light("area", 450, 875, "走廊", { height: 300, intensity: 6, width: 120, depth: 10 }),
  light("area", 1000, 875, "走廊", { height: 300, intensity: 6, width: 120, depth: 10 }),
  light("area", 1550, 875, "走廊", { height: 300, intensity: 6, width: 120, depth: 10 }),
];

const cameras = [
  {
    id: "villa-camera-overview",
    name: "全屋鸟瞰",
    position: { x: 1000, y: 900, z: 1850 },
    target: { x: 1000, y: 80, z: 800 },
    fov: 42,
  },
  {
    id: "villa-camera-living",
    name: "客厅人视",
    position: { x: 520, y: 165, z: 990 },
    target: { x: 980, y: 110, z: 1380 },
    fov: 60,
  },
  {
    id: "villa-camera-master",
    name: "主卧人视",
    position: { x: 520, y: 165, z: 680 },
    target: { x: 340, y: 110, z: 240 },
    fov: 55,
  },
  {
    id: "villa-camera-dining",
    name: "餐厨人视",
    position: { x: 1380, y: 165, z: 1160 },
    target: { x: 1260, y: 110, z: 1000 },
    fov: 60,
  },
  {
    id: "villa-camera-study",
    name: "书房人视",
    position: { x: 1420, y: 165, z: 700 },
    target: { x: 1800, y: 110, z: 540 },
    fov: 55,
  },
];

const now = new Date().toISOString();
const project = {
  schemaVersion: 1,
  id: "vf-villa-1f-realistic",
  name: "云麓别墅 · 一层真实样板",
  kind: "villa",
  createdAt: now,
  updatedAt: now,
  walls,
  openings,
  items,
  rooms: namedRooms,
  cameras,
  lights,
  finishes: { wall: "plaster-white", floor: "oak-floor", ceiling: "white-panel" },
  lighting: {
    exposure: 1.05,
    ambient: 1.15,
    sun: 2.2,
    warmth: 0.08,
    ibl: 0.9,
    environment: "studio",
    environmentRotation: 35,
    showEnvironmentBackground: false,
    backgroundIntensity: 1,
    backgroundBlurriness: 0.15,
  },
  meta: {
    floorHeight: 3200,
    wallThickness: 12,
    slabThickness: 15,
    floorName: "别墅一层",
    collisionEnabled: true,
    renderQuality: "high",
    costing: {
      prices: { 墙面: 120, 地面: 180, 吊顶: 160, 踢脚线: 35, 门: 1500, 窗: 900, 家具: 800, 灯具: 300 },
      lossRate: 0.05,
      taxRate: 0.09,
    },
  },
};

const usedIds = [
  ...new Set(items.map((entry) => entry.assetId).filter(Boolean)),
];
const assets = usedIds.map((id) => {
  const asset = assetsById.get(id);
  if (!asset) throw new Error(`Missing realistic asset ${id}`);
  return {
    id: asset.id,
    name: asset.name,
    widthMm: asset.widthMm,
    depthMm: asset.depthMm,
    heightMm: asset.heightMm,
    thumbnail: dataUrl(asset.thumbnail),
    createdAt: "2026-12-06T00:00:00.000Z",
    data: fs.readFileSync(path.join(ASSET_ROOT, asset.file)).toString("base64"),
  };
});

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(project, null, 2));
const bundle = {
  format: "virtual-factory-bundle",
  version: 1,
  exportedAt: now,
  project,
  assets,
};
fs.writeFileSync(BUNDLE_OUT, JSON.stringify(bundle));
console.log(
  JSON.stringify({
    out: OUT,
    bundle: BUNDLE_OUT,
    bundleBytes: fs.statSync(BUNDLE_OUT).size,
    walls: walls.length,
    openings: openings.length,
    items: items.length,
    assets: assets.length,
    lights: lights.length,
    cameras: cameras.length,
    rooms: namedRooms.length,
  })
);
