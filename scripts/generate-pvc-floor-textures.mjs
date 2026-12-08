/**
 * 生成 PVC 洁净地板的运行时 PBR 贴图。
 *
 * 目标观感：浅灰均质 PVC 卷材，细橘皮压纹、低光泽、轻微云状色差，
 * 不含明显木纹/石纹，避免在洁净室地面出现不合适的装饰纹理。
 *
 * 输出：public/textures/pvc-floor/{color,normal,roughness}.jpg
 */
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const SIZE = 512;
const root = process.cwd();
const outputRoot = path.join(root, "public", "textures", "pvc-floor");
await fs.mkdir(outputRoot, { recursive: true });

function hash2(x, y) {
  let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function smooth(t) {
  return t * t * (3 - 2 * t);
}

function wrap(value, period) {
  return ((value % period) + period) % period;
}

/** 周期性 value noise，保证贴图四边可无缝平铺。 */
function periodicNoise(x, y, period) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = smooth(x - xi);
  const yf = smooth(y - yi);
  const a = hash2(wrap(xi, period), wrap(yi, period));
  const b = hash2(wrap(xi + 1, period), wrap(yi, period));
  const c = hash2(wrap(xi, period), wrap(yi + 1, period));
  const d = hash2(wrap(xi + 1, period), wrap(yi + 1, period));
  return (
    a * (1 - xf) * (1 - yf) +
    b * xf * (1 - yf) +
    c * (1 - xf) * yf +
    d * xf * yf
  );
}

function periodicFbm(u, v, baseFrequency, octaves = 3) {
  let value = 0;
  let amplitude = 0.5;
  let frequency = baseFrequency;
  let total = 0;
  for (let index = 0; index < octaves; index += 1) {
    value +=
      periodicNoise(u * frequency, v * frequency, frequency) * amplitude;
    total += amplitude;
    frequency *= 2;
    amplitude *= 0.5;
  }
  return value / total;
}

function clamp255(value) {
  return Math.max(0, Math.min(255, Math.round(value)));
}

async function writeJpeg(name, data, quality = 92) {
  const target = path.join(outputRoot, name);
  await sharp(Buffer.from(data), {
    raw: { width: SIZE, height: SIZE, channels: 3 },
  })
    .jpeg({ quality, mozjpeg: true })
    .toFile(target);
  const stat = await fs.stat(target);
  console.log(
    `${path.relative(root, target)} ${SIZE}px ${Math.round(stat.size / 1024)}KB`
  );
}

// 颜色：浅冷灰底 + 极轻云状色差 + 稀疏深/浅颗粒。
const color = Buffer.alloc(SIZE * SIZE * 3);
const base = [199, 206, 209];
for (let y = 0; y < SIZE; y += 1) {
  for (let x = 0; x < SIZE; x += 1) {
    const u = x / SIZE;
    const v = y / SIZE;
    const mottle = (periodicFbm(u, v, 6, 4) - 0.5) * 0.045;
    const fine = (periodicNoise(u * 180, v * 180, 180) - 0.5) * 0.02;
    const speck = hash2(x + 17, y + 31);
    let chips = 0;
    if (speck > 0.9975) chips = 0.055;
    else if (speck < 0.0025) chips = -0.045;
    const factor = 1 + mottle + fine + chips;
    const index = (y * SIZE + x) * 3;
    color[index] = clamp255(base[0] * factor);
    color[index + 1] = clamp255(base[1] * factor);
    color[index + 2] = clamp255(base[2] * factor);
  }
}
await writeJpeg("color.jpg", color, 92);

// 法线：细密、低幅的 PVC 压花橘皮，避免夸张凹凸。
const normal = Buffer.alloc(SIZE * SIZE * 3);
const epsilon = 1 / SIZE;
const heightAt = (u, v) =>
  periodicFbm(u, v, 48, 3) * 0.72 +
  periodicNoise(u * 192, v * 192, 192) * 0.28;
for (let y = 0; y < SIZE; y += 1) {
  for (let x = 0; x < SIZE; x += 1) {
    const u = x / SIZE;
    const v = y / SIZE;
    const dx = heightAt(u + epsilon, v) - heightAt(u - epsilon, v);
    const dy = heightAt(u, v + epsilon) - heightAt(u, v - epsilon);
    let nx = -dx * 0.28;
    let ny = -dy * 0.28;
    let nz = 1;
    const length = Math.hypot(nx, ny, nz);
    nx /= length;
    ny /= length;
    nz /= length;
    const index = (y * SIZE + x) * 3;
    normal[index] = clamp255((nx * 0.5 + 0.5) * 255);
    normal[index + 1] = clamp255((ny * 0.5 + 0.5) * 255);
    normal[index + 2] = clamp255((nz * 0.5 + 0.5) * 255);
  }
}
await writeJpeg("normal.jpg", normal, 94);

// 粗糙度：整体偏哑光，带轻微批次色差般的起伏。
const roughness = Buffer.alloc(SIZE * SIZE * 3);
for (let y = 0; y < SIZE; y += 1) {
  for (let x = 0; x < SIZE; x += 1) {
    const u = x / SIZE;
    const v = y / SIZE;
    const broad = (periodicFbm(u, v, 10, 3) - 0.5) * 26;
    const fine = (periodicNoise(u * 220, v * 220, 220) - 0.5) * 8;
    const value = clamp255(208 + broad + fine);
    const index = (y * SIZE + x) * 3;
    roughness[index] = value;
    roughness[index + 1] = value;
    roughness[index + 2] = value;
  }
}
await writeJpeg("roughness.jpg", roughness, 90);
