import type { VfAsset, VfAssetRecord, VfProject } from "./types";
import {
  getAssetRecord,
  importProject,
  saveAsset,
  serializeProject,
} from "./storage";

export type VfBundleAsset = VfAsset & {
  /** GLB 二进制，base64 编码 */
  data: string;
};

export type VfBundle = {
  format: "virtual-factory-bundle";
  version: 1;
  exportedAt: string;
  project: VfProject;
  assets: VfBundleAsset[];
};

export type BundleExportResult = {
  assetCount: number;
  missingCount: number;
};

function blobToBase64(blob: Blob): Promise<string> {
  return blob.arrayBuffer().then((buffer) => {
    const bytes = new Uint8Array(buffer);
    const chunkSize = 0x8000;
    let binary = "";
    for (let offset = 0; offset < bytes.length; offset += chunkSize) {
      binary += String.fromCharCode(
        ...bytes.subarray(offset, offset + chunkSize)
      );
    }
    return btoa(binary);
  });
}

function base64ToBlob(data: string, type: string): Blob {
  const binary = atob(data);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return new Blob([bytes], { type });
}

export async function buildBundle(project: VfProject): Promise<{
  bundle: VfBundle;
  missingCount: number;
}> {
  const normalized = JSON.parse(serializeProject(project)) as VfProject;
  const ids = Array.from(
    new Set(
      normalized.items
        .map((item) => item.assetId)
        .filter((id): id is string => Boolean(id))
    )
  );
  const assets: VfBundleAsset[] = [];
  for (const id of ids) {
    const record = await getAssetRecord(id);
    if (!record) continue;
    assets.push({
      id: record.id,
      name: record.name,
      widthMm: record.widthMm,
      depthMm: record.depthMm,
      heightMm: record.heightMm,
      thumbnail: record.thumbnail,
      createdAt: record.createdAt,
      data: await blobToBase64(record.blob),
    });
  }
  return {
    bundle: {
      format: "virtual-factory-bundle",
      version: 1,
      exportedAt: new Date().toISOString(),
      project: normalized,
      assets,
    },
    missingCount: ids.length - assets.length,
  };
}

export async function downloadBundle(
  project: VfProject
): Promise<BundleExportResult> {
  const { bundle, missingCount } = await buildBundle(project);
  const blob = new Blob([JSON.stringify(bundle)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${project.name || "virtual-factory"}.vfz`;
  link.click();
  URL.revokeObjectURL(url);
  return { assetCount: bundle.assets.length, missingCount };
}

export async function importBundle(text: string): Promise<{
  project: VfProject;
  assetCount: number;
}> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("文件不是有效的 JSON");
  }
  if (!parsed || typeof parsed !== "object") {
    throw new Error("文件内容不是工程包");
  }
  const bundle = parsed as Partial<VfBundle>;
  if (bundle.format !== "virtual-factory-bundle" || !bundle.project) {
    throw new Error("文件不是 VirtualFactory .vfz 工程包");
  }
  if (!Array.isArray(bundle.project.walls)) {
    throw new Error("工程包缺少 walls 数组");
  }
  const assets = Array.isArray(bundle.assets) ? bundle.assets : [];
  let assetCount = 0;
  for (const asset of assets) {
    if (
      !asset ||
      typeof asset.id !== "string" ||
      typeof asset.name !== "string" ||
      typeof asset.data !== "string"
    ) {
      continue;
    }
    const record: VfAssetRecord = {
      id: asset.id,
      name: asset.name,
      widthMm: Number(asset.widthMm) || 1000,
      depthMm: Number(asset.depthMm) || 1000,
      heightMm: Number(asset.heightMm) || 1000,
      thumbnail: typeof asset.thumbnail === "string" ? asset.thumbnail : null,
      createdAt:
        typeof asset.createdAt === "string"
          ? asset.createdAt
          : new Date().toISOString(),
      blob: base64ToBlob(asset.data, "model/gltf-binary"),
    };
    await saveAsset(record);
    assetCount += 1;
  }
  const project = await importProject(JSON.stringify(bundle.project));
  return { project, assetCount };
}

export async function importAnyProject(text: string): Promise<{
  project: VfProject;
  assetCount: number;
}> {
  const trimmed = text.trim();
  if (trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed) as { format?: string };
      if (parsed.format === "virtual-factory-bundle") {
        return await importBundle(trimmed);
      }
    } catch {
      // Fall through to the plain project importer for its error message.
    }
  }
  const project = await importProject(trimmed);
  return { project, assetCount: 0 };
}
