import { makeId } from "./types";

const FAVORITES_KEY = "vf.assets.favorites.v1";
const QUICK_MENU_KEY = "vf.quick-menu.v1";
const DECOR_KEY = "vf.decor-boards.v1";
const ANNOUNCEMENTS_KEY = "vf.announcements.read.v1";

export type QuickMenuItemKey =
  | "new-project"
  | "projects"
  | "ai"
  | "assets"
  | "favorites"
  | "decor"
  | "settings"
  | "help"
  | "announcements";

export const QUICK_MENU_ITEMS: Array<{
  key: QuickMenuItemKey;
  label: string;
}> = [
  { key: "new-project", label: "新建设计" },
  { key: "projects", label: "我的方案" },
  { key: "ai", label: "AI 智能设计" },
  { key: "assets", label: "素材库" },
  { key: "favorites", label: "收藏夹" },
  { key: "decor", label: "软装方案" },
  { key: "settings", label: "设置中心" },
  { key: "help", label: "帮助中心" },
  { key: "announcements", label: "本地公告" },
];

const DEFAULT_QUICK_MENU: QuickMenuItemKey[] = [
  "new-project",
  "assets",
  "favorites",
  "decor",
  "settings",
];

export function loadFavoriteAssetIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(FAVORITES_KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === "string");
  } catch {
    return [];
  }
}

export function saveFavoriteAssetIds(ids: string[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(ids));
}

export function loadQuickMenu(): QuickMenuItemKey[] {
  if (typeof window === "undefined") return DEFAULT_QUICK_MENU;
  try {
    const parsed = JSON.parse(window.localStorage.getItem(QUICK_MENU_KEY) ?? "[]");
    if (!Array.isArray(parsed)) return DEFAULT_QUICK_MENU;
    const known = new Set(QUICK_MENU_ITEMS.map((item) => item.key));
    const items = parsed.filter(
      (key): key is QuickMenuItemKey =>
        typeof key === "string" && known.has(key as QuickMenuItemKey)
    );
    return items.length > 0 ? items : DEFAULT_QUICK_MENU;
  } catch {
    return DEFAULT_QUICK_MENU;
  }
}

export function saveQuickMenu(items: QuickMenuItemKey[]): void {
  if (typeof window === "undefined") return;
  const known = new Set(QUICK_MENU_ITEMS.map((item) => item.key));
  const next = items.filter(
    (key, index) =>
      known.has(key) && items.indexOf(key) === index && index < 8
  );
  window.localStorage.setItem(
    QUICK_MENU_KEY,
    JSON.stringify(next.length > 0 ? next : DEFAULT_QUICK_MENU)
  );
}

export const DECOR_STYLES = [
  "现代简约",
  "原木风",
  "奶油风",
  "中古风",
  "侘寂风",
  "工业风",
  "新中式",
];

export type VfDecorBoard = {
  id: string;
  name: string;
  style: string;
  palette: string[];
  notes: string;
  assetIds: string[];
  createdAt: string;
  updatedAt: string;
};

export function createDecorBoard(
  name = "未命名软装方案",
  style = DECOR_STYLES[0]
): VfDecorBoard {
  const now = new Date().toISOString();
  return {
    id: makeId(),
    name,
    style,
    palette: ["#f5f1e8", "#d9c7b8", "#8c6f56", "#3f4a45", "#c9a227"],
    notes: "",
    assetIds: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function loadDecorBoards(): VfDecorBoard[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(DECOR_KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (board): board is VfDecorBoard =>
          Boolean(board) &&
          typeof board === "object" &&
          typeof board.id === "string" &&
          typeof board.name === "string"
      )
      .map((board) => ({
        id: board.id,
        name: board.name,
        style:
          typeof board.style === "string" && board.style
            ? board.style
            : DECOR_STYLES[0],
        palette: Array.isArray(board.palette)
          ? board.palette.filter((color): color is string => typeof color === "string")
          : [],
        notes: typeof board.notes === "string" ? board.notes : "",
        assetIds: Array.isArray(board.assetIds)
          ? board.assetIds.filter((id): id is string => typeof id === "string")
          : [],
        createdAt:
          typeof board.createdAt === "string"
            ? board.createdAt
            : new Date().toISOString(),
        updatedAt:
          typeof board.updatedAt === "string"
            ? board.updatedAt
            : new Date().toISOString(),
      }));
  } catch {
    return [];
  }
}

export function saveDecorBoards(boards: VfDecorBoard[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(DECOR_KEY, JSON.stringify(boards));
}

export type VfAnnouncement = {
  id: string;
  title: string;
  date: string;
  tag: string;
  body: string;
  action?: { label: string; nav: string };
};

export const ANNOUNCEMENTS: VfAnnouncement[] = [
  {
    id: "2026-12-07-ai-layout",
    title: "AI 智能设计：本地规则布局上线",
    date: "2026-12-07",
    tag: "AI",
    body: "AI 智能设计页可以按房间名称、面积、风格和本地 GLB 素材名称生成家具布置，支持全新布置或保留现有家具，并保存为方案副本。全程不上传项目。",
    action: { label: "打开 AI 智能设计", nav: "ai" },
  },
  {
    id: "2026-12-07-design-tools",
    title: "设计器新增结构、多楼层和 DXF 户型",
    date: "2026-12-07",
    tag: "设计器",
    body: "新增结构柱/梁/楼梯、楼层新建与切换、DXF 户型导入，以及矩形墙/弧墙/异形墙、材质刷、平移、显示控制、方案搜索和快捷键帮助。",
    action: { label: "打开我的方案", nav: "projects" },
  },
  {
    id: "2026-12-07-assets",
    title: "本地素材库升级为 GLB 实景模型",
    date: "2026-12-07",
    tag: "素材",
    body: "素材库现有 23 个带缩略图的 GLB 模型，支持搜索、收藏、导入和下载。布置面板只显示本地 GLB 素材，不再混入低配程序化家具。",
    action: { label: "打开素材库", nav: "assets" },
  },
  {
    id: "2026-12-07-diagnostics",
    title: "帮助中心可以导出诊断信息",
    date: "2026-12-07",
    tag: "帮助",
    body: "遇到问题时可导出诊断 JSON，其中包含版本、浏览器、视口、本地项目与素材数量和服务工作线程状态，不包含方案内容。",
    action: { label: "打开帮助中心", nav: "help" },
  },
  {
    id: "2026-12-06-villa",
    title: "别墅样板更新：15 个房间、58 件家具",
    date: "2026-12-06",
    tag: "样板",
    body: "别墅样板现在使用真实尺度 GLB 家具，包含 5 台相机和 22 盏灯。楼梯间暂时保留为空房，避免低配楼梯模型进入交付场景。",
    action: { label: "查看我的方案", nav: "projects" },
  },
  {
    id: "2026-12-05-delivery",
    title: "交付包与自动保存",
    date: "2026-12-05",
    tag: "交付",
    body: "方案会自动保存在当前浏览器。交付 ZIP 包含 1080p 效果图、平面图、清单和工程包，可在「我的方案」中重新打开或导出。",
    action: { label: "查看我的方案", nav: "projects" },
  },
  {
    id: "2026-12-01-local-first",
    title: "本地优先：数据留在你的浏览器",
    date: "2026-12-01",
    tag: "说明",
    body: "VirtualFactory 不提供账号、云同步和协作。项目、素材和软装方案都保存在本机浏览器，清理浏览器数据会一并删除，请及时导出工程包。",
    action: { label: "了解本地存储", nav: "settings" },
  },
];

export function loadReadAnnouncementIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(
      window.localStorage.getItem(ANNOUNCEMENTS_KEY) ?? "[]"
    );
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === "string");
  } catch {
    return [];
  }
}

export function saveReadAnnouncementIds(ids: string[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(ANNOUNCEMENTS_KEY, JSON.stringify(ids));
  window.dispatchEvent(new Event("vf:announcements-changed"));
}
