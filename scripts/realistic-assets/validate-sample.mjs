import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const bundle = JSON.parse(
  fs.readFileSync(
    path.join(root, "public", "samples", "realistic-living.vfz"),
    "utf8"
  )
);
const manifest = JSON.parse(
  fs.readFileSync(
    path.join(root, "public", "assets", "realistic", "manifest.json"),
    "utf8"
  )
);
const byId = new Map(manifest.assets.map((asset) => [asset.id, asset]));
const used = new Set(bundle.project.items.map((item) => item.assetId).filter(Boolean));
const problems = [];
const styles = {};

for (const item of bundle.project.items) {
  if (!item.assetId) continue;
  const asset = byId.get(item.assetId);
  if (!asset) {
    problems.push(`${item.name}: asset ${item.assetId} missing from manifest`);
    continue;
  }
  styles[asset.style ?? "unknown"] = (styles[asset.style ?? "unknown"] ?? 0) + 1;
  const expected = {
    width: asset.widthMm / 10,
    depth: asset.depthMm / 10,
    height: asset.heightMm / 10,
  };
  for (const axis of ["width", "depth", "height"]) {
    if (Math.abs(item[axis] - expected[axis]) > 0.11) {
      problems.push(
        `${item.name} ${axis}: item ${item[axis]} vs model ${expected[axis]}`
      );
    }
  }
}

const bundledIds = new Set(bundle.assets.map((asset) => asset.id));
for (const id of used) {
  if (!bundledIds.has(id)) problems.push(`bundle missing used asset ${id}`);
}
const installedStyles = {};
for (const asset of bundle.assets) {
  const meta = byId.get(asset.id);
  const style = meta?.style ?? "unknown";
  installedStyles[style] = (installedStyles[style] ?? 0) + 1;
  if (style !== "modern") problems.push(`bundle contains non-modern asset ${asset.id}`);
}

if (styles.classic) {
  problems.push(`sample mixes classic assets: ${styles.classic}`);
}
if (bundle.assets.length < used.size) {
  problems.push(
    `bundle has ${bundle.assets.length} assets but ${used.size} are used`
  );
}

const project = bundle.project;
const wallLength = (wall) =>
  Math.hypot(wall.x2 - wall.x1, wall.y2 - wall.y1);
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
      problems.push(`item ${item.id} ${item.name}: overlaps wall ${wall.id}`);
    }
  }
}

for (let index = 0; index < project.items.length; index += 1) {
  for (let next = index + 1; next < project.items.length; next += 1) {
    const a = project.items[index];
    const b = project.items[next];
    if (a.catalogId === "rug" || b.catalogId === "rug") continue;
    if (overlaps(itemBounds(a), itemBounds(b))) {
      problems.push(`items overlap: ${a.id} ${a.name} / ${b.id} ${b.name}`);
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

for (const item of project.items) {
  if (!project.rooms.some((room) => pointInPolygon(item, room.polygon))) {
    problems.push(`item ${item.id} ${item.name}: center outside every room`);
  }
}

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
    { x: centerX + ux * half + normalX * clearance, y: centerY + uy * half + normalY * clearance },
    { x: centerX - ux * half + normalX * clearance, y: centerY - uy * half + normalY * clearance },
    { x: centerX - ux * half - normalX * clearance, y: centerY - uy * half - normalY * clearance },
    { x: centerX + ux * half - normalX * clearance, y: centerY + uy * half - normalY * clearance },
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
    if (item.catalogId === "rug") continue;
    if (opening.kind === "window" && item.height <= 120) continue;
    if (overlaps(itemBounds(item), zone)) {
      problems.push(
        `item ${item.id} ${item.name}: blocks ${opening.kind} ${opening.id}`
      );
    }
  }
}

if (project.cameras.length !== 3) {
  problems.push(`expected 3 cameras, found ${project.cameras.length}`);
}
if (project.lights.length !== 5) {
  problems.push(`expected 5 lights, found ${project.lights.length}`);
}
if (project.rooms.length !== 1 || project.rooms[0].areaMm2 !== 65_000_000) {
  problems.push("expected one 65 m² living/dining room");
}

console.log(
  JSON.stringify(
    {
      project: bundle.project.name,
      items: bundle.project.items.length,
      assets: bundle.assets.length,
      styles,
      models: [...used],
      bytes: fs.statSync(
        path.join(root, "public", "samples", "realistic-living.vfz")
      ).size,
      problems,
    },
    null,
    2
  )
);
if (problems.length) process.exitCode = 1;
