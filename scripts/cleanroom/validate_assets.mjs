import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve("public/assets/cleanroom");
const manifest = JSON.parse(await fs.readFile(path.join(root, "manifest.json"), "utf8"));
const problems = [];

for (const asset of manifest.assets) {
  const modelPath = path.join(root, asset.file);
  const thumbPath = path.join(root, asset.thumbnail);
  for (const [label, filePath] of [
    ["model", modelPath],
    ["thumbnail", thumbPath],
  ]) {
    const stat = await fs.stat(filePath).catch(() => null);
    if (!stat) {
      problems.push(`${asset.id}: missing ${label}`);
      continue;
    }
    if (stat.size < 1024) problems.push(`${asset.id}: ${label} is too small`);
  }

  const model = await fs.readFile(modelPath).catch(() => null);
  if (model) {
    const magic = model.subarray(0, 4).toString("ascii");
    const version = model.readUInt32LE(4);
    const declaredLength = model.readUInt32LE(8);
    if (magic !== "glTF" || version !== 2 || declaredLength !== model.length) {
      problems.push(`${asset.id}: invalid GLB header`);
    } else {
      const jsonLength = model.readUInt32LE(12);
      const jsonType = model.subarray(16, 20).toString("ascii");
      if (jsonType !== "JSON") {
        problems.push(`${asset.id}: first GLB chunk is not JSON`);
      } else {
        try {
          const gltf = JSON.parse(model.subarray(20, 20 + jsonLength).toString("utf8"));
          if (!Array.isArray(gltf.meshes) || gltf.meshes.length === 0) {
            problems.push(`${asset.id}: GLB has no meshes`);
          }
          if (!Array.isArray(gltf.materials) || gltf.materials.length === 0) {
            problems.push(`${asset.id}: GLB has no materials`);
          }
        } catch {
          problems.push(`${asset.id}: GLB JSON chunk is invalid`);
        }
      }
    }
  }

  const thumb = await sharp(thumbPath).metadata().catch(() => null);
  if (!thumb || thumb.width !== 512 || thumb.height !== 512) {
    problems.push(`${asset.id}: thumbnail is not 512×512`);
  }

  for (const key of ["widthMm", "depthMm", "heightMm"]) {
    if (!Number.isFinite(asset[key]) || asset[key] <= 0) {
      problems.push(`${asset.id}: invalid ${key}`);
    }
  }
}

if (problems.length > 0) {
  console.error(JSON.stringify({ assets: manifest.assets.length, problems }, null, 2));
  process.exit(1);
}
console.log(
  JSON.stringify(
    {
      name: manifest.name,
      assets: manifest.assets.length,
      categories: new Set(manifest.assets.map((asset) => asset.category)).size,
      problems: [],
    },
    null,
    2
  )
);
