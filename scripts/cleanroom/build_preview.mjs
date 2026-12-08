import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve("public/assets/cleanroom");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
const cell = 280;
const labelHeight = 30;
const columns = 4;
const rows = Math.ceil(manifest.assets.length / columns);
const composites = [];

for (let index = 0; index < manifest.assets.length; index += 1) {
  const asset = manifest.assets[index];
  const x = (index % columns) * cell;
  const y = Math.floor(index / columns) * (cell + labelHeight);
  const thumbnail = await sharp(path.join(root, asset.thumbnail))
    .resize(cell, cell, { fit: "cover" })
    .jpeg({ quality: 84 })
    .toBuffer();
  composites.push({ input: thumbnail, left: x, top: y });
  const label = `${asset.category.split("_")[0]} ${asset.name}`;
  composites.push({
    input: Buffer.from(
      `<svg width="${cell}" height="${labelHeight}"><rect width="${cell}" height="${labelHeight}" fill="#111827"/><text x="7" y="20" font-family="Microsoft YaHei,Arial" font-size="12" fill="#f9fafb">${label
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")}</text></svg>`
    ),
    left: x,
    top: y + cell,
  });
}

await sharp({
  create: {
    width: cell * columns,
    height: (cell + labelHeight) * rows,
    channels: 3,
    background: "#0b1220",
  },
})
  .composite(composites)
  .jpeg({ quality: 88 })
  .toFile(path.join(root, "preview.jpg"));

console.log(path.join(root, "preview.jpg"));
