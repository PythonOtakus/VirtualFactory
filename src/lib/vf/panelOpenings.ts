import {
  isCleanroomWindowItem,
  isPassBoxItem,
  itemCorners,
  itemFootprintsOverlap,
} from "./items";
import type { VfItem } from "./types";

/** 彩钢板局部坐标系里的矩形洞口。x 为水平，z 为竖向。 */
export type PanelOpening = {
  id: string;
  isPassBox: boolean;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
};

const EDGE_MARGIN = 0.5;

function uniqueSorted(values: number[]): number[] {
  return [...new Set(values.map((value) => Number(value.toFixed(4))))].sort(
    (a, b) => a - b
  );
}

/**
 * 找出与彩钢板重叠的观察窗/传递窗，并把它们换算成彩钢板局部坐标洞口。
 * 只用于视觉开洞，不改变项目数据或碰撞规则。
 */
export function getPanelOpenings(
  panel: VfItem,
  items: VfItem[]
): PanelOpening[] {
  const panelHeight = Math.max(1, panel.height);
  const halfWidth = Math.max(0.5, panel.width) / 2;
  const panelElevation = panel.elevation ?? 0;
  const cos = Math.cos(panel.rotation);
  const sin = Math.sin(panel.rotation);
  const openings: PanelOpening[] = [];

  for (const item of items) {
    if (item.id === panel.id) continue;
    if (!isCleanroomWindowItem(item) && !isPassBoxItem(item)) continue;
    if (
      !itemFootprintsOverlap(
        panel,
        item,
        0
      )
    ) {
      continue;
    }
    const openingElevation = item.elevation ?? 0;
    const z0 = Math.max(0, openingElevation - panelElevation);
    const z1 = Math.min(panelHeight, openingElevation + item.height - panelElevation);
    if (z1 - z0 < 1) continue;

    const corners = itemCorners(item);
    const localXs = corners.map((point) => {
      const dx = point.x - panel.x;
      const dz = point.y - panel.y;
      return cos * dx - sin * dz;
    });
    const rawX0 = Math.max(-halfWidth, Math.min(...localXs));
    const rawX1 = Math.min(halfWidth, Math.max(...localXs));
    if (rawX1 - rawX0 < 1) continue;

    const x0 = Math.max(-halfWidth, rawX0 - EDGE_MARGIN);
    const x1 = Math.min(halfWidth, rawX1 + EDGE_MARGIN);
    if (x1 - x0 < 1) continue;

    openings.push({
      id: item.id,
      isPassBox: isPassBoxItem(item),
      x0,
      x1,
      z0: Math.max(0, z0 - EDGE_MARGIN),
      z1: Math.min(panelHeight, z1 + EDGE_MARGIN),
    });
  }
  return openings;
}

/** 用于面板网格切块的局部边界；导出给 Three.js 构建器复用。 */
export function openingGridBounds(
  panelWidth: number,
  panelHeight: number,
  openings: PanelOpening[]
): { xs: number[]; zs: number[] } {
  const halfWidth = panelWidth / 2;
  const xs = uniqueSorted([
    -halfWidth,
    halfWidth,
    ...openings.flatMap((opening) => [opening.x0, opening.x1]),
  ]);
  const zs = uniqueSorted([
    0,
    panelHeight,
    ...openings.flatMap((opening) => [opening.z0, opening.z1]),
  ]);
  return { xs, zs };
}

export function isInsideOpening(
  opening: PanelOpening,
  x: number,
  z: number
): boolean {
  return x > opening.x0 && x < opening.x1 && z > opening.z0 && z < opening.z1;
}
