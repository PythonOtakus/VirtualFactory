"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  ArrowRight,
  Bell,
  Box,
  Check,
  CircleHelp,
  Download,
  FileJson,
  FolderOpen,
  HardDrive,
  Images,
  Library,
  Palette,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  deleteAsset,
  getAssetRecord,
  saveAsset,
} from "@/lib/vf/storage";
import {
  AI_STYLES,
  suggestAiLayout,
  type VfAiLayoutResult,
  type VfAiStyle,
} from "@/lib/vf/ai-layout";
import {
  DEFAULT_PREFERENCES,
  getPreferences,
  resetPreferences,
  savePreferences,
  type VfPreferences,
} from "@/lib/vf/preferences";
import {
  ANNOUNCEMENTS,
  DECOR_STYLES,
  createDecorBoard,
  loadDecorBoards,
  saveDecorBoards,
  type VfAnnouncement,
  type VfDecorBoard,
} from "@/lib/vf/workspace";
import {
  PROJECT_KIND_LABEL,
  makeId,
  type VfAsset,
  type VfAssetRecord,
  type VfProject,
  type VfProjectKind,
} from "@/lib/vf/types";
import { formatArea } from "@/lib/vf/units";
import { cn } from "@/lib/utils";

export type WorkbenchNav =
  | "home"
  | "projects"
  | "ai"
  | "assets"
  | "favorites"
  | "decor"
  | "settings"
  | "help"
  | "announcements";

type CommonPageProps = {
  assets: VfAsset[];
  projects: VfProject[];
  onToast: (text: string) => void;
  onNavigate: (nav: WorkbenchNav) => void;
};

type AssetPageProps = CommonPageProps & {
  favoriteIds: string[];
  onToggleFavorite: (id: string) => void;
  onAssetsChanged: () => Promise<void>;
  onOpenSample: () => void;
  onOpenRealisticSample: () => void;
  onOpenCleanroomSample: () => void;
};

function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-base font-semibold text-slate-800">{title}</h1>
        {description && (
          <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-400">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

function usedAssetCount(projects: VfProject[], assetId: string): number {
  return projects.reduce(
    (total, project) =>
      total + project.items.filter((item) => item.assetId === assetId).length,
    0
  );
}

function safeFileName(value: string): string {
  return value.replace(/[\\/:*?"<>|]/g, "_").trim() || "asset";
}

function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function AssetGrid({
  assets,
  favoriteIds,
  projects,
  onToggleFavorite,
  onDownload,
  onDelete,
}: {
  assets: VfAsset[];
  favoriteIds: string[];
  projects: VfProject[];
  onToggleFavorite: (id: string) => void;
  onDownload: (asset: VfAsset) => void;
  onDelete: (asset: VfAsset) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
      {assets.map((asset) => {
        const favorite = favoriteIds.includes(asset.id);
        const used = usedAssetCount(projects, asset.id);
        return (
          <article
            key={asset.id}
            className="group flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm transition hover:border-[#2f6bff]/40 hover:shadow-md"
          >
            <div className="relative flex h-32 items-center justify-center bg-gradient-to-br from-[#f7f9fc] to-[#e9eef8]">
              {asset.thumbnail ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={asset.thumbnail}
                  alt={asset.name}
                  className="h-full w-full object-contain p-2"
                />
              ) : (
                <Box className="h-10 w-10 text-slate-300" />
              )}
              <button
                type="button"
                className={cn(
                  "absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 shadow-sm transition",
                  favorite
                    ? "text-amber-500"
                    : "text-slate-400 hover:text-amber-500"
                )}
                title={favorite ? "取消收藏" : "收藏素材"}
                aria-label={favorite ? "取消收藏" : "收藏素材"}
                onClick={() => onToggleFavorite(asset.id)}
              >
                <Star
                  className={cn("h-4 w-4", favorite && "fill-current")}
                />
              </button>
              {used > 0 && (
                <span className="absolute left-2 top-2 rounded bg-slate-900/75 px-1.5 py-0.5 text-[10px] text-white">
                  使用中 {used}
                </span>
              )}
            </div>
            <div className="flex flex-1 flex-col p-3">
              <div className="truncate text-xs font-medium text-slate-700">
                {asset.name}
              </div>
              <div className="mt-1 text-[11px] text-slate-400">
                {asset.widthMm} × {asset.depthMm} × {asset.heightMm} mm
              </div>
              <div className="mt-0.5 text-[10px] text-slate-300">
                {new Date(asset.createdAt).toLocaleString("zh-CN")}
              </div>
              <div className="mt-auto flex items-center gap-3 pt-3 text-[11px]">
                <button
                  type="button"
                  className="flex items-center gap-1 text-slate-500 hover:text-[#2f6bff]"
                  onClick={() => onDownload(asset)}
                >
                  <Download className="h-3 w-3" />
                  下载 GLB
                </button>
                <button
                  type="button"
                  className="ml-auto flex items-center gap-1 text-slate-400 hover:text-red-500"
                  onClick={() => onDelete(asset)}
                >
                  <Trash2 className="h-3 w-3" />
                  删除
                </button>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}

export function AiDesignPage({
  projects,
  assets,
  onToast,
  onNavigate,
  onApply,
}: CommonPageProps & {
  onApply: (
    project: VfProject,
    result: VfAiLayoutResult
  ) => Promise<void> | void;
}) {
  const eligible = projects.filter((project) => project.rooms.length > 0);
  const [projectId, setProjectId] = useState("");
  const [style, setStyle] = useState<VfAiStyle>("modern");
  const [replaceExisting, setReplaceExisting] = useState(true);
  const [result, setResult] = useState<VfAiLayoutResult | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setProjectId((current) =>
      eligible.some((project) => project.id === current)
        ? current
        : eligible[0]?.id ?? ""
    );
  }, [projects]);

  useEffect(() => {
    setResult(null);
  }, [projectId, style, replaceExisting]);

  const project = eligible.find((entry) => entry.id === projectId) ?? null;
  const styleDefinition =
    AI_STYLES.find((entry) => entry.id === style) ?? AI_STYLES[0];

  const generate = () => {
    if (!project) return;
    setBusy(true);
    try {
      const next = suggestAiLayout(project, assets, style, {
        replaceExisting,
      });
      setResult(next);
      onToast(
        next.items.length > 0
          ? `已生成 ${next.items.length} 件家具的布置建议`
          : "没有生成新的家具，请查看提示"
      );
    } catch (error) {
      onToast(error instanceof Error ? error.message : "布局生成失败");
    } finally {
      setBusy(false);
    }
  };

  const apply = async () => {
    if (!project || !result || result.items.length === 0) return;
    setBusy(true);
    try {
      await onApply(project, result);
    } catch (error) {
      onToast(error instanceof Error ? error.message : "应用布局失败");
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[960px] flex-col gap-4 p-6">
      <PageHeader
        title="AI 智能设计"
        description="本地规则引擎：读取房间尺寸和本地 GLB 素材名称，按风格生成可编辑的家具布置，再保存为方案副本。不上传项目，不调用云端。"
        actions={
          <>
            <Button size="sm" variant="outline" onClick={() => onNavigate("projects")}>
              <FolderOpen className="h-4 w-4" />
              我的方案
            </Button>
            <Button size="sm" variant="outline" onClick={() => onNavigate("assets")}>
              <Library className="h-4 w-4" />
              素材库（{assets.length}）
            </Button>
          </>
        }
      />

      {eligible.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white p-16 text-center">
          <Sparkles className="mb-3 h-9 w-9 text-slate-300" />
          <div className="text-sm font-medium text-slate-600">还没有可分析的户型</div>
          <div className="mt-1 max-w-md text-xs leading-5 text-slate-400">
            AI 布局需要闭合房间。新建设计并绘制墙体，或载入真实样板 / 别墅样板后再回来。
          </div>
          <div className="mt-4 flex gap-2">
            <Button size="sm" onClick={() => onNavigate("projects")}>
              打开我的方案
            </Button>
            <Button size="sm" variant="outline" onClick={() => onNavigate("assets")}>
              载入样板
            </Button>
          </div>
        </div>
      ) : (
        <>
          <section className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_200px]">
              <label className="text-[11px] text-slate-500">
                选择方案
                <select
                  className="mt-1 h-9 w-full rounded border border-slate-200 bg-white px-2 text-xs text-slate-700 outline-none focus:border-[#2f6bff]"
                  value={projectId}
                  onChange={(event) => setProjectId(event.target.value)}
                >
                  {eligible.map((entry) => (
                    <option key={entry.id} value={entry.id}>
                      {entry.name}（{entry.rooms.length} 个房间）
                    </option>
                  ))}
                </select>
              </label>
              <div className="text-[11px] text-slate-500">
                风格
                <div className="mt-1 flex h-9 items-center rounded border border-slate-200 px-2 text-xs text-slate-700">
                  {styleDefinition.label}
                  <span className="ml-2 truncate text-[10px] text-slate-400">
                    {styleDefinition.desc}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {AI_STYLES.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  className={cn(
                    "rounded-full px-3 py-1 text-[11px] transition",
                    entry.id === style
                      ? "bg-[#2f6bff] text-white"
                      : "bg-slate-100 text-slate-500 hover:text-slate-700"
                  )}
                  onClick={() => setStyle(entry.id)}
                >
                  {entry.label}
                </button>
              ))}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-[10px] text-slate-400">布置方式</span>
              {[
                { value: true, label: "全新布置" },
                { value: false, label: "保留现有家具" },
              ].map((option) => (
                <button
                  key={String(option.value)}
                  type="button"
                  className={cn(
                    "rounded px-2.5 py-1 text-[11px] transition",
                    replaceExisting === option.value
                      ? "bg-[#eaf1ff] font-medium text-[#2f6bff]"
                      : "bg-slate-100 text-slate-500 hover:text-slate-700"
                  )}
                  onClick={() => setReplaceExisting(option.value)}
                >
                  {option.label}
                </button>
              ))}
              <span className="text-[10px] text-slate-400">
                {replaceExisting
                  ? "副本只保留生成结果，原方案不变"
                  : "副本保留原家具，并补充空房间"}
              </span>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3">
              <Button size="sm" onClick={generate} disabled={busy || !project}>
                <Sparkles className="h-4 w-4" />
                {busy ? "正在分析…" : "生成布局建议"}
              </Button>
              {project && (
                <span className="text-[11px] text-slate-400">
                  {project.rooms.length} 个房间 ·{" "}
                  {formatArea(
                    project.rooms.reduce(
                      (sum, room) => sum + room.areaMm2,
                      0
                    )
                  )}{" "}
                  · {assets.length} 个本地素材
                </span>
              )}
              {assets.length === 0 && (
                <span className="rounded bg-amber-50 px-2 py-1 text-[10px] text-amber-700">
                  素材库为空，先载入样板或导入 GLB
                </span>
              )}
            </div>
          </section>

          {result && (
            <>
              {result.warnings.length > 0 && (
                <section className="rounded-lg border border-amber-200 bg-amber-50/60 p-3">
                  <div className="text-[11px] font-medium text-amber-800">
                    生成提示
                  </div>
                  <ul className="mt-1 space-y-1 text-[11px] leading-5 text-amber-700">
                    {result.warnings.slice(0, 8).map((warning) => (
                      <li key={warning}>· {warning}</li>
                    ))}
                  </ul>
                </section>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                {result.rooms.map((room) => (
                  <section
                    key={room.roomId}
                    className="rounded-lg border border-slate-200 bg-white p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs font-semibold text-slate-700">
                        {room.roomName}
                      </div>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-500">
                        {room.itemCount} 件
                      </span>
                    </div>
                    {room.itemNames.length > 0 ? (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {room.itemNames.map((name, index) => (
                          <span
                            key={`${room.roomId}-${name}-${index}`}
                            className="rounded bg-[#f2f6ff] px-1.5 py-0.5 text-[10px] text-[#2f6bff]"
                          >
                            {name}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <div className="mt-2 text-[11px] text-slate-400">
                        未自动布置家具
                      </div>
                    )}
                    {room.notes.map((note) => (
                      <p
                        key={note}
                        className="mt-2 text-[10px] leading-4 text-slate-400"
                      >
                        {note}
                      </p>
                    ))}
                  </section>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-4">
                <div className="text-[11px] text-slate-400">
                  生成 {result.items.length} 件家具 · 风格 {result.styleLabel} ·
                  将保存为方案副本，原方案不变
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={generate} disabled={busy}>
                    重新生成
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => void apply()}
                    disabled={busy || result.items.length === 0}
                  >
                    应用为方案副本
                  </Button>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

export function AssetsPage({
  assets,
  projects,
  favoriteIds,
  onToggleFavorite,
  onAssetsChanged,
  onToast,
  onOpenSample,
  onOpenRealisticSample,
  onOpenCleanroomSample,
}: AssetPageProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"recent" | "name" | "size">("recent");
  const [busy, setBusy] = useState(false);
  const [importProgress, setImportProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);

  const visible = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    const filtered = keyword
      ? assets.filter((asset) => asset.name.toLowerCase().includes(keyword))
      : assets;
    if (sort === "name") {
      return [...filtered].sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));
    }
    if (sort === "size") {
      return [...filtered].sort(
        (a, b) =>
          b.widthMm * b.depthMm * b.heightMm -
          a.widthMm * a.depthMm * a.heightMm
      );
    }
    return filtered;
  }, [assets, query, sort]);

  const importFiles = async (files: File[]) => {
    if (files.length === 0) return;
    setBusy(true);
    setImportProgress({ done: 0, total: files.length });
    let imported = 0;
    const failures: string[] = [];
    try {
      const { inspectGlb, yieldToMainThread } = await import("@/lib/vf/glb");
      for (let index = 0; index < files.length; index += 1) {
        const file = files[index];
        try {
          if (!/\.glb$/i.test(file.name)) {
            throw new Error("仅支持 .glb");
          }
          const inspection = await inspectGlb(file);
          const name = file.name.replace(/\.glb$/i, "").trim() || "导入素材";
          const record: VfAssetRecord = {
            id: makeId(),
            name,
            widthMm: inspection.widthMm,
            depthMm: inspection.depthMm,
            heightMm: inspection.heightMm,
            thumbnail: inspection.thumbnail,
            createdAt: new Date().toISOString(),
            blob: file,
          };
          await saveAsset(record);
          imported += 1;
        } catch (error) {
          failures.push(
            `${file.name}: ${error instanceof Error ? error.message : "解析失败"}`
          );
        }
        setImportProgress({ done: index + 1, total: files.length });
        await yieldToMainThread();
      }
    } catch (error) {
      failures.push(
        `导入失败：${error instanceof Error ? error.message : "解析失败"}`
      );
    } finally {
      try {
        await onAssetsChanged();
      } finally {
        setBusy(false);
        setImportProgress(null);
      }
    }
    if (failures.length > 0) {
      onToast(
        `已导入 ${imported} 个，${failures.length} 个失败：${failures[0]}`
      );
    } else if (imported === 1) {
      onToast("已导入 1 个 GLB 素材");
    } else {
      onToast(`已导入 ${imported} 个 GLB 素材`);
    }
  };

  const download = async (asset: VfAsset) => {
    try {
      const record = await getAssetRecord(asset.id);
      if (!record) throw new Error("素材不存在");
      downloadBlob(record.blob, `${safeFileName(asset.name)}.glb`);
    } catch (error) {
      onToast(error instanceof Error ? error.message : "素材下载失败");
    }
  };

  const remove = async (asset: VfAsset) => {
    const used = usedAssetCount(projects, asset.id);
    if (used > 0) {
      onToast(`该素材正被 ${used} 件家具使用，请先从方案中删除`);
      return;
    }
    if (!window.confirm(`删除本地素材「${asset.name}」？`)) return;
    try {
      await deleteAsset(asset.id);
      await onAssetsChanged();
      onToast("已删除本地素材");
    } catch {
      onToast("素材删除失败");
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[1050px] flex-col gap-4 p-6">
      <PageHeader
        title="我的素材库"
        description="项目、收藏和软装方案都保存在当前浏览器。导入的 GLB 会生成缩略图与真实尺寸，布置时只显示带缩略图的本地素材。"
        actions={
          <>
            <Button
              size="sm"
              variant="outline"
              onClick={onOpenCleanroomSample}
            >
              洁净室样板
            </Button>
            <Button size="sm" variant="outline" onClick={onOpenRealisticSample}>
              真实样板
            </Button>
            <Button size="sm" variant="outline" onClick={onOpenSample}>
              别墅样板
            </Button>
            <Button
              size="sm"
              onClick={() => fileRef.current?.click()}
              disabled={busy}
            >
              <Upload className="h-4 w-4" />
              {busy
                ? importProgress
                  ? `正在导入 ${importProgress.done}/${importProgress.total}…`
                  : "正在导入…"
                : "导入 GLB"}
            </Button>
          </>
        }
      />
      <input
        ref={fileRef}
        type="file"
        accept=".glb,model/gltf-binary"
        multiple
        aria-label="导入 GLB 素材"
        className="sr-only"
        onChange={(event) => {
          void importFiles(Array.from(event.target.files ?? []));
          event.target.value = "";
        }}
      />

      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2">
        <label className="flex min-w-[220px] flex-1 items-center gap-2 text-slate-400">
          <Search className="h-4 w-4" />
          <input
            className="h-7 w-full bg-transparent text-xs text-slate-700 outline-none placeholder:text-slate-400"
            placeholder="搜索素材名称"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <select
          className="h-7 rounded border border-slate-200 bg-white px-2 text-[11px] text-slate-600"
          value={sort}
          onChange={(event) =>
            setSort(event.target.value as "recent" | "name" | "size")
          }
          aria-label="素材排序"
        >
          <option value="recent">最近导入</option>
          <option value="name">按名称</option>
          <option value="size">按体积</option>
        </select>
        <span className="text-[11px] text-slate-400">
          {visible.length} / {assets.length} 个素材
        </span>
      </div>

      {assets.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white p-16 text-center">
          <Library className="mb-3 h-9 w-9 text-slate-300" />
          <div className="text-sm font-medium text-slate-600">还没有本地素材</div>
          <div className="mt-1 max-w-md text-xs leading-5 text-slate-400">
            载入样板可以带入 23 个实景 GLB 素材，也可以导入自己的 GLB。素材只保存在当前浏览器。
          </div>
          <div className="mt-4 flex gap-2">
            <Button size="sm" onClick={() => fileRef.current?.click()}>
              导入 GLB
            </Button>
            <Button size="sm" variant="outline" onClick={onOpenRealisticSample}>
              载入真实样板
            </Button>
          </div>
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white p-12 text-center text-xs text-slate-400">
          没有匹配「{query}」的素材
        </div>
      ) : (
        <AssetGrid
          assets={visible}
          favoriteIds={favoriteIds}
          projects={projects}
          onToggleFavorite={onToggleFavorite}
          onDownload={(asset) => void download(asset)}
          onDelete={(asset) => void remove(asset)}
        />
      )}
    </div>
  );
}

export function FavoritesPage({
  assets,
  projects,
  favoriteIds,
  onToggleFavorite,
  onAssetsChanged,
  onToast,
  onNavigate,
  onOpenCleanroomSample,
}: AssetPageProps & { onNavigate: (nav: WorkbenchNav) => void }) {
  const favorites = assets.filter((asset) => favoriteIds.includes(asset.id));

  const download = async (asset: VfAsset) => {
    try {
      const record = await getAssetRecord(asset.id);
      if (!record) throw new Error("素材不存在");
      downloadBlob(record.blob, `${safeFileName(asset.name)}.glb`);
    } catch (error) {
      onToast(error instanceof Error ? error.message : "素材下载失败");
    }
  };

  const remove = async (asset: VfAsset) => {
    const used = usedAssetCount(projects, asset.id);
    if (used > 0) {
      onToast(`该素材正被 ${used} 件家具使用，请先从方案中删除`);
      return;
    }
    if (!window.confirm(`删除本地素材「${asset.name}」？`)) return;
    try {
      await deleteAsset(asset.id);
      await onAssetsChanged();
      onToast("已删除本地素材");
    } catch {
      onToast("素材删除失败");
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[1050px] flex-col gap-4 p-6">
      <PageHeader
        title="我的收藏夹"
        description="收藏保存在当前浏览器，与设计器布置面板中的收藏同步。取消收藏后素材仍保留在素材库。"
        actions={
          <>
            <Button
              size="sm"
              variant="outline"
              onClick={onOpenCleanroomSample}
            >
              洁净室样板
            </Button>
            <Button size="sm" variant="outline" onClick={() => onNavigate("assets")}>
              <Library className="h-4 w-4" />
              打开素材库
            </Button>
          </>
        }
      />
      {favorites.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white p-16 text-center">
          <Star className="mb-3 h-9 w-9 text-slate-300" />
          <div className="text-sm font-medium text-slate-600">还没有收藏素材</div>
          <div className="mt-1 text-xs text-slate-400">
            在素材库或设计器布置面板点击星标即可收藏
          </div>
          <Button
            className="mt-4"
            size="sm"
            variant="outline"
            onClick={() => onNavigate("assets")}
          >
            去素材库
          </Button>
        </div>
      ) : (
        <>
          <div className="text-[11px] text-slate-400">
            共 {favorites.length} 个收藏素材
          </div>
          <AssetGrid
            assets={favorites}
            favoriteIds={favoriteIds}
            projects={projects}
            onToggleFavorite={onToggleFavorite}
            onDownload={(asset) => void download(asset)}
            onDelete={(asset) => void remove(asset)}
          />
        </>
      )}
    </div>
  );
}

export function DecorPage({
  assets,
  onToast,
  onNavigate,
}: CommonPageProps) {
  const [boards, setBoards] = useState<VfDecorBoard[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const loaded = loadDecorBoards();
    setBoards(loaded);
    setSelectedId(loaded[0]?.id ?? null);
  }, []);

  const selected = boards.find((board) => board.id === selectedId) ?? null;
  const availableAssets = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return keyword
      ? assets.filter((asset) => asset.name.toLowerCase().includes(keyword))
      : assets;
  }, [assets, query]);

  const commit = (next: VfDecorBoard[]) => {
    setBoards(next);
    saveDecorBoards(next);
  };

  const addBoard = () => {
    const board = createDecorBoard(`软装方案 ${boards.length + 1}`);
    commit([board, ...boards]);
    setSelectedId(board.id);
  };

  const updateBoard = (id: string, patch: Partial<VfDecorBoard>) => {
    commit(
      boards.map((board) =>
        board.id === id
          ? { ...board, ...patch, updatedAt: new Date().toISOString() }
          : board
      )
    );
  };

  const removeBoard = (board: VfDecorBoard) => {
    if (!window.confirm(`删除软装方案「${board.name}」？`)) return;
    const next = boards.filter((entry) => entry.id !== board.id);
    commit(next);
    setSelectedId(next[0]?.id ?? null);
    onToast("已删除软装方案");
  };

  const toggleAsset = (board: VfDecorBoard, assetId: string) => {
    const assetIds = board.assetIds.includes(assetId)
      ? board.assetIds.filter((id) => id !== assetId)
      : [...board.assetIds, assetId];
    updateBoard(board.id, { assetIds });
  };

  const exportBoard = (board: VfDecorBoard) => {
    const rows: string[][] = [
      ["软装方案", board.name],
      ["风格", board.style],
      ["色板", board.palette.join(" ")],
      ["备注", board.notes.replace(/\r?\n/g, " ")],
      [],
      ["序号", "素材", "宽(mm)", "深(mm)", "高(mm)"],
      ...board.assetIds
        .map((id) => assets.find((asset) => asset.id === id))
        .filter((asset): asset is VfAsset => Boolean(asset))
        .map((asset, index) => [
          String(index + 1),
          asset.name,
          String(asset.widthMm),
          String(asset.depthMm),
          String(asset.heightMm),
        ]),
    ];
    const csv = rows
      .map((row) =>
        row
          .map((cell) => `"${cell.replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\r\n");
    downloadBlob(
      new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" }),
      `${safeFileName(board.name)}.csv`
    );
    onToast("已导出软装清单 CSV");
  };

  return (
    <div className="mx-auto flex w-full max-w-[1150px] flex-col gap-4 p-6">
      <PageHeader
        title="软装方案"
        description="本地软装板：组合素材、色板与说明，可导出 CSV 清单。软装方案与项目分开保存，不会自动加入三维场景。"
        actions={
          <Button size="sm" onClick={addBoard}>
            <Plus className="h-4 w-4" />
            新建方案
          </Button>
        }
      />

      {boards.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white p-16 text-center">
          <Palette className="mb-3 h-9 w-9 text-slate-300" />
          <div className="text-sm font-medium text-slate-600">还没有软装方案</div>
          <div className="mt-1 max-w-md text-xs leading-5 text-slate-400">
            新建一个软装板，从素材库挑选家具，整理色板和说明，再导出清单给客户或施工方。
          </div>
          <Button className="mt-4" size="sm" onClick={addBoard}>
            新建软装方案
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
          <aside className="space-y-2">
            {boards.map((board) => (
              <button
                key={board.id}
                type="button"
                className={cn(
                  "w-full rounded-lg border bg-white p-3 text-left transition",
                  board.id === selectedId
                    ? "border-[#2f6bff]/50 shadow-sm ring-1 ring-[#2f6bff]/20"
                    : "border-slate-200 hover:border-slate-300"
                )}
                onClick={() => setSelectedId(board.id)}
              >
                <div className="truncate text-xs font-medium text-slate-700">
                  {board.name}
                </div>
                <div className="mt-1 text-[11px] text-slate-400">
                  {board.style} · {board.assetIds.length} 件素材
                </div>
                <div className="mt-0.5 text-[10px] text-slate-300">
                  {new Date(board.updatedAt).toLocaleString("zh-CN")}
                </div>
              </button>
            ))}
          </aside>

          {selected ? (
            <section className="space-y-4 rounded-lg border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-end gap-3">
                <label className="min-w-[220px] flex-1 text-[11px] text-slate-500">
                  方案名称
                  <input
                    className="mt-1 h-8 w-full rounded border border-slate-200 px-2 text-xs text-slate-700 outline-none focus:border-[#2f6bff]"
                    value={selected.name}
                    onChange={(event) =>
                      updateBoard(selected.id, { name: event.target.value })
                    }
                  />
                </label>
                <label className="w-[150px] text-[11px] text-slate-500">
                  风格
                  <select
                    className="mt-1 h-8 w-full rounded border border-slate-200 bg-white px-2 text-xs text-slate-700 outline-none focus:border-[#2f6bff]"
                    value={selected.style}
                    onChange={(event) =>
                      updateBoard(selected.id, { style: event.target.value })
                    }
                  >
                    {DECOR_STYLES.map((style) => (
                      <option key={style} value={style}>
                        {style}
                      </option>
                    ))}
                  </select>
                </label>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => exportBoard(selected)}
                >
                  <Download className="h-4 w-4" />
                  导出 CSV
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-red-500 hover:bg-red-50"
                  onClick={() => removeBoard(selected)}
                >
                  <Trash2 className="h-4 w-4" />
                  删除
                </Button>
              </div>

              <div>
                <div className="mb-2 text-[11px] font-medium text-slate-500">
                  色板
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {selected.palette.map((color, index) => (
                    <span
                      key={`${selected.id}-${index}`}
                      className="group relative inline-flex h-9 w-9 overflow-hidden rounded-full border border-slate-200"
                      style={{ backgroundColor: color }}
                    >
                      <input
                        type="color"
                        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                        value={color}
                        aria-label={`色板颜色 ${index + 1}`}
                        onChange={(event) => {
                          const palette = [...selected.palette];
                          palette[index] = event.target.value;
                          updateBoard(selected.id, { palette });
                        }}
                      />
                      <button
                        type="button"
                        className="absolute -right-1 -top-1 hidden h-4 w-4 items-center justify-center rounded-full bg-slate-900 text-white group-hover:flex"
                        title="删除颜色"
                        onClick={() => {
                          const palette = selected.palette.filter(
                            (_, entryIndex) => entryIndex !== index
                          );
                          updateBoard(selected.id, { palette });
                        }}
                      >
                        <X className="h-2.5 w-2.5" />
                      </button>
                    </span>
                  ))}
                  {selected.palette.length < 8 && (
                    <button
                      type="button"
                      className="flex h-9 items-center gap-1 rounded-full border border-dashed border-slate-300 px-3 text-[11px] text-slate-400 hover:border-slate-400 hover:text-slate-600"
                      onClick={() =>
                        updateBoard(selected.id, {
                          palette: [...selected.palette, "#d8d2c4"],
                        })
                      }
                    >
                      <Plus className="h-3 w-3" />
                      添加颜色
                    </button>
                  )}
                </div>
              </div>

              <label className="block text-[11px] text-slate-500">
                说明
                <textarea
                  className="mt-1 min-h-[76px] w-full resize-y rounded border border-slate-200 px-2 py-1.5 text-xs leading-5 text-slate-700 outline-none focus:border-[#2f6bff]"
                  placeholder="记录材质、客户偏好或施工备注"
                  value={selected.notes}
                  onChange={(event) =>
                    updateBoard(selected.id, { notes: event.target.value })
                  }
                />
              </label>

              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[11px] font-medium text-slate-500">
                    选用素材（{selected.assetIds.length}）
                  </div>
                  <label className="flex h-7 w-[190px] items-center gap-1.5 rounded border border-slate-200 px-2 text-slate-400">
                    <Search className="h-3.5 w-3.5" />
                    <input
                      className="w-full bg-transparent text-[11px] text-slate-700 outline-none placeholder:text-slate-400"
                      placeholder="搜索素材"
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                    />
                  </label>
                </div>
                {assets.length === 0 ? (
                  <div className="rounded border border-dashed border-slate-300 p-6 text-center text-[11px] text-slate-400">
                    素材库为空，先去
                    <button
                      type="button"
                      className="mx-1 text-[#2f6bff] hover:underline"
                      onClick={() => onNavigate("assets")}
                    >
                      素材库
                    </button>
                    导入或载入样板。
                  </div>
                ) : availableAssets.length === 0 ? (
                  <div className="rounded border border-dashed border-slate-300 p-6 text-center text-[11px] text-slate-400">
                    没有匹配的素材
                  </div>
                ) : (
                  <div className="grid max-h-[300px] grid-cols-3 gap-2 overflow-auto pr-1">
                    {availableAssets.map((asset) => {
                      const picked = selected.assetIds.includes(asset.id);
                      return (
                        <button
                          key={asset.id}
                          type="button"
                          className={cn(
                            "relative flex items-center gap-2 rounded border p-2 text-left transition",
                            picked
                              ? "border-[#2f6bff] bg-[#f2f6ff]"
                              : "border-slate-200 hover:border-slate-300"
                          )}
                          onClick={() => toggleAsset(selected, asset.id)}
                        >
                          {asset.thumbnail ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={asset.thumbnail}
                              alt={asset.name}
                              className="h-10 w-10 shrink-0 rounded bg-slate-100 object-contain"
                            />
                          ) : (
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-slate-100 text-slate-300">
                              <Box className="h-5 w-5" />
                            </span>
                          )}
                          <span className="min-w-0">
                            <span className="block truncate text-[11px] text-slate-700">
                              {asset.name}
                            </span>
                            <span className="block text-[10px] text-slate-400">
                              {asset.widthMm}×{asset.depthMm} mm
                            </span>
                          </span>
                          {picked && (
                            <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#2f6bff] text-white">
                              <Check className="h-2.5 w-2.5" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-[10px] text-slate-400">
                <span>修改会自动保存在当前浏览器</span>
                <span>
                  最近更新 {new Date(selected.updatedAt).toLocaleString("zh-CN")}
                </span>
              </div>
            </section>
          ) : (
            <div className="rounded-lg border border-dashed border-slate-300 bg-white p-12 text-center text-xs text-slate-400">
              选择左侧软装方案开始编辑
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function SettingsPage({
  assets,
  projects,
  onToast,
  onNavigate,
}: CommonPageProps) {
  const [preferences, setPreferences] = useState<VfPreferences>(() =>
    getPreferences()
  );
  const [usage, setUsage] = useState<{ usage: number; quota: number } | null>(
    null
  );

  useEffect(() => {
    let alive = true;
    if (typeof navigator === "undefined" || !navigator.storage?.estimate) return;
    void navigator.storage
      .estimate()
      .then((estimate) => {
        if (!alive) return;
        setUsage({
          usage: estimate.usage ?? 0,
          quota: estimate.quota ?? 0,
        });
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [projects.length, assets.length]);

  const save = () => {
    savePreferences(preferences);
    onToast("设置已保存，将用于新建方案");
  };

  const reset = () => {
    resetPreferences();
    setPreferences(DEFAULT_PREFERENCES);
    onToast("已恢复默认设置");
  };

  const percent =
    usage && usage.quota > 0
      ? Math.min(100, Math.round((usage.usage / usage.quota) * 100))
      : 0;

  return (
    <div className="mx-auto flex w-full max-w-[860px] flex-col gap-4 p-6">
      <PageHeader
        title="设置中心"
        description="这些设置保存在当前浏览器，只影响新建方案，不会改写已有项目。"
        actions={
          <Button size="sm" variant="outline" onClick={() => onNavigate("help")}>
            <CircleHelp className="h-4 w-4" />
            帮助中心
          </Button>
        }
      />

      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-slate-800">新建方案</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="text-[11px] text-slate-500">
            默认空间类型
            <select
              className="mt-1 h-9 w-full rounded border border-slate-200 bg-white px-2 text-xs text-slate-700 outline-none focus:border-[#2f6bff]"
              value={preferences.defaultProjectKind}
              onChange={(event) =>
                setPreferences((previous) => ({
                  ...previous,
                  defaultProjectKind: event.target.value as VfProjectKind,
                }))
              }
            >
              {(Object.keys(PROJECT_KIND_LABEL) as VfProjectKind[]).map(
                (kind) => (
                  <option key={kind} value={kind}>
                    {PROJECT_KIND_LABEL[kind]}
                  </option>
                )
              )}
            </select>
          </label>
          <label className="text-[11px] text-slate-500">
            默认方案名称
            <input
              className="mt-1 h-9 w-full rounded border border-slate-200 px-2 text-xs text-slate-700 outline-none focus:border-[#2f6bff]"
              value={preferences.defaultProjectName}
              maxLength={40}
              onChange={(event) =>
                setPreferences((previous) => ({
                  ...previous,
                  defaultProjectName: event.target.value,
                }))
              }
            />
          </label>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button size="sm" onClick={save}>
            保存设置
          </Button>
          <Button size="sm" variant="outline" onClick={reset}>
            恢复默认
          </Button>
          <span className="text-[11px] text-slate-400">
            自动保存始终开启，方案修改后立即写入本地数据库。
          </span>
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-800">本地数据</h2>
          <HardDrive className="h-4 w-4 text-slate-300" />
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-md bg-slate-50 p-3">
            <div className="text-[10px] text-slate-400">方案</div>
            <div className="mt-1 text-lg font-semibold text-slate-700">
              {projects.length}
            </div>
            <div className="mt-0.5 text-[10px] text-slate-400">
              {formatArea(
                projects.reduce(
                  (sum, project) =>
                    sum +
                    project.rooms.reduce((area, room) => area + room.areaMm2, 0),
                  0
                )
              )}{" "}
              建筑面积
            </div>
          </div>
          <div className="rounded-md bg-slate-50 p-3">
            <div className="text-[10px] text-slate-400">素材</div>
            <div className="mt-1 text-lg font-semibold text-slate-700">
              {assets.length}
            </div>
            <div className="mt-0.5 text-[10px] text-slate-400">
              本地 GLB 与缩略图
            </div>
          </div>
          <div className="rounded-md bg-slate-50 p-3">
            <div className="text-[10px] text-slate-400">浏览器存储</div>
            <div className="mt-1 text-lg font-semibold text-slate-700">
              {usage ? `${(usage.usage / 1024 / 1024).toFixed(1)} MB` : "—"}
            </div>
            <div className="mt-0.5 text-[10px] text-slate-400">
              {usage && usage.quota > 0
                ? `配额 ${(usage.quota / 1024 / 1024 / 1024).toFixed(1)} GB · ${percent}%`
                : "浏览器未提供配额信息"}
            </div>
          </div>
        </div>
        {usage && (
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-[#2f6bff]"
              style={{ width: `${Math.max(percent, 1)}%` }}
            />
          </div>
        )}
        <p className="mt-3 text-[11px] leading-5 text-slate-400">
          清理浏览器站点数据会同时删除方案、素材和软装方案。请在「我的方案」中导出工程包备份。
        </p>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-slate-800">数据管理</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => onNavigate("projects")}
          >
            <FolderOpen className="h-4 w-4" />
            导出方案工程包
          </Button>
          <Button size="sm" variant="outline" onClick={() => onNavigate("assets")}>
            <Library className="h-4 w-4" />
            管理本地素材
          </Button>
          <Button size="sm" variant="outline" onClick={() => onNavigate("help")}>
            <FileJson className="h-4 w-4" />
            导出诊断信息
          </Button>
        </div>
      </section>
    </div>
  );
}

type Diagnostics = {
  app: string;
  version: string;
  generatedAt: string;
  userAgent: string;
  language: string;
  viewport: string;
  devicePixelRatio: number;
  projects: number;
  assets: number;
  serviceWorker: string;
  storage: { usage: number | null; quota: number | null };
};

export function HelpPage({
  assets,
  projects,
  onToast,
  onNavigate,
}: CommonPageProps) {
  const [serviceWorker, setServiceWorker] = useState("检测中…");

  useEffect(() => {
    let alive = true;
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
      setServiceWorker("当前浏览器不支持");
      return;
    }
    void navigator.serviceWorker
      .getRegistration()
      .then((registration) => {
        if (!alive) return;
        setServiceWorker(registration ? "已注册" : "未注册");
      })
      .catch(() => {
        if (alive) setServiceWorker("检测失败");
      });
    return () => {
      alive = false;
    };
  }, []);

  const exportDiagnostics = async () => {
    let storage: Diagnostics["storage"] = { usage: null, quota: null };
    try {
      if (navigator.storage?.estimate) {
        const estimate = await navigator.storage.estimate();
        storage = {
          usage: estimate.usage ?? null,
          quota: estimate.quota ?? null,
        };
      }
    } catch {
      // 浏览器拒绝提供配额时保留未知值
    }
    const payload: Diagnostics = {
      app: "桃瑶洁净室",
      version: "0.1.0",
      generatedAt: new Date().toISOString(),
      userAgent: navigator.userAgent,
      language: navigator.language,
      viewport: `${window.innerWidth}×${window.innerHeight}`,
      devicePixelRatio: window.devicePixelRatio,
      projects: projects.length,
      assets: assets.length,
      serviceWorker,
      storage,
    };
    downloadBlob(
      new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json",
      }),
      "virtualfactory-diagnostics.json"
    );
    onToast("已导出诊断信息（不含方案内容）");
  };

  const shortcuts = [
    ["Ctrl / ⌘ + A", "全选家具"],
    ["Ctrl / ⌘ + G", "成组选中家具"],
    ["Ctrl / ⌘ + Shift + G", "解散家具组"],
    ["Ctrl / ⌘ + D", "复制选中家具"],
    ["R", "旋转选中家具 90°"],
    ["Delete / Backspace", "删除当前选择"],
    ["Esc", "取消选择"],
  ];

  return (
    <div className="mx-auto flex w-full max-w-[900px] flex-col gap-4 p-6">
      <PageHeader
        title="帮助中心"
        description="本地优先的室内设计工作流：户型、布置、渲染、图纸、清单与交付包。"
        actions={
          <Button size="sm" variant="outline" onClick={() => void exportDiagnostics()}>
            <FileJson className="h-4 w-4" />
            导出诊断信息
          </Button>
        }
      />

      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-slate-800">快速开始</h2>
        <ol className="mt-3 grid gap-2 text-[11px] leading-5 text-slate-500 sm:grid-cols-2">
          {[
            "新建方案，或在「我的方案」载入真实样板 / 别墅样板。",
            "在户型视图绘制墙体，添加门窗并调整尺寸。",
            "在布置面板选择带缩略图的 GLB 家具，点击画布放置。",
            "在 3D 视图调整相机、灯光和渲染质量。",
            "生成 1080p 效果图、平面图和清单。",
            "导出交付 ZIP，或导出工程包备份。",
          ].map((step, index) => (
            <li key={step} className="flex gap-2 rounded-md bg-slate-50 p-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#2f6bff] text-[10px] font-semibold text-white">
                {index + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
        <div className="mt-3 flex gap-2">
          <Button size="sm" variant="outline" onClick={() => onNavigate("projects")}>
            打开我的方案
          </Button>
          <Button size="sm" variant="outline" onClick={() => onNavigate("assets")}>
            打开素材库
          </Button>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-slate-800">键盘快捷键</h2>
          <dl className="mt-3 space-y-2">
            {shortcuts.map(([keys, action]) => (
              <div
                key={keys}
                className="flex items-center justify-between gap-3 text-[11px]"
              >
                <dt className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">
                  {keys}
                </dt>
                <dd className="text-slate-500">{action}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-slate-800">浏览器与本地存储</h2>
          <dl className="mt-3 space-y-2 text-[11px]">
            {[
              ["版本", "0.1.0"],
              ["安装方式", "浏览器 / PWA"],
              ["Service Worker", serviceWorker],
              ["方案数量", `${projects.length}`],
              ["素材数量", `${assets.length}`],
              ["数据位置", "当前浏览器 IndexedDB"],
            ].map(([label, value]) => (
              <div
                key={label}
                className="flex items-center justify-between gap-3"
              >
                <dt className="text-slate-400">{label}</dt>
                <dd className="text-slate-600">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-[10px] leading-4 text-slate-400">
            诊断信息包含浏览器、视口、数据数量和服务工作线程状态，不包含方案内容或素材文件。
          </p>
        </section>
      </div>

      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-slate-800">数据安全</h2>
        <p className="mt-2 text-[11px] leading-5 text-slate-500">
          项目保存在当前浏览器，不会上传。清理站点数据、切换浏览器配置或使用隐私模式会导致数据丢失；
          请定期在「我的方案」中导出工程包，或导出交付 ZIP 留档。
        </p>
      </section>
    </div>
  );
}

export function AnnouncementsPage({
  assets,
  projects,
  readIds,
  onMarkRead,
  onMarkAllRead,
  onToast,
  onNavigate,
}: CommonPageProps & {
  readIds: string[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
}) {
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const unread = ANNOUNCEMENTS.filter(
    (announcement) => !readIds.includes(announcement.id)
  );
  const visible =
    filter === "unread"
      ? ANNOUNCEMENTS.filter(
          (announcement) => !readIds.includes(announcement.id)
        )
      : ANNOUNCEMENTS;

  const openAnnouncement = (announcement: VfAnnouncement) => {
    onMarkRead(announcement.id);
    if (announcement.action) {
      const nav = announcement.action.nav as WorkbenchNav;
      onNavigate(nav);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[860px] flex-col gap-4 p-6">
      <PageHeader
        title="本地公告"
        description="产品更新与本地数据说明。公告只保存在当前浏览器，不涉及账号或云服务。"
        actions={
          <>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                onMarkAllRead();
                onToast("已全部标记为已读");
              }}
              disabled={unread.length === 0}
            >
              <Check className="h-4 w-4" />
              全部已读
            </Button>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] text-slate-500">
              {unread.length} 条未读 · {projects.length} 个方案 · {assets.length} 个素材
            </span>
          </>
        }
      />

      <div className="flex items-center gap-2">
        {(
          [
            ["all", `全部 ${ANNOUNCEMENTS.length}`],
            ["unread", `未读 ${unread.length}`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={cn(
              "rounded-full px-3 py-1 text-[11px] transition",
              filter === key
                ? "bg-[#2f6bff] text-white"
                : "bg-white text-slate-500 ring-1 ring-slate-200 hover:text-slate-700"
            )}
            onClick={() => setFilter(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white p-16 text-center">
          <Bell className="mb-3 h-8 w-8 text-slate-300" />
          <div className="text-sm font-medium text-slate-600">没有未读公告</div>
          <button
            type="button"
            className="mt-3 text-xs text-[#2f6bff] hover:underline"
            onClick={() => setFilter("all")}
          >
            查看全部公告
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((announcement) => {
            const isUnread = !readIds.includes(announcement.id);
            return (
              <article
                key={announcement.id}
                className={cn(
                  "rounded-lg border bg-white p-4 transition",
                  isUnread
                    ? "border-[#2f6bff]/30 shadow-sm"
                    : "border-slate-200"
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {isUnread && (
                      <span className="h-1.5 w-1.5 rounded-full bg-[#2f6bff]" />
                    )}
                    <h2 className="text-sm font-semibold text-slate-800">
                      {announcement.title}
                    </h2>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">
                      {announcement.tag}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400">
                    {announcement.date}
                  </span>
                </div>
                <p className="mt-2 text-[11px] leading-5 text-slate-500">
                  {announcement.body}
                </p>
                <div className="mt-3 flex items-center gap-3 text-[11px]">
                  {announcement.action && (
                    <button
                      type="button"
                      className="flex items-center gap-1 text-[#2f6bff] hover:underline"
                      onClick={() => openAnnouncement(announcement)}
                    >
                      {announcement.action.label}
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  )}
                  {isUnread && (
                    <button
                      type="button"
                      className="ml-auto text-slate-400 hover:text-slate-600"
                      onClick={() => onMarkRead(announcement.id)}
                    >
                      标记已读
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white p-4 text-[11px] text-slate-400">
        <Images className="h-4 w-4" />
        需要查看项目数据？
        <button
          type="button"
          className="text-[#2f6bff] hover:underline"
          onClick={() => onNavigate("settings")}
        >
          打开设置中心
        </button>
      </div>
    </div>
  );
}
