/**
 * 无 WASM：用 fixture DXF 验证「建墙 + 原点归一 + 视口适配」。
 * 逻辑内联，避免依赖 tsx。
 */
import { readFileSync } from "fs";
import { randomUUID } from "crypto";

function parseAsciiDxf(text) {
  const lines = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
  const pairs = [];
  for (let i = 0; i + 1 < lines.length; i += 2) {
    const code = Number(lines[i].trim());
    if (!Number.isFinite(code)) continue;
    pairs.push({ code, value: lines[i + 1] ?? "" });
  }
  const out = [];
  let i = 0;
  while (i < pairs.length) {
    const p = pairs[i];
    if (p.code === 0 && p.value.trim() === "LINE") {
      let layer = "0",
        x0 = 0,
        y0 = 0,
        x1 = 0,
        y1 = 0;
      i++;
      while (i < pairs.length && pairs[i].code !== 0) {
        const { code, value } = pairs[i];
        if (code === 8) layer = value.trim();
        if (code === 10) x0 = Number(value);
        if (code === 20) y0 = Number(value);
        if (code === 11) x1 = Number(value);
        if (code === 21) y1 = Number(value);
        i++;
      }
      if (Math.hypot(x1 - x0, y1 - y0) > 1e-9) out.push({ x0, y0, x1, y1, layer });
      continue;
    }
    i++;
  }
  return out;
}

function orthoSnap(x0, y0, x1, y1, maxDeg = 7) {
  const dx = x1 - x0,
    dy = y1 - y0;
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

function build(segs, layers) {
  const set = new Set(layers);
  const kept = [];
  for (const s of segs) {
    if (!set.has(s.layer)) continue;
    const o = orthoSnap(s.x0, s.y0, s.x1, s.y1);
    if (o && Math.hypot(o.x1 - o.x0, o.y1 - o.y0) >= 80) kept.push(o);
  }
  const tol = 50;
  const q = (v) => Math.round(v / tol) * tol;
  const map = new Map();
  const ensure = (x, y) => {
    const k = `${q(x)},${q(y)}`;
    let c = map.get(k);
    if (!c) {
      c = { id: randomUUID(), x: q(x), y: q(y) };
      map.set(k, c);
    }
    return c;
  };
  const walls = [];
  const wk = new Set();
  for (const s of kept) {
    const a = ensure(s.x0, s.y0);
    const b = ensure(s.x1, s.y1);
    if (a.id === b.id) continue;
    const key = [a.id, b.id].sort().join("|");
    if (wk.has(key)) continue;
    wk.add(key);
    walls.push({ a, b });
  }
  const corners = [...map.values()];
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  for (const c of corners) {
    minX = Math.min(minX, c.x);
    minY = Math.min(minY, c.y);
    maxX = Math.max(maxX, c.x);
    maxY = Math.max(maxY, c.y);
  }
  const margin = 2000;
  const dx = minX - margin;
  const dy = minY - margin;
  for (const c of corners) {
    c.x -= dx;
    c.y -= dy;
  }
  minX -= dx;
  minY -= dy;
  maxX -= dx;
  maxY -= dy;
  const w = Math.max(1, maxX - minX);
  const h = Math.max(1, maxY - minY);
  const zoom = Math.min(2, Math.max(0.001, Math.min((960 - 112) / w, (640 - 112) / h) * 0.9));
  const panX = 960 / 2 - ((minX + maxX) / 2) * zoom;
  const panY = 640 / 2 - ((minY + maxY) / 2) * zoom;
  return { walls: walls.length, corners: corners.length, minX, minY, maxX, maxY, zoom, panX, panY };
}

const segs = parseAsciiDxf(readFileSync("fixtures/cad/ortho-l.dxf", "utf8"));
const r = build(segs, ["WALL"]);
console.log(r);
const ok =
  r.walls >= 4 &&
  r.minX >= 0 &&
  r.minY >= 0 &&
  r.maxX < 30000 &&
  r.zoom > 0.01 &&
  Number.isFinite(r.panX);
if (!ok) {
  console.error("FAIL");
  process.exit(1);
}
console.log("PASS fixture fit");
