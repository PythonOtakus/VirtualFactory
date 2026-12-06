import fs from "node:fs/promises";
import path from "node:path";

const OUT = path.join(process.cwd(), "local-assets", "polyhaven");
const ASSETS = [
  "sofa_02",
  "GothicBed_01",
  "modern_arm_chair_01",
  "modern_coffee_table_01",
  "dining_chair_02",
  "potted_plant_02",
];

async function download(url, file) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  const buffer = Buffer.from(await response.arrayBuffer());
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, buffer);
  return buffer.length;
}

for (const id of ASSETS) {
  const api = await fetch(`https://api.polyhaven.com/files/${id}`).then((r) => {
    if (!r.ok) throw new Error(`API ${id}: ${r.status}`);
    return r.json();
  });
  const entry = api?.gltf?.["1k"]?.gltf;
  if (!entry) throw new Error(`No glTF 1k for ${id}`);
  const folder = path.join(OUT, id);
  await fs.mkdir(folder, { recursive: true });
  await download(entry.url, path.join(folder, `${id}.gltf`));
  for (const [relative, include] of Object.entries(entry.include ?? {})) {
    await download(include.url, path.join(folder, relative));
  }
  try {
    await download(
      `https://cdn.polyhaven.com/asset_img/thumbs/${id}.png?format=png`,
      path.join(folder, "preview.png")
    );
  } catch {
    // Preview is optional.
  }
  console.log("downloaded", id);
}
