type Seg = { x0: number; y0: number; x1: number; y1: number };

/**
 * 由双线墙平行间距估计墙厚（mm）。
 * 取「同轴相邻平行线间距」的中位数；仅统计 30–600mm 的合理墙厚区间。
 */
export function measureWallThickness(
  segs: Seg[],
  gapTol: number
): number | null {
  const gaps: number[] = [];
  const collect = (lines: number[][]) => {
    for (const arr of lines) {
      const sorted = [...arr].sort((a, b) => a - b);
      for (let i = 1; i < sorted.length; i++) {
        const d = sorted[i] - sorted[i - 1];
        if (d >= 30 && d <= 600 && d <= gapTol) gaps.push(d);
      }
    }
  };
  const hLines: number[][] = [];
  const vLines: number[][] = [];
  const hByY = new Map<number, number[]>();
  const vByX = new Map<number, number[]>();
  for (const s of segs) {
    const dx = Math.abs(s.x1 - s.x0);
    const dy = Math.abs(s.y1 - s.y0);
    if (dy < 1e-3 && dx >= 1e-3) {
      const y = s.y0;
      if (!hByY.has(y)) hByY.set(y, []);
      hByY.get(y)!.push(Math.min(s.x0, s.x1));
      hByY.get(y)!.push(Math.max(s.x0, s.x1));
    } else if (dx < 1e-3 && dy >= 1e-3) {
      const x = s.x0;
      if (!vByX.has(x)) vByX.set(x, []);
      vByX.get(x)!.push(Math.min(s.y0, s.y1));
      vByX.get(x)!.push(Math.max(s.y0, s.y1));
    }
  }
  // 同 y 的多条水平线 → 间距即墙厚候选
  const hYs = [...hByY.keys()].sort((a, b) => a - b);
  for (let i = 1; i < hYs.length; i++) {
    const d = hYs[i] - hYs[i - 1];
    if (d >= 30 && d <= 600 && d <= gapTol) gaps.push(d);
  }
  const vXs = [...vByX.keys()].sort((a, b) => a - b);
  for (let i = 1; i < vXs.length; i++) {
    const d = vXs[i] - vXs[i - 1];
    if (d >= 30 && d <= 600 && d <= gapTol) gaps.push(d);
  }
  collect(hLines);
  collect(vLines);
  if (!gaps.length) return null;
  gaps.sort((a, b) => a - b);
  return gaps[Math.floor(gaps.length / 2)];
}

/**
 * CAD 洁净板墙常为双线（内外轮廓）。合并间距 ≤ gapTol 的平行线到中线，
 * 便于成环与 3D 正视，而不是沿缝看去只有细条。
 */
export function collapseDoubleLines(segs: Seg[], gapTol: number): Seg[] {
  const horiz: Seg[] = [];
  const vert: Seg[] = [];
  for (const s of segs) {
    const dx = Math.abs(s.x1 - s.x0);
    const dy = Math.abs(s.y1 - s.y0);
    if (dy < 1e-3 && dx >= 1e-3) {
      horiz.push({
        x0: Math.min(s.x0, s.x1),
        y0: s.y0,
        x1: Math.max(s.x0, s.x1),
        y1: s.y0,
      });
    } else if (dx < 1e-3 && dy >= 1e-3) {
      vert.push({
        x0: s.x0,
        y0: Math.min(s.y0, s.y1),
        x1: s.x0,
        y1: Math.max(s.y0, s.y1),
      });
    } else {
      horiz.push(s);
    }
  }
  return [
    ...mergeAxis(horiz, "h", gapTol),
    ...mergeAxis(vert, "v", gapTol),
  ];
}

function mergeAxis(segs: Seg[], axis: "h" | "v", gapTol: number): Seg[] {
  if (!segs.length) return [];
  const sorted = [...segs].sort((a, b) =>
    axis === "h" ? a.y0 - b.y0 || a.x0 - b.x0 : a.x0 - b.x0 || a.y0 - b.y0
  );

  type Cluster = { key: number; members: Seg[] };
  const clusters: Cluster[] = [];
  for (const s of sorted) {
    const k = axis === "h" ? s.y0 : s.x0;
    const hit = clusters.find((c) => Math.abs(c.key - k) <= gapTol);
    if (hit) {
      hit.members.push(s);
      hit.key =
        hit.members.reduce(
          (sum, m) => sum + (axis === "h" ? m.y0 : m.x0),
          0
        ) / hit.members.length;
    } else {
      clusters.push({ key: k, members: [s] });
    }
  }

  const out: Seg[] = [];
  for (const c of clusters) {
    const intervals = c.members
      .map((m) =>
        axis === "h"
          ? { a: m.x0, b: m.x1 }
          : { a: m.y0, b: m.y1 }
      )
      .sort((u, v) => u.a - v.a);
    const merged: { a: number; b: number }[] = [];
    for (const iv of intervals) {
      const last = merged[merged.length - 1];
      if (!last || iv.a > last.b + gapTol) merged.push({ ...iv });
      else last.b = Math.max(last.b, iv.b);
    }
    const mid = c.key;
    for (const iv of merged) {
      if (iv.b - iv.a < 1) continue;
      if (axis === "h") out.push({ x0: iv.a, y0: mid, x1: iv.b, y1: mid });
      else out.push({ x0: mid, y0: iv.a, x1: mid, y1: iv.b });
    }
  }
  return out;
}
