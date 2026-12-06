"use client";

import Link from "next/link";
import { useState } from "react";
import type { ReactNode } from "react";
import {
  ArrowLeft,
  Box,
  Check,
  ChevronDown,
  Download,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";

const COLORS = [
  { name: "App", value: "#f5f6f8", className: "bg-[#f5f6f8]" },
  { name: "Panel", value: "#141920", className: "bg-[#141920]" },
  { name: "Canvas", value: "#090f17", className: "bg-[#090f17]" },
  { name: "Primary", value: "#2f6bff", className: "bg-[#2f6bff]" },
  { name: "Active", value: "#4c8dff", className: "bg-[#4c8dff]" },
  { name: "Danger", value: "#ef4444", className: "bg-red-500" },
  { name: "Success", value: "#22c55e", className: "bg-emerald-500" },
  { name: "Warning", value: "#f59e0b", className: "bg-amber-500" },
];

const BUTTONS = [
  {
    label: "主按钮",
    className: "bg-[#2f6bff] text-white hover:bg-[#245ae0]",
  },
  {
    label: "次按钮",
    className: "border border-white/10 bg-[#1b232e] text-slate-300 hover:bg-[#202a36]",
  },
  {
    label: "幽灵按钮",
    className: "text-slate-400 hover:bg-white/5 hover:text-slate-200",
  },
  {
    label: "危险按钮",
    className: "border border-red-400/20 bg-red-400/10 text-red-300 hover:bg-red-400/20",
  },
];

export default function GalleryPage() {
  const [tab, setTab] = useState<"default" | "hover" | "disabled">("default");
  const [checked, setChecked] = useState(true);
  const [slider, setSlider] = useState(64);
  const [selected, setSelected] = useState("wall");
  const [input, setInput] = useState("房间 1");

  return (
    <div className="min-h-screen bg-[#f5f6f8] text-slate-800">
      <header className="sticky top-0 z-20 flex h-12 items-center justify-between border-b border-slate-200 bg-white px-4">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex h-7 items-center gap-1 rounded px-2 text-xs text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            工作台
          </Link>
          <span className="text-sm font-semibold">VirtualFactory 组件画廊</span>
          <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] text-slate-500">
            Phase 0
          </span>
        </div>
        <span className="text-[11px] text-slate-400">
          内部视觉回归 / 状态检查
        </span>
      </header>

      <main className="mx-auto max-w-[1180px] space-y-5 p-5">
        <Section
          title="设计令牌"
          desc="当前实现使用的颜色基线；可用参考图继续取色校准。"
        >
          <div className="grid grid-cols-4 gap-3 lg:grid-cols-8">
            {COLORS.map((color) => (
              <div
                key={color.name}
                className="overflow-hidden rounded-lg border border-slate-200 bg-white"
              >
                <div className={cn("h-16", color.className)} />
                <div className="p-2">
                  <div className="text-[11px] font-medium text-slate-700">
                    {color.name}
                  </div>
                  <div className="mt-0.5 text-[10px] text-slate-400">
                    {color.value}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Section>

        <div className="grid gap-5 lg:grid-cols-2">
          <Section title="按钮" desc="默认 / hover / 禁用 / loading / 危险。">
            <div className="flex flex-wrap gap-2">
              {BUTTONS.map((button) => (
                <button
                  key={button.label}
                  type="button"
                  className={cn(
                    "h-8 rounded px-3 text-[11px] transition",
                    button.className
                  )}
                >
                  {button.label}
                </button>
              ))}
              <button
                type="button"
                disabled
                className="h-8 cursor-not-allowed rounded border border-white/10 bg-[#1b232e] px-3 text-[11px] text-slate-600"
              >
                禁用
              </button>
              <button
                type="button"
                className="flex h-8 items-center gap-1.5 rounded bg-[#2f6bff] px-3 text-[11px] text-white"
              >
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                保存中
              </button>
              <button
                type="button"
                className="flex h-8 items-center gap-1.5 rounded border border-white/10 bg-[#1b232e] px-3 text-[11px] text-slate-300"
              >
                <Download className="h-3.5 w-3.5" />
                导出
              </button>
              <button
                type="button"
                className="flex h-8 items-center gap-1.5 rounded border border-red-400/20 bg-red-400/10 px-3 text-[11px] text-red-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                删除
              </button>
            </div>
          </Section>

          <Section title="输入" desc="文本 / 数字 / 搜索 / 下拉 / 复选 / 滑杆。">
            <div className="space-y-2.5">
              <Field label="房间名称">
                <input
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  className="h-8 w-full rounded border border-white/10 bg-[#1b232e] px-2 text-[11px] text-slate-200 outline-none focus:border-[#4c8dff]"
                />
              </Field>
              <Field label="层高">
                <span className="flex h-8 w-full items-center rounded border border-white/10 bg-[#1b232e] px-2">
                  <input
                    defaultValue="2800"
                    inputMode="numeric"
                    className="min-w-0 flex-1 bg-transparent text-right text-[11px] text-slate-200 outline-none"
                  />
                  <span className="ml-1 text-[9px] text-slate-500">mm</span>
                </span>
              </Field>
              <Field label="搜索">
                <span className="flex h-8 w-full items-center gap-1.5 rounded border border-white/10 bg-[#1b232e] px-2">
                  <Search className="h-3.5 w-3.5 text-slate-500" />
                  <input
                    placeholder="搜索素材"
                    className="min-w-0 flex-1 bg-transparent text-[11px] text-slate-200 outline-none placeholder:text-slate-600"
                  />
                </span>
              </Field>
              <Field label="材质">
                <select className="h-8 w-full rounded border border-white/10 bg-[#1b232e] px-2 text-[11px] text-slate-200 outline-none">
                  <option>暖白</option>
                  <option>橡木</option>
                  <option>蓝灰</option>
                </select>
              </Field>
              <label className="flex items-center justify-between rounded border border-white/10 bg-[#1b232e] px-2 py-1.5 text-[10px] text-slate-400">
                <span>家具碰撞</span>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(event) => setChecked(event.target.checked)}
                  className="h-3.5 w-3.5 accent-[#4c8dff]"
                />
              </label>
              <label className="flex items-center gap-2 text-[10px] text-slate-400">
                <span className="w-10">曝光</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={slider}
                  onChange={(event) => setSlider(Number(event.target.value))}
                  className="h-1 flex-1 accent-[#4c8dff]"
                />
                <span className="w-8 text-right text-slate-500">{slider}</span>
              </label>
            </div>
          </Section>
        </div>

        <Section
          title="Tabs / 分段控制"
          desc="设计壳右面板、图纸视图和属性切换使用的状态。"
        >
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ["default", "3D视图"],
                ["hover", "房间选择"],
                ["disabled", "图纸视图"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={cn(
                  "rounded px-3 py-1.5 text-[11px] transition",
                  tab === key
                    ? "bg-[#1b2b42] text-[#8fc0ff]"
                    : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
                )}
                onClick={() => setTab(key)}
              >
                {label}
              </button>
            ))}
            <span className="mx-2 h-4 w-px bg-white/10" />
            {["2D", "3D"].map((mode) => (
              <button
                key={mode}
                type="button"
                className={cn(
                  "h-7 rounded px-3 text-[11px]",
                  selected === mode.toLowerCase()
                    ? "bg-[#2f6bff] text-white"
                    : "border border-white/10 bg-[#1b232e] text-slate-400"
                )}
                onClick={() => setSelected(mode.toLowerCase())}
              >
                {mode}
              </button>
            ))}
          </div>
        </Section>

        <div className="grid gap-5 lg:grid-cols-2">
          <Section title="卡片" desc="项目卡片、运营卡片、属性卡片。">
            <div className="grid grid-cols-2 gap-3">
              <div className="overflow-hidden rounded-lg border border-white/10 bg-[#1b232e]">
                <div className="flex h-20 items-center justify-center bg-gradient-to-br from-[#eef4ff] to-[#dfe9ff] text-[#2f6bff]">
                  <Box className="h-7 w-7" />
                </div>
                <div className="p-2">
                  <div className="text-[11px] font-medium text-slate-200">
                    未命名
                  </div>
                  <div className="mt-0.5 text-[9px] text-slate-500">
                    公装设计 · 1 个房间 · 7.80 m²
                  </div>
                </div>
              </div>
              <div className="flex flex-col justify-between rounded-lg bg-gradient-to-br from-[#3d7bff] to-[#6a9cff] p-3 text-white">
                <div>
                  <div className="text-[12px] font-semibold">资源中心</div>
                  <div className="mt-1 text-[10px] leading-4 text-white/80">
                    本地素材、材质与模板统一管理
                  </div>
                </div>
                <button
                  type="button"
                  className="mt-2 flex h-6 w-6 items-center justify-center rounded-full bg-white text-slate-700"
                >
                  <ArrowLeft className="h-3 w-3 rotate-180" />
                </button>
              </div>
            </div>
          </Section>

          <Section title="状态" desc="空态 / 加载 / 错误 / 选中 / 禁用。">
            <div className="space-y-2">
              <div className="rounded border border-dashed border-white/10 px-3 py-4 text-center text-[10px] text-slate-600">
                空态：还没有素材
              </div>
              <div className="flex items-center gap-2 rounded border border-white/10 bg-[#1b232e] px-3 py-2 text-[10px] text-slate-400">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                加载中：正在解析 GLB…
              </div>
              <div className="rounded border border-red-400/20 bg-red-400/10 px-3 py-2 text-[10px] text-red-300">
                错误：导入失败，文件不是有效的 GLB
              </div>
              <div className="rounded border border-[#4c8dff] bg-[#1b2b42] px-3 py-2 text-[10px] text-[#8fc0ff]">
                选中：三人沙发
              </div>
              <div className="rounded border border-white/10 bg-[#1b232e] px-3 py-2 text-[10px] text-slate-600">
                禁用：保存中不可重复提交
              </div>
            </div>
          </Section>
        </div>

        <Section title="图标" desc="Lucide 线性图标，统一 14/16/20/24px。">
          <div className="flex flex-wrap items-center gap-4 text-slate-400">
            {[Check, Plus, Search, Download, Sparkles, ChevronDown].map(
              (Icon, index) => (
                <span key={index} className="flex items-center gap-1.5 text-[10px]">
                  <Icon className="h-5 w-5" />
                  {index === 0 ? "Check" : index === 1 ? "Plus" : "Icon"}
                </span>
              )
            )}
          </div>
        </Section>
      </main>
    </div>
  );
}

function Section({
  title,
  desc,
  children,
}: {
  title: string;
  desc: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-lg bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-sm font-semibold text-slate-800">{title}</h2>
        <p className="text-[10px] text-slate-400">{desc}</p>
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="flex items-center gap-3 text-[10px] text-slate-400">
      <span className="w-16 shrink-0">{label}</span>
      {children}
    </label>
  );
}
