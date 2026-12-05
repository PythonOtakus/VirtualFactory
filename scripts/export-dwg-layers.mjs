/**
 * 解析 DWG：按图层导出 SVG/PNG，并写出图层清单 JSON。
 * Usage: node scripts/export-dwg-layers.mjs [dwgPath] [outDir]
 */
import {
  mkdirSync,
  readFileSync,
  writeFileSync,
  copyFileSync,
} from "fs";
import { dirname, join, basename, resolve } from "path";
import { fileURLToPath } from "url";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const { LibreDwg, Dwg_File_Type, createModule, decodeUnicodeEscapes } =
  await import("@mlightcad/libredwg-web");

const dwgPath = resolve(
  process.argv[2] ||
    join(root, "docs", "cad", "ceiling-supply", "吊顶与送风.dwg")
);
const outDir = resolve(
  process.argv[3] || join(root, "docs", "cad", "ceiling-supply")
);
const layersDir = join(outDir, "layers");
mkdirSync(layersDir, { recursive: true });

const wasmDir = join(root, "node_modules", "@mlightcad", "libredwg-web", "wasm");

async function loadLibre() {
  // 打包后的 glue 常把 ENVIRONMENT_IS_NODE 关掉；直接注入 wasmBinary
  const wasmBinary = readFileSync(join(wasmDir, "libredwg-web.wasm"));
  const inst = await createModule({ wasmBinary });
  return LibreDwg.createByWasmInstance(inst);
}

function pushLine(bucket, layer, x0, y0, x1, y1) {
  if (![x0, y0, x1, y1].every(Number.isFinite)) return;
  if (Math.hypot(x1 - x0, y1 - y0) < 1e-9) return;
  bucket.lines.push({ x0, y0, x1, y1 });
}

function chain(bucket, layer, verts, closed) {
  if (!verts || verts.length < 2) return;
  for (let i = 0; i < verts.length - 1; i++) {
    pushLine(bucket, layer, verts[i].x, verts[i].y, verts[i + 1].x, verts[i + 1].y);
  }
  if (closed && verts.length > 2) {
    const a = verts[verts.length - 1];
    const b = verts[0];
    pushLine(bucket, layer, a.x, a.y, b.x, b.y);
  }
}

function ensureLayer(map, name) {
  const key = name || "0";
  let L = map.get(key);
  if (!L) {
    L = {
      name: key,
      types: {},
      lines: [],
      circles: [],
      arcs: [],
      texts: [],
      inserts: [],
      points: [],
      other: 0,
    };
    map.set(key, L);
  }
  return L;
}

function bump(L, type) {
  L.types[type] = (L.types[type] || 0) + 1;
}

function ingestEntity(map, raw) {
  const e = raw;
  if (e.isInPaperSpace) return;
  const layer = String(e.layer ?? "0");
  const type = String(e.type ?? "UNKNOWN");
  const L = ensureLayer(map, layer);
  bump(L, type);

  if (type === "LINE") {
    const s = e.startPoint;
    const t = e.endPoint;
    if (s && t) pushLine(L, layer, s.x, s.y, t.x, t.y);
    return;
  }
  if (type === "LWPOLYLINE" || type === "POLYLINE2D" || type === "POLYLINE3D") {
    const verts = e.vertices || [];
    const flag = Number(e.flag ?? 0);
    const closed = (flag & 1) === 1;
    chain(
      L,
      layer,
      verts.map((v) => ({ x: v.x, y: v.y })),
      closed
    );
    return;
  }
  if (type === "CIRCLE") {
    const c = e.center;
    if (c) L.circles.push({ x: c.x, y: c.y, r: Number(e.radius) || 0 });
    return;
  }
  if (type === "ARC") {
    const c = e.center;
    if (c) {
      L.arcs.push({
        x: c.x,
        y: c.y,
        r: Number(e.radius) || 0,
        a0: Number(e.startAngle) || 0,
        a1: Number(e.endAngle) || 0,
      });
    }
    return;
  }
  if (type === "TEXT" || type === "MTEXT") {
    const p = e.startPoint || e.insertionPoint || e.position;
    const raw = String(e.text || e.textValue || e.string || "");
    if (!raw || !p) return;
    const th = Number(e.textHeight || e.height || e.capHeight) || 0;
    // 存原始串，导出时再 clean（避免二次清洗丢上下文）
    L.texts.push({ x: p.x, y: p.y, text: raw, height: th });
    return;
  }
  if (type === "INSERT" || type === "BLOCK") {
    const p = e.insertionPoint || e.position;
    L.inserts.push({
      x: p?.x ?? 0,
      y: p?.y ?? 0,
      name: String(e.name || e.blockName || ""),
      sx: Number(e.xScale ?? e.scaleX ?? 1),
      sy: Number(e.yScale ?? e.scaleY ?? 1),
      rot: Number(e.rotation ?? 0),
    });
    return;
  }
  if (type === "POINT") {
    const p = e.position || e.startPoint;
    if (p) L.points.push({ x: p.x, y: p.y });
    return;
  }
  L.other++;
}

function boundsOf(L) {
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  const hit = (x, y) => {
    if (!Number.isFinite(x + y)) return;
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  };
  for (const ln of L.lines) {
    hit(ln.x0, ln.y0);
    hit(ln.x1, ln.y1);
  }
  for (const c of L.circles) {
    hit(c.x - c.r, c.y - c.r);
    hit(c.x + c.r, c.y + c.r);
  }
  for (const a of L.arcs) {
    hit(a.x - a.r, a.y - a.r);
    hit(a.x + a.r, a.y + a.r);
  }
  for (const t of L.texts) hit(t.x, t.y);
  for (const i of L.inserts) hit(i.x, i.y);
  for (const p of L.points) hit(p.x, p.y);
  if (!Number.isFinite(minX)) return null;
  return { minX, minY, maxX, maxY, w: maxX - minX, h: maxY - minY };
}

function safeName(name) {
  return name
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, "_")
    .replace(/\$/g, "_")
    .replace(/\s+/g, "_")
    .slice(0, 80);
}

/** xref 嵌套层名：`块名$0$原图层` → 取末段 */
function layerLeaf(name) {
  const parts = String(name).split("$0$");
  return parts[parts.length - 1] || name;
}

function layerMeaning(name) {
  const leaf = layerLeaf(name);
  const n = `${name}||${leaf}`;
  const rules = [
    [/WALL-?\d*厚?洁净壁板|洁净壁板/i, "洁净室壁板墙线（围护主体，VF 导入默认勾选）"],
    [/WALL_DIM|WALL-DIM/i, "墙体相关尺寸标注"],
    [/WALL|墙|壁板|围护|partition/i, "墙体 / 围护轮廓"],
    [/吊顶高度/i, "吊顶标高 / 高度标注"],
    [/吊顶图层|吊顶(?!高度)|ceiling|CEI/i, "吊顶平面（龙骨/板块/检修口等）"],
    [/DUCT-送风管端线/i, "送风管端线（管端封头/断面示意）"],
    [/DUCT-送风中心线|送风中心线/i, "送风管中心线"],
    [/DUCT-送风法兰|送风法兰/i, "送风法兰"],
    [/DUCT-送风阀门|送风阀门/i, "送风阀门图块"],
    [/DUCT-送风管|送风管/i, "送风管轮廓"],
    [/DUCT-新风中心线/i, "新风管中心线"],
    [/DUCT-新风管/i, "新风管轮廓"],
    [/DUCT-回风管|回风管/i, "回风管轮廓"],
    [/送风|SUPA|supply|SA[-_]/i, "送风系统相关"],
    [/回风|return|RA[-_]/i, "回风系统相关"],
    [/新风|OA|PORT-OA|FRES/i, "新风 / 室外进风相关"],
    [/排风|exhaust|EA[-_]/i, "排风系统"],
    [/H-DUCT-EQU.*外框|外框/i, "风管设备外框"],
    [/H-DUCT-EQU.*中心线|中心线层/i, "设备/风管中心线"],
    [/H-DUCT-EQU.*标注|H-DIMS|DIMS/i, "暖通尺寸标注"],
    [/H-DUCT-EQU.*管件|管件/i, "风管管件"],
    [/H-DUCT-EQU.*H-TEXT|H-TEXT|Text$/i, "暖通文字/标签图块"],
    [/H-DUCT-EQU.*提电气|电气条件/i, "提电气条件图层（配合专业）"],
    [/H-DUCT-EQU|duct|hvac|风管|法兰|阀门/i, "暖通设备/风管块内部图层（多随块插入）"],
    [/A-METAL-S|金属/i, "金属围护 / 金属壁板"],
    [/粗实线|细实线|轮廓线|剖面线|虚线|虚实线/i, "制图线型分层（线宽/线型）"],
    [/AM_\d|DOTE|_RDI_FIX/i, "建筑底图辅助线 / 定位点"],
    [/WIND|窗|window|sliding door/i, "门窗"],
    [/AXIS_TEXT/i, "轴线编号文字"],
    [/AXIS/i, "建筑轴线"],
    [/PUB_TEXT|PUB_DIM|G-ANNO|ANNO/i, "公共文字 / 标注"],
    [/DIM_LEAD|leader/i, "引出标注"],
    [/hepa|高效|滤|袋式滤/i, "过滤器 / 末端净化"],
    [/灯|light|照明|LED|筒灯/i, "照明"],
    [/dim|尺寸|标注|annot|text/i, "尺寸与文字标注"],
    [/door|门/i, "门"],
    [/equip|设备|equ/i, "设备"],
    [/hatch|填充/i, "填充图案"],
    [/defpoints/i, "AutoCAD Defpoints（不打印）"],
    [/^0$/i, "默认层 0：杂项（文字、块、散线混杂，范围常偏大）"],
  ];
  for (const [re, meaning] of rules) {
    if (re.test(n) || re.test(leaf)) return meaning;
  }
  if (name.includes("$0$")) {
    return `外部参照嵌套层（叶名：${leaf}）`;
  }
  return "未分类（图层名启发式未能判定）";
}

/** 去掉 MTEXT 格式码 / \\U+XXXX，得到可读纯文本 */
function cleanCadText(raw) {
  let t = String(raw ?? "");
  try {
    if (typeof decodeUnicodeEscapes === "function") {
      t = decodeUnicodeEscapes(t);
    }
  } catch {
    /* ignore */
  }
  t = t.replace(/\\U\+([0-9A-Fa-f]{4,8})/gi, (_, h) => {
    try {
      return String.fromCodePoint(parseInt(h, 16));
    } catch {
      return "";
    }
  });
  // 先剥格式码，再处理换段：\\P 是段落换行（大写），\\p…; 是段落属性（勿用 /i）
  for (let i = 0; i < 10; i++) {
    const next = t
      .replace(/\{\\f[^;]*;/g, "")
      .replace(/\{\\[^;]*;/g, "")
      // \\fFont|b0|…;  / \\pxqc; / \\C219; / \\c6627684; / \\pi515.87; 等
      .replace(/\\[A-Za-z][^;\\{}]{0,80};/g, "");
    if (next === t) break;
    t = next;
  }
  t = t.replace(/\\P/g, " ");
  t = t.replace(/[{}]/g, "");
  t = t.replace(/\\\\/g, "\\");
  t = t.replace(/\\[LlOoKk]/g, ""); // 下划线/删除线开关
  t = t.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, "");
  t = t.replace(/\s+/g, " ").trim();
  // 仍像格式残骸则丢弃
  if (!t || /^[\\{};\s]+$/.test(t)) return "";
  if ((t.match(/\\/g) || []).length >= 2 && t.length < 8) return "";
  return t.slice(0, 64);
}

function xmlEsc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function toSvg(L, globalBox, color = "#1e293b") {
  const box = globalBox || boundsOf(L);
  if (!box) {
    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200">
  <rect width="100%" height="100%" fill="#f8fafc"/>
  <text x="20" y="100" fill="#64748b" font-size="16" font-family="Microsoft YaHei, sans-serif">（无几何）</text>
</svg>`;
  }
  // 上边多留标题带，四周留白，避免文字裁切
  const basePad = Math.max(box.w, box.h) * 0.05 + 400;
  const titleBand = Math.max(box.h * 0.06, 800);
  const minX = box.minX - basePad;
  const minY = box.minY - basePad;
  const w = box.w + basePad * 2;
  const h = box.h + basePad * 2 + titleBand;
  // CAD→SVG：ySvg = flipY(yCad) = (minY+h) - (yCad - minY) … 用统一变换常数
  const flipOrigin = minY * 2 + h;
  const toSvgY = (yCad) => flipOrigin - yCad;

  const stroke = Math.max(25, Math.min(w, h) * 0.0012);
  const geo = [];
  geo.push(
    `<rect x="${minX}" y="${minY}" width="${w}" height="${h}" fill="#f8fafc"/>`
  );
  for (const ln of L.lines) {
    geo.push(
      `<line x1="${ln.x0}" y1="${ln.y0}" x2="${ln.x1}" y2="${ln.y1}" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round"/>`
    );
  }
  for (const c of L.circles) {
    geo.push(
      `<circle cx="${c.x}" cy="${c.y}" r="${c.r}" fill="none" stroke="${color}" stroke-width="${stroke}"/>`
    );
  }
  for (const a of L.arcs) {
    geo.push(
      `<circle cx="${a.x}" cy="${a.y}" r="${a.r}" fill="none" stroke="${color}" stroke-width="${stroke * 0.85}" opacity="0.7"/>`
    );
  }
  for (const i of L.inserts) {
    const s = Math.max(60, stroke * 2);
    geo.push(
      `<rect x="${i.x - s}" y="${i.y - s}" width="${s * 2}" height="${s * 2}" fill="none" stroke="#0ea5e9" stroke-width="${stroke * 0.8}"/>`
    );
  }

  // 文字放在翻转组外，正向可读；字号钳制 + 裁进 viewBox
  const maxFs = Math.min(w, h) * 0.014;
  const minFs = Math.min(w, h) * 0.004;
  const margin = basePad * 0.35;
  const texts = [];
  let textCount = 0;
  for (const t of L.texts) {
    if (textCount >= 120) break;
    const plain = cleanCadText(t.text);
    if (!plain) continue;
    const x = t.x;
    const y = toSvgY(t.y);
    if (x < minX + margin || x > minX + w - margin) continue;
    if (y < minY + margin + titleBand * 0.3 || y > minY + h - margin) continue;
    let fs = t.height > 0 ? t.height : maxFs * 0.55;
    fs = Math.min(maxFs, Math.max(minFs, fs));
    // 粗估宽度，防止顶出右边界（中日韩按 1em，其它 0.55em）
    const cjk = (plain.match(/[\u3000-\u9fff\uac00-\ud7af]/g) || []).length;
    const latin = plain.length - cjk;
    const estW = cjk * fs + latin * fs * 0.55;
    const xDraw =
      x + estW > minX + w - margin ? minX + w - margin - estW : x;
    if (xDraw < minX + margin) continue;
    texts.push(
      `<text x="${xDraw}" y="${y}" fill="#b45309" font-size="${fs}" font-family="Microsoft YaHei, Noto Sans CJK SC, sans-serif" dominant-baseline="middle">${xmlEsc(plain)}</text>`
    );
    textCount++;
  }

  const title = xmlEsc(L.name);
  const titleFs = Math.min(h * 0.028, w * 0.022, titleBand * 0.45);
  const titleY = minY + titleBand * 0.55;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="${minX} ${minY} ${w} ${h}" width="1600" height="${Math.max(200, Math.round((1600 * h) / w))}">
  <defs>
    <clipPath id="vf-clip"><rect x="${minX}" y="${minY}" width="${w}" height="${h}"/></clipPath>
  </defs>
  <g clip-path="url(#vf-clip)">
    <g transform="translate(0 ${flipOrigin}) scale(1 -1)">
      ${geo.join("\n      ")}
    </g>
    ${texts.join("\n    ")}
    <text x="${minX + basePad * 0.2}" y="${titleY}" fill="#1e293b" font-size="${titleFs}" font-family="Microsoft YaHei, Noto Sans CJK SC, sans-serif" font-weight="600">${title}</text>
  </g>
</svg>`;
}

const COLORS = [
  "#0f766e",
  "#1d4ed8",
  "#b45309",
  "#be123c",
  "#7c3aed",
  "#15803d",
  "#0369a1",
  "#c2410c",
];

console.log("Reading", dwgPath);
const buf = readFileSync(dwgPath);
console.log("Loading LibreDwg…");
const lib = await loadLibre();

const ptr = lib.dwg_read_data(
  buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength),
  Dwg_File_Type.DWG
);
if (!ptr) throw new Error("dwg_read_data returned empty");
const db = lib.convert(ptr);
try {
  lib.dwg_free?.(ptr);
} catch {
  /* ignore */
}

const entities = db.entities || [];
const tables = db.tables || {};
const layerTable = tables.LAYER || tables.layer || null;

const byLayer = new Map();
for (const ent of entities) ingestEntity(byLayer, ent);

// 图层表中的空层也列出
if (layerTable?.entries || layerTable?.layers) {
  const entries = layerTable.entries || layerTable.layers || [];
  for (const ent of entries) {
    const name = String(ent.name || ent.layerName || "");
    if (name) ensureLayer(byLayer, name);
  }
}

// 总览范围：排除层 0 / Defpoints 的离谱散点，避免整张图被「飞线」拉爆
function sensibleBox(L) {
  const b = boundsOf(L);
  if (!b) return null;
  if (L.name === "0" || /^defpoints$/i.test(L.name)) return null;
  if (b.w > 5e5 || b.h > 5e5) return null;
  if (b.w < 1 && b.h < 1) return null;
  return b;
}

let globalBox = null;
for (const L of byLayer.values()) {
  const b = sensibleBox(L);
  if (!b) continue;
  if (!globalBox) globalBox = { ...b };
  else {
    globalBox.minX = Math.min(globalBox.minX, b.minX);
    globalBox.minY = Math.min(globalBox.minY, b.minY);
    globalBox.maxX = Math.max(globalBox.maxX, b.maxX);
    globalBox.maxY = Math.max(globalBox.maxY, b.maxY);
  }
}
if (globalBox) {
  globalBox.w = globalBox.maxX - globalBox.minX;
  globalBox.h = globalBox.maxY - globalBox.minY;
}

const layers = [...byLayer.values()].sort(
  (a, b) =>
    b.lines.length + b.inserts.length - (a.lines.length + a.inserts.length) ||
    a.name.localeCompare(b.name)
);

const summary = {
  source: dwgPath,
  exportedAt: new Date().toISOString(),
  entityCount: entities.length,
  layerCount: layers.length,
  bounds: globalBox,
  header: db.header
    ? {
        version: db.header.version || db.header.DWGCODEPAGE || undefined,
        measurement: db.header.MEASUREMENT,
        insunits: db.header.INSUNITS,
      }
    : null,
  layers: [],
  parseCapabilities: [
    "模型空间实体（忽略图纸空间）",
    "LINE / LWPOLYLINE / POLYLINE 线段",
    "CIRCLE / ARC",
    "TEXT / MTEXT（部分字段）",
    "INSERT 块参照（块名与插入点；未炸开块内几何）",
    "POINT",
    "图层名与实体类型统计",
    "无法可靠解析：块内部明细、复杂 HATCH 填充边界、部分尺寸关联、外部参照",
  ],
};

const destDwg = join(outDir, basename(dwgPath));
if (resolve(dwgPath) !== resolve(destDwg)) {
  copyFileSync(dwgPath, destDwg);
}

// 总览：叠画「范围正常」的图层（不含层 0 飞线）
const all = ensureLayer(new Map(), "__ALL__");
all.name = "主要图层叠加（已排除层0飞线）";
for (const L of layers) {
  if (!sensibleBox(L) && L.name === "0") continue;
  if (L.name === "0" || /^defpoints$/i.test(L.name)) continue;
  all.lines.push(...L.lines);
  all.circles.push(...L.circles);
  all.arcs.push(...L.arcs);
  all.texts.push(...L.texts);
  all.inserts.push(...L.inserts);
}

async function writeLayerImage(L, fileBase, color, box) {
  const svg = toSvg(L, box, color);
  const svgPath = join(layersDir, `${fileBase}.svg`);
  const pngPath = join(layersDir, `${fileBase}.png`);
  writeFileSync(svgPath, svg, "utf8");
  await sharp(Buffer.from(svg)).png().toFile(pngPath);
  return { svg: `layers/${fileBase}.svg`, png: `layers/${fileBase}.png` };
}

let i = 0;
const overviewFiles = await writeLayerImage(
  all,
  "00_all-layers",
  "#334155",
  globalBox
);

for (const L of layers) {
  const fileBase = `${String(++i).padStart(2, "0")}_${safeName(L.name)}`;
  const color = COLORS[(i - 1) % COLORS.length];
  const files = await writeLayerImage(L, fileBase, color, globalBox);
  const b = boundsOf(L);
  const sampleTexts = L.texts.map((t) => t.text).filter(Boolean).slice(0, 12);
  const sampleBlocks = [
    ...new Set(L.inserts.map((x) => x.name).filter(Boolean)),
  ].slice(0, 20);
  summary.layers.push({
    index: i,
    name: L.name,
    leafName: layerLeaf(L.name),
    meaning: layerMeaning(L.name),
    entityTypes: L.types,
    counts: {
      lines: L.lines.length,
      circles: L.circles.length,
      arcs: L.arcs.length,
      texts: L.texts.length,
      inserts: L.inserts.length,
      points: L.points.length,
      other: L.other,
    },
    bounds: b,
    sampleTexts,
    sampleBlocks,
    files,
  });
  console.log(`layer ${i}: ${L.name} lines=${L.lines.length} inserts=${L.inserts.length}`);
}

writeFileSync(
  join(outDir, "layers-summary.json"),
  JSON.stringify(summary, null, 2),
  "utf8"
);

// Markdown 报告
const md = [];
md.push(`# 吊顶与送风.dwg — 图层解析`);
md.push("");
md.push(`- 源文件：\`docs/cad/ceiling-supply/${basename(dwgPath)}\``);
md.push(`- 实体总数：${entities.length}`);
md.push(`- 图层数：${layers.length}`);
if (globalBox) {
  md.push(
    `- 模型范围（原单位）：约 ${globalBox.w.toFixed(0)} × ${globalBox.h.toFixed(0)}，原点偏移 min=(${globalBox.minX.toFixed(0)}, ${globalBox.minY.toFixed(0)})`
  );
}
md.push(`- 总览图：[layers/00_all-layers.png](layers/00_all-layers.png)`);
md.push("");
md.push(`## 本工具能解析出的信息`);
for (const c of summary.parseCapabilities) md.push(`- ${c}`);
md.push("");
md.push(`## 各图层`);
md.push("");
md.push(`| # | 图层名 | 叶名 | 含义（启发式） | 线 | 块 | 字 | 预览 |`);
md.push(`|---|--------|------|----------------|----|----|----|------|`);
for (const L of summary.layers) {
  md.push(
    `| ${L.index} | \`${L.name}\` | \`${L.leafName}\` | ${L.meaning} | ${L.counts.lines} | ${L.counts.inserts} | ${L.counts.texts} | [png](${L.files.png}) |`
  );
}
md.push("");
for (const L of summary.layers) {
  md.push(`### ${L.index}. \`${L.name}\``);
  md.push("");
  md.push(`- **含义**：${L.meaning}`);
  md.push(`- **实体类型**：${JSON.stringify(L.entityTypes)}`);
  md.push(
    `- **统计**：线 ${L.counts.lines}，圆 ${L.counts.circles}，弧 ${L.counts.arcs}，文字 ${L.counts.texts}，块 ${L.counts.inserts}，点 ${L.counts.points}，其他 ${L.counts.other}`
  );
  if (L.sampleBlocks.length)
    md.push(`- **块名样例**：${L.sampleBlocks.map((b) => `\`${b}\``).join(", ")}`);
  if (L.sampleTexts.length)
    md.push(`- **文字样例**：${L.sampleTexts.map((t) => JSON.stringify(t)).join(", ")}`);
  md.push(`- **预览**：`);
  md.push("");
  md.push(`![${L.name}](${L.files.png})`);
  md.push("");
}
writeFileSync(join(outDir, "README.md"), md.join("\n"), "utf8");

console.log("Done →", outDir);
console.log("layers:", summary.layers.length);
