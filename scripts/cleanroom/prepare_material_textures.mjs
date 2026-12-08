/**
 * 生成洁净室 GLB 用的轻量 PBR 贴图。
 *
 * 不直接复用 public/textures 里的室内贴图：
 * - plastic-white 的 color 实际是橙色划痕塑料；
 * - metal-brushed 的 normal 几乎是平的；
 * - plaster-white 有明显裂纹，不适合洁净室喷塑板。
 *
 * 这里生成 512/256 的确定性程序化贴图，供 Blender 材质嵌入 GLB。
 */
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const SIZE = 512;
const root = process.cwd();
const outputRoot = path.join(root, "public", "textures", "cleanroom");
await fs.mkdir(outputRoot, { recursive: true });

function hash2(x, y) {
  let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function smooth(t) {
  return t * t * (3 - 2 * t);
}

function valueNoise(x, y) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = smooth(x - xi);
  const yf = smooth(y - yi);
  const a = hash2(xi, yi);
  const b = hash2(xi + 1, yi);
  const c = hash2(xi, yi + 1);
  const d = hash2(xi + 1, yi + 1);
  return (
    a * (1 - xf) * (1 - yf) +
    b * xf * (1 - yf) +
    c * (1 - xf) * yf +
    d * xf * yf
  );
}

function fbm(x, y, octaves = 3) {
  let value = 0;
  let amplitude = 0.5;
  let frequency = 1;
  for (let i = 0; i < octaves; i += 1) {
    value += valueNoise(x * frequency, y * frequency) * amplitude;
    frequency *= 2;
    amplitude *= 0.5;
  }
  return value;
}

function clamp255(value) {
  return Math.max(0, Math.min(255, Math.round(value)));
}

async function writeJpeg(name, width, height, data, quality) {
  const target = path.join(outputRoot, name);
  await sharp(Buffer.from(data), {
    raw: { width, height, channels: 3 },
  })
    .jpeg({ quality, mozjpeg: true })
    .toFile(target);
  const stat = await fs.stat(target);
  console.log(`${path.relative(root, target)} ${width}px ${Math.round(stat.size / 1024)}KB`);
}

function makeColorTexture(base, options) {
  const { brush = 0.06, spangle = 0, paint = false } = options;
  const data = Buffer.alloc(SIZE * SIZE * 3);
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      let variation;
      if (paint) {
        variation =
          (fbm(x * 0.035, y * 0.035, 3) - 0.5) * 0.035 +
          (valueNoise(x * 0.45, y * 0.45) - 0.5) * 0.012;
      } else {
        const streak =
          (valueNoise(x * 0.018, y * 2.6) - 0.5) * brush +
          (valueNoise(x * 0.08, y * 9.0) - 0.5) * brush * 0.45;
        const patches = spangle
          ? (fbm(x * 0.03, y * 0.03, 3) - 0.5) * spangle
          : 0;
        variation = streak + patches;
      }
      const factor = 1 + variation;
      const index = (y * SIZE + x) * 3;
      data[index] = clamp255(base[0] * factor);
      data[index + 1] = clamp255(base[1] * factor);
      data[index + 2] = clamp255(base[2] * factor);
    }
  }
  return data;
}

function makeNormalTexture(heightFn, strength, name) {
  const data = Buffer.alloc(SIZE * SIZE * 3);
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const dx =
        heightFn((x + 1) / SIZE, y / SIZE) -
        heightFn((x - 1) / SIZE, y / SIZE);
      const dy =
        heightFn(x / SIZE, (y + 1) / SIZE) -
        heightFn(x / SIZE, (y - 1) / SIZE);
      let nx = -dx * strength;
      let ny = -dy * strength;
      let nz = 1;
      const length = Math.hypot(nx, ny, nz);
      nx /= length;
      ny /= length;
      nz /= length;
      const index = (y * SIZE + x) * 3;
      data[index] = clamp255((nx * 0.5 + 0.5) * 255);
      data[index + 1] = clamp255((ny * 0.5 + 0.5) * 255);
      data[index + 2] = clamp255((nz * 0.5 + 0.5) * 255);
    }
  }
  return { data, name };
}

// 镀锌钢：灰蓝底 + 细拉丝 + 轻微锌花
const galvanizedColor = makeColorTexture([174, 180, 186], {
  brush: 0.007,
  spangle: 0.015,
});
await writeJpeg("metal-color.jpg", SIZE, SIZE, galvanizedColor, 88);

// 不锈钢：更亮、更细的横向拉丝
const stainlessColor = makeColorTexture([201, 206, 212], {
  brush: 0.005,
  spangle: 0,
});
await writeJpeg("stainless-color.jpg", SIZE, SIZE, stainlessColor, 88);

// 铝型材：中性浅灰，细拉丝
const aluminumColor = makeColorTexture([196, 201, 207], {
  brush: 0.004,
  spangle: 0,
});
await writeJpeg("aluminum-color.jpg", SIZE, SIZE, aluminumColor, 88);

// 白色喷塑：细橘皮，无裂纹
const paintColor = makeColorTexture([238, 241, 243], { paint: true });
await writeJpeg("paint-color.jpg", SIZE, SIZE, paintColor, 90);

// 金属法线：细密横向拉丝
const metalNormal = makeNormalTexture(
  (u, v) =>
    valueNoise(u * 12, v * 210) * 0.65 +
    valueNoise(u * 40, v * 520) * 0.25 +
    fbm(u * 6, v * 6, 2) * 0.1,
  0.5,
  "metal-normal.jpg"
);
await writeJpeg(metalNormal.name, SIZE, SIZE, metalNormal.data, 94);

// 白漆法线：低幅橘皮
const paintNormal = makeNormalTexture(
  (u, v) =>
    fbm(u * 90, v * 90, 3) * 0.65 +
    valueNoise(u * 180, v * 180) * 0.35,
  0.5,
  "paint-normal.jpg"
);
await writeJpeg(paintNormal.name, SIZE, SIZE, paintNormal.data, 94);

// 织物法线：细密斜纹/纤维
const fabricSize = 256;
const fabricData = Buffer.alloc(fabricSize * fabricSize * 3);
const fabricHeight = (u, v) =>
  Math.sin(u * Math.PI * 2 * 18) * Math.sin(v * Math.PI * 2 * 18) * 0.22 +
  valueNoise(u * 120, v * 120) * 0.16;
for (let y = 0; y < fabricSize; y += 1) {
  for (let x = 0; x < fabricSize; x += 1) {
    const dx =
      fabricHeight((x + 1) / fabricSize, y / fabricSize) -
      fabricHeight((x - 1) / fabricSize, y / fabricSize);
    const dy =
      fabricHeight(x / fabricSize, (y + 1) / fabricSize) -
      fabricHeight(x / fabricSize, (y - 1) / fabricSize);
    let nx = -dx * 3.2;
    let ny = -dy * 3.2;
    let nz = 1;
    const length = Math.hypot(nx, ny, nz);
    nx /= length;
    ny /= length;
    nz /= length;
    const index = (y * fabricSize + x) * 3;
    fabricData[index] = clamp255((nx * 0.5 + 0.5) * 255);
    fabricData[index + 1] = clamp255((ny * 0.5 + 0.5) * 255);
    fabricData[index + 2] = clamp255((nz * 0.5 + 0.5) * 255);
  }
}
await writeJpeg("fabric-normal.jpg", fabricSize, fabricSize, fabricData, 94);
