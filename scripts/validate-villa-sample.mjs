import fs from "node:fs";
import path from "node:path";

const file = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.join(process.cwd(), "public", "samples", "villa-sample.vf.json");
const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
const project =
  parsed.format === "virtual-factory-bundle" ? parsed.project : parsed;
const manifest = JSON.parse(
  fs.readFileSync(
    path.join(process.cwd(), "public", "assets", "realistic", "manifest.json"),
    "utf8"
  )
);
const assetsById = new Map(manifest.assets.map((asset) => [asset.id, asset]));
const problems = [];

const wallLength = (wall) =>
  Math.hypot(wall.x2 - wall.x1, wall.y2 - wall.y1);

for (const opening of project.openings) {
  const wall = project.walls.find((entry) => entry.id === opening.wallId);
  if (!wall) {
    problems.push(`opening ${opening.id}: missing wall ${opening.wallId}`);
    continue;
  }
  const half = opening.width / 2;
  if (opening.offset - half < -0.01 || opening.offset + half > wallLength(wall) + 0.01) {
    problems.push(
      `opening ${opening.id}: ${opening.offset} ± ${half} outside wall ${wall.id} (${wallLength(wall)})`
    );
  }
  if (opening.height + opening.sill > project.meta.floorHeight / 10 + 0.01) {
    problems.push(`opening ${opening.id}: exceeds floor height`);
  }
}

const itemBounds = (item) => {
  const cos = Math.abs(Math.cos(item.rotation));
  const sin = Math.abs(Math.sin(item.rotation));
  const halfX = (cos * item.width + sin * item.depth) / 2;
  const halfY = (sin * item.width + cos * item.depth) / 2;
  return {
    minX: item.x - halfX,
    maxX: item.x + halfX,
    minY: item.y - halfY,
    maxY: item.y + halfY,
  };
};

const overlaps = (a, b) =>
  a.minX < b.maxX - 0.01 &&
  a.maxX > b.minX + 0.01 &&
  a.minY < b.maxY - 0.01 &&
  a.maxY > b.minY + 0.01;

const wallBounds = project.walls.map((wall) => {
  const half = (wall.thickness ?? project.meta.wallThickness) / 2;
  return {
    id: wall.id,
    minX: Math.min(wall.x1, wall.x2) - (wall.x1 === wall.x2 ? half : 0),
    maxX: Math.max(wall.x1, wall.x2) + (wall.x1 === wall.x2 ? half : 0),
    minY: Math.min(wall.y1, wall.y2) - (wall.y1 === wall.y2 ? half : 0),
    maxY: Math.max(wall.y1, wall.y2) + (wall.y1 === wall.y2 ? half : 0),
  };
});

for (const item of project.items) {
  const bounds = itemBounds(item);
  for (const wall of wallBounds) {
    if (overlaps(bounds, wall)) {
      problems.push(
        `item ${item.id} ${item.name}: overlaps wall ${wall.id}`
      );
    }
  }
}

const pointInPolygon = (point, polygon) => {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const a = polygon[i];
    const b = polygon[j];
    if (
      a.y > point.y !== b.y > point.y &&
      point.x <
        ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y || 1e-9) + a.x
    ) {
      inside = !inside;
    }
  }
  return inside;
};

const openingBounds = (opening, clearance) => {
  const wall = project.walls.find((entry) => entry.id === opening.wallId);
  if (!wall) return null;
  const length = Math.max(0.001, wallLength(wall));
  const ux = (wall.x2 - wall.x1) / length;
  const uy = (wall.y2 - wall.y1) / length;
  const centerX = wall.x1 + ux * opening.offset;
  const centerY = wall.y1 + uy * opening.offset;
  const half = opening.width / 2;
  const normalX = -uy;
  const normalY = ux;
  const corners = [
    {
      x: centerX + ux * half + normalX * clearance,
      y: centerY + uy * half + normalY * clearance,
    },
    {
      x: centerX - ux * half + normalX * clearance,
      y: centerY - uy * half + normalY * clearance,
    },
    {
      x: centerX - ux * half - normalX * clearance,
      y: centerY - uy * half - normalY * clearance,
    },
    {
      x: centerX + ux * half - normalX * clearance,
      y: centerY + uy * half - normalY * clearance,
    },
  ];
  return {
    minX: Math.min(...corners.map((point) => point.x)),
    maxX: Math.max(...corners.map((point) => point.x)),
    minY: Math.min(...corners.map((point) => point.y)),
    maxY: Math.max(...corners.map((point) => point.y)),
  };
};

for (const opening of project.openings) {
  const clearance = opening.kind === "door" ? 90 : 50;
  const zone = openingBounds(opening, clearance);
  if (!zone) continue;
  for (const item of project.items) {
    if (item.catalogId === "rug" || item.catalogId === "stairs") continue;
    if (opening.kind === "window" && item.height <= 120) continue;
    if (overlaps(itemBounds(item), zone)) {
      problems.push(
        `item ${item.id} ${item.name}: blocks ${opening.kind} ${opening.id}`
      );
    }
  }
}

for (const item of project.items) {
  if (!project.rooms.some((room) => pointInPolygon(item, room.polygon))) {
    problems.push(`item ${item.id} ${item.name}: center outside every room`);
  }
}

if (project.rooms.length !== 15) {
  problems.push(`expected 15 rooms, found ${project.rooms.length}`);
}
if (project.openings.length !== 29) {
  problems.push(`expected 29 openings, found ${project.openings.length}`);
}

for (let i = 0; i < project.items.length; i += 1) {
  for (let j = i + 1; j < project.items.length; j += 1) {
    const a = project.items[i];
    const b = project.items[j];
    if (a.catalogId === "rug" || b.catalogId === "rug") continue;
    if (overlaps(itemBounds(a), itemBounds(b))) {
      problems.push(`items overlap: ${a.id} ${a.name} / ${b.id} ${b.name}`);
    }
  }
}

for (const item of project.items) {
  if (!item.assetId) continue;
  const asset = assetsById.get(item.assetId);
  if (!asset) {
    problems.push(`item ${item.id}: missing asset ${item.assetId}`);
    continue;
  }
  const expected = {
    width: asset.widthMm / 10,
    depth: asset.depthMm / 10,
    height: asset.heightMm / 10,
  };
  for (const axis of ["width", "depth", "height"]) {
    if (Math.abs(item[axis] - expected[axis]) > 0.11) {
      problems.push(
        `item ${item.id} ${item.name} ${axis}: ${item[axis]} vs model ${expected[axis]}`
      );
    }
  }
}

const summary = {
  walls: project.walls.length,
  openings: project.openings.length,
  items: project.items.length,
  lights: project.lights.length,
  cameras: project.cameras.length,
  rooms: project.rooms.map((room) => ({
    name: room.name,
    area: Number((room.areaMm2 / 1e6).toFixed(2)),
  })),
  problems,
};

console.log(JSON.stringify(summary, null, 2));
if (problems.length) process.exitCode = 1;
