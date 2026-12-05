import { buildLayerInfos } from "./layers";
import { parseAsciiDxf } from "./dxfAscii";
import { insertsFromDwgEntities } from "./extractInserts";
import { segmentsFromDwgEntities } from "./extractSegments";
import { textsFromDwgEntities } from "./extractTexts";
import type { CadInsert, CadParseResult, CadSegment, CadText } from "./types";

/** public/libredwg 下的 wasm（勿带尾斜杠，库会拼 `/${filename}`） */
const WASM_DIR = "/libredwg";

let libreMod: Promise<typeof import("@mlightcad/libredwg-web")> | null = null;

function loadLibre() {
  if (!libreMod) libreMod = import("@mlightcad/libredwg-web");
  return libreMod;
}

function insertCountMap(inserts: CadInsert[]) {
  const m = new Map<string, number>();
  for (const i of inserts) {
    m.set(i.layer, (m.get(i.layer) ?? 0) + 1);
  }
  return m;
}

function toResult(
  segments: CadSegment[],
  inserts: CadInsert[],
  texts: CadText[],
  warnings: string[]
): CadParseResult {
  return {
    segments,
    inserts,
    texts,
    layers: buildLayerInfos(segments, insertCountMap(inserts)),
    warnings,
  };
}

/** 解析 DWG / DXF → 线段 + INSERT + 图层启发式。仅客户端调用。 */
export async function parseCadFile(file: File): Promise<CadParseResult> {
  const name = file.name.toLowerCase();
  const warnings: string[] = [];

  if (name.endsWith(".dxf")) {
    const text = await file.text();
    try {
      const mod = await loadLibre();
      const lib = await mod.LibreDwg.create(WASM_DIR);
      const buf = await file.arrayBuffer();
      const ptr = lib.dwg_read_data(buf, mod.Dwg_File_Type.DXF);
      if (ptr) {
        const db = lib.convert(ptr);
        lib.dwg_free(ptr);
        const segs = segmentsFromDwgEntities(db.entities);
        const inserts = insertsFromDwgEntities(db.entities);
        const texts = textsFromDwgEntities(db.entities);
        if (segs.length) return toResult(segs, inserts, texts, warnings);
        warnings.push("LibreDwg 未读出线段，已用 ASCII DXF 解析");
      }
    } catch {
      warnings.push("LibreDwg DXF 不可用，已用 ASCII 解析");
    }
    const segs = parseAsciiDxf(text);
    if (!segs.length) throw new Error("DXF 中未找到 LINE / LWPOLYLINE");
    return toResult(segs, [], [], warnings);
  }

  if (name.endsWith(".dwg")) {
    try {
      const mod = await loadLibre();
      const lib = await mod.LibreDwg.create(WASM_DIR);
      const buf = await file.arrayBuffer();
      const ptr = lib.dwg_read_data(buf, mod.Dwg_File_Type.DWG);
      if (!ptr) {
        throw new Error("dwg_read_data 返回空");
      }
      const db = lib.convert(ptr);
      lib.dwg_free(ptr);
      const segs = segmentsFromDwgEntities(db.entities);
      const inserts = insertsFromDwgEntities(db.entities);
      const texts = textsFromDwgEntities(db.entities);
      if (!segs.length && !inserts.length) {
        throw new Error("DWG 中未找到可用线段或块参照");
      }
      if (!segs.length) {
        warnings.push("未找到 LINE/多段线，仅有块参照");
      }
      warnings.push(
        "块内部几何未炸开；阀门/设备仅按 INSERT 点生成占位。"
      );
      return toResult(segs, inserts, texts, warnings);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      throw new Error(
        `无法解析该 DWG（${msg}）。可尝试在 CAD 中另存为 DXF 后再导入。`
      );
    }
  }

  throw new Error("请选择 .dwg 或 .dxf 文件");
}
