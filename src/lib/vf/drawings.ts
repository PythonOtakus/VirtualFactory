import { itemHalfExtent } from "./items";
import { openingSegment, wallLength, wallSegments } from "./openings";
import { getMaterialDef } from "./materials";
import { formatArea, unitsToMm } from "./units";
import type { VfItem, VfOpening, VfProject, VfWall } from "./types";

const PAGE_WIDTH = 420;
const PAGE_HEIGHT = 297;
const PAGE_MARGIN = 12;
const TITLE_HEIGHT = 34;
const PLAN_TOP = PAGE_MARGIN;
const PLAN_BOTTOM = PAGE_HEIGHT - TITLE_HEIGHT - PAGE_MARGIN;
const MAX_SCALE = 0.08;
const PLAN_PADDING = 600;

type Bounds = {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
};

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function round(value: number): number {
  return Math.round(value);
}

function planBounds(project: VfProject): Bounds {
  const xs: number[] = [];
  const ys: number[] = [];
  for (const wall of project.walls) {
    xs.push(unitsToMm(wall.x1), unitsToMm(wall.x2));
    ys.push(unitsToMm(wall.y1), unitsToMm(wall.y2));
  }
  for (const item of project.items) {
    const half = itemHalfExtent(item, item.rotation);
    xs.push(
      unitsToMm(item.x - half.halfX),
      unitsToMm(item.x + half.halfX)
    );
    ys.push(
      unitsToMm(item.y - half.halfY),
      unitsToMm(item.y + half.halfY)
    );
  }
  for (const room of project.rooms) {
    for (const point of room.polygon) {
      xs.push(unitsToMm(point.x));
      ys.push(unitsToMm(point.y));
    }
  }
  if (xs.length === 0 || ys.length === 0) {
    return {
      minX: 0,
      minY: 0,
      maxX: 4000,
      maxY: 3000,
      width: 4000,
      height: 3000,
    };
  }
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const maxX = Math.max(...xs);
  const maxY = Math.max(...ys);
  return {
    minX,
    minY,
    maxX,
    maxY,
    width: Math.max(1, maxX - minX),
    height: Math.max(1, maxY - minY),
  };
}

function itemLabel(item: VfItem): string {
  const name = item.name.trim() || "家具";
  return name.length > 10 ? `${name.slice(0, 10)}…` : name;
}

function openingLabel(opening: VfOpening): string {
  const prefix = opening.kind === "door" ? "M" : "C";
  return `${prefix}${round(unitsToMm(opening.width))}`;
}

function buildOpeningMarkup(
  project: VfProject,
  wall: VfWall,
  opening: VfOpening,
  scale: number
): string {
  const segment = openingSegment(wall, opening);
  if (!segment) return "";
  const x1 = unitsToMm(segment.x1);
  const y1 = unitsToMm(segment.y1);
  const x2 = unitsToMm(segment.x2);
  const y2 = unitsToMm(segment.y2);
  const length = Math.hypot(x2 - x1, y2 - y1);
  if (length < 1) return "";
  const ux = (x2 - x1) / length;
  const uy = (y2 - y1) / length;
  const nx = -uy;
  const ny = ux;
  const thickness =
    wall.thickness !== undefined
      ? unitsToMm(wall.thickness)
      : project.meta.wallThickness;
  const midX = (x1 + x2) / 2;
  const midY = (y1 + y2) / 2;
  const labelSize = 2 / scale;
  const label = `<text x="${midX + nx * 180}" y="${midY + ny * 180}" text-anchor="middle" font-size="${labelSize}" fill="#64748b">${openingLabel(
    opening
  )}</text>`;

  if (opening.kind === "window") {
    const offset = Math.max(20, thickness / 4);
    return `<g stroke="#64748b" stroke-width="0.2" vector-effect="non-scaling-stroke">
      <line x1="${x1 + nx * offset}" y1="${y1 + ny * offset}" x2="${
        x2 + nx * offset
      }" y2="${y2 + ny * offset}" />
      <line x1="${x1 - nx * offset}" y1="${y1 - ny * offset}" x2="${
        x2 - nx * offset
      }" y2="${y2 - ny * offset}" />
    </g>${label}`;
  }

  const hingeAtStart = opening.hinge !== "end";
  const hingeX = hingeAtStart ? x1 : x2;
  const hingeY = hingeAtStart ? y1 : y2;
  const otherX = hingeAtStart ? x2 : x1;
  const otherY = hingeAtStart ? y2 : y1;
  const swing = opening.swing === "out" ? -1 : 1;
  const leafX = hingeX + nx * length * swing;
  const leafY = hingeY + ny * length * swing;
  const sweep = swing > 0 ? 1 : 0;
  return `<g fill="none" stroke="#64748b" stroke-width="0.2" vector-effect="non-scaling-stroke">
    <line x1="${hingeX}" y1="${hingeY}" x2="${leafX}" y2="${leafY}" />
    <path d="M ${otherX} ${otherY} A ${length} ${length} 0 0 ${sweep} ${leafX} ${leafY}" stroke="#cbd5e1" stroke-width="0.15" />
  </g>${label}`;
}

export function buildPlanSvg(project: VfProject): string {
  const contentBounds = planBounds(project);
  const bounds: Bounds = {
    minX: contentBounds.minX - PLAN_PADDING,
    minY: contentBounds.minY - PLAN_PADDING,
    maxX: contentBounds.maxX + PLAN_PADDING,
    maxY: contentBounds.maxY + PLAN_PADDING,
    width: contentBounds.width + PLAN_PADDING * 2,
    height: contentBounds.height + PLAN_PADDING * 2,
  };
  const availableWidth = PAGE_WIDTH - PAGE_MARGIN * 2;
  const availableHeight = PLAN_BOTTOM - PLAN_TOP;
  const scale = Math.min(
    availableWidth / bounds.width,
    availableHeight / bounds.height,
    MAX_SCALE
  );
  const drawWidth = bounds.width * scale;
  const drawHeight = bounds.height * scale;
  const offsetX = PAGE_MARGIN + (availableWidth - drawWidth) / 2;
  const offsetY = PLAN_TOP + (availableHeight - drawHeight) / 2;
  const titleX = PAGE_WIDTH - PAGE_MARGIN - 150;
  const titleY = PAGE_HEIGHT - PAGE_MARGIN - TITLE_HEIGHT;
  const scaleLabel = `1:${Math.max(1, Math.round(1 / scale))}`;
  const date = new Date().toLocaleDateString("zh-CN");
  const walls = new Map(project.walls.map((wall) => [wall.id, wall] as const));

  const roomMarkup = project.rooms
    .map((room) => {
      if (room.polygon.length < 3) return "";
      const points = room.polygon
        .map(
          (point) =>
            `${unitsToMm(point.x).toFixed(1)},${unitsToMm(point.y).toFixed(1)}`
        )
        .join(" ");
      if (!points) return "";
      const cx =
        room.polygon.reduce((sum, point) => sum + unitsToMm(point.x), 0) /
        room.polygon.length;
      const cy =
        room.polygon.reduce((sum, point) => sum + unitsToMm(point.y), 0) /
        room.polygon.length;
      return `<polygon points="${points}" fill="#f8fafc" stroke="#e2e8f0" stroke-width="0.15" vector-effect="non-scaling-stroke" />
        <text x="${cx}" y="${cy - 90}" text-anchor="middle" font-size="${
          3.2 / scale
        }" fill="#334155">${escapeXml(room.name)}</text>
        <text x="${cx}" y="${cy + 120}" text-anchor="middle" font-size="${
          2.8 / scale
        }" fill="#64748b">${formatArea(room.areaMm2)}</text>`;
    })
    .join("");

  const wallMarkup = project.walls
    .flatMap((wall) =>
      wallSegments(wall, project.openings).map((segment) => {
        const thickness =
          wall.thickness !== undefined
            ? unitsToMm(wall.thickness)
            : project.meta.wallThickness;
        return `<line x1="${unitsToMm(segment.x1)}" y1="${unitsToMm(
          segment.y1
        )}" x2="${unitsToMm(segment.x2)}" y2="${unitsToMm(
          segment.y2
        )}" stroke="#111827" stroke-width="${thickness}" stroke-linecap="square" />`;
      })
    )
    .join("");

  const openingsMarkup = project.openings
    .map((opening) => {
      const wall = walls.get(opening.wallId);
      return wall ? buildOpeningMarkup(project, wall, opening, scale) : "";
    })
    .join("");

  const itemMarkup = project.items
    .map((item) => {
      const cx = unitsToMm(item.x);
      const cy = unitsToMm(item.y);
      const width = unitsToMm(item.width);
      const depth = unitsToMm(item.depth);
      const degrees = (item.rotation * 180) / Math.PI;
      return `<g transform="translate(${cx} ${cy}) rotate(${degrees})">
        <rect x="${-width / 2}" y="${-depth / 2}" width="${width}" height="${depth}" fill="#f1f5f9" stroke="#475569" stroke-width="0.18" vector-effect="non-scaling-stroke" />
      </g>
      <text x="${cx}" y="${cy}" text-anchor="middle" font-size="${
        2.2 / scale
      }" fill="#334155">${escapeXml(itemLabel(item))}</text>`;
    })
    .join("");

  const lightMarkup = project.lights
    .map((light) => {
      const cx = unitsToMm(light.x);
      const cy = unitsToMm(light.y);
      if (light.kind === "area") {
        const width = unitsToMm(light.width);
        const depth = unitsToMm(light.depth);
        const degrees = (light.rotation * 180) / Math.PI;
        return `<g transform="translate(${cx} ${cy}) rotate(${degrees})">
          <rect x="${-width / 2}" y="${-depth / 2}" width="${width}" height="${depth}" fill="${light.color}33" stroke="${light.color}" stroke-width="0.2" vector-effect="non-scaling-stroke" />
          <text x="0" y="0" text-anchor="middle" font-size="${
            2 / scale
          }" fill="#475569">A</text>
        </g>`;
      }
      const radius = light.kind === "spot" ? 180 : 140;
      return `<g>
        <circle cx="${cx}" cy="${cy}" r="${radius}" fill="${light.color}33" stroke="${light.color}" stroke-width="0.2" vector-effect="non-scaling-stroke" />
        <text x="${cx}" y="${cy}" text-anchor="middle" font-size="${
          2 / scale
        }" fill="#475569">${light.kind === "point" ? "L" : "S"}</text>
      </g>`;
    })
    .join("");

  const dimensionY = contentBounds.maxY + 380;
  const dimensionX = contentBounds.maxX + 380;
  const dimensionMarkup = `
    <g stroke="#334155" stroke-width="0.18" vector-effect="non-scaling-stroke">
      <line x1="${contentBounds.minX}" y1="${dimensionY}" x2="${contentBounds.maxX}" y2="${dimensionY}" />
      <line x1="${contentBounds.minX}" y1="${dimensionY - 80}" x2="${contentBounds.minX}" y2="${dimensionY + 80}" />
      <line x1="${contentBounds.maxX}" y1="${dimensionY - 80}" x2="${contentBounds.maxX}" y2="${dimensionY + 80}" />
      <line x1="${dimensionX}" y1="${contentBounds.minY}" x2="${dimensionX}" y2="${contentBounds.maxY}" />
      <line x1="${dimensionX - 80}" y1="${contentBounds.minY}" x2="${dimensionX + 80}" y2="${contentBounds.minY}" />
      <line x1="${dimensionX - 80}" y1="${contentBounds.maxY}" x2="${dimensionX + 80}" y2="${contentBounds.maxY}" />
    </g>
    <text x="${(contentBounds.minX + contentBounds.maxX) / 2}" y="${
      dimensionY + 190
    }" text-anchor="middle" font-size="${2.6 / scale}" fill="#334155">${round(
      contentBounds.width
    )} mm</text>
    <text x="${dimensionX + 190}" y="${
      (contentBounds.minY + contentBounds.maxY) / 2
    }" text-anchor="middle" font-size="${
      2.6 / scale
    }" fill="#334155" transform="rotate(-90 ${dimensionX + 190} ${
      (contentBounds.minY + contentBounds.maxY) / 2
    })">${round(contentBounds.height)} mm</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${PAGE_WIDTH}mm" height="${PAGE_HEIGHT}mm" viewBox="0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}" font-family="Microsoft YaHei, Noto Sans SC, sans-serif">
    <rect width="${PAGE_WIDTH}" height="${PAGE_HEIGHT}" fill="#ffffff" />
    <g transform="translate(${offsetX - bounds.minX * scale} ${
      offsetY - bounds.minY * scale
    }) scale(${scale})">
      ${roomMarkup}
      ${wallMarkup}
      ${openingsMarkup}
      ${itemMarkup}
      ${lightMarkup}
      ${dimensionMarkup}
    </g>
    <g>
      <rect x="${titleX}" y="${titleY}" width="150" height="${TITLE_HEIGHT}" fill="#ffffff" stroke="#111827" stroke-width="0.3" />
      <text x="${titleX + 4}" y="${titleY + 8}" font-size="4.5" font-weight="700" fill="#111827">VirtualFactory</text>
      <text x="${titleX + 4}" y="${titleY + 14.5}" font-size="3.2" fill="#334155">平面布置图</text>
      <text x="${titleX + 4}" y="${titleY + 20.5}" font-size="2.8" fill="#334155">${escapeXml(
        project.name || "未命名"
      )}</text>
      <text x="${titleX + 4}" y="${titleY + 26.5}" font-size="2.2" fill="#64748b">楼层 ${escapeXml(
        project.meta.floorName
      )} · 比例 ${scaleLabel} · ${date}</text>
      <text x="${titleX + 4}" y="${titleY + 31.5}" font-size="2.2" fill="#64748b">图纸尺寸 A3 · 单位 mm</text>
    </g>
  </svg>`;
}

export function buildPlanPrintHtml(project: VfProject): string {
  const svg = buildPlanSvg(project);
  const title = escapeXml(`${project.name || "未命名"} · 平面布置图`);
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  <style>
    @page { size: A3 landscape; margin: 0; }
    * { box-sizing: border-box; }
    body { margin: 0; background: #e5e7eb; color: #111827; font-family: "Microsoft YaHei", "Noto Sans SC", sans-serif; }
    .bar { display: flex; align-items: center; gap: 12px; padding: 10px 16px; background: #111827; color: #e5e7eb; font-size: 13px; }
    .bar button { border: 1px solid #4c8dff; border-radius: 4px; background: #1b2b42; color: #cfe0ff; padding: 6px 12px; cursor: pointer; }
    .bar button:hover { background: #20344f; }
    .sheet { width: 420mm; height: 297mm; margin: 12px auto; background: #fff; box-shadow: 0 8px 30px rgba(0,0,0,.25); }
    .sheet svg { display: block; width: 100%; height: 100%; }
    @media print {
      body { background: #fff; }
      .bar { display: none; }
      .sheet { width: auto; height: auto; margin: 0; box-shadow: none; }
    }
  </style>
</head>
<body>
  <div class="bar">
    <button onclick="window.print()">打印 / 保存 PDF</button>
    <span>在浏览器打印窗口中选择“另存为 PDF”，纸张 A3 横向。</span>
  </div>
  <div class="sheet">${svg}</div>
</body>
</html>`;
}

export type ElevationSheet = {
  wallId: string;
  name: string;
  svg: string;
};

function sheetTitleBlock(
  project: VfProject,
  title: string,
  subtitle: string,
  scaleLabel: string,
  note: string
): string {
  const titleX = PAGE_WIDTH - PAGE_MARGIN - 150;
  const titleY = PAGE_HEIGHT - PAGE_MARGIN - TITLE_HEIGHT;
  const date = new Date().toLocaleDateString("zh-CN");
  return `<g>
    <rect x="${titleX}" y="${titleY}" width="150" height="${TITLE_HEIGHT}" fill="#ffffff" stroke="#111827" stroke-width="0.3" />
    <text x="${titleX + 4}" y="${titleY + 8}" font-size="4.5" font-weight="700" fill="#111827">VirtualFactory</text>
    <text x="${titleX + 4}" y="${titleY + 14.5}" font-size="3.2" fill="#334155">${escapeXml(
      title
    )}</text>
    <text x="${titleX + 4}" y="${titleY + 20.5}" font-size="2.8" fill="#334155">${escapeXml(
      project.name || "未命名"
    )}</text>
    <text x="${titleX + 4}" y="${titleY + 26.5}" font-size="2.2" fill="#64748b">${escapeXml(
      subtitle
    )} · 比例 ${scaleLabel}</text>
    <text x="${titleX + 4}" y="${titleY + 31.5}" font-size="2.2" fill="#64748b">${escapeXml(
      note
    )} · ${date}</text>
  </g>`;
}

function buildElevationSheet(
  project: VfProject,
  wall: VfWall,
  index: number
): ElevationSheet {
  const wallName = `墙 ${index + 1}`;
  const lengthMm = Math.max(1, unitsToMm(wallLength(wall)));
  const heightMm = Math.max(
    1,
    wall.height !== undefined
      ? unitsToMm(wall.height)
      : project.meta.floorHeight
  );
  const material = getMaterialDef(wall.materialId ?? project.finishes.wall);
  const availableWidth = PAGE_WIDTH - PAGE_MARGIN * 2 - 24;
  const availableHeight = PAGE_HEIGHT - TITLE_HEIGHT - PAGE_MARGIN * 2 - 30;
  const scale = Math.max(
    0.002,
    Math.min(
      availableWidth / lengthMm,
      availableHeight / (heightMm + 700),
      MAX_SCALE
    )
  );
  const drawWidth = lengthMm * scale;
  const drawHeight = heightMm * scale;
  const offsetX =
    PAGE_MARGIN + 44 + (availableWidth - drawWidth) / 2;
  const offsetY =
    PAGE_MARGIN + 10 + (availableHeight - drawHeight) / 2;
  const scaleLabel = `1:${Math.max(1, Math.round(1 / scale))}`;

  const openings = project.openings
    .filter((opening) => opening.wallId === wall.id)
    .map((opening) => {
      const widthMm = unitsToMm(opening.width);
      const openingHeightMm = unitsToMm(opening.height);
      const sillMm = unitsToMm(opening.sill);
      const centerMm = unitsToMm(opening.offset);
      const x = centerMm - widthMm / 2;
      const bottom = heightMm - sillMm;
      const top = bottom - openingHeightMm;
      const label = `${opening.kind === "door" ? "M" : "C"}${round(
        widthMm
      )}×${round(openingHeightMm)}`;
      const labelY = Math.max(60, top - 80);
      if (opening.kind === "window") {
        const mullions = Math.max(0, Math.floor(opening.mullions ?? 0));
        const mullionMarkup = Array.from({ length: mullions }, (_, mullion) => {
          const mx = x + (widthMm * (mullion + 1)) / (mullions + 1);
          return `<line x1="${mx}" y1="${top}" x2="${mx}" y2="${bottom}" stroke="#64748b" stroke-width="0.18" vector-effect="non-scaling-stroke" />`;
        }).join("");
        return `<g>
          <rect x="${x}" y="${top}" width="${widthMm}" height="${openingHeightMm}" fill="#e0f2fe" stroke="#334155" stroke-width="0.22" vector-effect="non-scaling-stroke" />
          ${
            opening.frame !== false
              ? `<rect x="${x + 40}" y="${top + 40}" width="${Math.max(
                  0,
                  widthMm - 80
                )}" height="${Math.max(
                  0,
                  openingHeightMm - 80
                )}" fill="none" stroke="#64748b" stroke-width="0.18" vector-effect="non-scaling-stroke" />`
              : ""
          }
          ${mullionMarkup}
          <text x="${centerMm}" y="${labelY}" text-anchor="middle" font-size="${
            2.2 / scale
          }" fill="#334155">${label} · 窗台 ${round(sillMm)}</text>
        </g>`;
      }
      return `<g>
        <rect x="${x}" y="${top}" width="${widthMm}" height="${openingHeightMm}" fill="#f8fafc" stroke="#334155" stroke-width="0.22" vector-effect="non-scaling-stroke" />
        ${
          opening.frame !== false
            ? `<rect x="${x + 40}" y="${top + 40}" width="${Math.max(
                0,
                widthMm - 80
              )}" height="${Math.max(
                0,
                openingHeightMm - 80
              )}" fill="none" stroke="#64748b" stroke-width="0.18" vector-effect="non-scaling-stroke" />`
            : ""
        }
        <line x1="${x + widthMm * 0.1}" y1="${bottom - 20}" x2="${
          x + widthMm * 0.9
        }" y2="${top + 20}" stroke="#94a3b8" stroke-width="0.18" vector-effect="non-scaling-stroke" />
        <text x="${centerMm}" y="${labelY}" text-anchor="middle" font-size="${
          2.2 / scale
        }" fill="#334155">${label} · 门槛 ${round(sillMm)}</text>
      </g>`;
    })
    .join("");

  const dimensionMarkup = `
    <g stroke="#334155" stroke-width="0.18" vector-effect="non-scaling-stroke">
      <line x1="0" y1="${heightMm + 220}" x2="${lengthMm}" y2="${
        heightMm + 220
      }" />
      <line x1="0" y1="${heightMm + 140}" x2="0" y2="${
        heightMm + 300
      }" />
      <line x1="${lengthMm}" y1="${heightMm + 140}" x2="${lengthMm}" y2="${
        heightMm + 300
      }" />
      <line x1="-260" y1="0" x2="-260" y2="${heightMm}" />
      <line x1="-340" y1="0" x2="-180" y2="0" />
      <line x1="-340" y1="${heightMm}" x2="-180" y2="${heightMm}" />
    </g>
    <text x="${lengthMm / 2}" y="${
      heightMm + 380
    }" text-anchor="middle" font-size="${2.5 / scale}" fill="#334155">总长 ${round(
      lengthMm
    )} mm</text>
    <text x="${-460}" y="${heightMm / 2}" text-anchor="middle" font-size="${
      2.5 / scale
    }" fill="#334155" transform="rotate(-90 -460 ${
      heightMm / 2
    })">层高 ${round(heightMm)} mm</text>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${PAGE_WIDTH}mm" height="${PAGE_HEIGHT}mm" viewBox="0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}" font-family="Microsoft YaHei, Noto Sans SC, sans-serif">
    <rect width="${PAGE_WIDTH}" height="${PAGE_HEIGHT}" fill="#ffffff" />
    <g transform="translate(${offsetX} ${offsetY}) scale(${scale})">
      <rect x="0" y="0" width="${lengthMm}" height="${heightMm}" fill="${material.color}" fill-opacity="0.18" stroke="#111827" stroke-width="0.3" vector-effect="non-scaling-stroke" />
      ${openings}
      <text x="${lengthMm / 2}" y="${
        heightMm / 2
      }" text-anchor="middle" font-size="${4 / scale}" fill="#64748b" fill-opacity="0.65">${wallName}</text>
      <text x="${lengthMm / 2}" y="${
        heightMm - 100
      }" text-anchor="middle" font-size="${2.2 / scale}" fill="#64748b">${escapeXml(
        material.name
      )}</text>
      ${dimensionMarkup}
    </g>
    ${sheetTitleBlock(
      project,
      "室内立面图",
      `${wallName} · ${material.name}`,
      scaleLabel,
      "A3 横向 · 单位 mm"
    )}
  </svg>`;
  return { wallId: wall.id, name: `${wallName} 立面图`, svg };
}

export function buildElevationSheets(project: VfProject): ElevationSheet[] {
  return project.walls.map((wall, index) =>
    buildElevationSheet(project, wall, index)
  );
}

export function buildSectionSvg(project: VfProject): string {
  const wallHeight = Math.max(1, project.meta.floorHeight);
  const slabThickness = Math.max(1, project.meta.slabThickness);
  const defaultWallThickness = Math.max(1, project.meta.wallThickness);
  if (project.walls.length === 0) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${PAGE_WIDTH}mm" height="${PAGE_HEIGHT}mm" viewBox="0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}" font-family="Microsoft YaHei, Noto Sans SC, sans-serif">
      <rect width="${PAGE_WIDTH}" height="${PAGE_HEIGHT}" fill="#ffffff" />
      <text x="${PAGE_WIDTH / 2}" y="${PAGE_HEIGHT / 2}" text-anchor="middle" font-size="6" fill="#64748b">暂无墙体，无法生成剖面</text>
      ${sheetTitleBlock(project, "概念剖面图", "A-A 剖面", "—", "A3 横向 · 单位 mm")}
    </svg>`;
  }

  const wallXs: number[] = [];
  const wallYs: number[] = [];
  for (const wall of project.walls) {
    wallXs.push(unitsToMm(wall.x1), unitsToMm(wall.x2));
    wallYs.push(unitsToMm(wall.y1), unitsToMm(wall.y2));
  }
  const minWallX = Math.min(...wallXs);
  const maxWallX = Math.max(...wallXs);
  const minWallY = Math.min(...wallYs);
  const maxWallY = Math.max(...wallYs);
  const cutY = (minWallY + maxWallY) / 2;
  const hits: Array<{ x: number; wall: VfWall }> = [];
  for (const wall of project.walls) {
    const x1 = unitsToMm(wall.x1);
    const y1 = unitsToMm(wall.y1);
    const x2 = unitsToMm(wall.x2);
    const y2 = unitsToMm(wall.y2);
    if (Math.abs(y2 - y1) < 1) continue;
    const t = (cutY - y1) / (y2 - y1);
    if (t < 0 || t > 1) continue;
    hits.push({ x: x1 + t * (x2 - x1), wall });
  }
  hits.sort((a, b) => a.x - b.x);
  const uniqueHits = hits.filter(
    (hit, index) => index === 0 || Math.abs(hit.x - hits[index - 1].x) > 30
  );
  const sectionMinX =
    (uniqueHits.length > 0 ? uniqueHits[0].x : minWallX) - 300;
  const sectionMaxX =
    (uniqueHits.length > 0
      ? uniqueHits[uniqueHits.length - 1].x
      : maxWallX) + 300;
  const sectionWidth = Math.max(1, sectionMaxX - sectionMinX);
  const cutSpan =
    uniqueHits.length >= 2
      ? Math.abs(uniqueHits[uniqueHits.length - 1].x - uniqueHits[0].x)
      : sectionMaxX - sectionMinX;
  const sectionHeight = wallHeight + slabThickness * 2 + 500;
  const availableWidth = PAGE_WIDTH - PAGE_MARGIN * 2 - 24;
  const availableHeight = PAGE_HEIGHT - TITLE_HEIGHT - PAGE_MARGIN * 2 - 30;
  const scale = Math.max(
    0.002,
    Math.min(
      availableWidth / sectionWidth,
      availableHeight / sectionHeight,
      MAX_SCALE
    )
  );
  const drawWidth = sectionWidth * scale;
  const drawHeight = sectionHeight * scale;
  const offsetX = PAGE_MARGIN + 30 + (availableWidth - drawWidth) / 2;
  const offsetY = PAGE_MARGIN + 10 + (availableHeight - drawHeight) / 2;
  const scaleLabel = `1:${Math.max(1, Math.round(1 / scale))}`;

  const wallsMarkup = uniqueHits
    .map((hit) => {
      const thickness = Math.max(
        1,
        hit.wall.thickness !== undefined
          ? unitsToMm(hit.wall.thickness)
          : defaultWallThickness
      );
      const wallStartX = unitsToMm(hit.wall.x1);
      const wallStartY = unitsToMm(hit.wall.y1);
      const along = Math.hypot(hit.x - wallStartX, cutY - wallStartY);
      const opening = project.openings.find((candidate) => {
        if (candidate.wallId !== hit.wall.id) return false;
        const center = unitsToMm(candidate.offset);
        return Math.abs(along - center) <= unitsToMm(candidate.width) / 2;
      });
      let openingMarkup = "";
      if (opening) {
        const openingHeight = unitsToMm(opening.height);
        const sill = unitsToMm(opening.sill);
        const bottom = wallHeight - sill;
        const top = bottom - openingHeight;
        openingMarkup = `<rect x="${hit.x - thickness / 2}" y="${top}" width="${thickness}" height="${openingHeight}" fill="#ffffff" stroke="#334155" stroke-width="0.2" vector-effect="non-scaling-stroke" />
          <line x1="${hit.x - thickness / 2}" y1="${top}" x2="${
            hit.x + thickness / 2
          }" y2="${top}" stroke="#64748b" stroke-width="0.18" vector-effect="non-scaling-stroke" />`;
      }
      return `<g>
        <rect x="${hit.x - thickness / 2}" y="0" width="${thickness}" height="${wallHeight}" fill="#e2e8f0" stroke="#334155" stroke-width="0.22" vector-effect="non-scaling-stroke" />
        ${openingMarkup}
      </g>`;
    })
    .join("");

  const roomLabel = project.rooms[0]?.name ?? "室内";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${PAGE_WIDTH}mm" height="${PAGE_HEIGHT}mm" viewBox="0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}" font-family="Microsoft YaHei, Noto Sans SC, sans-serif">
    <defs>
      <pattern id="section-hatch" width="80" height="80" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1="0" y1="0" x2="0" y2="80" stroke="#94a3b8" stroke-width="1.2" />
      </pattern>
    </defs>
    <rect width="${PAGE_WIDTH}" height="${PAGE_HEIGHT}" fill="#ffffff" />
    <g transform="translate(${offsetX} ${offsetY}) scale(${scale})">
      <rect x="${sectionMinX}" y="${wallHeight}" width="${sectionWidth}" height="${slabThickness}" fill="#cbd5e1" stroke="#334155" stroke-width="0.25" vector-effect="non-scaling-stroke" />
      <rect x="${sectionMinX}" y="${-slabThickness}" width="${sectionWidth}" height="${slabThickness}" fill="#cbd5e1" stroke="#334155" stroke-width="0.25" vector-effect="non-scaling-stroke" />
      <rect x="${sectionMinX}" y="${wallHeight}" width="${sectionWidth}" height="${slabThickness}" fill="url(#section-hatch)" opacity="0.5" />
      ${wallsMarkup}
      <text x="${(sectionMinX + sectionMaxX) / 2}" y="${
        wallHeight / 2
      }" text-anchor="middle" font-size="${3.2 / scale}" fill="#64748b">${escapeXml(
        roomLabel
      )}</text>
      <text x="${(sectionMinX + sectionMaxX) / 2}" y="${
        wallHeight + slabThickness + 240
      }" text-anchor="middle" font-size="${2.5 / scale}" fill="#334155">剖切宽度 ${round(
        cutSpan
      )} mm</text>
      <text x="${sectionMinX + 40}" y="${
        wallHeight / 2
      }" text-anchor="middle" font-size="${2.5 / scale}" fill="#334155" transform="rotate(-90 ${
        sectionMinX + 40
      } ${wallHeight / 2})">层高 ${round(wallHeight)} mm</text>
    </g>
    ${sheetTitleBlock(
      project,
      "概念剖面图",
      "A-A 剖面 · 沿建筑中心线",
      scaleLabel,
      "A3 横向 · 单位 mm"
    )}
  </svg>`;
  return svg;
}

export function buildConstructionPrintHtml(project: VfProject): string {
  const sheets = buildElevationSheets(project).map((sheet) => sheet.svg);
  const section = buildSectionSvg(project);
  const pages = [...sheets, section];
  const title = escapeXml(`${project.name || "未命名"} · 立面与剖面图`);
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  <style>
    @page { size: A3 landscape; margin: 0; }
    * { box-sizing: border-box; }
    body { margin: 0; background: #e5e7eb; color: #111827; font-family: "Microsoft YaHei", "Noto Sans SC", sans-serif; }
    .bar { display: flex; align-items: center; gap: 12px; padding: 10px 16px; background: #111827; color: #e5e7eb; font-size: 13px; }
    .bar button { border: 1px solid #4c8dff; border-radius: 4px; background: #1b2b42; color: #cfe0ff; padding: 6px 12px; cursor: pointer; }
    .bar button:hover { background: #20344f; }
    .sheet { width: 420mm; height: 297mm; margin: 12px auto; background: #fff; box-shadow: 0 8px 30px rgba(0,0,0,.25); page-break-after: always; }
    .sheet:last-child { page-break-after: auto; }
    .sheet svg { display: block; width: 100%; height: 100%; }
    @media print {
      body { background: #fff; }
      .bar { display: none; }
      .sheet { width: auto; height: auto; margin: 0; box-shadow: none; }
    }
  </style>
</head>
<body>
  <div class="bar">
    <button onclick="window.print()">打印 / 保存 PDF</button>
    <span>在浏览器打印窗口中选择“另存为 PDF”，纸张 A3 横向；包含 ${pages.length} 张图纸。</span>
  </div>
  ${pages.map((svg) => `<div class="sheet">${svg}</div>`).join("")}
</body>
</html>`;
}
