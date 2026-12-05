import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  eslint: { ignoreDuringBuilds: true },
  serverExternalPackages: ["@mlightcad/libredwg-web"],
  /**
   * LibreDwg Emscripten 胶水含 `import("module")`（Node 分支）。
   * Turbopack 会静态解析导致 Can't resolve 'module'。
   * 别名到 stub + 使用 postinstall 打补丁后的胶水。
   */
  turbopack: {
    resolveAlias: {
      module: "./src/shims/node-module-stub.js",
      "@mlightcad/libredwg-web/wasm/libredwg-web.js":
        "./src/vendor/libredwg-web-glue.js",
    },
  },
  webpack: (config, { isServer }) => {
    config.resolve = config.resolve ?? {};
    config.resolve.alias = {
      ...config.resolve.alias,
      module: path.resolve(__dirname, "src/shims/node-module-stub.js"),
      "@mlightcad/libredwg-web/wasm/libredwg-web.js": path.resolve(
        __dirname,
        "src/vendor/libredwg-web-glue.js"
      ),
    };
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        module: false,
        fs: false,
        path: false,
      };
    }
    return config;
  },
};

export default nextConfig;
