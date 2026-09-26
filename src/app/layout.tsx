import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VirtualFactory",
  description: "公装户型设计 · 2D 编辑 + 3D 预览",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">{children}</body>
    </html>
  );
}
