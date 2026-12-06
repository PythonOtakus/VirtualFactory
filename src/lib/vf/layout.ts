import { getCatalogDef, type VfCatalogId } from "./catalog";
import { clampItemPosition } from "./items";
import { makeId } from "./types";
import type { VfItem, VfProject } from "./types";

export type VfLayoutStyle = "living" | "bedroom" | "dining";

export const LAYOUT_LABEL: Record<VfLayoutStyle, string> = {
  living: "客厅",
  bedroom: "卧室",
  dining: "餐厅",
};

function createItem(
  catalogId: VfCatalogId,
  x: number,
  y: number,
  rotation = 0,
  overrides: Partial<Pick<VfItem, "width" | "depth" | "height">> = {}
): VfItem {
  const def = getCatalogDef(catalogId);
  return {
    id: makeId(),
    catalogId: def.id,
    name: def.name,
    x,
    y,
    rotation,
    width: overrides.width ?? def.width,
    depth: overrides.depth ?? def.depth,
    height: overrides.height ?? def.height,
    color: def.color,
    accent: def.accent,
    params: def.params ? { ...def.params } : undefined,
  };
}

export function buildLayoutCandidate(
  project: VfProject,
  style: VfLayoutStyle
): VfItem[] {
  const room = project.rooms[0];
  if (!room || room.polygon.length < 3) return [];
  const xs = room.polygon.map((point) => point.x);
  const ys = room.polygon.map((point) => point.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const width = maxX - minX;
  const height = maxY - minY;
  if (width < 80 || height < 80) return [];
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const inset = 10;
  const items: VfItem[] = [];

  if (style === "living") {
    const rugWidth = Math.min(240, Math.max(120, width - 24));
    const rugDepth = Math.min(160, Math.max(80, height - 24));
    items.push(createItem("rug", cx, cy, 0, { width: rugWidth, depth: rugDepth }));
    const sofaDepth = Math.min(90, Math.max(60, height * 0.32));
    items.push(
      createItem("sofa", cx, maxY - inset - sofaDepth / 2, 0, {
        width: Math.min(210, Math.max(120, width - 40)),
        depth: sofaDepth,
      })
    );
    const tvDepth = Math.min(40, Math.max(30, height * 0.16));
    items.push(
      createItem("tv-cabinet", cx, minY + inset + tvDepth / 2, 0, {
        width: Math.min(180, Math.max(100, width - 60)),
        depth: tvDepth,
      })
    );
    items.push(
      createItem(
        "coffee-table",
        cx,
        cy,
        0,
        {
          width: Math.min(120, Math.max(80, width * 0.4)),
          depth: Math.min(60, Math.max(40, height * 0.25)),
        }
      )
    );
  } else if (style === "bedroom") {
    const bedDepth = Math.min(200, Math.max(140, height - 50));
    items.push(
      createItem("bed", cx, maxY - inset - bedDepth / 2, 0, {
        width: Math.min(150, Math.max(120, width - 50)),
        depth: bedDepth,
      })
    );
    items.push(
      createItem("wardrobe", maxX - inset - 30, cy, Math.PI / 2, {
        width: Math.min(200, Math.max(120, height - 40)),
        depth: 60,
      })
    );
    items.push(
      createItem("floor-lamp", minX + 35, minY + 35, 0)
    );
  } else {
    const tableWidth = Math.min(160, Math.max(110, width * 0.55));
    const tableDepth = Math.min(80, Math.max(60, height * 0.3));
    items.push(
      createItem("dining-table", cx, cy, 0, {
        width: tableWidth,
        depth: tableDepth,
      })
    );
    const chairOffsetX = tableWidth * 0.28;
    const chairOffsetY = tableDepth / 2 + 35;
    items.push(
      createItem("chair", cx - chairOffsetX, cy - chairOffsetY, Math.PI),
      createItem("chair", cx + chairOffsetX, cy - chairOffsetY, Math.PI),
      createItem("chair", cx - chairOffsetX, cy + chairOffsetY, 0),
      createItem("chair", cx + chairOffsetX, cy + chairOffsetY, 0)
    );
    items.push(
      createItem("sideboard", cx, minY + inset + 25, 0, {
        width: Math.min(140, Math.max(100, width * 0.5)),
        depth: 45,
      })
    );
  }

  return items.map((item) => ({
    ...item,
    ...clampItemPosition(item, project.walls),
  }));
}
