import {
  getAssetRecord,
  listAssets,
  listProjects,
  saveAsset,
  saveProject,
  updateAssetThumbnail,
} from "./storage";
import type { VfAssetRecord } from "./types";

const MIGRATION_KEY = "vf.cleanroomBuiltInRevision";
const MIGRATION_REVISION = "air-shower-door-hardware-2026-12";
const FLOOR_MIGRATION_KEY = "vf.cleanroomFloorRevision";
const FLOOR_MIGRATION_REVISION = "pvc-floor-2026-12";
const CLEANROOM_SAMPLE_ID = "vf-cleanroom-sample";
const REFRESH_IDS = [
  "cleanroom-07-saddle-90",
  "cleanroom-07-saddle-45",
  "cleanroom-12-air-shower",
] as const;

type ManifestAsset = {
  id: string;
  name: string;
  file: string;
  thumbnail: string;
  widthMm: number;
  depthMm: number;
  heightMm: number;
};

let migrationPromise: Promise<boolean> | null = null;
let floorMigrationPromise: Promise<boolean> | null = null;

function fetchNoStore(url: string): Promise<Response> {
  return fetch(url, { cache: "no-store" });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(reader.error ?? new Error("缩略图读取失败"));
    reader.readAsDataURL(blob);
  });
}

async function runMigration(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (window.localStorage.getItem(MIGRATION_KEY) === MIGRATION_REVISION) {
    return false;
  }
  const manifestResponse = await fetchNoStore(
    "/assets/cleanroom/manifest.json"
  );
  if (!manifestResponse.ok) return false;
  const manifest = (await manifestResponse.json()) as {
    assets?: ManifestAsset[];
  };
  const entries = manifest.assets ?? [];
  const refreshEntries = entries.filter((entry) =>
    (REFRESH_IDS as readonly string[]).includes(entry.id)
  );
  if (refreshEntries.length !== REFRESH_IDS.length) return false;

  const byId = new Map(
    refreshEntries.map((entry) => [entry.id, entry] as const)
  );
  for (const entry of entries) {
    const thumbResponse = await fetchNoStore(
      `/assets/cleanroom/${entry.thumbnail}`
    );
    if (!thumbResponse.ok) return false;
    const thumbnail = await blobToDataUrl(await thumbResponse.blob());

    if (byId.has(entry.id)) {
      const glbResponse = await fetchNoStore(
        `/assets/cleanroom/${entry.file}`
      );
      if (!glbResponse.ok) return false;
      const existing = await getAssetRecord(entry.id);
      const record: VfAssetRecord = {
        id: entry.id,
        name: entry.name,
        widthMm: entry.widthMm,
        depthMm: entry.depthMm,
        heightMm: entry.heightMm,
        thumbnail,
        createdAt: existing?.createdAt ?? new Date().toISOString(),
        blob: await glbResponse.blob(),
      };
      await saveAsset(record);
    } else {
      // 只更新已存在的本地素材缩略图；不主动创建用户没导入过的资产。
      await updateAssetThumbnail(entry.id, thumbnail);
    }
  }

  const projects = await listProjects();
  for (const project of projects) {
    let changed = false;
    const items = project.items.map((item) => {
      if (!item.assetId) return item;
      const entry = byId.get(item.assetId);
      if (!entry) return item;
      const width = entry.widthMm / 10;
      const depth = entry.depthMm / 10;
      const height = entry.heightMm / 10;
      if (
        Math.abs(item.width - width) < 0.01 &&
        Math.abs(item.depth - depth) < 0.01 &&
        Math.abs(item.height - height) < 0.01
      ) {
        return item;
      }
      changed = true;
      return { ...item, width, depth, height };
    });
    if (changed) await saveProject({ ...project, items });
  }

  // 早期手动导入的 GLB 会生成随机素材 ID（例如 `12_单人风淋室`）。
  // 这些副本也在项目里，必须一起替换，否则用户选中的仍是旧喷嘴。
  const builtInAirShower = await getAssetRecord("cleanroom-12-air-shower");
  if (builtInAirShower) {
    const installed = await listAssets();
    for (const asset of installed) {
      if (asset.id === builtInAirShower.id) continue;
      const name = asset.name.trim();
      const isLegacyAirShower =
        name === "12_单人风淋室" ||
        name === "12_风淋室" ||
        name === "单人风淋室";
      const sameEnvelope =
        Math.abs(asset.widthMm - builtInAirShower.widthMm) <= 10 &&
        Math.abs(asset.heightMm - builtInAirShower.heightMm) <= 10;
      if (!isLegacyAirShower || !sameEnvelope) continue;
      await saveAsset({
        ...asset,
        widthMm: builtInAirShower.widthMm,
        depthMm: builtInAirShower.depthMm,
        heightMm: builtInAirShower.heightMm,
        thumbnail: builtInAirShower.thumbnail,
        blob: builtInAirShower.blob,
      });
    }
  }

  window.localStorage.setItem(MIGRATION_KEY, MIGRATION_REVISION);
  return true;
}

/** 把已保存的洁净室样板地面从水泥地坪升级为 PVC 洁净地板。 */
async function runFloorMigration(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (
    window.localStorage.getItem(FLOOR_MIGRATION_KEY) ===
    FLOOR_MIGRATION_REVISION
  ) {
    return false;
  }
  const projects = await listProjects();
  const sample = projects.find(
    (project) => project.id === CLEANROOM_SAMPLE_ID
  );
  if (sample && sample.finishes.floor === "concrete-floor") {
    await saveProject({
      ...sample,
      finishes: { ...sample.finishes, floor: "pvc-floor" },
    });
  }
  window.localStorage.setItem(FLOOR_MIGRATION_KEY, FLOOR_MIGRATION_REVISION);
  return true;
}

/**
 * 内置洁净室资产升级：
 * - 将 24 个缩略图刷新为透明 PNG；
 * - 覆盖 07 马蹄口、12 风淋室的 GLB；
 * - 同步项目中 07/12 实例的新外廓尺寸；
 * - 将已保存样板的地面升级为 PVC 洁净地板。
 */
export function ensureCleanroomBuiltInAssets(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (!migrationPromise) {
    migrationPromise = runMigration().catch(() => {
      migrationPromise = null;
      return false;
    });
  }
  if (!floorMigrationPromise) {
    floorMigrationPromise = runFloorMigration().catch(() => {
      floorMigrationPromise = null;
      return false;
    });
  }
  return Promise.all([migrationPromise, floorMigrationPromise]).then(
    ([assets, floor]) => assets || floor
  );
}
