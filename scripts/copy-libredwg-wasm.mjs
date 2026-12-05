import { copyFileSync, mkdirSync, existsSync, readFileSync, writeFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const srcDir = join(root, "node_modules", "@mlightcad", "libredwg-web", "wasm");
const destDir = join(root, "public", "libredwg");
const vendorDir = join(root, "src", "vendor");

/** 去掉 Node 专用 import('module')，避免 Next/Turbopack 打包失败 */
function patchGlue(js) {
  let out = js;
  // 强制浏览器路径（Next 常 polyfill process.versions.node）
  out = out.replace(
    /ENVIRONMENT_IS_NODE\s*=\s*typeof process\s*==\s*"object"\s*&&\s*typeof process\.versions\s*==\s*"object"\s*&&\s*typeof process\.versions\.node\s*==\s*"string"\s*&&\s*process\.type\s*!=\s*"renderer"\s*;/,
    "ENVIRONMENT_IS_NODE=false;"
  );
  out = out.replace(
    /const\s*\{\s*createRequire\s*\}\s*=\s*await\s*import\s*\(\s*"module"\s*\)\s*;/g,
    "const createRequire=()=>{throw new Error('require unavailable')};"
  );
  out = out.replace(
    /const\s*\{\s*createRequire\s*\}\s*=\s*await\s*import\s*\(\s*'module'\s*\)\s*;/g,
    "const createRequire=()=>{throw new Error('require unavailable')};"
  );
  out = out.replace(
    /await\s*import\s*\(\s*"module"\s*\)/g,
    'Promise.resolve({createRequire:()=>{throw new Error("require unavailable")}})'
  );
  return out;
}

if (!existsSync(srcDir)) {
  console.warn("[copy-libredwg-wasm] package wasm not found, skip");
  process.exit(0);
}

mkdirSync(destDir, { recursive: true });
mkdirSync(vendorDir, { recursive: true });

const wasmName = "libredwg-web.wasm";
const jsName = "libredwg-web.js";

copyFileSync(join(srcDir, wasmName), join(destDir, wasmName));

const original = readFileSync(join(srcDir, jsName), "utf8");
const patched = patchGlue(original);
if (patched === original) {
  console.warn(
    "[copy-libredwg-wasm] WARNING: glue patch patterns did not match; bundler may still fail"
  );
}
writeFileSync(join(destDir, jsName), patched);
writeFileSync(join(vendorDir, "libredwg-web-glue.js"), patched);
// 同步打进 node_modules，供包内相对 import 使用
writeFileSync(join(srcDir, jsName), patched);

console.log("[copy-libredwg-wasm] patched glue → public/libredwg + src/vendor + node_modules");
