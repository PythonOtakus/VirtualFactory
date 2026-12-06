import { openingSegment, wallSegments } from "./openings";
import { unitsToMm } from "./units";
import type { VfProject, VfWall } from "./types";

type Point = { x: number; y: number };

const LAYERS = [
  { name: "A-WALL", color: 7 },
  { name: "A-OPEN", color: 4 },
  { name: "A-FURN", color: 3 },
  { name: "A-TEXT", color: 2 },
  { name: "A-DIM", color: 8 },
] as const;

function pair(code: number, value: string | number): string {
  return `${code}\r\n${value}`;
}

function line(layer: string, a: Point, b: Point): string {
  return [
    pair(0, "LINE"),
    pair(8, layer),
    pair(10, a.x.toFixed(2)),
    pair(20, a.y.toFixed(2)),
    pair(30, "0"),
    pair(11, b.x.toFixed(2)),
    pair(21, b.y.toFixed(2)),
    pair(31, "0"),
  ].join("\r\n");
}

function text(
  layer: string,
  at: Point,
  height: number,
  value: string
): string {
  return [
    pair(0, "TEXT"),
    pair(8, layer),
    pair(10, at.x.toFixed(2)),
    pair(20, at.y.toFixed(2)),
    pair(30, "0"),
    pair(40, height.toFixed(2)),
    pair(1, value.replace(/[\r\n]/g, " ")),
  ].join("\r\n");
}

function rectangle(layer: string, points: Point[]): string {
  return points
    .map((point, index) => line(layer, point, points[(index + 1) % points.length]))
    .join("\r\n");
}

function layerTable(): string {
  return [
    pair(0, "SECTION"),
    pair(2, "TABLES"),
    pair(0, "TABLE"),
    pair(2, "LAYER"),
    pair(70, LAYERS.length),
    ...LAYERS.flatMap((layer) => [
      pair(0, "LAYER"),
      pair(2, layer.name),
      pair(70, 0),
      pair(62, layer.color),
      pair(6, "CONTINUOUS"),
    ]),
    pair(0, "ENDTAB"),
    pair(0, "ENDSEC"),
  ].join("\r\n");
}

function wallPolygon(wall: VfWall, thickness: number): Point[] {
  const x1 = unitsToMm(wall.x1);
  const y1 = unitsToMm(wall.y1);
  const x2 = unitsToMm(wall.x2);
  const y2 = unitsToMm(wall.y2);
  const length = Math.hypot(x2 - x1, y2 - y1);
  if (length < 1) return [];
  const nx = (-(y2 - y1) / length) * (thickness / 2);
  const ny = ((x2 - x1) / length) * (thickness / 2);
  return [
    { x: x1 + nx, y: -(y1 + ny) },
    { x: x2 + nx, y: -(y2 + ny) },
    { x: x2 - nx, y: -(y2 - ny) },
    { x: x1 - nx, y: -(y1 - ny) },
  ];
}

function itemPolygon(
  item: VfProject["items"][number]
): Point[] {
  const halfWidth = unitsToMm(item.width) / 2;
  const halfDepth = unitsToMm(item.depth) / 2;
  const cos = Math.cos(item.rotation);
  const sin = Math.sin(item.rotation);
  const cx = unitsToMm(item.x);
  const cy = unitsToMm(item.y);
  return [
    [-halfWidth, -halfDepth],
    [halfWidth, -halfDepth],
    [halfWidth, halfDepth],
    [-halfWidth, halfDepth],
  ].map(([dx, dy]) => ({
    x: cx + dx * cos - dy * sin,
    y: -(cy + dx * sin + dy * cos),
  }));
}

export function buildPlanDxf(project: VfProject): string {
  const entities: string[] = [];
  const defaultThickness = Math.max(1, project.meta.wallThickness);

  for (const wall of project.walls) {
    const thickness =
      wall.thickness !== undefined
        ? Math.max(1, unitsToMm(wall.thickness))
        : defaultThickness;
    for (const segment of wallSegments(wall, project.openings)) {
      const polygon = wallPolygon(
        {
          ...wall,
          x1: segment.x1,
          y1: segment.y1,
          x2: segment.x2,
          y2: segment.y2,
        },
        thickness
      );
      if (polygon.length === 4) {
        entities.push(rectangle("A-WALL", polygon));
      }
    }
  }

  project.openings.forEach((opening, index) => {
    const wall = project.walls.find((candidate) => candidate.id === opening.wallId);
    if (!wall) return;
    const segment = openingSegment(wall, opening);
    if (!segment) return;
    const thickness =
      wall.thickness !== undefined
        ? Math.max(1, unitsToMm(wall.thickness))
        : defaultThickness;
    const x1 = unitsToMm(segment.x1);
    const y1 = unitsToMm(segment.y1);
    const x2 = unitsToMm(segment.x2);
    const y2 = unitsToMm(segment.y2);
    const length = Math.hypot(x2 - x1, y2 - y1);
    if (length < 1) return;
    const nx = (-(y2 - y1) / length) * (thickness / 2);
    const ny = ((x2 - x1) / length) * (thickness / 2);
    entities.push(
      line(
        "A-OPEN",
        { x: x1 + nx, y: -(y1 + ny) },
        { x: x2 + nx, y: -(y2 + ny) }
      ),
      line(
        "A-OPEN",
        { x: x1 - nx, y: -(y1 - ny) },
        { x: x2 - nx, y: -(y2 - ny) }
      )
    );
    if (opening.kind === "window") {
      entities.push(
        line(
          "A-OPEN",
          { x: x1, y: -y1 },
          { x: x2, y: -y2 }
        )
      );
    }
    const label =
      opening.kind === "door"
        ? `DOOR ${Math.round(unitsToMm(opening.width))}`
        : `WINDOW ${Math.round(unitsToMm(opening.width))}`;
    entities.push(
      text(
        "A-TEXT",
        {
          x: (x1 + x2) / 2,
          y: -((y1 + y2) / 2) + thickness + 140,
        },
        90,
        label || `OPEN ${index + 1}`
      )
    );
  });

  project.items.forEach((item) => {
    const polygon = itemPolygon(item);
    entities.push(rectangle("A-FURN", polygon));
    const cx = unitsToMm(item.x);
    const cy = unitsToMm(item.y);
    const label =
      item.catalogId === "imported"
        ? "IMPORTED"
        : item.catalogId.toUpperCase();
    entities.push(text("A-TEXT", { x: cx, y: -cy }, 80, label));
  });

  project.rooms.forEach((room, index) => {
    if (room.polygon.length < 3) return;
    const cx =
      room.polygon.reduce((sum, point) => sum + unitsToMm(point.x), 0) /
      room.polygon.length;
    const cy =
      room.polygon.reduce((sum, point) => sum + unitsToMm(point.y), 0) /
      room.polygon.length;
    entities.push(
      text("A-TEXT", { x: cx, y: -cy }, 120, `ROOM ${index + 1}`)
    );
  });

  const xs: number[] = [];
  const ys: number[] = [];
  for (const wall of project.walls) {
    xs.push(unitsToMm(wall.x1), unitsToMm(wall.x2));
    ys.push(unitsToMm(wall.y1), unitsToMm(wall.y2));
  }
  if (xs.length > 0 && ys.length > 0) {
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const dimensionY = -maxY - 300;
    const dimensionX = maxX + 300;
    entities.push(
      line(
        "A-DIM",
        { x: minX, y: dimensionY },
        { x: maxX, y: dimensionY }
      ),
      line(
        "A-DIM",
        { x: minX, y: dimensionY - 60 },
        { x: minX, y: dimensionY + 60 }
      ),
      line(
        "A-DIM",
        { x: maxX, y: dimensionY - 60 },
        { x: maxX, y: dimensionY + 60 }
      ),
      text(
        "A-DIM",
        { x: (minX + maxX) / 2, y: dimensionY - 180 },
        110,
        `${Math.round(maxX - minX)} mm`
      ),
      line(
        "A-DIM",
        { x: dimensionX, y: -maxY },
        { x: dimensionX, y: -minY }
      ),
      text(
        "A-DIM",
        { x: dimensionX + 180, y: -(minY + maxY) / 2 },
        110,
        `${Math.round(maxY - minY)} mm`
      )
    );
  }

  const header = [
    pair(0, "SECTION"),
    pair(2, "HEADER"),
    pair(9, "$ACADVER"),
    pair(1, "AC1009"),
    pair(9, "$INSUNITS"),
    pair(70, 4),
    pair(0, "ENDSEC"),
  ].join("\r\n");

  return [
    header,
    layerTable(),
    pair(0, "SECTION"),
    pair(2, "ENTITIES"),
    ...entities,
    pair(0, "ENDSEC"),
    pair(0, "EOF"),
  ].join("\r\n");
}
