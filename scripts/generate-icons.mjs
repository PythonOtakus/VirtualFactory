import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const root = process.cwd();
const source = path.join(root, "public", "icons", "vf-icon.svg");
const svg = fs.readFileSync(source);
const outputs = [
  ["icon-32.png", 32],
  ["icon-192.png", 192],
  ["icon-512.png", 512],
  ["maskable-192.png", 192],
  ["maskable-512.png", 512],
  ["apple-touch-icon.png", 180],
];

for (const [name, size] of outputs) {
  const file = path.join(root, "public", "icons", name);
  await sharp(svg).resize(size, size).png().toFile(file);
  console.log(name, size);
}
