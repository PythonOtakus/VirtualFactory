import {
  buildDefaultMappings,
  buildDocumentFromSegments,
  buildFullDocument,
  parseCadFile,
  wallLayersFromMappings,
} from "@/engine/cad";
import { aimCameraAtNearestWall } from "@/engine/cameraAim";
import type { ProjectDocument } from "@/types/project";
import { useEditorStore } from "@/store/editor-store";

function bboxOf(doc: ProjectDocument) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const c of doc.corners) {
    minX = Math.min(minX, c.x);
    minY = Math.min(minY, c.y);
    maxX = Math.max(maxX, c.x);
    maxY = Math.max(maxY, c.y);
  }
  if (!Number.isFinite(minX)) {
    return { minX: 0, minY: 0, maxX: 0, maxY: 0, w: 0, h: 0 };
  }
  return { minX, minY, maxX, maxY, w: maxX - minX, h: maxY - minY };
}

/** 开发用：从 URL 拉取 DWG/DXF 并写入 store，便于自动化实测 */
export async function importCadFromUrl(
  url: string,
  fileName: string
): Promise<{
  walls: number;
  rooms: number;
  corners: number;
  layers: string[];
  warnings: string[];
  report: unknown;
  bbox: ReturnType<typeof bboxOf>;
}> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`fetch ${url} → ${res.status}`);
  const buf = await res.arrayBuffer();
  const file = new File([buf], fileName);
  const parse = await parseCadFile(file);
  const mappings = buildDefaultMappings(parse.layers);
  const fromMap = wallLayersFromMappings(mappings);
  const suggested = parse.layers.filter((l) => l.suggested).map((l) => l.name);
  const layers = fromMap.length
    ? fromMap
    : suggested.length
      ? suggested
      : parse.layers.map((l) => l.name);
  if (!layers.length) throw new Error("无可用图层");

  const meta = useEditorStore.getState().doc.meta;
  const baseName = fileName.replace(/\.(dwg|dxf)$/i, "") || "CAD 户型";
  const { doc, report } = buildDocumentFromSegments(
    parse.segments,
    { unit: "mm", selectedLayers: layers },
    meta,
    baseName
  );
  if (!doc.walls.length) {
    throw new Error(
      `未生成墙体（斜线 ${report.discardedSlanted}、过短 ${report.discardedShort}）`
    );
  }

  const box = bboxOf(doc);
  const camId = crypto.randomUUID();
  const cam = {
    id: camId,
    name: "相机1",
    x: box.minX + box.w * 0.35,
    y: box.minY + box.h * 0.5,
    height: 1300,
    yaw: 0,
    fov: 60,
  };
  cam.yaw = aimCameraAtNearestWall(doc, cam);
  doc.cameras = [cam];
  doc.activeCameraId = camId;

  useEditorStore.getState().replaceDocument(doc, null);
  useEditorStore.getState().setMode("camera");
  useEditorStore.getState().setViewMode("2d");
  requestAnimationFrame(() => {
    const el = document.querySelector("[data-vf-canvas]");
    useEditorStore
      .getState()
      .fitDocumentView(el?.clientWidth || 960, el?.clientHeight || 640);
  });

  return {
    walls: doc.walls.length,
    rooms: doc.rooms.length,
    corners: doc.corners.length,
    layers,
    warnings: parse.warnings,
    report,
    bbox: box,
  };
}

/** 开发用：全量识别导入 */
export async function importCadFullFromUrl(
  url: string,
  fileName: string
): Promise<{
  walls: number;
  rooms: number;
  ducts: number;
  openings: number;
  equipment: number;
  underlay: number;
  dangling: number;
  warnings: string[];
  bbox: ReturnType<typeof bboxOf>;
}> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`fetch ${url} → ${res.status}`);
  const buf = await res.arrayBuffer();
  const file = new File([buf], fileName);
  const parse = await parseCadFile(file);
  const mappings = buildDefaultMappings(parse.layers);
  const meta = useEditorStore.getState().doc.meta;
  const baseName = fileName.replace(/\.(dwg|dxf)$/i, "") || "CAD 户型";
  const { doc, report } = buildFullDocument(
    parse.segments,
    parse.inserts ?? [],
    mappings,
    { unit: "mm" },
    meta,
    baseName,
    parse.texts ?? []
  );
  if (!doc.walls.length) {
    throw new Error(`未生成墙体：${report.warnings.join("; ")}`);
  }
  const box = bboxOf(doc);
  const camId = crypto.randomUUID();
  const cam = {
    id: camId,
    name: "相机1",
    x: box.minX + box.w * 0.35,
    y: box.minY + box.h * 0.5,
    height: 1300,
    yaw: 0,
    fov: 60,
  };
  cam.yaw = aimCameraAtNearestWall(doc, cam);
  doc.cameras = [cam];
  doc.activeCameraId = camId;
  useEditorStore.getState().replaceDocument(doc, null);
  useEditorStore.getState().setMode("edit");
  useEditorStore.getState().setViewMode("2d");
  requestAnimationFrame(() => {
    const el = document.querySelector("[data-vf-canvas]");
    useEditorStore
      .getState()
      .fitDocumentView(el?.clientWidth || 960, el?.clientHeight || 640);
  });
  const deg = new Map<string, number>();
  for (const w of doc.walls) {
    deg.set(w.startId, (deg.get(w.startId) ?? 0) + 1);
    deg.set(w.endId, (deg.get(w.endId) ?? 0) + 1);
  }
  const dangling = doc.corners.filter((c) => (deg.get(c.id) ?? 0) === 1).length;

  return {
    walls: doc.walls.length,
    rooms: doc.rooms.length,
    ducts: report.ducts,
    openings: report.openings,
    equipment: report.equipment,
    underlay: report.underlaySegments,
    dangling,
    warnings: [...parse.warnings, ...report.warnings],
    bbox: box,
  };
}

/** 开发用：解析 DWG 并转储原始实体（INSERT 全量 + TEXT/MTEXT 全量 + 类型直方图），用于识别规则设计的事实核查 */
export async function dumpCadEntitiesFromUrl(
  url: string,
  fileName: string
): Promise<{
  typeHistogram: Record<string, number>;
  inserts: Array<{ name: string; layer: string; x: number; y: number }>;
  texts: Array<{ layer: string; x: number; y: number; text: string; h: number }>;
  segLayerBoxes: Array<{
    layer: string;
    n: number;
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
  }>;
}> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`fetch ${url} → ${res.status}`);
  const buf = await res.arrayBuffer();
  const mod = await import("@mlightcad/libredwg-web");
  const lib = await mod.LibreDwg.create("/libredwg");
  const ptr = lib.dwg_read_data(
    buf,
    fileName.toLowerCase().endsWith(".dxf")
      ? mod.Dwg_File_Type.DXF
      : mod.Dwg_File_Type.DWG
  );
  if (!ptr) throw new Error("dwg_read_data 返回空");
  const db = lib.convert(ptr);
  lib.dwg_free(ptr);

  const typeHistogram: Record<string, number> = {};
  const inserts: Array<{ name: string; layer: string; x: number; y: number }> = [];
  const texts: Array<{ layer: string; x: number; y: number; text: string; h: number }> = [];
  const segBox = new Map<string, { n: number; minX: number; minY: number; maxX: number; maxY: number }>();
  const touch = (layer: string, x: number, y: number) => {
    const b = segBox.get(layer);
    if (!b) {
      segBox.set(layer, { n: 1, minX: x, minY: y, maxX: x, maxY: y });
    } else {
      b.n++;
      b.minX = Math.min(b.minX, x);
      b.minY = Math.min(b.minY, y);
      b.maxX = Math.max(b.maxX, x);
      b.maxY = Math.max(b.maxY, y);
    }
  };
  for (const raw of db.entities as unknown as Array<Record<string, unknown>>) {
    if (raw.isInPaperSpace) continue;
    const type = String(raw.type ?? "?");
    typeHistogram[type] = (typeHistogram[type] ?? 0) + 1;
    const layer = String(raw.layer ?? "0");
    if (type === "INSERT") {
      const p = (raw.insertionPoint || raw.position) as { x?: number; y?: number } | undefined;
      const x = Number(p?.x);
      const y = Number(p?.y);
      if (Number.isFinite(x) && Number.isFinite(y)) {
        inserts.push({ name: String(raw.name || raw.blockName || ""), layer, x, y });
      }
    } else if (type === "TEXT" || type === "MTEXT") {
      const p = (raw.insertionPoint || raw.startPoint) as { x?: number; y?: number } | undefined;
      const x = Number(p?.x);
      const y = Number(p?.y);
      const text = String(raw.text ?? "").trim();
      if (Number.isFinite(x) && Number.isFinite(y) && text) {
        texts.push({ layer, x, y, text, h: Number(raw.textHeight ?? 0) || 0 });
      }
    } else if (type === "LINE") {
      const s = raw.startPoint as { x?: number; y?: number } | undefined;
      const t = raw.endPoint as { x?: number; y?: number } | undefined;
      if (s && t) {
        touch(layer, Number(s.x), Number(s.y));
        touch(layer, Number(t.x), Number(t.y));
      }
    } else if (type === "LWPOLYLINE" || type === "POLYLINE2D" || type === "POLYLINE3D") {
      const verts = (raw.vertices as Array<{ x?: number; y?: number }>) ?? [];
      for (const v of verts) touch(layer, Number(v.x), Number(v.y));
    }
  }
  const segLayerBoxes = [...segBox.entries()]
    .map(([layer, b]) => ({ layer, ...b }))
    .sort((a, b) => b.n - a.n);
  return { typeHistogram, inserts, texts, segLayerBoxes };
}

/** 开发用：按区域统计实体（核查右侧 FFU 布置图/顶部机房的实体构成） */
export async function dumpCadRegionCensus(
  url: string,
  fileName: string,
  regions: Record<string, { minX?: number; maxX?: number; minY?: number; maxY?: number }>
): Promise<Record<string, { byType: Record<string, number>; byLayer: Record<string, number> }>> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`fetch ${url} → ${res.status}`);
  const buf = await res.arrayBuffer();
  const mod = await import("@mlightcad/libredwg-web");
  const lib = await mod.LibreDwg.create("/libredwg");
  const ptr = lib.dwg_read_data(
    buf,
    fileName.toLowerCase().endsWith(".dxf")
      ? mod.Dwg_File_Type.DXF
      : mod.Dwg_File_Type.DWG
  );
  if (!ptr) throw new Error("dwg_read_data 返回空");
  const db = lib.convert(ptr);
  lib.dwg_free(ptr);

  const out: Record<string, { byType: Record<string, number>; byLayer: Record<string, number> }> = {};
  for (const k of Object.keys(regions)) out[k] = { byType: {}, byLayer: {} };
  const ptOf = (e: Record<string, unknown>): { x: number; y: number } | null => {
    const p = (e.insertionPoint || e.position || e.startPoint || e.center) as
      | { x?: number; y?: number }
      | undefined;
    const x = Number(p?.x);
    const y = Number(p?.y);
    if (Number.isFinite(x) && Number.isFinite(y)) return { x, y };
    const verts = e.vertices as Array<{ x?: number; y?: number }> | undefined;
    if (verts?.length) {
      const x0 = Number(verts[0].x);
      const y0 = Number(verts[0].y);
      if (Number.isFinite(x0) && Number.isFinite(y0)) return { x: x0, y: y0 };
    }
    return null;
  };
  for (const raw of db.entities as unknown as Array<Record<string, unknown>>) {
    if (raw.isInPaperSpace) continue;
    const p = ptOf(raw);
    if (!p) continue;
    const type = String(raw.type ?? "?");
    const layer = String(raw.layer ?? "0");
    for (const [k, r] of Object.entries(regions)) {
      if (r.minX != null && p.x < r.minX) continue;
      if (r.maxX != null && p.x > r.maxX) continue;
      if (r.minY != null && p.y < r.minY) continue;
      if (r.maxY != null && p.y > r.maxY) continue;
      out[k].byType[type] = (out[k].byType[type] ?? 0) + 1;
      out[k].byLayer[layer] = (out[k].byLayer[layer] ?? 0) + 1;
    }
  }
  return out;
}

/** 开发用：转储 segments（供 FFU 区域几何分析） */
export async function dumpCadSegmentsFromUrl(
  url: string,
  fileName: string
): Promise<Array<{ x0: number; y0: number; x1: number; y1: number; layer: string }>> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`fetch ${url} → ${res.status}`);
  const buf = await res.arrayBuffer();
  const file = new File([buf], fileName);
  const parse = await parseCadFile(file);
  return parse.segments;
}

if (process.env.NODE_ENV === "development") {
  (
    globalThis as unknown as {
      __vfImportCadFromUrl?: typeof importCadFromUrl;
      __vfImportCadFullFromUrl?: typeof importCadFullFromUrl;
      __vfDumpCadEntities?: typeof dumpCadEntitiesFromUrl;
    }
  ).__vfImportCadFromUrl = importCadFromUrl;
  (
    globalThis as unknown as {
      __vfImportCadFullFromUrl?: typeof importCadFullFromUrl;
    }
  ).__vfImportCadFullFromUrl = importCadFullFromUrl;
  (
    globalThis as unknown as {
      __vfDumpCadEntities?: typeof dumpCadEntitiesFromUrl;
    }
  ).__vfDumpCadEntities = dumpCadEntitiesFromUrl;
  (
    globalThis as unknown as {
      __vfCadRegionCensus?: typeof dumpCadRegionCensus;
    }
  ).__vfCadRegionCensus = dumpCadRegionCensus;
  (
    globalThis as unknown as {
      __vfDumpSegments?: typeof dumpCadSegmentsFromUrl;
    }
  ).__vfDumpSegments = dumpCadSegmentsFromUrl;
}
