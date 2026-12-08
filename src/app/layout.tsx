import type { Metadata, Viewport } from "next";
import "./globals.css";
import { PwaRegister } from "@/components/vf/PwaRegister";

export const metadata: Metadata = {
  title: "桃瑶洁净室",
  description:
    "本地优先的空间设计工具：户型、3D、材质、渲染、施工图与算量",
  applicationName: "桃瑶洁净室",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/icon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "桃瑶洁净室",
  },
};

export const viewport: Viewport = {
  themeColor: "#0a0f16",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">
        <PwaRegister />
        {children}
      </body>
    </html>
  );
}
