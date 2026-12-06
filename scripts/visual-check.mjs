import { chromium } from "playwright-core";
import pixelmatch from "pixelmatch";
import pngjs from "pngjs";
import fs from "node:fs/promises";
import path from "node:path";

const { PNG } = pngjs;

const ROOT = process.cwd();
const PRIVATE_DIR = path.join(ROOT, "fixtures", "ui-reference", "private");
const CURRENT_DIR = path.join(PRIVATE_DIR, "current");
const DIFF_DIR = path.join(PRIVATE_DIR, "diff");
const BASE_URL = process.env.VF_BASE_URL || "http://localhost:3000";
const EDGE_CANDIDATES = [
  process.env.VF_EDGE_PATH,
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
].filter(Boolean);

async function exists(file) {
  try {
    await fs.access(file);
    return true;
  } catch {
    return false;
  }
}

async function findBrowser() {
  for (const candidate of EDGE_CANDIDATES) {
    if (await exists(candidate)) return candidate;
  }
  throw new Error(
    "No Edge/Chrome executable found. Set VF_EDGE_PATH to a Chromium browser."
  );
}

async function ensureServer() {
  try {
    const response = await fetch(BASE_URL);
    if (!response.ok) throw new Error(String(response.status));
  } catch {
    throw new Error(
      `Cannot reach ${BASE_URL}. Start the app first (pnpm dev or pnpm start).`
    );
  }
}

function collectWorkbenchMetrics() {
  const rectOf = (element) => {
    if (!element) return null;
    const rect = element.getBoundingClientRect();
    return {
      x: Math.round(rect.x),
      y: Math.round(rect.y),
      width: Math.round(rect.width),
      height: Math.round(rect.height),
    };
  };
  const all = [...document.querySelectorAll("div,aside,nav,header,main,section")];
  const byText = (text) =>
    [...document.querySelectorAll("*")].find(
      (element) =>
        (element.textContent || "").trim() === text &&
        element.children.length === 0
    );
  const top = all.find((element) => {
    const rect = element.getBoundingClientRect();
    return rect.y === 0 && rect.height >= 40 && rect.height <= 60 && rect.width > 1000;
  });
  const left = all.find((element) => {
    const rect = element.getBoundingClientRect();
    return rect.x === 0 && rect.y > 40 && rect.width >= 150 && rect.width <= 220;
  });
  const right = all.find((element) => {
    const rect = element.getBoundingClientRect();
    return rect.x > 900 && rect.width > 300 && rect.height > 600;
  });
  const quick = byText("快捷菜单")?.parentElement?.parentElement;
  const styleOf = (element) => {
    if (!element) return null;
    const style = getComputedStyle(element);
    return {
      background: style.backgroundColor,
      color: style.color,
      fontSize: style.fontSize,
      fontWeight: style.fontWeight,
      borderRadius: style.borderRadius,
    };
  };
  return {
    viewport: { width: innerWidth, height: innerHeight, dpr: devicePixelRatio },
    boxes: {
      top: rectOf(top),
      left: rectOf(left),
      right: rectOf(right),
      quick: rectOf(quick),
    },
    styles: {
      top: styleOf(top),
      left: styleOf(left),
      right: styleOf(right),
      quick: styleOf(quick),
    },
  };
}

function collectDesignMetrics() {
  const rectOf = (element) => {
    if (!element) return null;
    const rect = element.getBoundingClientRect();
    return {
      x: Math.round(rect.x),
      y: Math.round(rect.y),
      width: Math.round(rect.width),
      height: Math.round(rect.height),
    };
  };
  const all = [...document.querySelectorAll("div,aside,header,nav,main,footer")];
  const byText = (text) =>
    [...document.querySelectorAll("*")].find(
      (element) =>
        (element.textContent || "").trim() === text &&
        element.children.length === 0
    );
  const topLight = all.find((element) => {
    const rect = element.getBoundingClientRect();
    return rect.y === 0 && rect.height >= 44 && rect.height <= 52 && rect.width > 1000;
  });
  const darkTop = all.find((element) => {
    const rect = element.getBoundingClientRect();
    return (
      rect.y >= 44 &&
      rect.y <= 54 &&
      rect.height >= 32 &&
      rect.height <= 48 &&
      rect.width > 1000
    );
  });
  const leftRail = all.find((element) => {
    const rect = element.getBoundingClientRect();
    return rect.x === 0 && rect.y > 80 && rect.width >= 40 && rect.width <= 56;
  });
  const leftPanel = all.find((element) => {
    const rect = element.getBoundingClientRect();
    return rect.x > 40 && rect.x < 60 && rect.y > 80 && rect.width > 220;
  });
  const canvas = document.querySelector("main");
  const right = all.find((element) => {
    const rect = element.getBoundingClientRect();
    return rect.x > 1000 && rect.width > 200 && rect.width < 300 && rect.height > 600;
  });
  const bottom = all.find((element) => {
    const rect = element.getBoundingClientRect();
    return rect.y > 800 && rect.height >= 32 && rect.height <= 48 && rect.width > 1000;
  });
  const styleOf = (element) => {
    if (!element) return null;
    const style = getComputedStyle(element);
    return {
      background: style.backgroundColor,
      color: style.color,
      fontSize: style.fontSize,
      fontWeight: style.fontWeight,
    };
  };
  return {
    viewport: { width: innerWidth, height: innerHeight, dpr: devicePixelRatio },
    boxes: {
      topLight: rectOf(topLight),
      darkTop: rectOf(darkTop),
      leftRail: rectOf(leftRail),
      leftPanel: rectOf(leftPanel),
      canvas: rectOf(canvas),
      right: rectOf(right),
      bottom: rectOf(bottom),
      header: rectOf(byText("画户型")),
      floorHeader: rectOf(byText("楼层属性")),
    },
    styles: {
      topLight: styleOf(topLight),
      darkTop: styleOf(darkTop),
      leftPanel: styleOf(leftPanel),
      canvas: styleOf(canvas),
      right: styleOf(right),
    },
  };
}

function boxDelta(actual, expected) {
  if (!actual || !expected) return null;
  return {
    x: actual.x - expected.x,
    y: actual.y - expected.y,
    width: actual.width - expected.width,
    height: actual.height - expected.height,
  };
}

function layoutDelta(actual, expected) {
  const result = {};
  for (const [key, value] of Object.entries(expected)) {
    result[key] = {
      expected: value,
      actual: actual?.[key] ?? null,
      delta: boxDelta(actual?.[key], value),
    };
  }
  return result;
}

async function compare(name) {
  const referencePath = path.join(PRIVATE_DIR, `kujiale-${name}-1360x880.png`);
  const currentPath = path.join(CURRENT_DIR, `${name}-1360x880.png`);
  const diffPath = path.join(DIFF_DIR, `${name}-diff.png`);
  if (!(await exists(referencePath))) {
    return { name, skipped: true, reason: "reference missing" };
  }
  const reference = PNG.sync.read(await fs.readFile(referencePath));
  const current = PNG.sync.read(await fs.readFile(currentPath));
  if (
    reference.width !== current.width ||
    reference.height !== current.height
  ) {
    return {
      name,
      skipped: true,
      reason: "size mismatch",
      reference: { width: reference.width, height: reference.height },
      current: { width: current.width, height: current.height },
    };
  }
  const diff = new PNG({ width: reference.width, height: reference.height });
  const pixels = pixelmatch(
    reference.data,
    current.data,
    diff.data,
    reference.width,
    reference.height,
    { threshold: 0.1, includeAA: false }
  );
  await fs.writeFile(diffPath, PNG.sync.write(diff));
  return {
    name,
    width: reference.width,
    height: reference.height,
    diffPixels: pixels,
    totalPixels: reference.width * reference.height,
    diffPercent: Number(
      ((pixels / (reference.width * reference.height)) * 100).toFixed(2)
    ),
    currentPath,
    diffPath,
  };
}

async function main() {
  await ensureServer();
  const executablePath = await findBrowser();
  await fs.mkdir(CURRENT_DIR, { recursive: true });
  await fs.mkdir(DIFF_DIR, { recursive: true });

  const browser = await chromium.launch({ executablePath, headless: true });
  const context = await browser.newContext({
    viewport: { width: 1360, height: 880 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  const report = { generatedAt: new Date().toISOString(), baseUrl: BASE_URL };
  const workbenchExpected = {
    top: { x: 0, y: 0, width: 1360, height: 48 },
    left: { x: 0, y: 48, width: 176, height: 832 },
    right: { x: 952, y: 48, width: 408, height: 832 },
    quick: { x: 184, y: 72, width: 760, height: 228 },
  };
  const designExpected = {
    topLight: { x: 0, y: 0, width: 1360, height: 48 },
    darkTop: { x: 0, y: 48, width: 1360, height: 40 },
    leftRail: { x: 0, y: 88, width: 48, height: 752 },
    leftPanel: { x: 48, y: 88, width: 272, height: 752 },
    canvas: { x: 320, y: 88, width: 800, height: 752 },
    right: { x: 1120, y: 88, width: 240, height: 752 },
    bottom: { x: 0, y: 840, width: 1360, height: 40 },
  };

  await page.goto(BASE_URL, { waitUntil: "networkidle" });
  await page.screenshot({
    path: path.join(CURRENT_DIR, "workbench-1360x880.png"),
  });
  report.workbench = await page.evaluate(collectWorkbenchMetrics);
  report.workbench.layout = layoutDelta(
    report.workbench.boxes,
    workbenchExpected
  );
  report.workbench.diff = await compare("workbench");

  const startButton = page.getByRole("button", { name: "开始设计" }).first();
  await startButton.click();
  await page.waitForURL(/\/design\?id=/, { timeout: 15000 });
  await page.waitForTimeout(1200);
  await page.getByRole("button", { name: "3D", exact: true }).first().click();
  await page.waitForTimeout(2200);
  await page.screenshot({
    path: path.join(CURRENT_DIR, "design-shell-1360x880.png"),
  });
  report.design = await page.evaluate(collectDesignMetrics);
  report.design.layout = layoutDelta(report.design.boxes, designExpected);
  report.design.diff = await compare("design-shell");

  await browser.close();
  await fs.writeFile(
    path.join(PRIVATE_DIR, "visual-report.json"),
    JSON.stringify(report, null, 2)
  );
  console.log(JSON.stringify(report, null, 2));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
