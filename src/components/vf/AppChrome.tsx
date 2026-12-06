"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AppWindow,
  Bell,
  Box,
  Boxes,
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  HardDrive,
  Home,
  LayoutGrid,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { createProject, listAssets, listProjects } from "@/lib/vf/storage";
import {
  getDefaultProjectKind,
  getDefaultProjectName,
} from "@/lib/vf/preferences";
import { ANNOUNCEMENTS, loadReadAnnouncementIds } from "@/lib/vf/workspace";
import type { VfAsset, VfProject, VfProjectKind } from "@/lib/vf/types";
import { cn } from "@/lib/utils";

const SCENE_OPTIONS: Array<{
  kind: VfProjectKind;
  title: string;
  desc: string;
  icon: LucideIcon;
  color: string;
}> = [
  {
    kind: "home",
    title: "家装设计",
    desc: "住宅、公寓、别墅方案",
    icon: Home,
    color: "from-[#5b8cff] to-[#2f5cff]",
  },
  {
    kind: "commercial",
    title: "公装设计",
    desc: "办公、商业、餐饮空间",
    icon: Building2,
    color: "from-[#24b8a8] to-[#138c9e]",
  },
  {
    kind: "scene3d",
    title: "3D 场景创作",
    desc: "自由场景与提案表达",
    icon: Box,
    color: "from-[#7c6cff] to-[#4a3aff]",
  },
  {
    kind: "villa",
    title: "别墅设计",
    desc: "多层住宅与庭院",
    icon: Boxes,
    color: "from-[#ff9a62] to-[#ff6a3d]",
  },
  {
    kind: "garden",
    title: "花园设计",
    desc: "景观、庭院与户外",
    icon: Sparkles,
    color: "from-[#2fd39a] to-[#12a57d]",
  },
  {
    kind: "exhibition",
    title: "陈列设计",
    desc: "展陈、陈列与商业展示",
    icon: AppWindow,
    color: "from-[#d56bff] to-[#8b3dff]",
  },
];

const SEARCH_DESTINATIONS: Array<{
  label: string;
  nav: string;
  icon: LucideIcon;
}> = [
  { label: "工作台", nav: "home", icon: LayoutGrid },
  { label: "我的方案", nav: "projects", icon: Box },
  { label: "AI 智能设计", nav: "ai", icon: Sparkles },
  { label: "我的素材库", nav: "assets", icon: Boxes },
  { label: "我的收藏夹", nav: "favorites", icon: Star },
  { label: "软装方案", nav: "decor", icon: Sparkles },
  { label: "设置中心", nav: "settings", icon: HardDrive },
  { label: "帮助中心", nav: "help", icon: Search },
  { label: "本地公告", nav: "announcements", icon: Bell },
];

export function AppChrome({
  active,
  projectName,
  onCloseProject,
  onToast,
}: {
  active: "workbench" | "design";
  projectName?: string;
  onCloseProject?: () => void;
  onToast?: (text: string) => void;
}) {
  const router = useRouter();
  const [sceneOpen, setSceneOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [projects, setProjects] = useState<VfProject[]>([]);
  const [assets, setAssets] = useState<VfAsset[]>([]);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    const refresh = () =>
      setUnread(
        ANNOUNCEMENTS.filter(
          (announcement) =>
            !loadReadAnnouncementIds().includes(announcement.id)
        ).length
      );
    refresh();
    window.addEventListener("vf:announcements-changed", refresh);
    return () => window.removeEventListener("vf:announcements-changed", refresh);
  }, []);

  useEffect(() => {
    if (!searchOpen) return;
    let alive = true;
    void Promise.all([listProjects(), listAssets()])
      .then(([projectItems, assetItems]) => {
        if (!alive) return;
        setProjects(projectItems);
        setAssets(assetItems);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [searchOpen]);

  useEffect(() => {
    if (!searchOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSearchOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [searchOpen]);

  const pickScene = async (kind: VfProjectKind) => {
    try {
      const project = await createProject(getDefaultProjectName(), kind);
      setSceneOpen(false);
      router.push(`/design?id=${project.id}`);
    } catch (error) {
      onToast?.(error instanceof Error ? error.message : "创建项目失败");
    }
  };

  const startDefault = () => void pickScene(getDefaultProjectKind());

  const go = (nav: string) => {
    setSearchOpen(false);
    setQuery("");
    router.push(nav === "home" ? "/" : `/?nav=${nav}`);
  };

  const keyword = query.trim().toLowerCase();
  const matchedProjects = keyword
    ? projects
        .filter((project) => project.name.toLowerCase().includes(keyword))
        .slice(0, 5)
    : projects.slice(0, 4);
  const matchedAssets = keyword
    ? assets
        .filter((asset) => asset.name.toLowerCase().includes(keyword))
        .slice(0, 4)
    : [];
  const matchedDestinations = SEARCH_DESTINATIONS.filter((destination) =>
    keyword ? destination.label.toLowerCase().includes(keyword) : true
  ).slice(0, keyword ? 6 : 8);

  return (
    <header className="relative z-30 flex h-12 shrink-0 items-center gap-1 border-b border-slate-200/80 bg-white px-2">
      <div className="flex items-center gap-1">
        <TabButton
          icon={LayoutGrid}
          label="工作台"
          active={active === "workbench"}
          onClick={() => router.push("/")}
        />
        <TabButton
          icon={Sparkles}
          label="AI智能设计"
          onClick={() => router.push("/?nav=ai")}
        />
        {projectName && (
          <button
            type="button"
            className={cn(
              "flex h-8 max-w-[180px] items-center gap-1.5 rounded-md px-3 text-xs font-medium",
              active === "design"
                ? "bg-white text-[#2f6bff] shadow-sm ring-1 ring-slate-200"
                : "text-slate-500 hover:bg-slate-100"
            )}
            onClick={() => router.push("/?nav=projects")}
          >
            <Box className="h-3.5 w-3.5" />
            <span className="truncate">{projectName}</span>
            <span
              className="ml-1 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              onClick={(event) => {
                event.stopPropagation();
                onCloseProject?.();
              }}
            >
              <X className="h-3 w-3" />
            </span>
          </button>
        )}
        <button
          type="button"
          className="ml-1 flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          title="在新标签页打开工作台"
          onClick={() => window.open("/", "_blank", "noopener,noreferrer")}
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      <div className="flex flex-1 items-center justify-end gap-1 pr-3 text-slate-400">
        <IconButton icon={ChevronLeft} title="后退" onClick={() => router.back()} />
        <IconButton
          icon={ChevronRight}
          title="前进"
          onClick={() => router.forward()}
        />
        <IconButton
          icon={RefreshCw}
          title="刷新"
          onClick={() => window.location.reload()}
        />
        <IconButton icon={Home} title="主页" onClick={() => router.push("/")} />
      </div>

      <div className="flex items-center gap-2">
        <div className="hidden items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 sm:flex">
          <HardDrive className="h-3.5 w-3.5" />
          本地
        </div>
        <IconButton
          icon={Search}
          title="搜索方案、素材和功能"
          onClick={() => setSearchOpen(true)}
        />
        <button
          type="button"
          className="relative flex h-7 w-7 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100"
          title={unread > 0 ? `${unread} 条未读公告` : "本地公告"}
          onClick={() => router.push("/?nav=announcements")}
        >
          <Bell className="h-4 w-4" />
          {unread > 0 && (
            <span className="absolute right-0.5 top-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-red-500 px-0.5 text-[8px] font-medium text-white">
              {unread}
            </span>
          )}
        </button>

        <div className="relative mr-5">
          <button
            type="button"
            className="flex h-8 items-center gap-1 rounded-md bg-[#238dfa] pl-3 pr-2 text-xs font-medium text-white shadow-sm hover:bg-[#0f7be8]"
            onClick={startDefault}
          >
            <Sparkles className="h-3.5 w-3.5" />
            开始设计
          </button>
          <button
            type="button"
            className="absolute -right-5 top-0 flex h-8 w-5 items-center justify-center rounded-r-md bg-[#238dfa] text-white hover:bg-[#0f7be8]"
            title="选择设计场景"
            onClick={() => setSceneOpen((value) => !value)}
          >
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
          {sceneOpen && (
            <SceneMenu
              onPick={(kind) => void pickScene(kind)}
              onClose={() => setSceneOpen(false)}
            />
          )}
        </div>
      </div>

      {searchOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-center bg-slate-900/25 px-4 pt-20"
          role="dialog"
          aria-modal="true"
          aria-label="全局搜索"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSearchOpen(false);
          }}
        >
          <div className="flex h-fit max-h-[72vh] w-full max-w-[620px] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                autoFocus
                className="h-7 flex-1 bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
                placeholder="搜索方案、素材或功能"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              <button
                type="button"
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                title="关闭搜索"
                onClick={() => setSearchOpen(false)}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="overflow-auto p-2">
              {matchedProjects.length > 0 && (
                <div className="mb-2">
                  <div className="px-2 py-1 text-[10px] font-medium text-slate-400">
                    方案
                  </div>
                  {matchedProjects.map((project) => (
                    <button
                      key={project.id}
                      type="button"
                      className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-xs text-slate-600 hover:bg-slate-50"
                      onClick={() => {
                        setSearchOpen(false);
                        router.push(`/design?id=${project.id}`);
                      }}
                    >
                      <Box className="h-3.5 w-3.5 text-slate-400" />
                      <span className="min-w-0 flex-1 truncate">
                        {project.name}
                      </span>
                      <span className="text-[10px] text-slate-300">
                        {project.rooms.length} 个房间
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {matchedAssets.length > 0 && (
                <div className="mb-2">
                  <div className="px-2 py-1 text-[10px] font-medium text-slate-400">
                    素材
                  </div>
                  {matchedAssets.map((asset) => (
                    <button
                      key={asset.id}
                      type="button"
                      className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-slate-600 hover:bg-slate-50"
                      onClick={() => go("assets")}
                    >
                      {asset.thumbnail ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={asset.thumbnail}
                          alt=""
                          className="h-6 w-6 rounded bg-slate-100 object-contain"
                        />
                      ) : (
                        <Boxes className="h-3.5 w-3.5 text-slate-400" />
                      )}
                      <span className="min-w-0 flex-1 truncate">
                        {asset.name}
                      </span>
                      <span className="text-[10px] text-slate-300">
                        {asset.widthMm}×{asset.depthMm} mm
                      </span>
                    </button>
                  ))}
                </div>
              )}

              <div>
                <div className="px-2 py-1 text-[10px] font-medium text-slate-400">
                  功能
                </div>
                {matchedDestinations.map((destination) => {
                  const Icon = destination.icon;
                  return (
                    <button
                      key={destination.nav}
                      type="button"
                      className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-xs text-slate-600 hover:bg-slate-50"
                      onClick={() => go(destination.nav)}
                    >
                      <Icon className="h-3.5 w-3.5 text-slate-400" />
                      {destination.label}
                    </button>
                  );
                })}
              </div>

              {keyword &&
                matchedProjects.length === 0 &&
                matchedAssets.length === 0 &&
                matchedDestinations.length === 0 && (
                  <div className="px-2 py-8 text-center text-xs text-slate-400">
                    没有匹配「{query}」的方案、素材或功能
                  </div>
                )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

function SceneMenu({
  onPick,
  onClose,
}: {
  onPick: (kind: VfProjectKind) => void;
  onClose: () => void;
}) {
  return (
    <div className="absolute right-0 top-10 z-50 w-[420px] rounded-xl border border-slate-200 bg-white p-3 shadow-2xl">
      <div className="mb-2 flex items-center justify-between px-1">
        <div className="text-sm font-semibold text-slate-800">选择设计场景</div>
        <button
          type="button"
          className="text-slate-400 hover:text-slate-600"
          onClick={onClose}
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {SCENE_OPTIONS.map((option) => {
          const Icon = option.icon;
          return (
            <button
              key={option.kind}
              type="button"
              className="group flex items-center gap-3 rounded-lg border border-slate-100 p-2.5 text-left transition hover:border-[#2f6bff]/30 hover:bg-[#f5f8ff]"
              onClick={() => onPick(option.kind)}
            >
              <span
                className={cn(
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-white",
                  option.color
                )}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-medium text-slate-800">
                  {option.title}
                </span>
                <span className="block truncate text-[11px] text-slate-400">
                  {option.desc}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function TabButton({
  icon: Icon,
  label,
  active,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  active?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      className={cn(
        "flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition",
        active
          ? "bg-[#eef1f5] text-slate-800"
          : "text-slate-500 hover:bg-slate-100 hover:text-slate-700"
      )}
      onClick={onClick}
    >
      <Icon className={cn("h-3.5 w-3.5", active && "text-[#2f6bff]")} />
      {label}
    </button>
  );
}

function IconButton({
  icon: Icon,
  title,
  onClick,
  disabled,
}: {
  icon: LucideIcon;
  title: string;
  onClick?: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className={cn(
        "flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-600",
        disabled && "cursor-default opacity-40 hover:bg-transparent"
      )}
      title={title}
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}
