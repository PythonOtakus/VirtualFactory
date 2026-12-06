import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const assetRoot = path.join(root, "public", "assets", "realistic");
const manifest = JSON.parse(
  fs.readFileSync(path.join(assetRoot, "manifest.json"), "utf8")
);
const byId = new Map(manifest.assets.map((asset) => [asset.id, asset]));

function dataUrl(relative) {
  const file = path.join(assetRoot, relative);
  const mime = file.endsWith(".png") ? "image/png" : "image/jpeg";
  return `data:${mime};base64,${fs.readFileSync(file).toString("base64")}`;
}

function dim(id) {
  const asset = byId.get(id);
  if (!asset) throw new Error(`Missing asset ${id}`);
  return {
    width: Number((asset.widthMm / 10).toFixed(2)),
    depth: Number((asset.depthMm / 10).toFixed(2)),
    height: Number((asset.heightMm / 10).toFixed(2)),
  };
}

let seq = 0;
function item(assetId, name, x, y, rotation = 0, catalogId = "imported") {
  const d = dim(assetId);
  return {
    id: `realistic-item-${String(++seq).padStart(3, "0")}`,
    catalogId,
    assetId,
    name,
    x,
    y,
    rotation,
    width: d.width,
    depth: d.depth,
    height: d.height,
    color: "#8b7b6b",
    accent: "#3d342c",
  };
}

const walls = [
  { id: "realistic-wall-n", x1: 100, y1: 100, x2: 1100, y2: 100, thickness: 24 },
  { id: "realistic-wall-s", x1: 100, y1: 750, x2: 1100, y2: 750, thickness: 24 },
  { id: "realistic-wall-w", x1: 100, y1: 100, x2: 100, y2: 750, thickness: 24 },
  { id: "realistic-wall-e", x1: 1100, y1: 100, x2: 1100, y2: 750, thickness: 24 },
];

const openings = [
  {
    id: "realistic-open-window-s",
    kind: "window",
    wallId: "realistic-wall-s",
    offset: 500,
    width: 400,
    height: 180,
    sill: 60,
    hinge: "start",
    swing: "in",
    frame: true,
    mullions: 3,
    style: "sliding",
  },
  {
    id: "realistic-open-window-e",
    kind: "window",
    wallId: "realistic-wall-e",
    offset: 300,
    width: 260,
    height: 160,
    sill: 70,
    hinge: "start",
    swing: "in",
    frame: true,
    mullions: 2,
    style: "casement",
  },
  {
    id: "realistic-open-door",
    kind: "door",
    wallId: "realistic-wall-w",
    offset: 500,
    width: 100,
    height: 220,
    sill: 0,
    hinge: "start",
    swing: "in",
    frame: true,
    mullions: 0,
    style: "single",
  },
];

const items = [
  item("realistic-rug", "羊毛地毯", 420, 470, 0, "rug"),
  item("modern-sofa", "黑色真皮双人沙发", 380, 610, Math.PI),
  item("realistic-coffee-table", "石面橡木茶几", 420, 480, Math.PI / 2),
  item("realistic-media-console", "胡桃木电视柜", 380, 140),
  item("realistic-armchair", "橡木黑皮单人椅", 240, 480, Math.PI / 2),
  item("realistic-floor-lamp", "亚麻罩落地灯", 530, 635),
  item("modern-sideboard", "胡桃木餐边柜", 650, 140),
  item("modern-bookshelf", "胡桃木书架", 132, 240, Math.PI / 2),
  item("modern-dining-table", "洞石橡木餐桌", 850, 360),
  item("realistic-dining-chair", "棕色皮餐椅", 790, 286),
  item("realistic-dining-chair", "棕色皮餐椅", 910, 286),
  item("realistic-dining-chair", "棕色皮餐椅", 790, 434, Math.PI),
  item("realistic-dining-chair", "棕色皮餐椅", 910, 434, Math.PI),
  item("realistic-plant", "陶盆绿植", 980, 190),
];

const usedIds = [...new Set(items.map((entry) => entry.assetId))];
const packAssets = manifest.assets.filter(
  (asset) => (asset.style ?? "modern") === "modern"
);
const usedAssets = packAssets.map((asset) => ({
  id: asset.id,
  name: asset.name,
  widthMm: asset.widthMm,
  depthMm: asset.depthMm,
  heightMm: asset.heightMm,
  thumbnail: dataUrl(asset.thumbnail),
  createdAt: "2026-12-06T00:00:00.000Z",
  data: fs
    .readFileSync(path.join(assetRoot, asset.file))
    .toString("base64"),
}));

const now = new Date().toISOString();
const project = {
  schemaVersion: 1,
  id: "vf-realistic-living-sample",
  name: "现代客餐厅 · 真实素材",
  kind: "home",
  createdAt: now,
  updatedAt: now,
  walls,
  openings,
  items,
  rooms: [
    {
      id: "realistic-room-living-dining",
      name: "客餐厅",
      wallIds: walls.map((wall) => wall.id),
      polygon: [
        { x: 100, y: 100 },
        { x: 1100, y: 100 },
        { x: 1100, y: 750 },
        { x: 100, y: 750 },
      ],
      areaMm2: 65_000_000,
      fingerprint: (() => {
        const ids = ["100,100", "1100,100", "1100,750", "100,750"];
        const count = ids.length;
        const normalized = [];
        for (let start = 0; start < count; start += 1) {
          const forward = Array.from(
            { length: count },
            (_, index) => ids[(start + index) % count]
          );
          const reverse = Array.from(
            { length: count },
            (_, index) => ids[(start - index + count) % count]
          );
          normalized.push(forward.join(","), reverse.join(","));
        }
        normalized.sort();
        return normalized[0];
      })(),
    },
  ],
  cameras: [
    {
      id: "realistic-camera-living",
      name: "真实客厅",
      position: { x: 700, y: 165, z: 250 },
      target: { x: 420, y: 105, z: 600 },
      fov: 60,
    },
    {
      id: "realistic-camera-dining",
      name: "真实餐厅",
      position: { x: 650, y: 165, z: 680 },
      target: { x: 900, y: 110, z: 360 },
      fov: 58,
    },
    {
      id: "realistic-camera-overview",
      name: "真实全景",
      position: { x: 1040, y: 240, z: 710 },
      target: { x: 420, y: 90, z: 320 },
      fov: 65,
    },
  ],
  lights: [
    {
      id: "realistic-light-living-area",
      kind: "area",
      name: "客厅灯带",
      x: 380,
      y: 470,
      height: 270,
      intensity: 10,
      color: "#ffd8a8",
      distance: 900,
      angle: 55,
      penumbra: 0.5,
      width: 240,
      depth: 12,
      rotation: 0,
      enabled: true,
      group: "客厅",
      shadow: false,
    },
    {
      id: "realistic-light-living",
      kind: "point",
      name: "客厅主灯",
      x: 380,
      y: 580,
      height: 240,
      intensity: 40,
      color: "#ffe0b5",
      distance: 650,
      angle: 55,
      penumbra: 0.5,
      width: 120,
      depth: 10,
      rotation: 0,
      enabled: true,
      group: "客厅",
      shadow: true,
    },
    {
      id: "realistic-light-tv",
      kind: "spot",
      name: "电视墙射灯",
      x: 380,
      y: 140,
      height: 260,
      intensity: 40,
      color: "#ffd8a8",
      distance: 700,
      angle: 50,
      penumbra: 0.5,
      width: 120,
      depth: 10,
      rotation: 0,
      enabled: true,
      group: "客厅",
      shadow: true,
    },
    {
      id: "realistic-light-dining",
      kind: "point",
      name: "餐厅主灯",
      x: 850,
      y: 360,
      height: 235,
      intensity: 30,
      color: "#ffe0b5",
      distance: 700,
      angle: 55,
      penumbra: 0.5,
      width: 120,
      depth: 10,
      rotation: 0,
      enabled: true,
      group: "餐厅",
      shadow: true,
    },
    {
      id: "realistic-light-dining-area",
      kind: "area",
      name: "餐厅灯带",
      x: 850,
      y: 360,
      height: 270,
      intensity: 6,
      color: "#ffd8a8",
      distance: 600,
      angle: 55,
      penumbra: 0.5,
      width: 180,
      depth: 10,
      rotation: 0,
      enabled: true,
      group: "餐厅",
      shadow: false,
    },
  ],
  finishes: {
    wall: "plaster-white",
    floor: "oak-floor",
    ceiling: "white-panel",
  },
  lighting: {
    exposure: 1.0,
    ambient: 1.05,
    sun: 2.2,
    warmth: 0.06,
    ibl: 0.9,
    environment: "studio",
    environmentRotation: 25,
    showEnvironmentBackground: false,
    backgroundIntensity: 1,
    backgroundBlurriness: 0.15,
  },
  meta: {
    floorHeight: 3200,
    wallThickness: 24,
    slabThickness: 15,
    floorName: "客餐厅",
    collisionEnabled: true,
    renderQuality: "high",
    costing: {
      prices: {
        墙面: 120,
        地面: 180,
        吊顶: 160,
        踢脚线: 35,
        门: 1500,
        窗: 900,
        家具: 1800,
        灯具: 600,
      },
      lossRate: 0.05,
      taxRate: 0.09,
    },
  },
};

const bundle = {
  format: "virtual-factory-bundle",
  version: 1,
  exportedAt: now,
  project,
  assets: usedAssets,
};

const output = path.join(root, "public", "samples", "realistic-living.vfz");
fs.writeFileSync(output, JSON.stringify(bundle));
console.log(
  JSON.stringify({
    output,
    bytes: fs.statSync(output).size,
    items: items.length,
    assets: usedAssets.length,
    models: usedAssets.map((asset) => asset.id),
  })
);
