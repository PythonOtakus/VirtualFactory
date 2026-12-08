"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bell,
  Box,
  CircleHelp,
  Download,
  FolderOpen,
  LayoutGrid,
  Library,
  Palette,
  Plus,
  Settings,
  Sparkles,
  Star,
  Trash2,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { AppChrome } from "@/components/vf/AppChrome";
import { Button } from "@/components/ui/button";
import {
  AssetsPage,
  AiDesignPage,
  AnnouncementsPage,
  DecorPage,
  FavoritesPage,
  HelpPage,
  SettingsPage,
  type WorkbenchNav,
} from "@/components/vf/WorkbenchPages";
import {
  cleanupDeprecatedAssets,
  createProject,
  deleteProject,
  listAssets,
  listProjects,
  saveProject,
} from "@/lib/vf/storage";
import { downloadBundle, importAnyProject } from "@/lib/vf/bundle";
import { ensureCleanroomBuiltInAssets } from "@/lib/vf/cleanroomAssets";
import {
  getDefaultProjectKind,
  getDefaultProjectName,
} from "@/lib/vf/preferences";
import type { VfAiLayoutResult } from "@/lib/vf/ai-layout";
import {
  ANNOUNCEMENTS,
  QUICK_MENU_ITEMS,
  loadFavoriteAssetIds,
  loadDecorBoards,
  loadQuickMenu,
  loadReadAnnouncementIds,
  saveFavoriteAssetIds,
  saveQuickMenu,
  saveReadAnnouncementIds,
  type QuickMenuItemKey,
} from "@/lib/vf/workspace";
import {
  PROJECT_KIND_LABEL,
  makeId,
  type VfAsset,
  type VfProject,
} from "@/lib/vf/types";
import { formatArea } from "@/lib/vf/units";
import { cn } from "@/lib/utils";

type NavKey = WorkbenchNav;

const VILLA_SAMPLE_ID = "vf-villa-1f-realistic";
const VILLA_SAMPLE_URL = "/samples/villa-sample.vfz";
const REALISTIC_SAMPLE_ID = "vf-realistic-living-sample";
const REALISTIC_SAMPLE_URL = "/samples/realistic-living.vfz";
const CLEANROOM_SAMPLE_ID = "vf-cleanroom-sample";
const CLEANROOM_SAMPLE_URL = "/samples/cleanroom-sample.vfz";

export function Workbench() {
  const router = useRouter();
  const [projects, setProjects] = useState<VfProject[]>([]);
  const [assets, setAssets] = useState<VfAsset[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [readAnnouncementIds, setReadAnnouncementIds] = useState<string[]>([]);
  const [nav, setNav] = useState<NavKey>("home");
  const [toast, setToast] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    void cleanupDeprecatedAssets().catch(() => undefined);
    void ensureCleanroomBuiltInAssets()
      .catch(() => false)
      .then(() => Promise.all([listProjects(), listAssets()]))
      .then(([items, assetItems]) => {
        if (!alive) return;
        setProjects(items);
        setAssets(assetItems);
        setReady(true);
      })
      .catch((error: unknown) => {
        if (!alive) return;
        setReady(true);
        setToast(error instanceof Error ? error.message : "项目加载失败");
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    setFavoriteIds(loadFavoriteAssetIds());
    setReadAnnouncementIds(loadReadAnnouncementIds());
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const value = params.get("nav");
    const allowed: NavKey[] = [
      "home",
      "projects",
      "ai",
      "assets",
      "favorites",
      "decor",
      "settings",
      "help",
      "announcements",
    ];
    if (value && allowed.includes(value as NavKey)) {
      setNav(value as NavKey);
    }
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const navigate = (next: NavKey) => {
    setNav(next);
    const url = new URL(window.location.href);
    if (next === "home") {
      url.searchParams.delete("nav");
    } else {
      url.searchParams.set("nav", next);
    }
    window.history.replaceState(null, "", `${url.pathname}${url.search}`);
  };

  const refreshAssets = async () => {
    const items = await listAssets();
    setAssets(items);
    setFavoriteIds((previous) => {
      const next = previous.filter((id) =>
        items.some((asset) => asset.id === id)
      );
      saveFavoriteAssetIds(next);
      return next;
    });
  };

  const toggleFavorite = (assetId: string) => {
    setFavoriteIds((previous) => {
      const next = previous.includes(assetId)
        ? previous.filter((id) => id !== assetId)
        : [...previous, assetId];
      saveFavoriteAssetIds(next);
      return next;
    });
  };

  const markAnnouncementRead = (id: string) => {
    setReadAnnouncementIds((previous) => {
      if (previous.includes(id)) return previous;
      const next = [...previous, id];
      saveReadAnnouncementIds(next);
      return next;
    });
  };

  const markAllAnnouncementsRead = () => {
    const next = ANNOUNCEMENTS.map((announcement) => announcement.id);
    setReadAnnouncementIds(next);
    saveReadAnnouncementIds(next);
  };

  const openScene = async () => {
    try {
      const project = await createProject(
        getDefaultProjectName(),
        getDefaultProjectKind()
      );
      setProjects(await listProjects());
      router.push(`/design?id=${project.id}`);
    } catch (error) {
      setToast(error instanceof Error ? error.message : "创建项目失败");
    }
  };

  const openProject = (id: string) => {
    router.push(`/design?id=${id}`);
  };

  const removeProject = async (id: string) => {
    await deleteProject(id);
    setProjects(await listProjects());
    setToast("已删除方案");
  };

  const exportProject = async (project: VfProject) => {
    try {
      const result = await downloadBundle(project);
      setToast(
        result.assetCount > 0
          ? `已导出工程包（含 ${result.assetCount} 个素材）`
          : "已导出工程包"
      );
    } catch (error) {
      setToast(error instanceof Error ? error.message : "工程包导出失败");
    }
  };

  const applyAiLayout = async (
    source: VfProject,
    result: VfAiLayoutResult
  ) => {
    const now = new Date().toISOString();
    const clone: VfProject = {
      ...source,
      id: makeId(),
      name: `${source.name} · AI方案`,
      createdAt: now,
      updatedAt: now,
      items: result.replaceExisting
        ? result.items
        : [...source.items, ...result.items],
      meta: {
        ...source.meta,
        activeFloorId: source.meta.activeFloorId ?? makeId(),
      },
    };
    const saved = await saveProject(clone);
    setProjects(await listProjects());
    setToast(`已生成 AI 方案副本（${result.items.length} 件家具）`);
    router.push(`/design?id=${saved.id}`);
  };

  const openImported = async (project: VfProject) => {
    setProjects(await listProjects());
    router.push(`/design?id=${project.id}`);
  };

  const openVillaSample = async () => {
    try {
      const existing = projects.find(
        (project) => project.id === VILLA_SAMPLE_ID
      );
      if (existing) {
        router.push(`/design?id=${existing.id}`);
        return;
      }
      setToast("正在载入别墅样板…");
      const response = await fetch(VILLA_SAMPLE_URL);
      if (!response.ok) throw new Error("别墅样板文件不可用");
      const result = await importAnyProject(await response.text());
      setProjects(await listProjects());
      setToast(
        `已载入 15 个房间的别墅样板（${result.assetCount} 个模型）`
      );
      router.push(`/design?id=${result.project.id}`);
    } catch (error) {
      setToast(error instanceof Error ? error.message : "别墅样板载入失败");
    }
  };

  const openRealisticSample = async () => {
    try {
      const existing = projects.find(
        (project) => project.id === REALISTIC_SAMPLE_ID
      );
      if (existing) {
        router.push(`/design?id=${existing.id}`);
        return;
      }
      setToast("正在载入真实素材样板…");
      const response = await fetch(REALISTIC_SAMPLE_URL);
      if (!response.ok) throw new Error("真实素材样板文件不可用");
      const result = await importAnyProject(await response.text());
      setProjects(await listProjects());
      setToast(`已载入真实素材样板（${result.assetCount} 个模型）`);
      router.push(`/design?id=${result.project.id}`);
    } catch (error) {
      setToast(error instanceof Error ? error.message : "真实素材样板载入失败");
    }
  };

  const openCleanroomSample = async () => {
    try {
      const existing = projects.find(
        (project) => project.id === CLEANROOM_SAMPLE_ID
      );
      if (existing) {
        router.push(`/design?id=${existing.id}`);
        return;
      }
      setToast("正在载入洁净室样板…");
      const response = await fetch(CLEANROOM_SAMPLE_URL);
      if (!response.ok) throw new Error("洁净室样板文件不可用");
      const result = await importAnyProject(await response.text());
      setProjects(await listProjects());
      setToast(`已载入洁净室样板（${result.assetCount} 个模型）`);
      router.push(`/design?id=${result.project.id}`);
    } catch (error) {
      setToast(error instanceof Error ? error.message : "洁净室样板载入失败");
    }
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#f5f6f8] text-slate-800">
      <AppChrome active="workbench" onToast={setToast} />

      <div className="flex min-h-0 flex-1">
        <Sidebar nav={nav} onNav={navigate} />

        <main className="min-w-0 flex-1 overflow-auto">
          {nav === "home" ? (
            <HomeContent
              projects={projects}
              assets={assets}
              ready={ready}
              onStartDesign={() => void openScene()}
              onOpenSample={() => void openVillaSample()}
              onOpenRealisticSample={() => void openRealisticSample()}
              onOpenCleanroomSample={() => void openCleanroomSample()}
              onOpenProject={openProject}
              onRemoveProject={(id) => void removeProject(id)}
              onNavigate={navigate}
              onToast={setToast}
            />
          ) : nav === "projects" ? (
            <ProjectsContent
              projects={projects}
              ready={ready}
              onStartDesign={() => void openScene()}
              onOpenSample={() => void openVillaSample()}
              onOpenRealisticSample={() => void openRealisticSample()}
              onOpenCleanroomSample={() => void openCleanroomSample()}
              onOpenProject={openProject}
              onRemoveProject={(id) => void removeProject(id)}
              onExportProject={(project) => void exportProject(project)}
              onImported={(project) => void openImported(project)}
              onToast={setToast}
            />
          ) : nav === "assets" ? (
            <AssetsPage
              assets={assets}
              projects={projects}
              favoriteIds={favoriteIds}
              onToggleFavorite={toggleFavorite}
              onAssetsChanged={refreshAssets}
              onToast={setToast}
              onNavigate={navigate}
              onOpenSample={() => void openVillaSample()}
              onOpenRealisticSample={() => void openRealisticSample()}
              onOpenCleanroomSample={() => void openCleanroomSample()}
            />
          ) : nav === "ai" ? (
            <AiDesignPage
              assets={assets}
              projects={projects}
              onToast={setToast}
              onNavigate={navigate}
              onApply={applyAiLayout}
            />
          ) : nav === "favorites" ? (
            <FavoritesPage
              assets={assets}
              projects={projects}
              favoriteIds={favoriteIds}
              onToggleFavorite={toggleFavorite}
              onAssetsChanged={refreshAssets}
              onToast={setToast}
              onNavigate={navigate}
              onOpenSample={() => void openVillaSample()}
              onOpenRealisticSample={() => void openRealisticSample()}
              onOpenCleanroomSample={() => void openCleanroomSample()}
            />
          ) : nav === "decor" ? (
            <DecorPage
              assets={assets}
              projects={projects}
              onToast={setToast}
              onNavigate={navigate}
            />
          ) : nav === "settings" ? (
            <SettingsPage
              assets={assets}
              projects={projects}
              onToast={setToast}
              onNavigate={navigate}
            />
          ) : nav === "help" ? (
            <HelpPage
              assets={assets}
              projects={projects}
              onToast={setToast}
              onNavigate={navigate}
            />
          ) : (
            <AnnouncementsPage
              assets={assets}
              projects={projects}
              readIds={readAnnouncementIds}
              onMarkRead={markAnnouncementRead}
              onMarkAllRead={markAllAnnouncementsRead}
              onToast={setToast}
              onNavigate={navigate}
            />
          )}
        </main>

        <RightRail
          assets={assets}
          projects={projects}
          favoriteCount={favoriteIds.length}
          readAnnouncementIds={readAnnouncementIds}
          onNavigate={navigate}
        />
      </div>

      {toast && (
        <div className="pointer-events-none fixed left-1/2 top-16 z-50 -translate-x-1/2 rounded-md bg-slate-900/90 px-4 py-2 text-sm text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}

function projectSummary(project: VfProject): string {
  const area = project.rooms.reduce((sum, room) => sum + room.areaMm2, 0);
  const kind = PROJECT_KIND_LABEL[project.kind];
  if (project.rooms.length === 0) {
    return `${kind} · ${project.walls.length} 面墙`;
  }
  return `${kind} · ${project.rooms.length} 个房间 · ${formatArea(area)}`;
}

function Sidebar({
  nav,
  onNav,
}: {
  nav: NavKey;
  onNav: (nav: NavKey) => void;
}) {
  return (
    <aside className="flex w-[176px] shrink-0 flex-col border-r border-slate-200/70 bg-[#f5f6f8] px-2 py-3">
      <button
        type="button"
        className={cn(
          "flex h-9 w-full items-center gap-2 rounded-md px-2 text-left text-sm font-medium",
          nav === "home"
            ? "bg-white text-[#2f6bff] shadow-sm"
            : "text-slate-600 hover:bg-white/70"
        )}
        onClick={() => onNav("home")}
      >
        <LayoutGrid className="h-4 w-4" />
        工作台
      </button>

      <NavGroup title="方案">
        <NavItem
          icon={FolderOpen}
          label="我的方案"
          active={nav === "projects"}
          onClick={() => onNav("projects")}
        />
        <NavItem
          icon={Sparkles}
          label="AI 智能设计"
          active={nav === "ai"}
          onClick={() => onNav("ai")}
        />
      </NavGroup>

      <NavGroup title="素材">
        <NavItem
          icon={Library}
          label="我的素材库"
          active={nav === "assets"}
          onClick={() => onNav("assets")}
        />
        <NavItem
          icon={Star}
          label="我的收藏夹"
          active={nav === "favorites"}
          onClick={() => onNav("favorites")}
        />
        <NavItem
          icon={Palette}
          label="软装方案"
          active={nav === "decor"}
          onClick={() => onNav("decor")}
        />
      </NavGroup>

      <NavGroup title="系统">
        <NavItem
          icon={Settings}
          label="设置中心"
          active={nav === "settings"}
          onClick={() => onNav("settings")}
        />
        <NavItem
          icon={CircleHelp}
          label="帮助中心"
          active={nav === "help"}
          onClick={() => onNav("help")}
        />
        <NavItem
          icon={Bell}
          label="本地公告"
          active={nav === "announcements"}
          onClick={() => onNav("announcements")}
        />
      </NavGroup>

      <div className="mt-auto space-y-2">
        <div className="flex items-center gap-1.5 px-2 text-[10px] text-slate-400">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          数据仅保存在本机
        </div>
        <button
          type="button"
          className="flex w-full items-center justify-between rounded-md bg-[#eaf1ff] px-2.5 py-2 text-xs font-medium text-[#2f6bff] hover:bg-[#dfeaff]"
          onClick={() => onNav("settings")}
        >
          <span className="flex items-center gap-1.5">
            <Settings className="h-3.5 w-3.5" />
            偏好设置
          </span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </aside>
  );
}

function NavGroup({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="mt-4">
      <div className="mb-1 px-2 text-[10px] font-medium tracking-wide text-slate-400">
        {title}
      </div>
      <div className="space-y-0.5">{children}</div>
    </div>
  );
}

function NavItem({
  icon: Icon,
  label,
  active,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={cn(
        "flex h-8 w-full items-center gap-2 rounded-md px-2 text-left text-xs",
        active
          ? "bg-white font-medium text-[#2f6bff] shadow-sm"
          : "text-slate-600 hover:bg-white/70"
      )}
      onClick={onClick}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span className="truncate">{label}</span>
    </button>
  );
}

function HomeContent({
  projects,
  assets,
  ready,
  onStartDesign,
  onOpenSample,
  onOpenRealisticSample,
  onOpenCleanroomSample,
  onOpenProject,
  onRemoveProject,
  onNavigate,
  onToast,
}: {
  projects: VfProject[];
  assets: VfAsset[];
  ready: boolean;
  onStartDesign: () => void;
  onOpenSample: () => void;
  onOpenRealisticSample: () => void;
  onOpenCleanroomSample: () => void;
  onOpenProject: (id: string) => void;
  onRemoveProject: (id: string) => void;
  onNavigate: (nav: NavKey) => void;
  onToast: (text: string) => void;
}) {
  return (
    <div className="mx-auto flex w-full flex-col gap-4 px-2 py-6">
      <QuickMenuCard
        assetsCount={assets.length}
        onStartDesign={onStartDesign}
        onNavigate={onNavigate}
        onToast={onToast}
      />
      <RecentProjectsCard
        projects={projects}
        ready={ready}
        onStartDesign={onStartDesign}
        onOpenSample={onOpenSample}
        onOpenRealisticSample={onOpenRealisticSample}
        onOpenCleanroomSample={onOpenCleanroomSample}
        onOpenProject={onOpenProject}
        onRemoveProject={onRemoveProject}
        onNavigate={onNavigate}
      />
      <DecorCard onNavigate={onNavigate} />
    </div>
  );
}

const QUICK_MENU_STYLES: Record<
  QuickMenuItemKey,
  { icon: LucideIcon; color: string }
> = {
  "new-project": { icon: Sparkles, color: "bg-[#2f6bff]" },
  projects: { icon: FolderOpen, color: "bg-[#0f9f8f]" },
  ai: { icon: Sparkles, color: "bg-[#7c3aed]" },
  assets: { icon: Library, color: "bg-[#8b5cf6]" },
  favorites: { icon: Star, color: "bg-[#e5484d]" },
  decor: { icon: Palette, color: "bg-[#d97706]" },
  settings: { icon: Settings, color: "bg-[#475569]" },
  help: { icon: CircleHelp, color: "bg-[#0284c7]" },
  announcements: { icon: Bell, color: "bg-[#be123c]" },
};

function QuickMenuCard({
  assetsCount,
  onStartDesign,
  onNavigate,
  onToast,
}: {
  assetsCount: number;
  onStartDesign: () => void;
  onNavigate: (nav: NavKey) => void;
  onToast: (text: string) => void;
}) {
  const [items, setItems] = useState<QuickMenuItemKey[]>([]);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    setItems(loadQuickMenu());
  }, []);

  const apply = (next: QuickMenuItemKey[]) => {
    setItems(next);
    saveQuickMenu(next);
  };

  const run = (key: QuickMenuItemKey) => {
    if (key === "new-project") {
      onStartDesign();
      return;
    }
    onNavigate(key);
  };

  const available = QUICK_MENU_ITEMS.filter(
    (item) => !items.includes(item.key)
  );

  return (
    <section className="min-h-[228px] rounded-lg bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-800">快捷菜单</h2>
        <button
          type="button"
          className="text-xs text-slate-400 hover:text-slate-600"
          onClick={() => setEditing((value) => !value)}
        >
          {editing ? "完成" : "编辑"}
        </button>
      </div>
      <p className="mt-0.5 text-[11px] text-slate-400">
        {assetsCount} 个本地素材 · 快捷项保存在当前浏览器
      </p>

      <div className="mt-5 grid grid-cols-3 gap-x-6 gap-y-5">
        {items.map((key) => {
          const definition = QUICK_MENU_ITEMS.find((item) => item.key === key);
          const style = QUICK_MENU_STYLES[key];
          if (!definition || !style) return null;
          const Icon = style.icon;
          return (
            <div key={key} className="relative">
              <button
                type="button"
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-md p-0.5 text-left",
                  editing ? "opacity-70" : "hover:bg-slate-50"
                )}
                onClick={() => {
                  if (editing) return;
                  run(key);
                }}
              >
                <span
                  className={cn(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-white",
                    style.color
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="truncate text-[13px] text-slate-700">
                  {definition.label}
                </span>
              </button>
              {editing && (
                <button
                  type="button"
                  className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 text-white shadow-sm hover:bg-red-500"
                  title={`移除${definition.label}`}
                  onClick={() => apply(items.filter((entry) => entry !== key))}
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          );
        })}
        {!editing && (
          <button
            type="button"
            className="flex items-center gap-2.5 rounded-md p-0.5 text-left text-slate-400 hover:bg-slate-50"
            onClick={() => setEditing(true)}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-dashed border-slate-300">
              <Plus className="h-4 w-4" />
            </span>
            <span className="text-[13px]">添加快捷菜单</span>
          </button>
        )}
      </div>

      {editing && (
        <div className="mt-4 rounded-md border border-dashed border-slate-200 bg-slate-50/60 p-3">
          <div className="text-[10px] text-slate-400">点击添加到快捷菜单</div>
          <div className="mt-2 flex flex-wrap gap-2">
            {available.length === 0 ? (
              <span className="text-[11px] text-slate-400">
                所有快捷项都已添加
              </span>
            ) : (
              available.map((item) => {
                const style = QUICK_MENU_STYLES[item.key];
                const Icon = style.icon;
                return (
                  <button
                    key={item.key}
                    type="button"
                    className="flex items-center gap-1.5 rounded border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-600 hover:border-[#2f6bff]/40 hover:text-[#2f6bff]"
                    onClick={() => apply([...items, item.key])}
                  >
                    <Icon className="h-3 w-3" />
                    {item.label}
                  </button>
                );
              })
            )}
          </div>
          <div className="mt-2 flex justify-end">
            <button
              type="button"
              className="text-[10px] text-slate-400 hover:text-slate-600"
              onClick={() => {
                apply([
                  "new-project",
                  "assets",
                  "favorites",
                  "decor",
                  "settings",
                ]);
                onToast("已恢复默认快捷菜单");
              }}
            >
              恢复默认
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

function RecentProjectsCard({
  projects,
  ready,
  onStartDesign,
  onOpenSample,
  onOpenRealisticSample,
  onOpenCleanroomSample,
  onOpenProject,
  onRemoveProject,
  onNavigate,
}: {
  projects: VfProject[];
  ready: boolean;
  onStartDesign: () => void;
  onOpenSample: () => void;
  onOpenRealisticSample: () => void;
  onOpenCleanroomSample: () => void;
  onOpenProject: (id: string) => void;
  onRemoveProject: (id: string) => void;
  onNavigate: (nav: NavKey) => void;
}) {
  return (
    <section className="rounded-lg bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-800">最近方案</h2>
        <div className="flex items-center gap-3 text-xs">
          <button
            type="button"
            className="text-[#2f6bff] hover:underline"
            onClick={onOpenCleanroomSample}
          >
            洁净室样板
          </button>
          <button
            type="button"
            className="text-[#2f6bff] hover:underline"
            onClick={onOpenRealisticSample}
          >
            真实样板
          </button>
          <button
            type="button"
            className="text-[#2f6bff] hover:underline"
            onClick={onOpenSample}
          >
            别墅样板
          </button>
          <button
            type="button"
            className="text-[#2f6bff] hover:underline"
            onClick={onStartDesign}
          >
            新建设计
          </button>
          <button
            type="button"
            className="text-slate-400 hover:text-slate-600"
            onClick={() => onNavigate("projects")}
          >
            查看全部 &gt;
          </button>
        </div>
      </div>

      {!ready ? (
        <div className="flex h-[212px] items-center justify-center text-xs text-slate-400">
          正在加载方案…
        </div>
      ) : projects.length === 0 ? (
        <div className="flex h-[212px] flex-col items-center justify-center text-center">
          <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-lg bg-[#f3f5f8] text-slate-400">
            <FolderOpen className="h-6 w-6" />
          </span>
          <div className="text-sm font-medium text-slate-600">还没有方案</div>
          <div className="mt-1 text-xs text-slate-400">
            新建一个设计，几分钟就能出图
          </div>
          <div className="mt-3 flex items-center gap-3 text-xs font-medium">
            <button
              type="button"
              className="text-[#2f6bff] hover:underline"
              onClick={onStartDesign}
            >
              新建设计
            </button>
            <button
              type="button"
              className="text-[#2f6bff] hover:underline"
              onClick={onOpenCleanroomSample}
            >
              载入洁净室样板
            </button>
            <button
              type="button"
              className="text-[#2f6bff] hover:underline"
              onClick={onOpenRealisticSample}
            >
              载入真实样板
            </button>
            <button
              type="button"
              className="text-slate-400 hover:text-slate-600"
              onClick={onOpenSample}
            >
              载入别墅样板
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-3 gap-3">
          {projects.slice(0, 6).map((project) => (
            <div
              key={project.id}
              className="group relative overflow-hidden rounded-lg border border-slate-200 bg-slate-50 text-left transition hover:border-[#2f6bff]/40 hover:shadow-sm"
            >
              <button
                type="button"
                className="block w-full text-left"
                onClick={() => onOpenProject(project.id)}
              >
                <div className="flex h-20 items-center justify-center bg-gradient-to-br from-[#eef4ff] to-[#dfe9ff] text-[#2f6bff]">
                  <Box className="h-7 w-7" />
                </div>
                <div className="p-2">
                  <div className="truncate text-xs font-medium text-slate-700">
                    {project.name}
                  </div>
                  <div className="mt-0.5 truncate text-[10px] text-slate-400">
                    {projectSummary(project)}
                  </div>
                </div>
              </button>
              <button
                type="button"
                className="absolute right-1.5 top-1.5 hidden h-6 w-6 items-center justify-center rounded bg-white/90 text-slate-400 shadow group-hover:flex hover:text-red-500"
                title="删除"
                onClick={() => onRemoveProject(project.id)}
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function DecorCard({ onNavigate }: { onNavigate: (nav: NavKey) => void }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    setCount(loadDecorBoards().length);
  }, []);

  return (
    <section className="rounded-lg bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-800">软装方案</h2>
        <div className="flex items-center gap-3 text-xs">
          <button
            type="button"
            className="text-[#2f6bff] hover:underline"
            onClick={() => onNavigate("decor")}
          >
            新建方案
          </button>
          <button
            type="button"
            className="text-slate-400 hover:text-slate-600"
            onClick={() => onNavigate("decor")}
          >
            更多 &gt;
          </button>
        </div>
      </div>
      <div className="flex h-[144px] flex-col items-center justify-center text-center">
        <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-[#eef4ff] to-[#e8ddff] text-[#7c6cff]">
          <Palette className="h-6 w-6" />
        </span>
        <div className="text-xs text-slate-400">
          {count > 0 ? `已有 ${count} 个软装方案` : "还没有软装方案"}
        </div>
        <button
          type="button"
          className="mt-2 text-xs text-[#2f6bff] hover:underline"
          onClick={() => onNavigate("decor")}
        >
          {count > 0 ? "打开软装方案" : "创建第一个软装方案"}
        </button>
      </div>
    </section>
  );
}

function ProjectsContent({
  projects,
  ready,
  onStartDesign,
  onOpenSample,
  onOpenRealisticSample,
  onOpenCleanroomSample,
  onOpenProject,
  onRemoveProject,
  onExportProject,
  onImported,
  onToast,
}: {
  projects: VfProject[];
  ready: boolean;
  onStartDesign: () => void;
  onOpenSample: () => void;
  onOpenRealisticSample: () => void;
  onOpenCleanroomSample: () => void;
  onOpenProject: (id: string) => void;
  onRemoveProject: (id: string) => void;
  onExportProject: (project: VfProject) => void;
  onImported: (project: VfProject) => void;
  onToast: (text: string) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);

  const handleImport = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 100 * 1024 * 1024) {
      onToast("工程包超过 100 MB");
      return;
    }
    try {
      const result = await importAnyProject(await file.text());
      onImported(result.project);
      onToast(
        result.assetCount > 0
          ? `已导入方案和 ${result.assetCount} 个素材`
          : "已导入方案"
      );
    } catch (error) {
      onToast(error instanceof Error ? error.message : "导入失败");
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[900px] flex-col gap-4 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-base font-semibold text-slate-800">我的方案</h1>
          <p className="mt-1 text-xs text-slate-400">
            本地项目保存在此浏览器；工程包可导出为 `.vfz`，用于备份或换设备继续编辑。
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={onOpenCleanroomSample}>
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
            variant="outline"
            onClick={() => fileRef.current?.click()}
          >
            导入工程
          </Button>
          <Button size="sm" onClick={onStartDesign}>
            <Plus className="h-4 w-4" />
            新建设计
          </Button>
        </div>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept=".vfz,.vf.json,.json,application/json"
        aria-label="导入工程文件"
        className="sr-only"
        onChange={(event) => {
          void handleImport(event.target.files?.[0]);
          event.target.value = "";
        }}
      />

      {!ready ? (
        <div className="rounded-lg bg-white p-10 text-center text-xs text-slate-400">
          正在加载…
        </div>
      ) : projects.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg bg-white p-16 text-center">
          <FolderOpen className="mb-3 h-8 w-8 text-slate-300" />
          <div className="text-sm font-medium text-slate-600">还没有方案</div>
          <div className="mt-1 text-xs text-slate-400">
            点击「新建设计」开始第一个空间方案
          </div>
          <Button className="mt-4" size="sm" onClick={onStartDesign}>
            新建设计
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          {projects.map((project) => (
            <div
              key={project.id}
              className="group rounded-lg border border-slate-200 bg-white p-3 shadow-sm transition hover:border-[#2f6bff]/40 hover:shadow-md"
            >
              <button
                type="button"
                className="block w-full text-left"
                onClick={() => onOpenProject(project.id)}
              >
                <div className="flex h-28 items-center justify-center rounded-md bg-gradient-to-br from-[#eef4ff] to-[#dfe9ff] text-[#2f6bff]">
                  <Box className="h-9 w-9" />
                </div>
                <div className="mt-3 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-slate-700">
                      {project.name}
                    </div>
                    <div className="mt-1 truncate text-xs text-slate-400">
                      {projectSummary(project)}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-300">
                      {new Date(project.updatedAt).toLocaleString("zh-CN")}
                    </div>
                  </div>
                  <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-slate-300 group-hover:text-[#2f6bff]" />
                </div>
              </button>
              <div className="mt-2 flex items-center justify-between">
                <button
                  type="button"
                  className="flex items-center gap-1 text-[11px] text-slate-500 hover:text-[#2f6bff]"
                  onClick={() => onExportProject(project)}
                >
                  <Download className="h-3 w-3" />
                  导出工程包
                </button>
                <button
                  type="button"
                  className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-red-500"
                  onClick={() => onRemoveProject(project.id)}
                >
                  <Trash2 className="h-3 w-3" />
                  删除
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function RightRail({
  assets,
  projects,
  favoriteCount,
  readAnnouncementIds,
  onNavigate,
}: {
  assets: VfAsset[];
  projects: VfProject[];
  favoriteCount: number;
  readAnnouncementIds: string[];
  onNavigate: (nav: NavKey) => void;
}) {
  const unread = ANNOUNCEMENTS.filter(
    (announcement) => !readAnnouncementIds.includes(announcement.id)
  );
  const latest = ANNOUNCEMENTS.slice(0, 3);

  return (
    <aside className="hidden w-[408px] shrink-0 overflow-auto border-l border-slate-200/70 bg-[#f5f6f8] py-6 pl-1 pr-4 xl:block">
      <section className="rounded-lg bg-gradient-to-br from-[#2f6bff] to-[#5b8cff] p-4 text-white shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold">本地工作区</div>
            <div className="mt-1 text-[11px] text-white/75">
              所有数据只保存在当前浏览器
            </div>
          </div>
          <Library className="h-7 w-7 text-white/80" />
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          {[
            ["方案", projects.length],
            ["素材", assets.length],
            ["收藏", favoriteCount],
          ].map(([label, value]) => (
            <div key={label} className="rounded-md bg-white/15 py-2">
              <div className="text-base font-semibold">{value}</div>
              <div className="text-[10px] text-white/70">{label}</div>
            </div>
          ))}
        </div>
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            className="rounded-md bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#2f6bff] hover:bg-white/90"
            onClick={() => onNavigate("assets")}
          >
            打开素材库
          </button>
          <button
            type="button"
            className="rounded-md bg-white/15 px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-white/25"
            onClick={() => onNavigate("projects")}
          >
            查看方案
          </button>
        </div>
      </section>

      <section className="mt-3 rounded-lg bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
            本地公告
            {unread.length > 0 && (
              <span className="rounded-full bg-red-500 px-1.5 py-0.5 text-[9px] font-medium text-white">
                {unread.length}
              </span>
            )}
          </div>
          <button
            type="button"
            className="text-[11px] text-slate-400 hover:text-slate-600"
            onClick={() => onNavigate("announcements")}
          >
            更多 &gt;
          </button>
        </div>
        <div className="mt-2 space-y-1">
          {latest.map((announcement) => {
            const isUnread = !readAnnouncementIds.includes(announcement.id);
            return (
              <button
                key={announcement.id}
                type="button"
                className="flex w-full items-start gap-2 rounded-md px-1.5 py-2 text-left hover:bg-slate-50"
                onClick={() => onNavigate("announcements")}
              >
                <span
                  className={cn(
                    "mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full",
                    isUnread ? "bg-[#2f6bff]" : "bg-slate-200"
                  )}
                />
                <span className="min-w-0">
                  <span className="block truncate text-[11px] text-slate-600">
                    {announcement.title}
                  </span>
                  <span className="mt-0.5 block text-[10px] text-slate-400">
                    {announcement.date} · {announcement.tag}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="mt-3 rounded-lg bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="text-sm font-semibold text-slate-800">快速入口</div>
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          {[
            { label: "我的方案", icon: FolderOpen, nav: "projects" as const },
            { label: "AI 智能设计", icon: Sparkles, nav: "ai" as const },
            { label: "素材库", icon: Library, nav: "assets" as const },
            { label: "收藏夹", icon: Star, nav: "favorites" as const },
            { label: "软装方案", icon: Palette, nav: "decor" as const },
            { label: "设置中心", icon: Settings, nav: "settings" as const },
            { label: "帮助中心", icon: CircleHelp, nav: "help" as const },
          ].map((entry) => {
            const Icon = entry.icon;
            return (
              <button
                key={entry.label}
                type="button"
                className="flex items-center gap-2 rounded-md px-2 py-2 text-left text-[11px] text-slate-600 hover:bg-slate-50"
                onClick={() => onNavigate(entry.nav)}
              >
                <Icon className="h-3.5 w-3.5 text-slate-400" />
                {entry.label}
              </button>
            );
          })}
        </div>
      </section>

      <button
        type="button"
        className="fixed bottom-5 right-5 z-20 flex flex-col items-center gap-1 rounded-xl bg-white px-3 py-2 text-[10px] text-slate-500 shadow-lg hover:text-[#2f6bff]"
        onClick={() => onNavigate("help")}
      >
        <CircleHelp className="h-5 w-5" />
        帮助
      </button>
    </aside>
  );
}

