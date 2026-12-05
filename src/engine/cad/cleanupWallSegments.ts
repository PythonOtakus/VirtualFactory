/**
 * 建筑工程 DWG 墙线预处理：正交清理 → 坐标吸附 → 交点延伸闭合 →
 * 共线合并 → 在交点处打断 → 去短段/重叠。
 *
 * 行业常态是碎线段与双线墙；本模块把中线网补成可成环的墙图。
 */

export type WallSeg = { x0: number; y0: number; x1: number; y1: number };

export type WallCleanupOptions = {
  /** 坐标/共线吸附容差 mm */
  snapTol?: number;
  /** 端点延伸到正交墙的最大距离 mm */
  extendTol?: number;
  /** 清理后最短墙段 mm */
  minLen?: number;
};

export type WallCleanupReport = {
  before: number;
  after: number;
  extended: number;
  splits: number;
  removedShort: number;
  removedDup: number;
};

const EPS = 1e-6;

function isH(s: WallSeg): boolean {
  return Math.abs(s.y1 - s.y0) < EPS;
}

function isV(s: WallSeg): boolean {
  return Math.abs(s.x1 - s.x0) < EPS;
}

/** 规范为 x0≤x1 / y0≤y1 的正交段；非正交丢弃 */
function normalizeOrtho(s: WallSeg): WallSeg | null {
  const dx = Math.abs(s.x1 - s.x0);
  const dy = Math.abs(s.y1 - s.y0);
  if (dy < EPS && dx >= EPS) {
    return {
      x0: Math.min(s.x0, s.x1),
      y0: (s.y0 + s.y1) / 2,
      x1: Math.max(s.x0, s.x1),
      y1: (s.y0 + s.y1) / 2,
    };
  }
  if (dx < EPS && dy >= EPS) {
    return {
      x0: (s.x0 + s.x1) / 2,
      y0: Math.min(s.y0, s.y1),
      x1: (s.x0 + s.x1) / 2,
      y1: Math.max(s.y0, s.y1),
    };
  }
  return null;
}

function clusterValues(values: number[], tol: number): Map<number, number> {
  const sorted = [...values].sort((a, b) => a - b);
  const map = new Map<number, number>();
  if (!sorted.length) return map;
  let group: number[] = [sorted[0]];
  const flush = () => {
    const mean = group.reduce((a, b) => a + b, 0) / group.length;
    for (const v of group) map.set(v, mean);
    group = [];
  };
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] - group[group.length - 1] <= tol) group.push(sorted[i]);
    else {
      flush();
      group = [sorted[i]];
    }
  }
  flush();
  return map;
}

function snapAxes(segs: WallSeg[], snapTol: number): WallSeg[] {
  const ys: number[] = [];
  const xs: number[] = [];
  for (const s of segs) {
    if (isH(s)) {
      ys.push(s.y0);
      xs.push(s.x0, s.x1);
    } else {
      xs.push(s.x0);
      ys.push(s.y0, s.y1);
    }
  }
  const yMap = clusterValues(ys, snapTol);
  const xMap = clusterValues(xs, snapTol);
  const out: WallSeg[] = [];
  for (const s of segs) {
    if (isH(s)) {
      const y = yMap.get(s.y0) ?? s.y0;
      const x0 = xMap.get(s.x0) ?? s.x0;
      const x1 = xMap.get(s.x1) ?? s.x1;
      const n = normalizeOrtho({ x0, y0: y, x1, y1: y });
      if (n) out.push(n);
    } else {
      const x = xMap.get(s.x0) ?? s.x0;
      const y0 = yMap.get(s.y0) ?? s.y0;
      const y1 = yMap.get(s.y1) ?? s.y1;
      const n = normalizeOrtho({ x0: x, y0, x1: x, y1 });
      if (n) out.push(n);
    }
  }
  return out;
}

/**
 * 同一轴线上重叠/相接区间合并。
 * @param axisTol 轴线（H 的 y / V 的 x）吸附
 * @param joinGap 共线缝隙可桥接的最大间距（门洞过大则不合并）
 */
function mergeCollinear(
  segs: WallSeg[],
  axisTol: number,
  joinGap?: number
): WallSeg[] {
  const gap = joinGap ?? axisTol;
  const horiz = segs.filter(isH);
  const vert = segs.filter(isV);
  const merge = (list: WallSeg[], axis: "h" | "v"): WallSeg[] => {
    const groups = new Map<number, WallSeg[]>();
    for (const s of list) {
      const key = axis === "h" ? s.y0 : s.x0;
      let hit: number | undefined;
      for (const k of groups.keys()) {
        if (Math.abs(k - key) <= axisTol) {
          hit = k;
          break;
        }
      }
      const k = hit ?? key;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k)!.push(s);
    }
    const out: WallSeg[] = [];
    for (const [key, members] of groups) {
      const intervals = members
        .map((m) =>
          axis === "h"
            ? { a: m.x0, b: m.x1 }
            : { a: m.y0, b: m.y1 }
        )
        .sort((u, v) => u.a - v.a);
      const merged: { a: number; b: number }[] = [];
      for (const iv of intervals) {
        const last = merged[merged.length - 1];
        if (!last || iv.a > last.b + gap) merged.push({ ...iv });
        else last.b = Math.max(last.b, iv.b);
      }
      for (const iv of merged) {
        if (iv.b - iv.a < EPS) continue;
        if (axis === "h")
          out.push({ x0: iv.a, y0: key, x1: iv.b, y1: key });
        else out.push({ x0: key, y0: iv.a, x1: key, y1: iv.b });
      }
    }
    return out;
  };
  return [...merge(horiz, "h"), ...merge(vert, "v")];
}

/**
 * 悬空端点强制吸到最近正交墙：补 L/T 口，再交给 split。
 */
function snapDanglingEnds(
  segs: WallSeg[],
  extendTol: number,
  snapTol: number
): { segs: WallSeg[]; snapped: number } {
  const horiz = segs.filter(isH).map((s) => ({ ...s }));
  const vert = segs.filter(isV).map((s) => ({ ...s }));
  let snapped = 0;
  const q = (v: number) => Math.round(v / Math.max(1, snapTol)) * snapTol;

  const degreeOf = () => {
    const deg = new Map<string, number>();
    const bump = (x: number, y: number) => {
      const k = `${q(x)},${q(y)}`;
      deg.set(k, (deg.get(k) ?? 0) + 1);
    };
    for (const s of horiz) {
      bump(s.x0, s.y0);
      bump(s.x1, s.y1);
    }
    for (const s of vert) {
      bump(s.x0, s.y0);
      bump(s.x1, s.y1);
    }
    return deg;
  };

  for (let pass = 0; pass < 6; pass++) {
    const deg = degreeOf();
    let changed = false;

    for (const h of horiz) {
      for (const atStart of [true, false]) {
        const x = atStart ? h.x0 : h.x1;
        const y = h.y0;
        if ((deg.get(`${q(x)},${q(y)}`) ?? 0) > 1) continue;

        let bestDx = Infinity;
        let bestV: (typeof vert)[0] | null = null;
        for (const v of vert) {
          const dx = Math.abs(v.x0 - x);
          const yPad = y >= v.y0 - extendTol && y <= v.y1 + extendTol;
          if (!yPad || dx > extendTol || dx >= bestDx) continue;
          bestDx = dx;
          bestV = v;
        }
        if (bestV) {
          const ix = bestV.x0;
          if (atStart) h.x0 = Math.min(h.x0, ix);
          else h.x1 = Math.max(h.x1, ix);
          bestV.y0 = Math.min(bestV.y0, y);
          bestV.y1 = Math.max(bestV.y1, y);
          snapped++;
          changed = true;
        }
      }
    }

    for (const v of vert) {
      for (const atStart of [true, false]) {
        const x = v.x0;
        const y = atStart ? v.y0 : v.y1;
        if ((deg.get(`${q(x)},${q(y)}`) ?? 0) > 1) continue;

        let bestDy = Infinity;
        let bestH: (typeof horiz)[0] | null = null;
        for (const h of horiz) {
          const dy = Math.abs(h.y0 - y);
          const xPad = x >= h.x0 - extendTol && x <= h.x1 + extendTol;
          if (!xPad || dy > extendTol || dy >= bestDy) continue;
          bestDy = dy;
          bestH = h;
        }
        if (bestH) {
          const iy = bestH.y0;
          if (atStart) v.y0 = Math.min(v.y0, iy);
          else v.y1 = Math.max(v.y1, iy);
          bestH.x0 = Math.min(bestH.x0, x);
          bestH.x1 = Math.max(bestH.x1, x);
          snapped++;
          changed = true;
        }
      }
    }

    if (!changed) break;
  }

  return { segs: [...horiz, ...vert], snapped };
}

/** 延伸 H/V 使近距正交对相交（不打断） */
function extendOrthoJoints(
  segs: WallSeg[],
  extendTol: number
): { segs: WallSeg[]; extended: number } {
  const horiz = segs.filter(isH).map((s) => ({ ...s }));
  const vert = segs.filter(isV).map((s) => ({ ...s }));
  let extended = 0;

  for (let pass = 0; pass < 4; pass++) {
    let changed = false;
    for (const h of horiz) {
      for (const v of vert) {
        const ix = v.x0;
        const iy = h.y0;
        const hGap =
          ix < h.x0 - EPS
            ? h.x0 - ix
            : ix > h.x1 + EPS
              ? ix - h.x1
              : 0;
        const vGap =
          iy < v.y0 - EPS
            ? v.y0 - iy
            : iy > v.y1 + EPS
              ? iy - v.y1
              : 0;
        if (hGap <= extendTol && vGap <= extendTol) {
          const nx0 = Math.min(h.x0, ix);
          const nx1 = Math.max(h.x1, ix);
          const ny0 = Math.min(v.y0, iy);
          const ny1 = Math.max(v.y1, iy);
          if (
            Math.abs(nx0 - h.x0) > EPS ||
            Math.abs(nx1 - h.x1) > EPS ||
            Math.abs(ny0 - v.y0) > EPS ||
            Math.abs(ny1 - v.y1) > EPS
          ) {
            h.x0 = nx0;
            h.x1 = nx1;
            v.y0 = ny0;
            v.y1 = ny1;
            extended++;
            changed = true;
          }
        }
      }
    }
    if (!changed) break;
  }
  return { segs: [...horiz, ...vert], extended };
}

/** 在已相交的 H/V 交点处打断，保留 T/十字节点 */
function splitAtCrossings(
  segs: WallSeg[],
  snapTol: number
): { segs: WallSeg[]; splits: number } {
  const horiz = segs.filter(isH);
  const vert = segs.filter(isV);

  const uniqSorted = (vals: number[]) => {
    const s = [...vals].sort((a, b) => a - b);
    const out: number[] = [];
    for (const v of s) {
      if (!out.length || Math.abs(v - out[out.length - 1]) > snapTol * 0.25)
        out.push(v);
      else out[out.length - 1] = (out[out.length - 1] + v) / 2;
    }
    return out;
  };

  const out: WallSeg[] = [];
  let splits = 0;

  for (const h of horiz) {
    const xs = [h.x0, h.x1];
    for (const v of vert) {
      const ix = v.x0;
      if (ix < h.x0 - snapTol || ix > h.x1 + snapTol) continue;
      if (h.y0 < v.y0 - snapTol || h.y0 > v.y1 + snapTol) continue;
      xs.push(ix);
    }
    const pts = uniqSorted(xs);
    if (pts.length > 2) splits += pts.length - 2;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      if (b - a < EPS) continue;
      out.push({ x0: a, y0: h.y0, x1: b, y1: h.y0 });
    }
  }

  for (const v of vert) {
    const ys = [v.y0, v.y1];
    for (const h of horiz) {
      const iy = h.y0;
      if (iy < v.y0 - snapTol || iy > v.y1 + snapTol) continue;
      if (v.x0 < h.x0 - snapTol || v.x0 > h.x1 + snapTol) continue;
      ys.push(iy);
    }
    const pts = uniqSorted(ys);
    if (pts.length > 2) splits += pts.length - 2;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      if (b - a < EPS) continue;
      out.push({ x0: v.x0, y0: a, x1: v.x0, y1: b });
    }
  }

  return { segs: out, splits };
}

function removeShortAndDup(
  segs: WallSeg[],
  minLen: number,
  snapTol: number
): { segs: WallSeg[]; removedShort: number; removedDup: number } {
  let removedShort = 0;
  let removedDup = 0;
  const kept: WallSeg[] = [];
  const seen = new Set<string>();
  const q = (v: number) => Math.round(v / Math.max(1, snapTol * 0.5));
  for (const s of segs) {
    const len = Math.hypot(s.x1 - s.x0, s.y1 - s.y0);
    if (len < minLen) {
      removedShort++;
      continue;
    }
    const n = normalizeOrtho(s);
    if (!n) continue;
    const key = isH(n)
      ? `h:${q(n.y0)}:${q(n.x0)}:${q(n.x1)}`
      : `v:${q(n.x0)}:${q(n.y0)}:${q(n.y1)}`;
    if (seen.has(key)) {
      removedDup++;
      continue;
    }
    seen.add(key);
    kept.push(n);
  }
  return { segs: kept, removedShort, removedDup };
}

/**
 * 对已正交（建议先经 collapseDoubleLines）的墙中线做闭合清理。
 */
export function cleanupWallSegments(
  input: WallSeg[],
  opts: WallCleanupOptions = {}
): { segs: WallSeg[]; report: WallCleanupReport } {
  const snapTol = opts.snapTol ?? 50;
  const extendTol = opts.extendTol ?? 2000;
  const minLen = opts.minLen ?? 80;
  /** 共线缝可桥接；过大易把门洞焊死，默认上限 600mm（CAD 碎缝常见 100–500） */
  const collinearJoin = Math.max(snapTol, Math.min(600, extendTol * 0.3));

  const before = input.length;
  let segs: WallSeg[] = [];
  for (const s of input) {
    const n = normalizeOrtho(s);
    if (n) segs.push(n);
  }

  // 吸附 → 共线桥接 → 正交延伸 → 悬空端点强吸 → 交点打断 → 去短/重
  // 打断后禁止共线合并，否则抹掉 T 接。
  segs = snapAxes(segs, snapTol);
  segs = mergeCollinear(segs, snapTol, collinearJoin);
  const ext1 = extendOrthoJoints(segs, extendTol);
  segs = mergeCollinear(ext1.segs, snapTol, collinearJoin);
  const dang = snapDanglingEnds(segs, extendTol, snapTol);
  segs = dang.segs;
  const ext2 = extendOrthoJoints(segs, extendTol);
  segs = ext2.segs;
  const split = splitAtCrossings(segs, snapTol);
  segs = split.segs;
  const pruned = removeShortAndDup(segs, minLen, snapTol);
  segs = pruned.segs;

  return {
    segs,
    report: {
      before,
      after: segs.length,
      extended: ext1.extended + ext2.extended + dang.snapped,
      splits: split.splits,
      removedShort: pruned.removedShort,
      removedDup: pruned.removedDup,
    },
  };
}
