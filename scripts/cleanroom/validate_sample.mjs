/**
 * 校验洁净室样板：
 * - .vfz 包格式、24 个 GLB、缩略图与尺寸；
 * - 13 类必需系统（送风、回风、新风、AHU、彩钢板、风淋、货淋、传递窗、
 *   电动门、回风夹道、LED、HEPA、观察窗）；
 * - 房间名称、墙体、门窗洞口是否有效。
 */
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const samplePath = path.join(root, "public", "samples", "cleanroom-sample.vfz");
const manifestPath = path.join(
  root,
  "public",
  "assets",
  "cleanroom",
  "manifest.json"
);

const bundle = JSON.parse(fs.readFileSync(samplePath, "utf8"));
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const project = bundle.project;
const problems = [];

function check(condition, message) {
  if (!condition) problems.push(message);
}

check(bundle.format === "virtual-factory-bundle", "包格式不是 virtual-factory-bundle");
check(bundle.version === 1, "包版本不是 1");
check(Array.isArray(project.walls) && project.walls.length > 20, "墙体数量不足");
check(Array.isArray(project.items) && project.items.length >= 50, "设备/管线数量不足");
check(Array.isArray(project.lights) && project.lights.length >= 8, "灯具数量不足");
check(Array.isArray(project.cameras) && project.cameras.length >= 4, "相机数量不足");
check(project.finishes?.floor === "pvc-floor", "样板地面材质不是 PVC 洁净地板");
for (const name of ["color.jpg", "normal.jpg", "roughness.jpg"]) {
  check(
    fs.existsSync(path.join(root, "public", "textures", "pvc-floor", name)),
    `缺少 PVC 地面贴图 ${name}`
  );
}

const assetIds = new Set((bundle.assets ?? []).map((asset) => asset.id));
for (const asset of manifest.assets) {
  check(assetIds.has(asset.id), `素材包缺少 ${asset.id} ${asset.name}`);
  const packed = bundle.assets.find((entry) => entry.id === asset.id);
  if (!packed) continue;
  check(typeof packed.thumbnail === "string" && packed.thumbnail.startsWith("data:image/png"), `${asset.id} 缩略图不是 PNG data URL`);
  check(typeof packed.data === "string" && packed.data.length > 1000, `${asset.id} GLB 数据为空`);
  check(
    packed.widthMm === asset.widthMm &&
      packed.depthMm === asset.depthMm &&
      packed.heightMm === asset.heightMm,
    `${asset.id} 尺寸与 manifest 不一致`
  );
}

const items = project.items;
const byAsset = (id) => items.filter((item) => item.assetId === id);
const byName = (keyword) => items.filter((item) => item.name.includes(keyword));

check(byAsset("cleanroom-04-rect-duct").length >= 8, "送风/回风矩形风管不足 8 段");
check(byName("送风").length >= 8, "送风系统部件不足 8 件");
check(byName("回风").length >= 4, "回风系统部件不足 4 件");
check(byName("新风").length >= 3, "新风系统部件不足 3 件");
check(byAsset("cleanroom-17-ahu").length === 1, "缺少空调机组 AHU");
check(byAsset("cleanroom-17-outdoor-condenser").length === 1, "缺少室外冷凝设备");
check(byAsset("cleanroom-03-cleanroom-panel").length >= 2, "缺少彩钢夹芯板表达");
check(byAsset("cleanroom-12-air-shower").length === 1, "缺少单人风淋室");
check(byAsset("cleanroom-13-cargo-shower").length === 1, "缺少货淋室");
check(byAsset("cleanroom-11-pass-box").length === 1, "缺少传递窗");
check(byAsset("cleanroom-15-sliding-door").length >= 1, "缺少电动平移门");
check(byAsset("cleanroom-15-roller-door").length >= 1, "缺少快速卷帘门");
check(byAsset("cleanroom-16-return-grille").length >= 4, "缺少低位回风格栅");
check(byAsset("cleanroom-10-ffu").length >= 4, "高效送风口 FFU 不足 4 台");
check(byAsset("cleanroom-19-cleanroom-window").length >= 2, "洁净观察窗不足 2 扇");

const usedAssetIds = new Set(items.map((item) => item.assetId));
for (const asset of manifest.assets) {
  check(usedAssetIds.has(asset.id), `样板未使用资产 ${asset.id} ${asset.name}`);
}

const ledLights = project.lights.filter((light) => light.group === "洁净室LED");
check(ledLights.length >= 6, "洁净室 LED 灯具不足 6 盏");
check(ledLights.every((light) => light.kind === "area"), "洁净室 LED 不是面光源");

const roomNames = new Set(project.rooms.map((room) => room.name));
for (const name of [
  "ISO 7 洁净生产区",
  "空调机房 AHU/MAU",
  "人员更衣",
  "风淋前室",
  "物料气锁 / 货淋",
  "北回风夹道",
  "东回风夹道",
  "南回风夹道",
  "室外机平台",
]) {
  check(roomNames.has(name), `缺少房间「${name}」`);
}

const wallById = new Map(project.walls.map((wall) => [wall.id, wall]));
for (const opening of project.openings) {
  const wall = wallById.get(opening.wallId);
  check(Boolean(wall), `洞口 ${opening.id} 找不到墙体`);
  if (!wall) continue;
  const length = Math.hypot(wall.x2 - wall.x1, wall.y2 - wall.y1);
  check(
    opening.offset - opening.width / 2 >= -0.1 &&
      opening.offset + opening.width / 2 <= length + 0.1,
    `洞口 ${opening.id} 超出墙体范围`
  );
  check(opening.width > 0 && opening.height > 0, `洞口 ${opening.id} 尺寸无效`);
}
check(project.openings.length >= 8, "门窗洞口不足 8 个");

const itemIds = new Set();
for (const item of items) {
  check(!itemIds.has(item.id), `重复 item id ${item.id}`);
  itemIds.add(item.id);
  check(item.width > 0 && item.depth > 0 && item.height > 0, `${item.name} 尺寸无效`);
  check(assetIds.has(item.assetId), `${item.name} 引用了不在包内的素材`);
}
check(
  new Set(project.items.filter((item) => item.overhead).map((item) => item.name)).size >= 15,
  "悬空管线数量不足"
);

const wallMinX = Math.min(...project.walls.flatMap((wall) => [wall.x1, wall.x2]));
const wallMaxX = Math.max(...project.walls.flatMap((wall) => [wall.x1, wall.x2]));
const wallMinY = Math.min(...project.walls.flatMap((wall) => [wall.y1, wall.y2]));
const wallMaxY = Math.max(...project.walls.flatMap((wall) => [wall.y1, wall.y2]));
for (const item of items) {
  check(
    item.x >= wallMinX &&
      item.x <= wallMaxX &&
      item.y >= wallMinY &&
      item.y <= wallMaxY,
    `${item.name} 在墙体包围盒之外`
  );
}

const assetsBySize = bundle.assets.reduce(
  (sum, asset) => sum + Math.ceil((asset.data.length * 3) / 4),
  0
);
console.log(
  JSON.stringify(
    {
      ok: problems.length === 0,
      problems,
      stats: {
        bundleBytes: fs.statSync(samplePath).size,
        glbBytes: assetsBySize,
        assets: bundle.assets.length,
        walls: project.walls.length,
        openings: project.openings.length,
        items: items.length,
        overheadItems: items.filter((item) => item.overhead).length,
        lights: project.lights.length,
        ledLights: ledLights.length,
        ffu: byAsset("cleanroom-10-ffu").length,
        rooms: project.rooms.map((room) => ({
          name: room.name,
          areaM2: Number((room.areaMm2 / 1_000_000).toFixed(2)),
        })),
        systems: {
          supply: byName("送风").length,
          return: byName("回风").length,
          fresh: byName("新风").length,
          ahu: byAsset("cleanroom-17-ahu").length,
          panel: byAsset("cleanroom-03-cleanroom-panel").length,
          airShower: byAsset("cleanroom-12-air-shower").length,
          cargoShower: byAsset("cleanroom-13-cargo-shower").length,
          passBox: byAsset("cleanroom-11-pass-box").length,
          slidingDoor: byAsset("cleanroom-15-sliding-door").length,
          rollerDoor: byAsset("cleanroom-15-roller-door").length,
          returnGrille: byAsset("cleanroom-16-return-grille").length,
          ffu: byAsset("cleanroom-10-ffu").length,
          led: ledLights.length,
        },
      },
    },
    null,
    2
  )
);
if (problems.length > 0) process.exitCode = 1;
