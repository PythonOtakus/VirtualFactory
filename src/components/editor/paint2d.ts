import type { Corner, ProjectDocument, Wall } from "@/types/project";
import {
  polygonCentroid,
  visualCenter,
  wallLength,
} from "@/engine/geometry";
import { formatAreaM2, formatMm } from "@/lib/utils";

/** 酷家乐风格 2D 墙体 / 尺寸 / 房间标注 */

const WALL_FILL = "#c5c5c5";
const WALL_STROKE = "#5a5a5a";
const WALL_SELECTED_FILL = "#b8d4e8";
const WALL_SELECTED_STROKE = "#2b7bb9";
const DIM_COLOR = "#1a1a1a";
/** 略深于画布底，大片主区才看得见（否则白底≈灰底，会像「只剩一列隔间」） */
const ROOM_FILL = "rgba(255, 255, 255, 0.92)";
const ROOM_TINT = "rgba(226, 232, 240, 0.55)";
/** 回风夹道：蓝灰，区别于洁净区 */
const ROOM_CHASE_FILL = "rgba(125, 170, 210, 0.30)";
const ROOM_SELECTED_FILL = "rgba(56, 189, 248, 0.12)";
const CORNER_FILL = "#c4a574";
const CORNER_STROKE = "#8a7349";
const CANVAS_BG = "#f5f5f5";
const GRID_COLOR = "#e6e6e6";

export function roomPolygon(
  doc: ProjectDocument,
  roomId: string
): Corner[] {
  const room = doc.rooms.find((r) => r.id === roomId);
  if (!room) return [];
  return room.cornerIds
    .map((id) => doc.corners.find((c) => c.id === id))
    .filter((c): c is Corner => !!c);
}

export function roomLabelAnchor(
  doc: ProjectDocument,
  roomId: string
): { x: number; y: number } | null {
  const pts = roomPolygon(doc, roomId);
  if (pts.length < 3) return null;
  const clearance = doc.meta.wallThickness + 120;
  return visualCenter(pts, clearance);
}

function wallCorners(
  a: Corner,
  b: Corner,
  thickness: number
): { x: number; y: number }[] {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const hx = (dx / len) * (thickness / 2);
  const hy = (dy / len) * (thickness / 2);
  const nx = (-dy / len) * (thickness / 2);
  const ny = (dx / len) * (thickness / 2);
  // 端头外扩半墙厚，转角处更易拼成连续体块
  return [
    { x: a.x - hx + nx, y: a.y - hy + ny },
    { x: b.x + hx + nx, y: b.y + hy + ny },
    { x: b.x + hx - nx, y: b.y + hy - ny },
    { x: a.x - hx - nx, y: a.y - hy - ny },
  ];
}

/** 尺寸线偏置方向：优先指向所属房间内侧 */
function dimNormal(
  doc: ProjectDocument,
  wall: Wall,
  a: Corner,
  b: Corner
): { nx: number; ny: number } {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  let nx = -dy / len;
  let ny = dx / len;

  const midX = (a.x + b.x) / 2;
  const midY = (a.y + b.y) / 2;
  for (const room of doc.rooms) {
    if (!room.cornerIds.includes(wall.startId) || !room.cornerIds.includes(wall.endId)) {
      continue;
    }
    const pts = room.cornerIds
      .map((id) => doc.corners.find((c) => c.id === id))
      .filter((c): c is Corner => !!c);
    if (pts.length < 3) continue;
    const c = polygonCentroid(pts);
    const toRoomX = c.x - midX;
    const toRoomY = c.y - midY;
    if (nx * toRoomX + ny * toRoomY < 0) {
      nx = -nx;
      ny = -ny;
    }
    break;
  }
  return { nx, ny };
}

function drawArchTick(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dirX: number,
  dirY: number,
  size: number
) {
  // 45° 建筑刻度短斜线
  const tx = (dirX + dirY) * 0.7071;
  const ty = (dirY - dirX) * 0.7071;
  ctx.beginPath();
  ctx.moveTo(x - (tx * size) / 2, y - (ty * size) / 2);
  ctx.lineTo(x + (tx * size) / 2, y + (ty * size) / 2);
  ctx.stroke();
}

export function paintCanvasBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number
) {
  ctx.fillStyle = CANVAS_BG;
  ctx.fillRect(0, 0, w, h);
}

/** CAD 参考底图（半透明细线，不参与交互；避免低缩放时粗描边被当成未闭合墙） */
export function paintCadUnderlay(
  ctx: CanvasRenderingContext2D,
  doc: ProjectDocument,
  zoom: number
) {
  const under = doc.meta.cadUnderlay;
  if (!under?.visible || !under.segments?.length) return;
  ctx.save();
  ctx.strokeStyle = "rgba(100, 116, 139, 0.22)";
  // 固定约 1px 屏宽，禁止随 1/zoom 暴涨成“假墙”
  ctx.lineWidth = 1 / zoom;
  ctx.lineCap = "butt";
  ctx.beginPath();
  for (const s of under.segments) {
    ctx.moveTo(s.x0, s.y0);
    ctx.lineTo(s.x1, s.y1);
  }
  ctx.stroke();
  ctx.restore();
}

/** 标注类底图：默认隐藏，手动打开后显示（更淡） */
export function paintCadUnderlayHidden(
  ctx: CanvasRenderingContext2D,
  doc: ProjectDocument,
  zoom: number
) {
  const under = doc.meta.cadUnderlay;
  if (!under?.visible || !under.hiddenSegments?.length) return;
  ctx.save();
  ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
  ctx.lineWidth = 1 / zoom;
  ctx.lineCap = "butt";
  ctx.beginPath();
  for (const s of under.hiddenSegments) {
    ctx.moveTo(s.x0, s.y0);
    ctx.lineTo(s.x1, s.y1);
  }
  ctx.stroke();
  ctx.restore();
}

export function paintGrid(
  ctx: CanvasRenderingContext2D,
  zoom: number,
  panX: number,
  panY: number,
  w: number,
  h: number,
  grid: number
) {
  const left = -panX / zoom;
  const top = -panY / zoom;
  const right = (w - panX) / zoom;
  const bottom = (h - panY) / zoom;
  const startX = Math.floor(left / grid) * grid;
  const startY = Math.floor(top / grid) * grid;
  ctx.strokeStyle = GRID_COLOR;
  ctx.lineWidth = 1 / zoom;
  ctx.beginPath();
  for (let x = startX; x <= right; x += grid) {
    ctx.moveTo(x, top);
    ctx.lineTo(x, bottom);
  }
  for (let y = startY; y <= bottom; y += grid) {
    ctx.moveTo(left, y);
    ctx.lineTo(right, y);
  }
  ctx.stroke();
}

export function paintRooms(
  ctx: CanvasRenderingContext2D,
  doc: ProjectDocument,
  zoom: number,
  selectedRoomId: string | null
) {
  const areas = doc.rooms.map((r) => r.areaMm2);
  const maxArea = areas.length ? Math.max(...areas) : 0;
  for (const room of doc.rooms) {
    const pts = room.cornerIds
      .map((id) => doc.corners.find((c) => c.id === id))
      .filter((c): c is Corner => !!c);
    if (pts.length < 3) continue;

    ctx.beginPath();
    pts.forEach((p, i) => {
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
    if (selectedRoomId === room.id) {
      ctx.fillStyle = ROOM_SELECTED_FILL;
    } else if (room.name.includes("RAC")) {
      // 回风夹道：蓝灰斜纹感铺底（实心低透明，区别于洁净区）
      ctx.fillStyle = ROOM_CHASE_FILL;
    } else if (maxArea > 0 && room.areaMm2 >= maxArea * 0.5) {
      // 主区（洁净大空间）用浅灰蓝铺底，对照图纸绿格区域
      ctx.fillStyle = ROOM_TINT;
    } else {
      ctx.fillStyle = ROOM_FILL;
    }
    ctx.fill();
  }
}

/** 2D 标注 LOD：全览只留关键房间名，避免尺寸/小标签挤成一团 */
export type TextLod = "overview" | "medium" | "detail";

export function textLodForZoom(zoom: number): TextLod {
  // <4% 全览；4%–12% 中等（房间+长墙尺寸）；>12% 细部（含设备字）
  if (zoom < 0.04) return "overview";
  if (zoom < 0.12) return "medium";
  return "detail";
}

/** 房间名/面积画在最上层，避免被墙与尺寸线挡住 */
export function paintRoomLabels(
  ctx: CanvasRenderingContext2D,
  doc: ProjectDocument,
  zoom: number,
  selectedRoomId: string | null,
  hiddenRoomId: string | null = null
) {
  const lod = textLodForZoom(zoom);
  const ranked = [...doc.rooms]
    .filter((r) => !(hiddenRoomId && r.id === hiddenRoomId))
    .sort((a, b) => b.areaMm2 - a.areaMm2);
  // 全览：只标最大的若干间；中等：略多；细部：全部
  const maxLabels =
    lod === "overview" ? 4 : lod === "medium" ? 10 : ranked.length;
  const minArea =
    lod === "overview" ? 8e6 : lod === "medium" ? 2e6 : 0;
  const show: typeof ranked = [];
  for (const room of ranked) {
    if (selectedRoomId && room.id === selectedRoomId) {
      show.push(room);
      continue;
    }
    if (room.areaMm2 < minArea && show.length >= 1) continue;
    if (show.length >= maxLabels) continue;
    show.push(room);
  }
  // 按屏距避让：全览约 72px，避免椭圆叠成一团
  const placed: { x: number; y: number; r: number }[] = [];
  const minSep =
    lod === "overview" ? 72 / zoom : lod === "medium" ? 48 / zoom : 0;

  for (const room of show) {
    const pts = room.cornerIds
      .map((id) => doc.corners.find((c) => c.id === id))
      .filter((c): c is Corner => !!c);
    if (pts.length < 3) continue;

    const clearance = doc.meta.wallThickness + 120;
    const c = visualCenter(pts, clearance);
    if (minSep > 0) {
      const hit = placed.some(
        (p) => Math.hypot(p.x - c.x, p.y - c.y) < minSep
      );
      if (hit && room.id !== selectedRoomId) continue;
      placed.push({ x: c.x, y: c.y, r: minSep });
    }

    const showArea = lod !== "overview";
    const nameSize = Math.max(12, (lod === "overview" ? 16 : 14) / zoom);
    const areaSize = Math.max(11, 12 / zoom);
    const label = room.name;
    const area = formatAreaM2(room.areaMm2);
    const selected = selectedRoomId === room.id;

    ctx.font = `500 ${nameSize}px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif`;
    const nameW = ctx.measureText(label).width;
    let areaW = 0;
    if (showArea) {
      ctx.font = `400 ${areaSize}px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif`;
      areaW = ctx.measureText(area).width;
    }
    const boxW = Math.max(nameW, areaW) + 36 / zoom;
    const boxH = (showArea ? 42 : 28) / zoom;

    ctx.fillStyle = selected
      ? "rgba(255,255,255,0.95)"
      : "rgba(255,255,255,0.88)";
    ctx.strokeStyle = selected ? "#2b7bb9" : "rgba(0,0,0,0.08)";
    ctx.lineWidth = Math.max(1, 1 / zoom);
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, boxW / 2, boxH / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#222222";
    ctx.font = `500 ${nameSize}px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif`;
    if (showArea) {
      ctx.fillText(label, c.x, c.y - 8 / zoom);
      ctx.fillStyle = "#555555";
      ctx.font = `400 ${areaSize}px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif`;
      ctx.fillText(area, c.x, c.y + 10 / zoom);
    } else {
      ctx.fillText(label, c.x, c.y);
    }
  }
}

export function paintWalls(
  ctx: CanvasRenderingContext2D,
  doc: ProjectDocument,
  zoom: number,
  selectedWallId: string | null
) {
  const t = doc.meta.wallThickness;
  // 全览缩放时真实墙厚只占 ~1px，描边会看成碎线；保证至少约 3px 屏宽
  const drawT = Math.max(t, 3 / zoom);
  const showOutline = zoom >= 0.04;
  // 实心墙身 + 方头描边填满 L/T 转角；角点再铺方块封缝
  for (const wall of doc.walls) {
    const a = doc.corners.find((c) => c.id === wall.startId);
    const b = doc.corners.find((c) => c.id === wall.endId);
    if (!a || !b) continue;
    const selected = selectedWallId === wall.id;
    const fill = selected ? WALL_SELECTED_FILL : WALL_FILL;
    const quad = wallCorners(a, b, drawT);
    ctx.beginPath();
    ctx.moveTo(quad[0].x, quad[0].y);
    for (let i = 1; i < quad.length; i++) ctx.lineTo(quad[i].x, quad[i].y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = fill;
    ctx.lineWidth = drawT;
    ctx.lineCap = "square";
    ctx.lineJoin = "miter";
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  const half = drawT / 2;
  for (const c of doc.corners) {
    ctx.fillStyle = WALL_FILL;
    ctx.fillRect(c.x - half, c.y - half, drawT, drawT);
  }
  if (!showOutline) return;
  // 只描长边，不描端头——端头线在 L/T 接缝处会被看成“未闭合”
  for (const wall of doc.walls) {
    const a = doc.corners.find((c) => c.id === wall.startId);
    const b = doc.corners.find((c) => c.id === wall.endId);
    if (!a || !b) continue;
    const selected = selectedWallId === wall.id;
    const quad = wallCorners(a, b, drawT);
    ctx.strokeStyle = selected ? WALL_SELECTED_STROKE : WALL_STROKE;
    ctx.lineWidth = Math.max(1, 1.25 / zoom);
    ctx.lineCap = "butt";
    ctx.beginPath();
    ctx.moveTo(quad[0].x, quad[0].y);
    ctx.lineTo(quad[1].x, quad[1].y);
    ctx.moveTo(quad[2].x, quad[2].y);
    ctx.lineTo(quad[3].x, quad[3].y);
    ctx.stroke();
  }
}

export function paintDimensions(
  ctx: CanvasRenderingContext2D,
  doc: ProjectDocument,
  zoom: number
) {
  const lod = textLodForZoom(zoom);
  // 全览完全隐藏尺寸；中等只标较长墙
  if (lod === "overview") return;
  const minLen = lod === "medium" ? 2500 : doc.meta.gridSize;

  const t = doc.meta.wallThickness;
  const offset = t / 2 + 180;
  const tick = 90;
  const fontPx = Math.max(11, 12 / zoom);

  for (const wall of doc.walls) {
    const a = doc.corners.find((c) => c.id === wall.startId);
    const b = doc.corners.find((c) => c.id === wall.endId);
    if (!a || !b) continue;
    const len = wallLength(doc, wall);
    if (len < minLen) continue;

    const { nx, ny } = dimNormal(doc, wall, a, b);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const wlen = Math.hypot(dx, dy) || 1;
    const ux = dx / wlen;
    const uy = dy / wlen;

    const x1 = a.x + nx * offset;
    const y1 = a.y + ny * offset;
    const x2 = b.x + nx * offset;
    const y2 = b.y + ny * offset;

    ctx.strokeStyle = DIM_COLOR;
    ctx.lineWidth = Math.max(0.8, 1 / zoom);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    drawArchTick(ctx, x1, y1, ux, uy, tick);
    drawArchTick(ctx, x2, y2, ux, uy, tick);

    // 墙端到尺寸线的延伸虚引线（很短）
    ctx.beginPath();
    ctx.moveTo(a.x + nx * (t / 2), a.y + ny * (t / 2));
    ctx.lineTo(x1, y1);
    ctx.moveTo(b.x + nx * (t / 2), b.y + ny * (t / 2));
    ctx.lineTo(x2, y2);
    ctx.stroke();

    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    const text = formatMm(len);
    ctx.font = `400 ${fontPx}px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif`;
    const tw = ctx.measureText(text).width;
    const gap = tw / 2 + 8 / zoom;

    // 打断尺寸线中段给文字留空
    ctx.save();
    ctx.translate(mx, my);
    let coverAngle = Math.atan2(uy, ux);
    ctx.rotate(coverAngle);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-gap, -4 / zoom, gap * 2, 8 / zoom);
    ctx.restore();

    ctx.fillStyle = DIM_COLOR;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.save();
    ctx.translate(mx, my);
    // 竖墙文字旋转，保持可读（不倒置）
    let angle = Math.atan2(uy, ux);
    if (angle > Math.PI / 2 || angle < -Math.PI / 2) angle += Math.PI;
    ctx.rotate(angle);
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }
}

export function paintCorners(
  ctx: CanvasRenderingContext2D,
  doc: ProjectDocument,
  zoom: number,
  visible: boolean
) {
  if (!visible) return;
  // 全览时角点方块会压在墙缝上，看起来像墙没接到
  if (zoom < 0.05) return;
  const s = Math.min(70, Math.max(24, 10 / zoom));
  for (const c of doc.corners) {
    ctx.fillStyle = CORNER_FILL;
    ctx.strokeStyle = CORNER_STROKE;
    ctx.lineWidth = Math.max(1, 1 / zoom);
    ctx.fillRect(c.x - s / 2, c.y - s / 2, s, s);
    ctx.strokeRect(c.x - s / 2, c.y - s / 2, s, s);
  }
}

export function paintWallPreview(
  ctx: CanvasRenderingContext2D,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  thickness: number,
  zoom: number
) {
  const a = { id: "", x: ax, y: ay };
  const b = { id: "", x: bx, y: by };
  const quad = wallCorners(a, b, thickness);
  ctx.beginPath();
  ctx.moveTo(quad[0].x, quad[0].y);
  for (let i = 1; i < quad.length; i++) ctx.lineTo(quad[i].x, quad[i].y);
  ctx.closePath();
  ctx.fillStyle = "rgba(43, 123, 185, 0.35)";
  ctx.fill();
  ctx.strokeStyle = "#2b7bb9";
  ctx.lineWidth = Math.max(1, 1.25 / zoom);
  ctx.setLineDash([80, 50]);
  ctx.stroke();
  ctx.setLineDash([]);
}
