import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "VirtualFactory 空间设计",
    short_name: "VirtualFactory",
    description:
      "本地优先的空间设计工具：户型、3D、材质、渲染、施工图与算量",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "landscape-primary",
    background_color: "#0a0f16",
    theme_color: "#0a0f16",
    lang: "zh-CN",
    categories: ["design", "productivity"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/maskable-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icons/maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "设计工作台",
        short_name: "设计",
        url: "/design",
      },
      {
        name: "组件画廊",
        short_name: "组件",
        url: "/gallery",
      },
    ],
  };
}
