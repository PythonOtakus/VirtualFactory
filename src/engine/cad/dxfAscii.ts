/**
 * 极简 ASCII DXF 读取 LINE / LWPOLYLINE（fixture 与 DWG 失败时的 DXF 兜底）。
 * 不追求完整 DXF 规范。
 */
import type { CadSegment } from "./types";

export function parseAsciiDxf(text: string): CadSegment[] {
  const lines = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
  const pairs: { code: number; value: string }[] = [];
  for (let i = 0; i + 1 < lines.length; i += 2) {
    const code = Number(lines[i].trim());
    const value = lines[i + 1] ?? "";
    if (!Number.isFinite(code)) continue;
    pairs.push({ code, value });
  }

  const out: CadSegment[] = [];
  let i = 0;
  while (i < pairs.length) {
    const p = pairs[i];
    if (p.code === 0 && p.value.trim() === "LINE") {
      let layer = "0";
      let x0 = 0;
      let y0 = 0;
      let x1 = 0;
      let y1 = 0;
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
      if (Math.hypot(x1 - x0, y1 - y0) > 1e-9) {
        out.push({ x0, y0, x1, y1, layer });
      }
      continue;
    }

    if (p.code === 0 && p.value.trim() === "LWPOLYLINE") {
      let layer = "0";
      let closed = false;
      const verts: { x: number; y: number }[] = [];
      let pendingX: number | null = null;
      i++;
      while (i < pairs.length && pairs[i].code !== 0) {
        const { code, value } = pairs[i];
        if (code === 8) layer = value.trim();
        if (code === 70) closed = (Number(value) & 1) === 1;
        if (code === 10) pendingX = Number(value);
        if (code === 20 && pendingX != null) {
          verts.push({ x: pendingX, y: Number(value) });
          pendingX = null;
        }
        i++;
      }
      for (let v = 0; v < verts.length - 1; v++) {
        const a = verts[v];
        const b = verts[v + 1];
        out.push({ x0: a.x, y0: a.y, x1: b.x, y1: b.y, layer });
      }
      if (closed && verts.length > 2) {
        const a = verts[verts.length - 1];
        const b = verts[0];
        out.push({ x0: a.x, y0: a.y, x1: b.x, y1: b.y, layer });
      }
      continue;
    }

    i++;
  }
  return out;
}
