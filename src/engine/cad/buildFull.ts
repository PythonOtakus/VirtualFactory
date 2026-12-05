import { CATALOG } from "@/catalog/items";
import { pointInPolygon } from "@/engine/geometry";
import { buildDocumentFromSegments } from "./segmentsToWalls";
import { classifyTexts } from "./textSemantics";
import {
  UNDERLAY_DEFAULT_VISIBLE_ROLES,
  type CadLayerMapping,
} from "./roles";
import type {
  CadBuildFullReport,
  CadImportOptions,
  CadInsert,
  CadSegment,
  CadText,
  CadUnit,
} from "./types";
import type { Item, ProjectDocument, ProjectMeta, Room } from "@/types/project";

function unitScale(unit: CadUnit): number {
  return unit === "m" ? 1000 : 1;
}

function catalogById(id: string) {
  return CATALOG.find((c) => c.id === id);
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

function estimateWidth(
  seg: { x0: number; y0: number; x1: number; y1: number },
  outlines: CadSegment[],
  scale: number,
  maxGap: number
): number {
  const mx = (seg.x0 + seg.x1) / 2;
  const my = (seg.y0 + seg.y1) / 2;
  const horizontal = Math.abs(seg.y1 - seg.y0) < Math.abs(seg.x1 - seg.x0);
  let best = 0;
  for (const o of outlines) {
    const ox0 = o.x0 * scale;
    const oy0 = o.y0 * scale;
    const ox1 = o.x1 * scale;
    const oy1 = o.y1 * scale;
    const oHoriz = Math.abs(oy1 - oy0) < Math.abs(ox1 - ox0);
    if (oHoriz !== horizontal) continue;
    const dist = horizontal
      ? Math.abs((oy0 + oy1) / 2 - my)
      : Math.abs((ox0 + ox1) / 2 - mx);
    if (dist > 20 && dist < maxGap && (best === 0 || dist < best)) best = dist;
  }
  if (best > 0) return Math.min(1500, Math.max(200, best * 2));
  return 600;
}

function makeDuctItem(
  seg: { x0: number; y0: number; x1: number; y1: number },
  widthMm: number,
  system: CadLayerMapping["system"],
  catalogHint?: string
): Item {
  const len = Math.hypot(seg.x1 - seg.x0, seg.y1 - seg.y0);
  const rot = Math.atan2(seg.y1 - seg.y0, seg.x1 - seg.x0);
  let id =
    catalogHint ||
    (system === "return" ? "duct-return" : len >= 1800 ? "duct-main" : "duct-branch");
  if (system === "return") id = "duct-return";
  const def = catalogById(id) || catalogById("duct-main")!;
  const depth = widthMm || def.depth;
  const tags = system === "fresh" ? ["fresh"] : undefined;
  return {
    id: crypto.randomUUID(),
    catalogId: def.id,
    name: system === "fresh" ? `${def.name}（新风）` : def.name,
    category: def.category,
    x: (seg.x0 + seg.x1) / 2,
    y: (seg.y0 + seg.y1) / 2,
    rotation: rot,
    width: def.width,
    depth,
    height: def.height,
    color: def.color,
    elevation: 2800,
    scaleX: Math.max(0.2, len / Math.max(1, def.width)),
    tags,
  };
}

/**
 * 全量生成：墙网 + 风管 + 门窗占位 + underlay。
 * 尽力提交；警告写入 report.warnings。
 */
export function buildFullDocument(
  segments: CadSegment[],
  inserts: CadInsert[],
  mappings: CadLayerMapping[],
  opts: Pick<
    CadImportOptions,
    "unit" | "orthoDeg" | "mergeTol" | "minLength" | "doubleLineGap" | "wallThickness"
  >,
  metaKeep: ProjectMeta,
  name: string,
  texts: CadText[] = []
): { doc: ProjectDocument; report: CadBuildFullReport } {
  const warnings: string[] = [];
  const scale = unitScale(opts.unit);
  const orthoDeg = opts.orthoDeg ?? 7;
  const byLayer = new Map(mappings.map((m) => [m.layer, m]));

  const wallLayers = mappings
    .filter((m) => m.role === "wall" || m.role === "metal_enclosure")
    .map((m) => m.layer);

  const { doc, report: wallReport, originShift } = buildDocumentFromSegments(
    segments,
    {
      unit: opts.unit,
      selectedLayers: wallLayers,
      orthoDeg: opts.orthoDeg,
      mergeTol: opts.mergeTol,
      minLength: opts.minLength,
      doubleLineGap: opts.doubleLineGap,
      wallThickness: opts.wallThickness,
    },
    metaKeep,
    name
  );

  if (!doc.walls.length) {
    warnings.push("未生成墙体：请检查 wall / metal_enclosure 映射");
  }

  const { dx, dy } = originShift;
  const toDoc = (x: number, y: number) => ({
    x: x * scale - dx,
    y: y * scale - dy,
  });

  const outlineLayers = new Set(
    mappings
      .filter(
        (m) =>
          m.role === "supply_duct" ||
          m.role === "return_duct" ||
          m.role === "fresh_duct"
      )
      .map((m) => m.layer)
  );
  const outlines = segments.filter((s) => outlineLayers.has(s.layer));

  const centerMaps = mappings.filter((m) => m.role === "duct_centerline");
  const ductItems: Item[] = [];
  let ductCount = 0;
  const maxDucts = 400;
  for (const m of centerMaps) {
    for (const s of segments) {
      if (s.layer !== m.layer) continue;
      if (ductCount >= maxDucts) break;
      const snapped = orthoSnap(
        s.x0 * scale,
        s.y0 * scale,
        s.x1 * scale,
        s.y1 * scale,
        orthoDeg
      );
      if (!snapped) continue;
      const len = Math.hypot(snapped.x1 - snapped.x0, snapped.y1 - snapped.y0);
      if (len < 200) continue;
      const w = estimateWidth(snapped, outlines, 1, 900);
      const item = makeDuctItem(snapped, w, m.system, m.catalogHint);
      item.x -= dx;
      item.y -= dy;
      ductItems.push(item);
      ductCount++;
    }
  }
  if (!ductCount) warnings.push("未生成风管：无可用中心线或均为斜线/过短");

  // ---- 文字语义：SA/OA 管径 → 风管截面；FL → 标高（图纸真实值，不估算） ----
  const classified = classifyTexts(texts);
  const ductSizePts = classified.ductSizes.map((t) => ({
    ...t,
    p: toDoc(t.x, t.y),
  }));
  const elevPts = classified.elevations.map((t) => ({
    ...t,
    p: toDoc(t.x, t.y),
  }));
  let sizedCount = 0;
  let elevCount = 0;
  for (const it of ductItems) {
    let best: { d: number; w: number; h: number } | null = null;
    for (const t of ductSizePts) {
      const d = Math.hypot(t.p.x - it.x, t.p.y - it.y);
      if (d < 3500 && (!best || d < best.d)) {
        best = { d, w: t.size.w, h: t.size.h };
      }
    }
    if (best) {
      it.depth = best.w;
      it.height = best.h;
      sizedCount++;
    }
    let bestE: { d: number; v: number } | null = null;
    for (const t of elevPts) {
      const d = Math.hypot(t.p.x - it.x, t.p.y - it.y);
      if (d < 3500 && (!bestE || d < bestE.d)) bestE = { d, v: t.elevationMm };
    }
    if (bestE) {
      it.elevation = bestE.v;
      elevCount++;
    }
  }
  if (sizedCount) {
    warnings.push(`已按 SA/OA 标注设定 ${sizedCount} 段风管截面（图纸真实值）`);
  }
  if (elevCount) {
    warnings.push(`已按 FL 标注设定 ${elevCount} 段风管标高`);
  }

  // ---- 房间归名 + RAC 回风夹道（图纸文字落点 → 房间） ----
  const roomPoly = (r: Room) =>
    r.cornerIds
      .map((id) => doc.corners.find((c) => c.id === id))
      .filter((c): c is NonNullable<typeof c> => !!c);
  // 先 RAC（短形式 "RAC" 才是落点标注；"Return Air Chase" 多为图例说明）
  const racRoomIds = new Set<string>();
  for (const t of classified.racLabels) {
    if (t.text.trim().length > 4) continue;
    const p = toDoc(t.x, t.y);
    let target: Room | null = null;
    for (const r of doc.rooms) {
      const pts = roomPoly(r);
      if (pts.length >= 3 && pointInPolygon(p.x, p.y, pts)) {
        target = r;
        break;
      }
    }
    if (!target) {
      // 回退：最近的狭长房间（夹道特征：短边 < 1500mm）
      let bestD = 2500;
      for (const r of doc.rooms) {
        const pts = roomPoly(r);
        if (pts.length < 3) continue;
        const xs = pts.map((q) => q.x);
        const ys = pts.map((q) => q.y);
        const w = Math.max(...xs) - Math.min(...xs);
        const h = Math.max(...ys) - Math.min(...ys);
        if (Math.min(w, h) > 1500) continue;
        const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
        const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
        const d = Math.hypot(cx - p.x, cy - p.y);
        if (d < bestD) {
          bestD = d;
          target = r;
        }
      }
    }
    if (target) racRoomIds.add(target.id);
  }
  for (const r of doc.rooms) {
    if (racRoomIds.has(r.id)) r.name = "RAC 回风夹道";
  }
  // 再归名（跳过已标记的夹道）
  const namesByRoom = new Map<string, CadText[]>();
  for (const t of classified.roomNames) {
    const p = toDoc(t.x, t.y);
    for (const r of doc.rooms) {
      if (racRoomIds.has(r.id)) continue;
      const pts = roomPoly(r);
      if (pts.length >= 3 && pointInPolygon(p.x, p.y, pts)) {
        const arr = namesByRoom.get(r.id) ?? [];
        arr.push(t);
        namesByRoom.set(r.id, arr);
        break;
      }
    }
  }
  let namedRooms = 0;
  for (const r of doc.rooms) {
    const cands = namesByRoom.get(r.id);
    if (!cands?.length) continue;
    const scored = cands
      .map((t) => ({
        t,
        s: (/room|室|clean/i.test(t.text) ? 100000 : 0) + (t.height || 0),
      }))
      .sort((a, b) => b.s - a.s);
    r.name = scored[0].t.text.trim();
    namedRooms++;
  }
  if (racRoomIds.size) {
    warnings.push(`已识别 RAC 回风夹道 ${racRoomIds.size} 处`);
  }
  if (namedRooms) warnings.push(`已按图纸文字归名 ${namedRooms} 个房间`);

  // 门窗：短线→门，长线→窗
  const openingItems: Item[] = [];
  let openCount = 0;
  const maxOpen = 120;
  for (const m of mappings.filter((x) => x.role === "door_window")) {
    for (const s of segments) {
      if (s.layer !== m.layer) continue;
      if (openCount >= maxOpen) break;
      const snapped = orthoSnap(
        s.x0 * scale,
        s.y0 * scale,
        s.x1 * scale,
        s.y1 * scale,
        orthoDeg + 5
      );
      if (!snapped) continue;
      const len = Math.hypot(snapped.x1 - snapped.x0, snapped.y1 - snapped.y0);
      if (len < 400 || len > 4000) continue;
      const isDoor = len <= 1400;
      const def = catalogById(isDoor ? "door" : "window")!;
      openingItems.push({
        id: crypto.randomUUID(),
        catalogId: def.id,
        name: def.name,
        category: def.category,
        x: (snapped.x0 + snapped.x1) / 2 - dx,
        y: (snapped.y0 + snapped.y1) / 2 - dy,
        rotation: Math.atan2(snapped.y1 - snapped.y0, snapped.x1 - snapped.x0),
        width: len,
        depth: def.depth,
        height: def.height,
        color: def.color,
      });
      openCount++;
    }
  }
  if (!openCount) warnings.push("未生成门窗占位（可稍后手拖）");

  // 设备/阀门 INSERT
  // 阀门三件套（Cent_UP + Cent_DN + Body 同位置三块）按距离聚类合并为单个风阀
  const valveInserts = inserts.filter((ins) => {
    const m = byLayer.get(ins.layer);
    return m?.role === "valve" && !/法兰|flange|dim|text|anno/i.test(ins.name);
  });
  type ValveCluster = { x: number; y: number; n: number; rotation: number };
  const valveClusters: ValveCluster[] = [];
  for (const ins of valveInserts) {
    const p = toDoc(ins.x, ins.y);
    const hit = valveClusters.find(
      (c) => Math.hypot(c.x - p.x, c.y - p.y) < 800
    );
    if (hit) {
      hit.x = (hit.x * hit.n + p.x) / (hit.n + 1);
      hit.y = (hit.y * hit.n + p.y) / (hit.n + 1);
      hit.n++;
    } else {
      valveClusters.push({ x: p.x, y: p.y, n: 1, rotation: ins.rotation });
    }
  }
  const damperDef = catalogById("damper")!;
  const damperItems: Item[] = valveClusters.map((c) => ({
    id: crypto.randomUUID(),
    catalogId: damperDef.id,
    name: damperDef.name,
    category: damperDef.category,
    x: c.x,
    y: c.y,
    rotation: c.rotation,
    width: damperDef.width,
    depth: damperDef.depth,
    height: damperDef.height,
    color: damperDef.color,
    elevation: 2800,
  }));

  // AHU 机房：袋式滤网 / 检修门 / 设备外框 → 合并为单个 AHU 占位
  const ahuInserts = inserts.filter((ins) =>
    /袋式滤网|检修门|AHU|空调箱/i.test(ins.name)
  );
  const ahuItems: Item[] = [];
  if (ahuInserts.length) {
    const pts = ahuInserts.map((ins) => toDoc(ins.x, ins.y));
    const xs = pts.map((p) => p.x);
    const ys = pts.map((p) => p.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const filterCount = ahuInserts.filter((i) => /袋式滤网/i.test(i.name)).length;
    const def = catalogById("equipment-placeholder")!;
    ahuItems.push({
      id: crypto.randomUUID(),
      catalogId: def.id,
      name: filterCount ? `AHU（袋式滤网×${filterCount}）` : "AHU",
      category: def.category,
      x: (minX + maxX) / 2,
      y: (minY + maxY) / 2,
      rotation: 0,
      width: Math.max(1200, maxX - minX),
      depth: Math.max(1200, maxY - minY),
      height: 2200,
      color: "#64748B",
    });
  }

  // 其余设备块（排除阀门与 AHU 件）
  const equipItems: Item[] = [];
  let eq = 0;
  const maxEq = 60;
  for (const ins of inserts) {
    const m = byLayer.get(ins.layer);
    if (!m || (m.role !== "valve" && m.role !== "equipment")) continue;
    if (eq >= maxEq) break;
    const name = ins.name.toLowerCase();
    // 法兰示意块、阀门三件套、AHU 件都已单独处理
    if (/法兰|flange|dim|text|anno/i.test(name)) continue;
    if (/00000556|袋式滤网|检修门/i.test(ins.name)) continue;
    const def = catalogById("equipment-placeholder")!;
    const p = toDoc(ins.x, ins.y);
    equipItems.push({
      id: crypto.randomUUID(),
      catalogId: def.id,
      name: ins.name ? `设备:${ins.name.slice(-24)}` : def.name,
      category: def.category,
      x: p.x,
      y: p.y,
      rotation: ins.rotation,
      width: def.width,
      depth: def.depth,
      height: def.height,
      color: def.color,
    });
    eq++;
  }

  // HEPA / 回风口：块名含 HEPA/高效/FILTER → hepa-unit；回风口块 → return-grille
  const mepItems: Item[] = [];
  let hepaCount = 0;
  let grilleCount = 0;
  const maxMep = 200;
  for (const ins of inserts) {
    if (hepaCount + grilleCount >= maxMep) break;
    const name = ins.name.toLowerCase();
    const p = toDoc(ins.x, ins.y);
    if (/hepa|高效|filter/i.test(name)) {
      const def = catalogById("hepa-unit")!;
      mepItems.push({
        id: crypto.randomUUID(),
        catalogId: def.id,
        name: def.name,
        category: def.category,
        x: p.x,
        y: p.y,
        rotation: ins.rotation,
        width: def.width,
        depth: def.depth,
        height: def.height,
        color: def.color,
        elevation: Math.max(2400, doc.meta.wallHeight - 400) - 80,
      });
      hepaCount++;
    } else if (/回风口|return.?grille|grille/i.test(name)) {
      const def = catalogById("return-grille")!;
      mepItems.push({
        id: crypto.randomUUID(),
        catalogId: def.id,
        name: def.name,
        category: def.category,
        x: p.x,
        y: p.y,
        rotation: ins.rotation,
        width: def.width,
        depth: def.depth,
        height: def.height,
        color: def.color,
        elevation: 500,
      });
      grilleCount++;
    }
  }
  if (hepaCount || grilleCount) {
    warnings.push(`CAD 识别 HEPA ${hepaCount} · 回风口 ${grilleCount}`);
  }

  // FFU 矩阵识别：右侧布置图（raw x > 墙网最大 raw x + 4000，层 0/AM_0）
  // 纯线条小方格 → 中心点矩阵 → 平移对齐回主图最大房间
  let wallNetMaxRawX = -Infinity;
  for (const c of doc.corners) {
    wallNetMaxRawX = Math.max(wallNetMaxRawX, (c.x + dx) / scale);
  }
  const ffuRawMinX = wallNetMaxRawX + 2000;
  const ffuSegs = segments.filter((s) => {
    if (s.layer !== "0" && !/AM_0/i.test(s.layer)) return false;
    const midX = (s.x0 + s.x1) / 2;
    return midX > ffuRawMinX;
  });
  const ffuItems: Item[] = [];
  if (ffuSegs.length >= 8) {
    const hepaDef = catalogById("hepa-unit")!;
    const minSide = 400 * scale;
    const maxSide = 1500 * scale;
    // 水平/竖直线分组，找相邻平行线对
    const horiz: { y: number; x0: number; x1: number }[] = [];
    const vert: { x: number; y0: number; y1: number }[] = [];
    for (const s of ffuSegs) {
      const dxs = Math.abs(s.x1 - s.x0);
      const dys = Math.abs(s.y1 - s.y0);
      if (dys < dxs * 0.02) {
        horiz.push({
          y: (s.y0 + s.y1) / 2,
          x0: Math.min(s.x0, s.x1),
          x1: Math.max(s.x0, s.x1),
        });
      } else if (dxs < dys * 0.02) {
        vert.push({
          x: (s.x0 + s.x1) / 2,
          y0: Math.min(s.y0, s.y1),
          y1: Math.max(s.y0, s.y1),
        });
      }
    }
    horiz.sort((a, b) => a.y - b.y);
    vert.sort((a, b) => a.x - b.x);
    // 相邻水平线对（间距在 FFU 边长范围）
    type Cell = { cx: number; cy: number; w: number; h: number };
    const cells: Cell[] = [];
    for (let i = 0; i + 1 < horiz.length; i++) {
      const top = horiz[i];
      const bot = horiz[i + 1];
      const gap = bot.y - top.y;
      if (gap < minSide || gap > maxSide) continue;
      // 在该水平带内找相邻竖线对
      const band = vert.filter(
        (v) =>
          v.y1 > top.y + gap * 0.3 && v.y0 < bot.y - gap * 0.3
      );
      for (let j = 0; j + 1 < band.length; j++) {
        const l = band[j];
        const r = band[j + 1];
        const w = r.x - l.x;
        if (w < minSide || w > maxSide) continue;
        // 水平线需覆盖该竖线区间
        const coverX0 = l.x;
        const coverX1 = r.x;
        const topCovers =
          top.x1 > coverX0 + w * 0.3 && top.x0 < coverX1 - w * 0.3;
        const botCovers =
          bot.x1 > coverX0 + w * 0.3 && bot.x0 < coverX1 - w * 0.3;
        if (!topCovers || !botCovers) continue;
        cells.push({
          cx: (l.x + r.x) / 2,
          cy: (top.y + bot.y) / 2,
          w,
          h: gap,
        });
      }
    }
    // 去重（中心距离过近视为同一格）
    const dedup: Cell[] = [];
    for (const c of cells) {
      if (
        !dedup.some(
          (d) => Math.hypot(d.cx - c.cx, d.cy - c.cy) < Math.min(c.w, c.h) * 0.5
        )
      ) {
        dedup.push(c);
      }
    }
    if (dedup.length >= 4) {
      // 矩阵校验：间距变异系数
      const xsSorted = [...dedup].sort((a, b) => a.cx - b.cx);
      const ysSorted = [...dedup].sort((a, b) => a.cy - b.cy);
      const gapsX: number[] = [];
      const gapsY: number[] = [];
      for (let i = 1; i < xsSorted.length; i++) {
        const g = xsSorted[i].cx - xsSorted[i - 1].cx;
        if (g > minSide * 0.5 && g < maxSide * 3) gapsX.push(g);
      }
      for (let i = 1; i < ysSorted.length; i++) {
        const g = ysSorted[i].cy - ysSorted[i - 1].cy;
        if (g > minSide * 0.5 && g < maxSide * 3) gapsY.push(g);
      }
      const cv = (arr: number[]) => {
        if (arr.length < 2) return 0;
        const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
        const sd = Math.sqrt(
          arr.reduce((a, b) => a + (b - mean) ** 2, 0) / arr.length
        );
        return mean > 0 ? sd / mean : 0;
      };
      const cvX = cv(gapsX);
      const cvY = cv(gapsY);
      // 目标房间：主图面积最大房间（按 cornerIds 求 bbox）
      const roomBBox = (r: Room) => {
        const pts = roomPoly(r);
        if (!pts.length) return { w: 0, h: 0, cx: 0, cy: 0 };
        const xs = pts.map((p) => p.x);
        const ys = pts.map((p) => p.y);
        const minX = Math.min(...xs);
        const maxX = Math.max(...xs);
        const minY = Math.min(...ys);
        const maxY = Math.max(...ys);
        return {
          w: maxX - minX,
          h: maxY - minY,
          cx: (minX + maxX) / 2,
          cy: (minY + maxY) / 2,
        };
      };
      const targetRoom = [...doc.rooms].sort((a, b) => {
        const A = roomBBox(a);
        const B = roomBBox(b);
        return B.w * B.h - A.w * A.h;
      })[0];
      if (targetRoom && cvX < 0.3 && cvY < 0.3) {
        // 矩阵 bbox → 平移到目标房间中心
        const mMinX = Math.min(...dedup.map((c) => c.cx));
        const mMaxX = Math.max(...dedup.map((c) => c.cx));
        const mMinY = Math.min(...dedup.map((c) => c.cy));
        const mMaxY = Math.max(...dedup.map((c) => c.cy));
        const mCx = (mMinX + mMaxX) / 2;
        const mCy = (mMinY + mMaxY) / 2;
        const RB = roomBBox(targetRoom);
        // 校验：bbox 长宽比差 < 15%
        const mW = mMaxX - mMinX;
        const mH = mMaxY - mMinY;
        const ratioM = mW / Math.max(1, mH);
        const ratioR = RB.w / Math.max(1, RB.h);
        const ratioOk =
          mW > 0 &&
          mH > 0 &&
          Math.abs(ratioM - ratioR) / Math.max(ratioM, ratioR) < 0.15;
        if (ratioOk) {
          const offX = RB.cx - mCx;
          const offY = RB.cy - mCy;
          for (const c of dedup) {
            ffuItems.push({
              id: crypto.randomUUID(),
              catalogId: hepaDef.id,
              name: hepaDef.name,
              category: hepaDef.category,
              x: c.cx - offX,
              y: c.cy - offY,
              rotation: 0,
              width: hepaDef.width,
              depth: hepaDef.depth,
              height: hepaDef.height,
              color: hepaDef.color,
              elevation: Math.max(2400, doc.meta.wallHeight - 400) - 80,
            });
          }
          warnings.push(
            `FFU 矩阵识别 ${dedup.length} 台（CV ${cvX.toFixed(2)}/${cvY.toFixed(2)}），已平移对齐至「${targetRoom.name}」`
          );
        } else {
          warnings.push(
            `FFU 矩阵 bbox 长宽比与目标房间不符（${ratioM.toFixed(2)} vs ${ratioR.toFixed(2)}），已回退`
          );
        }
      } else {
        warnings.push(
          `FFU 矩阵校验失败（CV ${cvX.toFixed(2)}/${cvY.toFixed(2)} 或无目标房间），已回退`
        );
      }
    } else {
      warnings.push(`FFU 区域方格识别不足（${dedup.length} 格），已回退`);
    }
  }

  // 墙网包围盒（供 underlay 与散件剔除共用）
  let wbMinX = Infinity;
  let wbMinY = Infinity;
  let wbMaxX = -Infinity;
  let wbMaxY = -Infinity;
  for (const c of doc.corners) {
    wbMinX = Math.min(wbMinX, c.x);
    wbMinY = Math.min(wbMinY, c.y);
    wbMaxX = Math.max(wbMaxX, c.x);
    wbMaxY = Math.max(wbMaxY, c.y);
  }

  // underlay：吊顶/轴线类默认可见，标注类默认隐藏；剔除墙网包围盒外散线
  const underVisibleLayers = new Set(
    mappings
      .filter((m) => UNDERLAY_DEFAULT_VISIBLE_ROLES.has(m.role))
      .map((m) => m.layer)
  );
  const underHiddenLayers = new Set(
    mappings
      .filter((m) => m.role === "dim" || m.role === "text_label")
      .map((m) => m.layer)
  );
  const underSegs: Array<{ x0: number; y0: number; x1: number; y1: number }> = [];
  const underHiddenSegs: Array<{ x0: number; y0: number; x1: number; y1: number }> = [];
  const maxUnder = 2500;
  const underPad = 3000;
  const inUnderBox = (x: number, y: number) =>
    !doc.corners.length ||
    (x >= wbMinX - underPad &&
      x <= wbMaxX + underPad &&
      y >= wbMinY - underPad &&
      y <= wbMaxY + underPad);
  // 吊顶网格线：只保留与墙网包围盒相交的段，避免整图网格线冲淡主体
  const wallBox = { minX: wbMinX, minY: wbMinY, maxX: wbMaxX, maxY: wbMaxY };
  const segIntersectsWallBox = (
    a: { x: number; y: number },
    b: { x: number; y: number }
  ) => {
    // 线段与包围盒相交（含端点在盒内）
    if (inUnderBox(a.x, a.y) || inUnderBox(b.x, b.y)) return true;
    // 快速排斥
    const minX = Math.min(a.x, b.x);
    const maxX = Math.max(a.x, b.x);
    const minY = Math.min(a.y, b.y);
    const maxY = Math.max(a.y, b.y);
    if (maxX < wallBox.minX || minX > wallBox.maxX) return false;
    if (maxY < wallBox.minY || minY > wallBox.maxY) return false;
    // 水平/垂直线穿过盒
    if (Math.abs(a.y - b.y) < 1e-6) {
      return a.y >= wallBox.minY && a.y <= wallBox.maxY;
    }
    if (Math.abs(a.x - b.x) < 1e-6) {
      return a.x >= wallBox.minX && a.x <= wallBox.maxX;
    }
    return true;
  };
  for (const s of segments) {
    if (underVisibleLayers.has(s.layer)) {
      if (underSegs.length >= maxUnder) continue;
      const a = toDoc(s.x0, s.y0);
      const b = toDoc(s.x1, s.y1);
      if (!segIntersectsWallBox(a, b)) continue;
      underSegs.push({ x0: a.x, y0: a.y, x1: b.x, y1: b.y });
    } else if (underHiddenLayers.has(s.layer)) {
      if (underHiddenSegs.length >= maxUnder) continue;
      const a = toDoc(s.x0, s.y0);
      const b = toDoc(s.x1, s.y1);
      if (!segIntersectsWallBox(a, b)) continue;
      underHiddenSegs.push({ x0: a.x, y0: a.y, x1: b.x, y1: b.y });
    }
  }

  // 轻度剔除：仅丢墙网包围盒外的孤立散件（勿按房间裁，否则右侧大区风管全没）
  const boxPad = 2000;
  const inWallBox = (x: number, y: number) =>
    !doc.corners.length ||
    (x >= wbMinX - boxPad &&
      x <= wbMaxX + boxPad &&
      y >= wbMinY - boxPad &&
      y <= wbMaxY + boxPad);
  const keptDucts = ductItems.filter((it) => inWallBox(it.x, it.y));
  const keptOpen = openingItems.filter((it) => inWallBox(it.x, it.y));
  const keptEq = equipItems.filter((it) => inWallBox(it.x, it.y));
  const keptMep = mepItems.filter((it) => inWallBox(it.x, it.y));
  const keptDampers = damperItems.filter((it) => inWallBox(it.x, it.y));
  const keptFfu = ffuItems.filter((it) => inWallBox(it.x, it.y));
  const keptAhu = ahuItems; // AHU 机房在墙网包围盒外（顶部），不做包围盒剔除
  const culled =
    ductItems.length +
    openingItems.length +
    equipItems.length +
    mepItems.length +
    damperItems.length +
    ffuItems.length -
    keptDucts.length -
    keptOpen.length -
    keptEq.length -
    keptMep.length -
    keptDampers.length -
    keptFfu.length;
  if (culled > 0) {
    warnings.push(`已忽略主体外散件 ${culled} 个（墙网包围盒外）`);
  }
  if (keptDampers.length) {
    warnings.push(`阀门三件套合并为 ${keptDampers.length} 个风阀`);
  }
  if (keptAhu.length) {
    warnings.push(`AHU 机房合并为 ${keptAhu.length} 个设备占位`);
  }

  doc.items = [
    ...keptDucts,
    ...keptOpen,
    ...keptEq,
    ...keptMep,
    ...keptDampers,
    ...keptAhu,
    ...keptFfu,
  ];
  if (underSegs.length || underHiddenSegs.length) {
    // 吊顶/轴线类默认可见（细线低透明）；标注类默认隐藏
    doc.meta = {
      ...doc.meta,
      cadUnderlay: {
        visible: underSegs.length > 0,
        segments: underSegs,
        hiddenSegments: underHiddenSegs,
      },
    };
  }

  return {
    doc,
    report: {
      ...wallReport,
      ducts: keptDucts.length,
      openings: keptOpen.length,
      equipment: keptEq.length + keptDampers.length + keptAhu.length,
      underlaySegments: underSegs.length,
      hepa: hepaCount + keptFfu.length,
      returnGrille: grilleCount,
      warnings,
    },
  };
}
