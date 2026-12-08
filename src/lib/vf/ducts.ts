import type { VfItem } from "./types";

/**
 * 参数化矩形风管变径。
 *
 * 局部坐标：
 * - X：风管轴线/长度
 * - Y：竖直方向/断面高度
 * - Z：平面方向/断面宽度
 *
 * 入口在 X 负端，出口在 X 正端；入口中心为局部原点，
 * 出口可通过 offsetWidth（Z 向）和 offsetHeight（Y 向）偏心。
 */

export const DUCT_REDUCER_CATALOG_ID = "duct-reducer";
export const DUCT_REDUCER_CONCENTRIC_ID =
  "cleanroom-05-reducer-concentric";
export const DUCT_REDUCER_ECCENTRIC_ID =
  "cleanroom-05-reducer-eccentric";

export type DuctReducerSpec = {
  /** 风管轴线长度，画布单位 */
  length: number;
  /** 入口断面宽（局部 Z），画布单位 */
  inletWidth: number;
  /** 入口断面高（局部 Y），画布单位 */
  inletHeight: number;
  /** 出口断面宽（局部 Z），画布单位 */
  outletWidth: number;
  /** 出口断面高（局部 Y），画布单位 */
  outletHeight: number;
  /** 出口相对入口的 Z 向偏心，画布单位 */
  offsetWidth: number;
  /** 出口相对入口的 Y 向偏心，画布单位 */
  offsetHeight: number;
  /** 外包尺寸，用于 2D 足迹和属性摘要 */
  width: number;
  depth: number;
  height: number;
  /** 几何在局部 Z / Y 方向的平移，使外包盒居中/落地 */
  widthShift: number;
  heightShift: number;
};

export function isDuctReducerAssetId(assetId?: string | null): boolean {
  return (
    assetId === DUCT_REDUCER_CONCENTRIC_ID ||
    assetId === DUCT_REDUCER_ECCENTRIC_ID
  );
}

export function isDuctReducerItem(
  item: Pick<VfItem, "catalogId" | "assetId" | "params">
): boolean {
  if (item.catalogId === DUCT_REDUCER_CATALOG_ID) return true;
  if (isDuctReducerAssetId(item.assetId)) return true;
  const params = item.params;
  return Boolean(
    params &&
      (params.ductLength !== undefined ||
        params.ductInletWidth !== undefined ||
        params.ductInletHeight !== undefined ||
        params.ductOutletWidth !== undefined ||
        params.ductOutletHeight !== undefined)
  );
}

export function getDuctReducerSpec(
  item: Pick<VfItem, "width" | "depth" | "height" | "assetId" | "params">
): DuctReducerSpec {
  const params = item.params ?? {};
  const eccentric = item.assetId === DUCT_REDUCER_ECCENTRIC_ID;
  const length = Math.max(1, params.ductLength ?? item.width);
  const inletWidth = Math.max(1, params.ductInletWidth ?? item.depth);
  const inletHeight = Math.max(1, params.ductInletHeight ?? item.height);
  const outletWidth = Math.max(
    1,
    params.ductOutletWidth ?? inletWidth / 2
  );
  const outletHeight = Math.max(
    1,
    params.ductOutletHeight ?? inletHeight / 2
  );
  const offsetWidth = params.ductOffsetWidth ?? 0;
  const offsetHeight =
    params.ductOffsetHeight ??
    (eccentric ? -(inletHeight - outletHeight) / 2 : 0);

  const minWidth = Math.min(
    -inletWidth / 2,
    offsetWidth - outletWidth / 2
  );
  const maxWidth = Math.max(
    inletWidth / 2,
    offsetWidth + outletWidth / 2
  );
  const minHeight = Math.min(
    -inletHeight / 2,
    offsetHeight - outletHeight / 2
  );
  const maxHeight = Math.max(
    inletHeight / 2,
    offsetHeight + outletHeight / 2
  );

  return {
    length,
    inletWidth,
    inletHeight,
    outletWidth,
    outletHeight,
    offsetWidth,
    offsetHeight,
    width: length,
    depth: maxWidth - minWidth,
    height: maxHeight - minHeight,
    widthShift: -(minWidth + maxWidth) / 2,
    heightShift: -minHeight,
  };
}

/** 把当前几何规格写回完整参数，避免只改一个字段时其余字段随尺寸漂移。 */
export function ductReducerParams(
  spec: DuctReducerSpec
): NonNullable<VfItem["params"]> {
  return {
    ductLength: spec.length,
    ductInletWidth: spec.inletWidth,
    ductInletHeight: spec.inletHeight,
    ductOutletWidth: spec.outletWidth,
    ductOutletHeight: spec.outletHeight,
    ductOffsetWidth: spec.offsetWidth,
    ductOffsetHeight: spec.offsetHeight,
  };
}
