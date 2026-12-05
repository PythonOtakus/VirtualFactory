import type { CadLayerInfo, CadSegment } from "./types";

/** 明确非墙：机电图层、标注、吊顶等（用户仍可手动勾选） */
const EXCLUDE_RE =
  /duct|hvac|pipe|equ|equip|送风|回风|排风|法兰|阀门|中心线|吊顶|ceiling|dim|尺寸|标注|hatch|defpoints|text|annot|leader|wall_dim/i;

/** 强墙 / 围护 */
const INCLUDE_RE = /wall|墙|壁板|围护|partition|洁净.?壁|金属壁/i;

/** 弱提示：仅在没有任何强墙层时才自动勾选 */
const WEAK_RE = /(?:^|[^a-z])axis(?:$|[^a-z])|轴线|column|柱网/i;

export function scoreLayerName(name: string): {
  score: number;
  reason: string;
} {
  const n = name.trim();
  if (!n || n === "0" || n.toLowerCase() === "defpoints") {
    return { score: -50, reason: "默认层，易混杂非墙线" };
  }
  if (EXCLUDE_RE.test(n)) {
    return { score: -100, reason: "疑似机电/标注/吊顶" };
  }
  if (INCLUDE_RE.test(n)) {
    return { score: 100, reason: "名称像墙/壁板" };
  }
  if (WEAK_RE.test(n)) {
    return { score: 40, reason: "名称像轴线（弱）" };
  }
  return { score: 0, reason: "未识别" };
}

export function buildLayerInfos(
  segments: CadSegment[],
  insertCounts?: Map<string, number>
): CadLayerInfo[] {
  const counts = new Map<string, number>();
  for (const s of segments) {
    counts.set(s.layer, (counts.get(s.layer) ?? 0) + 1);
  }
  if (insertCounts) {
    for (const [name, n] of insertCounts) {
      if (!counts.has(name)) counts.set(name, 0);
      void n;
    }
  }

  type Row = CadLayerInfo & { score: number };
  const rows: Row[] = [];
  for (const [name, segmentCount] of counts) {
    const { score, reason } = scoreLayerName(name);
    rows.push({
      name,
      segmentCount,
      insertCount: insertCounts?.get(name) ?? 0,
      suggested: false,
      reason,
      score,
    });
  }

  rows.sort((a, b) => b.score - a.score || b.segmentCount - a.segmentCount);
  const hasStrong = rows.some((l) => l.score >= 100);
  return rows.map(({ score, ...rest }) => ({
    ...rest,
    suggested: score >= 100 || (!hasStrong && score >= 40),
  }));
}
