/**
 * 生成「ISO 7 洁净室 · 完整机电样板」。
 *
 * 设计基准（详见 docs/kujiale/14-cleanroom-sample.md）：
 * - ISO 7（万级）洁净生产区，换气次数按 30–60 次/h 表达；
 * - 洁净区相对相邻气锁 +10~15 Pa，气锁相对非洁净区 +5~10 Pa；
 * - 新风 → AHU/MAU → 送风主管 → 支管 → FFU/高效送风口 → 洁净区；
 * - 洁净区 → 低位回风格栅 → 三面回风夹道 → 回风主管 → AHU；
 * - 人员：更衣 → 风淋前室 → 单人风淋室 → 洁净区；
 * - 物料：室外平台 → 货淋室 → 物料气锁 → 传递窗/洁净门 → 洁净区；
 * - 彩钢板围护、LED 照明、洁净观察窗、电动平移门/快速卷帘门。
 *
 * 单位：项目内 1 画布单位 = 10 mm。
 */
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const assetRoot = path.join(root, "public", "assets", "cleanroom");
const manifest = JSON.parse(
  fs.readFileSync(path.join(assetRoot, "manifest.json"), "utf8")
);
const byId = new Map(manifest.assets.map((asset) => [asset.id, asset]));

function dataUrl(relative) {
  const file = path.join(assetRoot, relative);
  const mime = file.endsWith(".png") ? "image/png" : "image/jpeg";
  return `data:${mime};base64,${fs.readFileSync(file).toString("base64")}`;
}

function dim(id) {
  const asset = byId.get(id);
  if (!asset) throw new Error(`Missing cleanroom asset: ${id}`);
  return {
    width: Number((asset.widthMm / 10).toFixed(2)),
    depth: Number((asset.depthMm / 10).toFixed(2)),
    height: Number((asset.heightMm / 10).toFixed(2)),
  };
}

/* ------------------------------------------------------------------ */
/* 1. 房间矩形（单位 cm）                                              */
/* ------------------------------------------------------------------ */

const ROOM = {
  ahu: { name: "空调机房 AHU/MAU", x1: 0, y1: 0, x2: 700, y2: 340 },
  gowning: { name: "人员更衣", x1: 0, y1: 340, x2: 450, y2: 700 },
  airlock: { name: "风淋前室", x1: 450, y1: 340, x2: 700, y2: 700 },
  material: { name: "物料气锁 / 货淋", x1: 0, y1: 700, x2: 700, y2: 1080 },
  clean: { name: "ISO 7 洁净生产区", x1: 700, y1: 260, x2: 1700, y2: 960 },
  returnN: { name: "北回风夹道", x1: 700, y1: 140, x2: 1700, y2: 260 },
  returnE: { name: "东回风夹道", x1: 1700, y1: 140, x2: 1820, y2: 1080 },
  returnS: { name: "南回风夹道", x1: 700, y1: 960, x2: 1700, y2: 1080 },
  platform: { name: "室外机平台", x1: 0, y1: 1080, x2: 700, y2: 1300 },
};

const rooms = Object.values(ROOM);
const xs = [...new Set(rooms.flatMap((room) => [room.x1, room.x2]))].sort(
  (a, b) => a - b
);
const ys = [...new Set(rooms.flatMap((room) => [room.y1, room.y2]))].sort(
  (a, b) => a - b
);

const edges = new Map();
const edgeRooms = new Map();

function addEdge(x1, y1, x2, y2, roomName) {
  if (y1 === y2) {
    const start = Math.min(x1, x2);
    const end = Math.max(x1, x2);
    const points = [start, ...xs.filter((x) => x > start && x < end), end];
    for (let index = 0; index < points.length - 1; index += 1) {
      const a = points[index];
      const b = points[index + 1];
      const key = `h:${a}:${b}:${y1}`;
      if (!edges.has(key)) {
        edges.set(key, { x1: a, y1, x2: b, y2: y1 });
        edgeRooms.set(key, new Set());
      }
      edgeRooms.get(key).add(roomName);
    }
    return;
  }
  const start = Math.min(y1, y2);
  const end = Math.max(y1, y2);
  const points = [start, ...ys.filter((y) => y > start && y < end), end];
  for (let index = 0; index < points.length - 1; index += 1) {
    const a = points[index];
    const b = points[index + 1];
    const key = `v:${x1}:${a}:${b}`;
    if (!edges.has(key)) {
      edges.set(key, { x1, y1: a, x2: x1, y2: b });
      edgeRooms.set(key, new Set());
    }
    edgeRooms.get(key).add(roomName);
  }
}

for (const room of rooms) {
  addEdge(room.x1, room.y1, room.x2, room.y1, room.name);
  addEdge(room.x1, room.y2, room.x2, room.y2, room.name);
  addEdge(room.x1, room.y1, room.x1, room.y2, room.name);
  addEdge(room.x2, room.y1, room.x2, room.y2, room.name);
}

const FLOOR_HEIGHT = 460; // 4600 mm
const PLATFORM_WALL_HEIGHT = 120; // 1200 mm 低矮女儿墙

const walls = [...edges.entries()].map(([key, edge], index) => {
  const isPlatformOnly =
    edge.y1 >= 1080 &&
    edge.y2 >= 1080 &&
    !(edge.y1 === 1080 && edge.y2 === 1080 && edge.x1 === 0 && edge.x2 === 700);
  const isOuter =
    edge.x1 === 0 ||
    edge.x1 === 1820 ||
    edge.y1 === 0 ||
    edge.y1 === 1080 ||
    edge.y2 === 0 ||
    edge.y2 === 1080 ||
    edge.y2 === 1300;
  const touchesAhu = [...edgeRooms.get(key)].some((name) =>
    name.includes("空调机房")
  );
  return {
    id: `cleanroom-wall-${String(index + 1).padStart(3, "0")}`,
    x1: edge.x1,
    y1: edge.y1,
    x2: edge.x2,
    y2: edge.y2,
    thickness: isOuter ? 20 : 10,
    height: isPlatformOnly ? PLATFORM_WALL_HEIGHT : FLOOR_HEIGHT,
    materialId: isPlatformOnly
      ? "concrete"
      : touchesAhu
        ? "light-gray"
        : "white-panel",
  };
});

/* ------------------------------------------------------------------ */
/* 2. 房间检测与命名（与 src/lib/vf/rooms.ts 相同的环指纹算法）        */
/* ------------------------------------------------------------------ */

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
    id: `cleanroom-room-${String(index + 1).padStart(3, "0")}`,
    name: best?.name ?? `房间${index + 1}`,
    wallIds: room.wallIds,
    polygon: room.polygon,
    areaMm2: room.areaMm2,
    fingerprint: room.fingerprint,
  };
});

/* ------------------------------------------------------------------ */
/* 3. 门窗洞口                                                        */
/* ------------------------------------------------------------------ */

function findWallAt(px, py, orientation, minLength = 0) {
  const candidates = walls.filter((wall) => {
    const horizontal = Math.abs(wall.y1 - wall.y2) < 0.01;
    if (orientation === "h" && !horizontal) return false;
    if (orientation === "v" && horizontal) return false;
    const length = Math.hypot(wall.x2 - wall.x1, wall.y2 - wall.y1);
    if (length < minLength) return false;
    if (horizontal) {
      return (
        Math.abs(wall.y1 - py) < 0.01 &&
        px >= Math.min(wall.x1, wall.x2) - 0.01 &&
        px <= Math.max(wall.x1, wall.x2) + 0.01
      );
    }
    return (
      Math.abs(wall.x1 - px) < 0.01 &&
      py >= Math.min(wall.y1, wall.y2) - 0.01 &&
      py <= Math.max(wall.y1, wall.y2) + 0.01
    );
  });
  return candidates.sort(
    (a, b) =>
      Math.hypot(b.x2 - b.x1, b.y2 - b.y1) -
      Math.hypot(a.x2 - a.x1, a.y2 - a.y1)
  )[0];
}

let openingSeq = 0;
const openings = [];

function addOpening(kind, px, py, options) {
  const {
    orientation,
    width,
    height,
    sill = 0,
    style = "single",
    frame = true,
    mullions = 0,
    hinge = "start",
    swing = "in",
  } = options;
  const wall = findWallAt(px, py, orientation, width);
  if (!wall) {
    throw new Error(
      `No wall for opening at (${px}, ${py}) orientation=${orientation} width=${width}`
    );
  }
  const length = Math.hypot(wall.x2 - wall.x1, wall.y2 - wall.y1);
  const dx = (wall.x2 - wall.x1) / length;
  const dy = (wall.y2 - wall.y1) / length;
  const offset = (px - wall.x1) * dx + (py - wall.y1) * dy;
  if (offset - width / 2 < -0.01 || offset + width / 2 > length + 0.01) {
    throw new Error(
      `Opening at (${px}, ${py}) width=${width} does not fit wall ${wall.id} length=${length} offset=${offset}`
    );
  }
  openings.push({
    id: `cleanroom-opening-${String(++openingSeq).padStart(3, "0")}`,
    kind,
    wallId: wall.id,
    offset: Number(offset.toFixed(2)),
    width,
    height,
    sill,
    hinge,
    swing,
    frame,
    mullions,
    style,
  });
  return openings[openings.length - 1];
}

// 人员入口：更衣外门、更衣→风淋前室、风淋前室→洁净区
addOpening("window", 0, 470, {
  orientation: "v",
  width: 100,
  height: 220,
  style: "fixed",
  frame: false,
});
addOpening("window", 450, 470, {
  orientation: "v",
  width: 90,
  height: 220,
  style: "fixed",
  frame: false,
});
addOpening("window", 700, 470, {
  orientation: "v",
  width: 190,
  height: 243,
  style: "fixed",
  frame: false,
});
// 物料入口：气锁→洁净区、洁净传递窗
addOpening("window", 700, 830, {
  orientation: "v",
  width: 90,
  height: 220,
  style: "fixed",
  frame: false,
});
addOpening("window", 700, 740, {
  orientation: "v",
  width: 80,
  height: 70,
  sill: 90,
  style: "fixed",
  frame: false,
});
// 货淋外门（快速卷帘门）
addOpening("window", 574, 1080, {
  orientation: "h",
  width: 220,
  height: 280,
  style: "fixed",
  frame: false,
});
// 空调机房外门
addOpening("window", 0, 200, {
  orientation: "v",
  width: 100,
  height: 220,
  style: "fixed",
  frame: false,
});
// 洁净观察窗
addOpening("window", 700, 635, {
  orientation: "v",
  width: 100,
  height: 86,
  sill: 100,
  style: "fixed",
  frame: false,
});
addOpening("window", 590, 340, {
  orientation: "h",
  width: 100,
  height: 86,
  sill: 100,
  style: "fixed",
  frame: false,
});
// 室外平台检修门
addOpening("door", 350, 1300, {
  orientation: "h",
  width: 200,
  height: 110,
  style: "single",
  frame: false,
});

/* ------------------------------------------------------------------ */
/* 4. 设备与管线                                                      */
/* ------------------------------------------------------------------ */

let itemSeq = 0;
const items = [];

function addItem(assetId, name, x, y, options = {}) {
  const d = dim(assetId);
  const { elevation, overhead, rotation, width, depth, height, color, accent } =
    options;
  items.push({
    id: `cleanroom-item-${String(++itemSeq).padStart(3, "0")}`,
    catalogId: "imported",
    assetId,
    name,
    x,
    y,
    rotation: rotation ?? 0,
    width: width ?? d.width,
    depth: depth ?? d.depth,
    height: height ?? d.height,
    color: color ?? "#c9d3dd",
    accent: accent ?? "#5f6b77",
    ...(elevation ? { elevation } : {}),
    ...(overhead ? { overhead: true } : {}),
  });
}

// --- 4.1 彩钢板围护 / 铝型材 ---
for (const [index, panelY] of [720, 840, 960].entries()) {
  addItem("cleanroom-03-cleanroom-panel", `机制彩钢夹芯板-${index + 1}`, 10, panelY, {
    rotation: Math.PI / 2,
    elevation: 0,
  });
}
for (const [index, frameX] of [170, 320].entries()) {
  addItem("cleanroom-02-aluminum-frame", `铝型材设备平台-${index + 1}`, frameX, 90, {
    elevation: 160,
    overhead: true,
  });
  addItem("cleanroom-02-aluminum-frame", `铝型材设备平台-${index + 1}b`, frameX, 230, {
    elevation: 160,
    overhead: true,
  });
}
addItem("cleanroom-02-aluminum-frame", "洁净室吊顶铝型材收边-1", 760, 310, {
  elevation: 448,
  overhead: true,
});
addItem("cleanroom-02-aluminum-frame", "洁净室吊顶铝型材收边-2", 1640, 910, {
  elevation: 448,
  overhead: true,
});

// --- 4.2 空调机组 / 室外机 / 配电 ---
addItem("cleanroom-17-ahu", "组合式空调机组 AHU-01", 245.5, 159, {
  elevation: 170,
});
addItem("cleanroom-17-outdoor-condenser", "风冷冷凝机组（室外机平台）", 350, 1190);
addItem("cleanroom-14-electrical-cabinet", "落地式配电控制柜 AP-01", 620, 300);

// --- 4.3 新风系统 ---
addItem("cleanroom-16-return-grille", "新风防雨百叶（室外）", 12, 80, {
  rotation: Math.PI / 2,
  elevation: 250,
  overhead: true,
});
addItem("cleanroom-18-flex-straight", "新风软连接", 42, 80, {
  elevation: 250,
  overhead: true,
});
addItem("cleanroom-08-damper", "新风电动调节阀", 70, 80, {
  elevation: 250,
  overhead: true,
});
addItem("cleanroom-05-reducer-eccentric", "新风偏心变径", 100, 80, {
  elevation: 250,
  overhead: true,
});

// --- 4.4 AHU 送风出口 → 送风主管 ---
addItem("cleanroom-18-flex-straight", "AHU 送风软连接", 412, 180, {
  elevation: 400,
  overhead: true,
});
addItem("cleanroom-08-damper", "送风主管调节阀", 470, 180, {
  elevation: 400,
  overhead: true,
});
addItem("cleanroom-05-reducer-concentric", "送风主管变径", 665, 180, {
  elevation: 398,
  overhead: true,
});
for (const [index, x] of [785, 1046, 1307, 1568].entries()) {
  addItem("cleanroom-04-rect-duct", `送风主管-${index + 1}`, x, 180, {
    width: 260,
    elevation: 400,
    overhead: true,
  });
}
for (const [branchIndex, x] of [950, 1250, 1550].entries()) {
  addItem(
    branchIndex === 2 ? "cleanroom-07-saddle-45" : "cleanroom-07-saddle-90",
    `送风支管鞍座-${branchIndex + 1}`,
    x,
    210,
    {
      rotation: Math.PI / 2,
      elevation: 400,
      overhead: true,
    }
  );
  addItem("cleanroom-09-elbow-90", `送风支管弯头-${branchIndex + 1}`, x, 245, {
    rotation: Math.PI / 2,
    elevation: 400,
    overhead: true,
  });
  for (const [segmentIndex, y] of [373, 613, 853].entries()) {
    addItem(
      "cleanroom-04-rect-duct",
      `送风支管-${branchIndex + 1}-${segmentIndex + 1}`,
      x,
      y,
      {
        rotation: Math.PI / 2,
        width: 240,
        elevation: 400,
        overhead: true,
      }
    );
  }
}
// 丝杆吊装 + 法兰（表达主管支架与连接）
addItem("cleanroom-01-screw-hanger", "送风主管丝杆吊装-1", 900, 180, {
  elevation: 260,
  overhead: true,
});
addItem("cleanroom-01-screw-hanger", "送风主管丝杆吊装-2", 1400, 180, {
  elevation: 260,
  overhead: true,
});
addItem("cleanroom-06-duct-flange", "送风主管法兰-1", 1103, 180, {
  rotation: Math.PI / 2,
  elevation: 400,
  overhead: true,
});
addItem("cleanroom-06-duct-flange", "送风主管法兰-2", 1500, 180, {
  rotation: Math.PI / 2,
  elevation: 400,
  overhead: true,
});

// --- 4.5 高效送风口 FFU（HEPA） ---
let ffuIndex = 0;
for (const x of [950, 1250, 1550]) {
  for (const y of [330, 520]) {
    ffuIndex += 1;
    addItem(
      "cleanroom-10-ffu",
      `高效送风口 FFU-${String(ffuIndex).padStart(2, "0")}`,
      x,
      y,
      {
        elevation: 300,
        overhead: true,
      }
    );
  }
}

// --- 4.6 回风系统：低位回风格栅 + 回风主管 ---
for (const [index, x] of [850, 1100, 1350, 1600].entries()) {
  addItem("cleanroom-16-return-grille", `低位回风格栅-南-${index + 1}`, x, 943, {
    elevation: 10,
  });
}
for (const [index, y] of [500, 800].entries()) {
  addItem("cleanroom-16-return-grille", `低位回风格栅-东-${index + 1}`, 1684, y, {
    rotation: Math.PI / 2,
    elevation: 10,
  });
}
for (const [index, x] of [825, 1075, 1325, 1575].entries()) {
  addItem("cleanroom-04-rect-duct", `南回风主管-${index + 1}`, x, 1020, {
    width: 250,
    elevation: 100,
    overhead: true,
  });
}
for (const [index, y] of [375, 845].entries()) {
  addItem("cleanroom-04-rect-duct", `东回风主管-${index + 1}`, 1760, y, {
    rotation: Math.PI / 2,
    width: 470,
    elevation: 100,
    overhead: true,
  });
}
addItem("cleanroom-08-damper", "回风主管调节阀", 520, 230, {
  elevation: 250,
  overhead: true,
});
addItem("cleanroom-18-flex-bent", "AHU 回风软连接", 420, 230, {
  elevation: 250,
  overhead: true,
});
addItem("cleanroom-04-rect-duct", "AHU 回风管", 620, 230, {
  width: 160,
  elevation: 250,
  overhead: true,
});

// --- 4.7 风淋 / 货淋 / 传递窗 / 电动门 / 观察窗 ---
addItem("cleanroom-12-air-shower", "单人风淋室 AS-01", 634, 470, {
  elevation: 0,
});
addItem("cleanroom-13-cargo-shower", "货淋室 CS-01", 574, 980, {
  depth: 200,
});
addItem("cleanroom-11-pass-box", "嵌入式洁净传递窗 PB-01", 700, 740, {
  rotation: Math.PI / 2,
  elevation: 90,
  overhead: true,
});
addItem("cleanroom-15-sliding-door", "双扇电动平移洁净门 SD-01", 700, 470, {
  rotation: Math.PI / 2,
  overhead: true,
});
addItem("cleanroom-15-sliding-door", "电动平移门-人员入口", 15, 470, {
  rotation: Math.PI / 2,
  width: 100,
  height: 220,
  overhead: true,
});
addItem("cleanroom-15-sliding-door", "电动平移门-风淋入口", 450, 470, {
  rotation: Math.PI / 2,
  width: 90,
  height: 220,
  overhead: true,
});
addItem("cleanroom-15-sliding-door", "电动平移门-物料入口", 700, 830, {
  rotation: Math.PI / 2,
  width: 90,
  height: 220,
  overhead: true,
});
addItem("cleanroom-15-sliding-door", "电动平移门-空调机房", 15, 200, {
  rotation: Math.PI / 2,
  width: 100,
  height: 220,
  overhead: true,
});
addItem("cleanroom-15-roller-door", "蓝色电动快速卷帘门 RD-01", 574, 1080, {
  width: 228,
  height: 286,
  overhead: true,
});
addItem("cleanroom-19-cleanroom-window", "洁净观察窗-更衣侧", 700, 635, {
  rotation: Math.PI / 2,
  elevation: 100,
  overhead: true,
});
addItem("cleanroom-19-cleanroom-window", "洁净观察窗-空调机房", 590, 340, {
  elevation: 100,
  overhead: true,
});

/* ------------------------------------------------------------------ */
/* 5. LED 照明                                                        */
/* ------------------------------------------------------------------ */

let lightSeq = 0;
const lights = [];

function addAreaLight(name, x, y, options = {}) {
  lights.push({
    id: `cleanroom-light-${String(++lightSeq).padStart(3, "0")}`,
    kind: "area",
    name,
    x,
    y,
    height: options.height ?? 330,
    intensity: options.intensity ?? 12,
    color: options.color ?? "#e8f4ff",
    distance: options.distance ?? 600,
    angle: options.angle ?? 60,
    penumbra: 0.6,
    width: options.width ?? 120,
    depth: options.depth ?? 15,
    rotation: options.rotation ?? 0,
    enabled: true,
    group: options.group ?? "洁净室LED",
    shadow: false,
  });
}

for (const [row, y] of [700, 850].entries()) {
  for (const [col, x] of [950, 1250, 1550].entries()) {
    addAreaLight(
      `洁净室LED灯带-${row + 1}-${col + 1}`,
      x,
      y,
      { intensity: 12, group: "洁净室LED" }
    );
  }
}
addAreaLight("更衣室LED", 225, 520, {
  intensity: 8,
  group: "人员净化",
  height: 300,
  width: 100,
});
addAreaLight("风淋前室LED", 575, 620, {
  intensity: 8,
  group: "人员净化",
  height: 300,
  width: 100,
});
addAreaLight("物料气锁LED", 225, 900, {
  intensity: 8,
  group: "物料净化",
  height: 300,
  width: 100,
});
addAreaLight("空调机房LED", 350, 170, {
  intensity: 8,
  group: "空调机房",
  height: 350,
  width: 100,
  color: "#fff1dd",
});

/* ------------------------------------------------------------------ */
/* 6. 项目、素材包与输出                                              */
/* ------------------------------------------------------------------ */

const cameras = [
  {
    id: "cleanroom-camera-overview",
    name: "洁净室鸟瞰",
    position: { x: 2100, y: 900, z: 1500 },
    target: { x: 900, y: 0, z: 600 },
    fov: 50,
  },
  {
    id: "cleanroom-camera-cleanroom",
    name: "洁净室人视",
    position: { x: 1500, y: 170, z: 820 },
    target: { x: 700, y: 130, z: 480 },
    fov: 65,
  },
  {
    id: "cleanroom-camera-service",
    name: "送风技术夹层",
    position: { x: 1450, y: 250, z: 850 },
    target: { x: 1000, y: 330, z: 300 },
    fov: 65,
  },
  {
    id: "cleanroom-camera-ahu",
    name: "空调机房",
    position: { x: 650, y: 300, z: 320 },
    target: { x: 200, y: 180, z: 160 },
    fov: 60,
  },
  {
    id: "cleanroom-camera-return",
    name: "回风夹道",
    position: { x: 1780, y: 220, z: 950 },
    target: { x: 1250, y: 100, z: 1000 },
    fov: 60,
  },
  {
    id: "cleanroom-camera-outdoor",
    name: "室外机平台",
    position: { x: 900, y: 300, z: 1250 },
    target: { x: 350, y: 80, z: 1190 },
    fov: 55,
  },
];

const now = new Date().toISOString();
const project = {
  schemaVersion: 1,
  id: "vf-cleanroom-sample",
  name: "ISO 7 洁净室 · 完整机电样板",
  kind: "commercial",
  createdAt: now,
  updatedAt: now,
  walls,
  openings,
  items,
  rooms: namedRooms,
  cameras,
  lights,
  finishes: {
    wall: "white-panel",
    floor: "pvc-floor",
    ceiling: "white-panel",
  },
  lighting: {
    exposure: 0.82,
    ambient: 0.88,
    sun: 1.25,
    warmth: 0.02,
    ibl: 0.8,
    environment: "studio",
    environmentRotation: 0,
    showEnvironmentBackground: false,
    backgroundIntensity: 1,
    backgroundBlurriness: 0.15,
  },
  meta: {
    floorHeight: FLOOR_HEIGHT * 10,
    wallThickness: 100,
    slabThickness: 150,
    floorName: "1F 洁净车间",
    collisionEnabled: true,
    renderQuality: "medium",
    costing: {
      prices: {
        墙面: 320,
        地面: 280,
        吊顶: 260,
        踢脚线: 60,
        门: 6000,
        窗: 2200,
        家具: 12000,
        灯具: 1200,
      },
      lossRate: 0.05,
      taxRate: 0.09,
    },
  },
};

const bundleAssets = manifest.assets.map((asset) => ({
  id: asset.id,
  name: asset.name,
  widthMm: asset.widthMm,
  depthMm: asset.depthMm,
  heightMm: asset.heightMm,
  thumbnail: dataUrl(asset.thumbnail),
  createdAt: "2026-12-07T10:38:54.000Z",
  data: fs.readFileSync(path.join(assetRoot, asset.file)).toString("base64"),
}));

const bundle = {
  format: "virtual-factory-bundle",
  version: 1,
  exportedAt: now,
  project,
  assets: bundleAssets,
};

const samplesDir = path.join(root, "public", "samples");
fs.mkdirSync(samplesDir, { recursive: true });
const bundlePath = path.join(samplesDir, "cleanroom-sample.vfz");
const jsonPath = path.join(samplesDir, "cleanroom-sample.vf.json");
fs.writeFileSync(bundlePath, JSON.stringify(bundle));
fs.writeFileSync(jsonPath, JSON.stringify(project, null, 2));

const roomSummary = namedRooms.map((room) => ({
  name: room.name,
  areaM2: Number((room.areaMm2 / 1_000_000).toFixed(2)),
}));
const assetUsage = new Map();
for (const item of items) {
  assetUsage.set(item.assetId, (assetUsage.get(item.assetId) ?? 0) + 1);
}

console.log(
  JSON.stringify(
    {
      bundlePath,
      jsonPath,
      bundleBytes: fs.statSync(bundlePath).size,
      walls: walls.length,
      openings: openings.length,
      items: items.length,
      lights: lights.length,
      cameras: cameras.length,
      rooms: roomSummary,
      assets: bundleAssets.length,
      usedAssets: [...assetUsage.entries()].map(([id, count]) => ({
        id,
        name: byId.get(id)?.name,
        count,
      })),
    },
    null,
    2
  )
);
