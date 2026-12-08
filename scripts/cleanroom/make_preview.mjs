import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve("public/assets/cleanroom");
const manifest = JSON.parse(await fs.readFile(path.join(root, "manifest.json"), "utf8"));
const cell = 300;
const label = 32;
const columns = 4;
const rows = Math.ceil(manifest.assets.length / columns);
const composites = [];

for (let index = 0; index < manifest.assets.length; index += 1) {
  const asset = manifest.assets[index];
  const x = (index % columns) * cell;
  const y = Math.floor(index / columns) * (cell + label);
  const thumbnail = await sharp(path.join(root, asset.thumbnail))
    .resize(cell, cell, { fit: "cover" })
    .png()
    .toBuffer();
  composites.push({ input: thumbnail, left: x, top: y });
  const caption = `${asset.name}`.replace(/[<>&]/g, "");
  composites.push({
    input: Buffer.from(
      `<svg width="${cell}" height="${label}"><rect width="${cell}" height="${label}" fill="#111827"/><text x="8" y="21" font-family="Microsoft YaHei, Arial" font-size="12" fill="#f9fafb">${caption}</text></svg>`
    ),
    left: x,
    top: y + cell,
  });
}

await sharp({
  create: {
    width: cell * columns,
    height: (cell + label) * rows,
    channels: 3,
    background: "#0b1220",
  },
})
  .composite(composites)
  .jpeg({ quality: 88 })
  .toFile(path.join(root, "preview.jpg"));
console.log(path.join(root, "preview.jpg"));
