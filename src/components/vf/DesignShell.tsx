"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { DragEvent as ReactDragEvent, ReactNode } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bell,
  Box,
  Boxes,
  Camera,
  ChevronDown,
  ChevronUp,
  CircleHelp,
  Copy,
  DoorOpen,
  Download,
  Eye,
  FolderOpen,
  HelpCircle,
  Home,
  Image as ImageIcon,
  Layers,
  Lightbulb,
  Loader2,
  Maximize2,
  Minus,
  MoreHorizontal,
  Package,
  Paintbrush,
  PenLine,
  Pentagon,
  Plus,
  Redo2,
  Ruler,
  RotateCw,
  Save,
  Search,
  Settings,
  Sofa,
  Square,
  Star,
  Trash2,
  Undo2,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { AppChrome } from "@/components/vf/AppChrome";
import { DesignCanvas } from "@/components/vf/DesignCanvas";
import { cn } from "@/lib/utils";
import {
  deleteAsset,
  getProject,
  listAssets,
  saveAsset,
  saveProject,
} from "@/lib/vf/storage";
import { buildBundle, downloadBundle } from "@/lib/vf/bundle";
import { buildBoqCsv, buildBoqExcelXml, buildBoqPrintHtml, buildBoqSummary } from "@/lib/vf/boq";
import {
  buildConstructionPrintHtml,
  buildElevationSheets,
  buildPlanPrintHtml,
  buildPlanSvg,
  buildSectionSvg,
} from "@/lib/vf/drawings";
import { buildPlanDxf } from "@/lib/vf/dxf";
import { parseDxfFloorPlan, type DxfFloorImport } from "@/lib/vf/dxf-import";
import { withRooms } from "@/lib/vf/rooms";
import {
  clampOpening,
  clampOpenings,
  createOpening,
  wallLength,
} from "@/lib/vf/openings";
import {
  MATERIALS,
  type VfFinishes,
  type VfLighting,
  type VfMaterialId,
} from "@/lib/vf/materials";
import {
  CATALOG_CATEGORY_LABEL,
  ITEM_FINISHES,
  getCatalogDef,
} from "@/lib/vf/catalog";
import {
  clampItemPosition,
  findOverlappingItemIds,
  isItemInsideRooms,
  itemHalfExtent,
  itemSetBounds,
  itemsOverlap,
} from "@/lib/vf/items";
import {
  areaMm2ToM2,
  formatArea,
  mmToUnits,
  unitsToMm,
} from "@/lib/vf/units";
import {
  ductReducerParams,
  getDuctReducerSpec,
  isDuctReducerItem,
} from "@/lib/vf/ducts";
import { ensureCleanroomBuiltInAssets } from "@/lib/vf/cleanroomAssets";
import { setDraggedAssetId } from "@/lib/vf/assetDrag";
import { parseIes } from "@/lib/vf/ies";
import {
  loadFavoriteAssetIds,
  saveFavoriteAssetIds,
} from "@/lib/vf/workspace";
import {
  createEmptyProject,
  COSTING_CATEGORIES,
  DEFAULT_COSTING,
  makeId,
  PROJECT_KIND_LABEL,
  type VfAsset,
  type VfAssetRecord,
  type VfCamera,
  type VfCosting,
  type VfFloorSnapshot,
  type VfItem,
  type VfLight,
  type VfLightKind,
  type VfOpening,
  type VfOpeningKind,
  type VfProject,
  type VfTool,
  type VfWall,
} from "@/lib/vf/types";

type WallTool = "straight" | "arc" | "rect" | "custom";
type EditSnapshot = {
  walls: VfWall[];
  openings: VfOpening[];
  items: VfItem[];
  cameras: VfCamera[];
  lights: VfLight[];
};
type ItemArrayConfig = {
  columns: number;
  rows: number;
  gapX: number;
  gapY: number;
  signX: 1 | -1;
  signY: 1 | -1;
};
const MAX_ARRAY_ITEMS = 200;
const LIGHTING_PRESETS: Array<{
  key: string;
  label: string;
  values: Partial<VfLighting>;
}> = [
  {
    key: "day",
    label: "日间",
    values: { exposure: 1.05, ambient: 1.3, sun: 2.4, warmth: 0.05, ibl: 0.8 },
  },
  {
    key: "dusk",
    label: "黄昏",
    values: { exposure: 1.15, ambient: 0.9, sun: 1.8, warmth: 0.6, ibl: 0.6 },
  },
  {
    key: "night",
    label: "夜间",
    values: { exposure: 0.9, ambient: 0.45, sun: 0.3, warmth: -0.2, ibl: 1.2 },
  },
  {
    key: "overcast",
    label: "阴天",
    values: { exposure: 1.0, ambient: 1.7, sun: 0.8, warmth: -0.4, ibl: 1.0 },
  },
];

const LIGHT_COLORS = [
  { name: "暖光", value: "#ffd8a8" },
  { name: "中性", value: "#fff4e0" },
  { name: "冷白", value: "#dbeafe" },
  { name: "蓝色", value: "#bfdbfe" },
];

function wouldIntroduceCollision(
  nextItems: Map<string, VfItem>,
  originalItems: Map<string, VfItem>,
  allItems: VfItem[]
): boolean {
  for (const [id, next] of nextItems) {
    const original = originalItems.get(id) ?? next;
    for (const other of allItems) {
      if (other.id === id) continue;
      const nextOther = nextItems.get(other.id) ?? other;
      const originalOther = originalItems.get(other.id) ?? other;
      if (
        itemsOverlap(next, nextOther) &&
        !itemsOverlap(original, originalOther)
      ) {
        return true;
      }
    }
  }
  return false;
}

function copyItemAt(
  source: VfItem,
  options: { x: number; y: number; groupId?: string; walls: VfWall[] }
): VfItem {
  const base: VfItem = {
    ...source,
    id: makeId(),
    groupId: options.groupId,
    x: options.x,
    y: options.y,
    name: `${source.name.replace(/(?: 副本)+$/, "")} 副本`,
  };
  return { ...base, ...clampItemPosition(base, options.walls) };
}

function safeFileName(name: string): string {
  return (
    name
      .replace(/[\\/:*?"<>|]+/g, "-")
      .replace(/\s+/g, " ")
      .trim() || "virtual-factory"
  );
}

function downloadDataUrl(filename: string, dataUrl: string): void {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  link.click();
}

const Design3D = dynamic(
  () => import("@/components/vf/Design3D").then((module) => module.Design3D),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[#090f17] text-xs text-slate-500">
        正在加载 3D 视图…
      </div>
    ),
  }
);
type RailKey = "floor" | "furnish";
type RightTab = "3d" | "room" | "drawing";

const RAIL: Array<{ key: RailKey; label: string; icon: LucideIcon }> = [
  { key: "floor", label: "户型", icon: Home },
  { key: "furnish", label: "布置", icon: Sofa },
];

const WALL_TOOLS: Array<{
  key: WallTool;
  label: string;
  icon: LucideIcon;
  enabled: boolean;
}> = [
  { key: "straight", label: "直墙", icon: Minus, enabled: true },
  { key: "arc", label: "弧墙", icon: PenLine, enabled: true },
  { key: "rect", label: "矩形墙", icon: Square, enabled: true },
  { key: "custom", label: "异形墙", icon: Pentagon, enabled: true },
];

/** 2D 画布从原点开始绘制，按墙体包围盒估算一屏适配缩放。 */
function projectFitZoom(project: VfProject | null): number {
  if (!project || project.walls.length === 0) return 1;
  let maxX = 0;
  let maxY = 0;
  for (const wall of project.walls) {
    const half = (wall.thickness ?? project.meta.wallThickness) / 2;
    maxX = Math.max(maxX, wall.x1 + half, wall.x2 + half);
    maxY = Math.max(maxY, wall.y1 + half, wall.y2 + half);
  }
  if (maxX <= 0 || maxY <= 0) return 1;
  const fit = Math.min(700 / maxX, 680 / maxY);
  return Math.min(2, Math.max(0.1, Math.round(fit * 100) / 100));
}

export function DesignShell() {
  const router = useRouter();
  const [project, setProject] = useState<VfProject | null>(null);
  const [tool, setTool] = useState<VfTool>("select");
  const [wallTool, setWallTool] = useState<WallTool>("straight");
  const [rail, setRail] = useState<RailKey>("floor");
  const [rightTab, setRightTab] = useState<RightTab>("3d");
  const [viewMode, setViewMode] = useState<"2d" | "3d">("2d");
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [showDimensions, setShowDimensions] = useState(true);
  const [showCeiling, setShowCeiling] = useState(true);
  const [showFurniture, setShowFurniture] = useState(true);
  const [showLights, setShowLights] = useState(true);
  const [showRooms, setShowRooms] = useState(true);
  const [brushMaterialId, setBrushMaterialId] =
    useState<VfMaterialId | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [helpOpen, setHelpOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [displayOpen, setDisplayOpen] = useState(false);
  const [renderSignal, setRenderSignal] = useState(0);
  const [floorImport, setFloorImport] = useState<{
    fileName: string;
    data: DxfFloorImport;
  } | null>(null);
  const floorFileRef = useRef<HTMLInputElement>(null);

  const [activeAssetId, setActiveAssetId] = useState<string | null>(null);
  const [assets, setAssets] = useState<VfAsset[]>([]);
  const [assetBusy, setAssetBusy] = useState(false);
  const [assetProgress, setAssetProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [selectedWallId, setSelectedWallId] = useState<string | null>(null);
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [selectedOpeningId, setSelectedOpeningId] = useState<string | null>(
    null
  );
  const [selectedLightId, setSelectedLightId] = useState<string | null>(null);
  const [activeLightKind, setActiveLightKind] =
    useState<VfLightKind>("point");
  const selectedItemId =
    selectedItemIds.length === 1 ? selectedItemIds[0] : null;
  const setSelectedItemId = (id: string | null) => {
    setSelectedItemIds(id ? [id] : []);
  };
  const [undoStack, setUndoStack] = useState<EditSnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<EditSnapshot[]>([]);
  const [toast, setToast] = useState("");
  const [saveState, setSaveState] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const autoSaveReadyRef = useRef(false);
  const autoSaveTimerRef = useRef<number | null>(null);
  const [wallLayerOpacity, setWallLayerOpacity] = useState(100);
  const [slabLayerOpacity, setSlabLayerOpacity] = useState(100);

  useEffect(() => {
    let alive = true;
    void (async () => {
      await ensureCleanroomBuiltInAssets().catch(() => false);
      const params = new URLSearchParams(window.location.search);
      const id = params.get("id");
      const found = id ? await getProject(id) : null;
      if (!alive) return;
      if (found) {
        setProject(found);
        setZoom(projectFitZoom(found));
        return;
      }
      const created = withRooms(createEmptyProject("未命名", "commercial"));
      const saved = await saveProject(created);
      if (alive) setProject(saved);
    })();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!project) return;
    if (!autoSaveReadyRef.current) {
      autoSaveReadyRef.current = true;
      setSaveState("saved");
      return;
    }
    setSaveState("idle");
    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
    }
    autoSaveTimerRef.current = window.setTimeout(async () => {
      setSaveState("saving");
      try {
        await saveProject(project);
        setSaveState("saved");
      } catch {
        setSaveState("error");
      }
    }, 1500);
    return () => {
      if (autoSaveTimerRef.current) {
        window.clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, [project]);

  useEffect(() => {
    let alive = true;
    void ensureCleanroomBuiltInAssets()
      .catch(() => false)
      .then(() => listAssets())
      .then((list) => {
        if (alive) setAssets(list);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const snapshot = (source: VfProject): EditSnapshot => ({
    walls: source.walls,
    openings: source.openings,
    items: source.items,
    cameras: source.cameras,
    lights: source.lights,
  });

  const floorNameForLevel = (level: number): string =>
    level > 0 ? `${level}F` : `B${1 - level}`;

  const captureFloor = (source: VfProject): VfFloorSnapshot => ({
    id: source.meta.activeFloorId ?? makeId(),
    name: source.meta.floorName,
    level: source.meta.floorLevel ?? 1,
    walls: source.walls,
    openings: source.openings,
    items: source.items,
    rooms: source.rooms,
    cameras: source.cameras,
    lights: source.lights,
    finishes: source.finishes,
    lighting: source.lighting,
  });

  const resetFloorView = (walls: VfWall[]) => {
    setSelectedWallId(null);
    setSelectedItemId(null);
    setSelectedOpeningId(null);
    setSelectedLightId(null);
    setUndoStack([]);
    setRedoStack([]);
    setPan({ x: 0, y: 0 });
    setZoom(projectFitZoom({ ...(project as VfProject), walls }));
  };

  const switchFloor = (floorId: string) => {
    if (!project) return;
    if ((project.meta.activeFloorId ?? "") === floorId) return;
    const floors = project.meta.floors ?? [];
    const target = floors.find((floor) => floor.id === floorId);
    if (!target) return;
    const current = captureFloor(project);
    const nextFloors = floors.filter((floor) => floor.id !== floorId);
    setProject({
      ...project,
      walls: target.walls,
      openings: target.openings,
      items: target.items,
      rooms: target.rooms,
      cameras: target.cameras,
      lights: target.lights,
      finishes: target.finishes,
      lighting: target.lighting,
      meta: {
        ...project.meta,
        floorName: target.name,
        floorLevel: target.level,
        activeFloorId: target.id,
        floors: [...nextFloors, current],
      },
    });
    resetFloorView(target.walls);
    setToast(`已切换到 ${target.name}`);
  };

  const addFloor = (direction: 1 | -1) => {
    if (!project) return;
    const level = (project.meta.floorLevel ?? 1) + direction;
    const existing = (project.meta.floors ?? []).find(
      (floor) => floor.level === level
    );
    if (existing) {
      switchFloor(existing.id);
      return;
    }
    const current = captureFloor(project);
    const name = floorNameForLevel(level);
    const fresh: VfFloorSnapshot = {
      id: makeId(),
      name,
      level,
      walls: [],
      openings: [],
      items: [],
      rooms: [],
      cameras: [],
      lights: [],
      finishes: { ...project.finishes },
      lighting: { ...project.lighting },
    };
    setProject({
      ...project,
      walls: [],
      openings: [],
      items: [],
      rooms: [],
      cameras: [],
      lights: [],
      meta: {
        ...project.meta,
        floorName: name,
        floorLevel: level,
        activeFloorId: fresh.id,
        floors: [...(project.meta.floors ?? []), current],
      },
    });
    resetFloorView([]);
    setToast(`已新建 ${name}，当前为空白楼层`);
  };

  const setWalls = (next: VfWall[]) => {
    setProject((prev) => {
      if (!prev) return prev;
      const updated = withRooms({
        ...prev,
        walls: next,
        openings: clampOpenings(next, prev.openings),
      });
      return {
        ...updated,
        items: updated.items.map((item) => ({
          ...item,
          ...clampItemPosition(item, next),
        })),
      };
    });
  };

  const addWall = (wall: VfWall) => {
    addWalls([wall]);
  };

  const addWalls = (walls: VfWall[]) => {
    if (walls.length === 0) return;
    setSelectedWallId(null);
    setSelectedItemId(null);
    setSelectedOpeningId(null);
    setProject((prev) => {
      if (!prev) return prev;
      setUndoStack((stack) => [...stack, snapshot(prev)]);
      setRedoStack([]);
      const nextWalls = [...prev.walls, ...walls];
      return withRooms({
        ...prev,
        walls: nextWalls,
        openings: clampOpenings(nextWalls, prev.openings),
      });
    });
  };

  const readFloorPlan = async (file: File | undefined) => {
    if (!file) return;
    if (!/\.dxf$/i.test(file.name)) {
      setToast("仅支持 DXF 户型文件");
      return;
    }
    try {
      const data = parseDxfFloorPlan(await file.text());
      if (data.walls.length === 0) {
        setToast("DXF 中没有可导入的 LINE 或 LWPOLYLINE 墙体");
        return;
      }
      setFloorImport({ fileName: file.name, data });
    } catch (error) {
      setToast(
        error instanceof Error ? `户型导入失败：${error.message}` : "户型导入失败"
      );
    }
  };

  const applyFloorImport = (mode: "replace" | "append") => {
    if (!project || !floorImport) return;
    const imported = floorImport.data.walls;
    setUndoStack((stack) => [...stack, snapshot(project)]);
    setRedoStack([]);
    const nextWalls =
      mode === "replace" ? imported : [...project.walls, ...imported];
    const next = withRooms({
      ...project,
      walls: nextWalls,
      openings: mode === "replace" ? [] : clampOpenings(nextWalls, project.openings),
    });
    setProject(next);
    setSelectedWallId(null);
    setSelectedItemId(null);
    setSelectedOpeningId(null);
    setSelectedLightId(null);
    setPan({ x: 0, y: 0 });
    setZoom(projectFitZoom(next));
    setFloorImport(null);
    setToast(
      mode === "replace"
        ? `已用 ${imported.length} 段 DXF 墙体替换当前楼层`
        : `已追加 ${imported.length} 段 DXF 墙体`
    );
  };

  const beginWallMove = () => {
    if (!project) return;
    setUndoStack((stack) => [...stack, snapshot(project)]);
    setRedoStack([]);
  };

  const beginWallEdit = () => {
    if (!project) return;
    setUndoStack((stack) => [...stack, snapshot(project)]);
    setRedoStack([]);
  };

  const updateWall = (
    wallId: string,
    patch: {
      thickness?: number;
      height?: number;
      materialId?: VfMaterialId;
    }
  ) => {
    setProject((prev) => {
      if (!prev) return prev;
      const wall = prev.walls.find((entry) => entry.id === wallId);
      if (!wall) return prev;
      const next = { ...wall, ...patch };
      if (next.thickness !== undefined) {
        next.thickness = Math.min(60, Math.max(6, next.thickness));
      }
      if (next.height !== undefined) {
        next.height = Math.min(600, Math.max(100, next.height));
      }
      const wallHeight = Math.max(
        10,
        next.height ?? mmToUnits(prev.meta.floorHeight)
      );
      return {
        ...prev,
        walls: prev.walls.map((entry) =>
          entry.id === wallId ? next : entry
        ),
        openings: prev.openings.map((opening) => {
          if (opening.wallId !== wallId) return opening;
          let sill = Math.max(0, opening.sill);
          let height = Math.max(10, opening.height);
          height = Math.min(height, Math.max(10, wallHeight - sill));
          sill = Math.min(sill, Math.max(0, wallHeight - height));
          return { ...opening, height, sill };
        }),
      };
    });
  };

  const resetWall = (wallId: string) => {
    if (!project) return;
    setUndoStack((stack) => [...stack, snapshot(project)]);
    setRedoStack([]);
    setProject((prev) => {
      if (!prev) return prev;
      const wallHeight = Math.max(10, mmToUnits(prev.meta.floorHeight));
      return {
        ...prev,
        walls: prev.walls.map((wall) => {
          if (wall.id !== wallId) return wall;
          const { thickness, height, materialId, ...rest } = wall;
          return rest;
        }),
        openings: prev.openings.map((opening) => {
          if (opening.wallId !== wallId) return opening;
          let sill = Math.max(0, opening.sill);
          let height = Math.max(10, opening.height);
          height = Math.min(height, Math.max(10, wallHeight - sill));
          sill = Math.min(sill, Math.max(0, wallHeight - height));
          return { ...opening, height, sill };
        }),
      };
    });
    setToast("已恢复楼层默认墙体属性");
  };

  const moveWall = (id: string, x1: number, y1: number, x2: number, y2: number) => {
    setProject((prev) => {
      if (!prev) return prev;
      const target = prev.walls.find((wall) => wall.id === id);
      if (!target) return prev;
      const dx = x1 - target.x1;
      const dy = y1 - target.y1;
      const near = (px: number, py: number) =>
        Math.hypot(px - target.x1, py - target.y1) <= 0.75 ||
        Math.hypot(px - target.x2, py - target.y2) <= 0.75;
      const walls = prev.walls.map((wall) => {
        if (wall.id === id) return { ...wall, x1, y1, x2, y2 };
        const moveStart = near(wall.x1, wall.y1);
        const moveEnd = near(wall.x2, wall.y2);
        if (!moveStart && !moveEnd) return wall;
        return {
          ...wall,
          x1: wall.x1 + (moveStart ? dx : 0),
          y1: wall.y1 + (moveStart ? dy : 0),
          x2: wall.x2 + (moveEnd ? dx : 0),
          y2: wall.y2 + (moveEnd ? dy : 0),
        };
      });
      return withRooms({
        ...prev,
        walls,
        openings: clampOpenings(walls, prev.openings),
        items: prev.items.map((item) => ({
          ...item,
          ...clampItemPosition(item, walls),
        })),
      });
    });
  };

  const addOpening = (
    wallId: string,
    offset: number,
    kind: VfOpeningKind
  ) => {
    if (!project) return;
    const wall = project.walls.find((item) => item.id === wallId);
    if (!wall) return;
    const opening = createOpening(kind, wall, offset);
    if (!opening) {
      setToast("墙体太短，无法放置门窗");
      return;
    }
    setUndoStack((stack) => [...stack, snapshot(project)]);
    setRedoStack([]);
    setProject((prev) =>
      prev
        ? withRooms({ ...prev, openings: [...prev.openings, opening] })
        : prev
    );
    setSelectedOpeningId(opening.id);
    setSelectedWallId(null);
    setSelectedItemId(null);
    setToast(kind === "door" ? "已放置门" : "已放置窗");
  };

  const beginOpeningEdit = () => {
    if (!project) return;
    setUndoStack((stack) => [...stack, snapshot(project)]);
    setRedoStack([]);
  };

  const updateOpening = (
    openingId: string,
    patch: Partial<
      Pick<
        VfOpening,
        "width" | "height" | "sill" | "offset" | "hinge" | "swing" | "frame" | "mullions" | "style"
      >
    >
  ) => {
    setProject((prev) => {
      if (!prev) return prev;
      const target = prev.openings.find((opening) => opening.id === openingId);
      const wall = target
        ? prev.walls.find((entry) => entry.id === target.wallId)
        : null;
      if (!target || !wall) return prev;
      const floorHeight = Math.max(
        10,
        wall.height ?? mmToUnits(prev.meta.floorHeight)
      );
      let sill = Math.max(0, patch.sill ?? target.sill);
      let height = Math.max(10, patch.height ?? target.height);
      height = Math.min(height, Math.max(10, floorHeight - sill));
      sill = Math.min(sill, Math.max(0, floorHeight - height));
      const next = clampOpening(wall, {
        ...target,
        ...patch,
        height,
        sill,
      });
      if (!next) return prev;
      return {
        ...prev,
        openings: prev.openings.map((opening) =>
          opening.id === openingId ? next : opening
        ),
      };
    });
  };

  const centerOpening = (openingId: string) => {
    if (!project) return;
    const target = project.openings.find((opening) => opening.id === openingId);
    const wall = target
      ? project.walls.find((entry) => entry.id === target.wallId)
      : null;
    if (!target || !wall) return;
    setUndoStack((stack) => [...stack, snapshot(project)]);
    setRedoStack([]);
    setProject((prev) =>
      prev
        ? {
            ...prev,
            openings: prev.openings.map((opening) =>
              opening.id === openingId
                ? { ...opening, offset: wallLength(wall) / 2 }
                : opening
            ),
          }
        : prev
    );
    setToast("门窗已居中");
  };

  const deleteOpening = (openingId: string) => {
    if (!project) return;
    setUndoStack((stack) => [...stack, snapshot(project)]);
    setRedoStack([]);
    setProject((prev) =>
      prev
        ? withRooms({
            ...prev,
            openings: prev.openings.filter(
              (opening) => opening.id !== openingId
            ),
          })
        : prev
    );
    if (selectedOpeningId === openingId) setSelectedOpeningId(null);
  };

  const beginLightEdit = () => {
    if (!project) return;
    setUndoStack((stack) => [...stack, snapshot(project)]);
    setRedoStack([]);
  };

  const updateLight = (id: string, patch: Partial<VfLight>) => {
    if (!project) return;
    setProject((prev) =>
      prev
        ? {
            ...prev,
            lights: prev.lights.map((light) =>
              light.id === id ? { ...light, ...patch } : light
            ),
          }
        : prev
    );
  };

  const deleteLight = (id: string) => {
    if (!project) return;
    setUndoStack((stack) => [...stack, snapshot(project)]);
    setRedoStack([]);
    setProject((prev) =>
      prev
        ? { ...prev, lights: prev.lights.filter((light) => light.id !== id) }
        : prev
    );
    if (selectedLightId === id) setSelectedLightId(null);
    setToast("已删除灯光");
  };

  const placeAssetAt = (assetId: string, x: number, y: number, rotation = 0, elevation?: number) => {
    if (!project) return;
    const asset = assets.find((entry) => entry.id === assetId);
    if (!asset) {
      setToast("素材不存在或已被删除");
      setActiveAssetId(null);
      return;
    }
    const base: VfItem = {
      id: makeId(),
      catalogId: "imported",
      assetId: asset.id,
      name: asset.name,
      x,
      y,
      rotation,
      width: mmToUnits(asset.widthMm),
      depth: mmToUnits(asset.depthMm),
      height: mmToUnits(asset.heightMm),
      color: "#8d9199",
      accent: "#5c636e",
      elevation,
    };
    const position = clampItemPosition(base, project.walls);
    const item: VfItem = { ...base, ...position };
    if (
      project.meta.collisionEnabled &&
      project.items.some((other) => itemsOverlap(item, other))
    ) {
      setToast("该位置与其它家具重叠，已取消放置");
      return;
    }
    setActiveAssetId(assetId);
    setUndoStack((stack) => [...stack, snapshot(project)]);
    setRedoStack([]);
    setProject((prev) =>
      prev ? { ...prev, items: [...prev.items, item] } : prev
    );
    setSelectedItemId(item.id);
    setSelectedWallId(null);
    setSelectedOpeningId(null);
    setSelectedLightId(null);
    setTool("select");
    setToast(`已放置${item.name}`);
  };

  const addItem = (x: number, y: number) => {
    if (!activeAssetId) {
      setToast("请先从素材库选择一个带缩略图的 GLB 素材");
      setActiveAssetId(null);
      return;
    }
    placeAssetAt(activeAssetId, x, y);
  };

  const addStructure = (
    kind: "column" | "beam" | "stairs" | "duct-reducer"
  ) => {
    if (!project) return;
    const def = getCatalogDef(kind);
    const floorHeight = mmToUnits(project.meta.floorHeight);
    const beamHeight = 40;
    const isReducer = kind === "duct-reducer";
    const xs = project.walls.flatMap((wall) => [wall.x1, wall.x2]);
    const ys = project.walls.flatMap((wall) => [wall.y1, wall.y2]);
    const x = xs.length > 0 ? (Math.min(...xs) + Math.max(...xs)) / 2 : 100;
    const y = ys.length > 0 ? (Math.min(...ys) + Math.max(...ys)) / 2 : 100;
    const base: VfItem = {
      id: makeId(),
      catalogId: kind,
      name: def.name,
      x,
      y,
      rotation: 0,
      width: def.width,
      depth: def.depth,
      height:
        isReducer
          ? def.height
          : kind === "beam"
            ? beamHeight
            : kind === "column"
              ? floorHeight
              : Math.max(200, floorHeight),
      color: def.color,
      accent: def.accent,
      params: isReducer
        ? { ...(def.params ?? {}) }
        : kind === "stairs"
          ? { steps: Math.max(8, Math.round(floorHeight / 18)) }
          : undefined,
      elevation:
        kind === "beam"
          ? Math.max(0, floorHeight - beamHeight)
          : isReducer
            ? 280
            : undefined,
      overhead: kind === "beam" || isReducer ? true : undefined,
    };
    const item = { ...base, ...clampItemPosition(base, project.walls) };
    setUndoStack((stack) => [...stack, snapshot(project)]);
    setRedoStack([]);
    setProject((prev) =>
      prev ? { ...prev, items: [...prev.items, item] } : prev
    );
    setSelectedItemId(item.id);
    setSelectedWallId(null);
    setSelectedOpeningId(null);
    setSelectedLightId(null);
    setTool("select");
    setToast(
      isReducer
        ? "已添加矩形风管变径，可在右侧设置两端开口"
        : `已添加${item.name}，可拖动或旋转`
    );
  };

  const addLight = (x: number, y: number) => {
    if (!project) return;
    const kind = activeLightKind;
    const maxHeight = Math.max(10, mmToUnits(project.meta.floorHeight) - 20);
    const height = Math.min(maxHeight, mmToUnits(2600));
    const light: VfLight = {
      id: makeId(),
      kind,
      name:
        kind === "point" ? "点光源" : kind === "spot" ? "射灯" : "灯带",
      x,
      y,
      height,
      intensity: kind === "point" ? 70 : kind === "spot" ? 95 : 8,
      color: "#ffd8a8",
      distance: 600,
      angle: 45,
      penumbra: 0.35,
      width: kind === "area" ? 120 : 40,
      depth: kind === "area" ? 10 : 40,
      rotation: 0,
      enabled: true,
      shadow: false,
    };
    setUndoStack((stack) => [...stack, snapshot(project)]);
    setRedoStack([]);
    setProject((prev) =>
      prev ? { ...prev, lights: [...prev.lights, light] } : prev
    );
    setSelectedLightId(light.id);
    setSelectedWallId(null);
    setSelectedItemId(null);
    setSelectedOpeningId(null);
    setTool("select");
    setToast(`已放置${light.name}`);
  };

  const importAssets = async (files: File[]) => {
    if (files.length === 0) return;
    setAssetBusy(true);
    setAssetProgress({ done: 0, total: files.length });
    const imported: VfAssetRecord[] = [];
    const failures: string[] = [];
    try {
      const { inspectGlb, yieldToMainThread } = await import("@/lib/vf/glb");
      for (let index = 0; index < files.length; index += 1) {
        const file = files[index];
        try {
          const inspection = await inspectGlb(file);
          const name =
            file.name.replace(/\.glb$/i, "").trim() || "导入素材";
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
          imported.push(record);
        } catch (error) {
          failures.push(
            `${file.name}: ${error instanceof Error ? error.message : "解析失败"}`
          );
        }
        setAssetProgress({ done: index + 1, total: files.length });
        await yieldToMainThread();
      }
      const last = imported[imported.length - 1];
      if (last) {
        setActiveAssetId(last.id);
        setTool("item");
        setSelectedWallId(null);
        setSelectedItemId(null);
        setSelectedOpeningId(null);
      }
      if (failures.length > 0) {
        setToast(
          `已导入 ${imported.length} 个，${failures.length} 个失败：${failures[0]}`
        );
      } else if (imported.length === 1) {
        setToast(`已导入 ${imported[0].name}`);
      } else {
        setToast(`已导入 ${imported.length} 个 GLB 素材`);
      }
    } catch (error) {
      setToast(
        `导入失败：${error instanceof Error ? error.message : "解析失败"}`
      );
    } finally {
      try {
        setAssets(await listAssets());
      } finally {
        setAssetBusy(false);
        setAssetProgress(null);
      }
    }
  };

  const removeAsset = async (assetId: string) => {
    if (project?.items.some((item) => item.assetId === assetId)) {
      setToast("素材正在使用，先从方案中删除对应家具");
      return;
    }
    try {
      await deleteAsset(assetId);
      setAssets(await listAssets());
      if (activeAssetId === assetId) setActiveAssetId(null);
      setToast("已删除本地素材");
    } catch {
      setToast("素材删除失败");
    }
  };

  const selectWall = (id: string | null) => {
    if (id && brushMaterialId && project) {
      const target = project.walls.find((wall) => wall.id === id);
      if (target) {
        beginWallEdit();
        updateWall(id, { materialId: brushMaterialId });
        setSelectedWallId(id);
        setSelectedItemId(null);
        setSelectedOpeningId(null);
        setSelectedLightId(null);
        const material =
          MATERIALS.find((entry) => entry.id === brushMaterialId)?.name ??
          brushMaterialId;
        setToast(`已将「${material}」应用到墙体`);
        return;
      }
    }
    setSelectedWallId(id);
    if (id) {
      setSelectedItemId(null);
      setSelectedOpeningId(null);
      setSelectedLightId(null);
    }
  };

  const expandGroupIds = (ids: string[]): string[] => {
    if (!project) return ids;
    const expanded = new Set(ids);
    for (const id of ids) {
      const item = project.items.find((entry) => entry.id === id);
      if (!item?.groupId) continue;
      for (const entry of project.items) {
        if (entry.groupId === item.groupId) expanded.add(entry.id);
      }
    }
    return Array.from(expanded);
  };

  const selectItem = (id: string | null, additive = false) => {
    if (!id) {
      setSelectedItemIds([]);
      return;
    }
    setSelectedWallId(null);
    setSelectedOpeningId(null);
    setSelectedLightId(null);
    setTool("select");
    const ids = expandGroupIds([id]);
    if (additive) {
      setSelectedItemIds((current) => {
        const allSelected = ids.every((itemId) => current.includes(itemId));
        if (allSelected) {
          return current.filter((itemId) => !ids.includes(itemId));
        }
        return Array.from(new Set([...current, ...ids]));
      });
      return;
    }
    setSelectedItemIds(ids);
  };

  const selectOpening = (id: string | null) => {
    setSelectedOpeningId(id);
    if (id) {
      setSelectedWallId(null);
      setSelectedItemId(null);
      setSelectedLightId(null);
      setTool("select");
    }
  };

  const selectLight = (id: string | null) => {
    setSelectedLightId(id);
    if (id) {
      setSelectedWallId(null);
      setSelectedItemId(null);
      setSelectedOpeningId(null);
      setTool("select");
    }
  };

  const selectItems = (ids: string[], additive = false) => {
    setSelectedWallId(null);
    setSelectedOpeningId(null);
    setSelectedLightId(null);
    setTool("select");
    const next = expandGroupIds(ids);
    if (additive) {
      setSelectedItemIds((current) =>
        Array.from(new Set([...current, ...next]))
      );
      return;
    }
    setSelectedItemIds(next);
  };

  const beginItemMove = () => {
    if (!project) return;
    setUndoStack((stack) => [...stack, snapshot(project)]);
    setRedoStack([]);
  };

  const moveItems = (positions: Array<{ id: string; x: number; y: number }>) => {
    if (!project || positions.length === 0) return false;
    const byId = new Map(positions.map((position) => [position.id, position]));
    const nextById = new Map<string, VfItem>();
    for (const item of project.items) {
      const position = byId.get(item.id);
      if (!position) continue;
      const next = { ...item, x: position.x, y: position.y };
      nextById.set(item.id, {
        ...next,
        ...clampItemPosition(next, project.walls),
      });
    }
    if (
      project.meta.collisionEnabled &&
      wouldIntroduceCollision(
        nextById,
        new Map(project.items.map((item) => [item.id, item])),
        project.items
      )
    ) {
      return false;
    }
    setProject((prev) =>
      prev
        ? {
            ...prev,
            items: prev.items.map((item) => nextById.get(item.id) ?? item),
          }
        : prev
    );
    return true;
  };

  const updateItems = (
    updates: Array<{ id: string; x: number; y: number; rotation: number }>
  ) => {
    if (!project) return false;
    if (updates.length === 0) return true;
    const byId = new Map(updates.map((update) => [update.id, update]));
    const nextById = new Map<string, VfItem>();
    for (const item of project.items) {
      const update = byId.get(item.id);
      if (!update) continue;
      const next = {
        ...item,
        x: update.x,
        y: update.y,
        rotation: update.rotation,
      };
      nextById.set(item.id, {
        ...next,
        ...clampItemPosition(next, project.walls),
      });
    }
    if (
      project.meta.collisionEnabled &&
      wouldIntroduceCollision(
        nextById,
        new Map(project.items.map((item) => [item.id, item])),
        project.items
      )
    ) {
      setToast("与其它家具重叠，已阻止移动");
      return false;
    }
    setProject((prev) =>
      prev
        ? {
            ...prev,
            items: prev.items.map((item) => nextById.get(item.id) ?? item),
          }
        : prev
    );
    return true;
  };

  const rotateItem = (id: string) => {
    if (!project) return;
    const target = project.items.find((item) => item.id === id);
    if (!target) return;
    const rotated = { ...target, rotation: target.rotation + Math.PI / 2 };
    const candidate = {
      ...rotated,
      ...clampItemPosition(rotated, project.walls),
    };
    if (
      project.meta.collisionEnabled &&
      wouldIntroduceCollision(
        new Map([[id, candidate]]),
        new Map([[id, target]]),
        project.items
      )
    ) {
      setToast("与其它家具重叠，已阻止旋转");
      return;
    }
    setUndoStack((stack) => [...stack, snapshot(project)]);
    setRedoStack([]);
    setProject((prev) =>
      prev
        ? {
            ...prev,
            items: prev.items.map((item) =>
              item.id === id ? candidate : item
            ),
          }
        : prev
    );
    setToast("已旋转 90°");
  };

  const setItemRotation = (id: string, rotation: number) => {
    if (!project) return;
    const target = project.items.find((item) => item.id === id);
    if (!target) return;
    const normalized =
      ((rotation % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const next = { ...target, rotation: normalized };
    const candidate = { ...next, ...clampItemPosition(next, project.walls) };
    if (
      project.meta.collisionEnabled &&
      wouldIntroduceCollision(
        new Map([[id, candidate]]),
        new Map([[id, target]]),
        project.items
      )
    ) {
      setToast("与其它家具重叠，已阻止旋转");
      return;
    }
    setUndoStack((stack) => [...stack, snapshot(project)]);
    setRedoStack([]);
    setProject((prev) =>
      prev
        ? {
            ...prev,
            items: prev.items.map((item) =>
              item.id === id ? candidate : item
            ),
          }
        : prev
    );
    setToast("已更新朝向");
  };

  const beginItemEdit = () => {
    if (!project) return;
    setUndoStack((stack) => [...stack, snapshot(project)]);
    setRedoStack([]);
  };

  const updateItem = (id: string, patch: Partial<VfItem>) => {
    if (!project) return false;
    const target = project.items.find((item) => item.id === id);
    if (!target) return false;
    const next: VfItem = {
      ...target,
      ...patch,
      width: Math.max(10, patch.width ?? target.width),
      depth: Math.max(10, patch.depth ?? target.depth),
      height: Math.max(5, patch.height ?? target.height),
    };
    const position = clampItemPosition(next, project.walls);
    const candidate = { ...next, ...position };
    const geometryChanged = (
      ["x", "y", "width", "depth", "rotation"] as const
    ).some((key) => patch[key] !== undefined);
    if (
      project.meta.collisionEnabled &&
      geometryChanged &&
      wouldIntroduceCollision(
        new Map([[id, candidate]]),
        new Map([[id, target]]),
        project.items
      )
    ) {
      setToast("与其它家具重叠，已阻止修改");
      return false;
    }
    setProject((prev) =>
      prev
        ? {
            ...prev,
            items: prev.items.map((item) =>
              item.id === id ? candidate : item
            ),
          }
        : prev
    );
    return true;
  };

  const duplicateItem = (id: string) => {
    if (!project) return;
    const source = project.items.find((item) => item.id === id);
    if (!source) return;
    const copy = copyItemAt(source, {
      x: source.x + 20,
      y: source.y + 20,
      groupId: source.groupId ? makeId() : undefined,
      walls: project.walls,
    });
    setUndoStack((stack) => [...stack, snapshot(project)]);
    setRedoStack([]);
    setProject((prev) =>
      prev ? { ...prev, items: [...prev.items, copy] } : prev
    );
    setSelectedItemId(copy.id);
    setSelectedWallId(null);
    setSelectedOpeningId(null);
    setSelectedLightId(null);
    setTool("select");
    setToast("已复制家具");
  };

  const duplicateSelectedItems = () => {
    if (!project || selectedItemIds.length === 0) return;
    const sources = project.items.filter((item) =>
      selectedItemIds.includes(item.id)
    );
    const groupMap = new Map<string, string>();
    const copies = sources.map((source) => {
      let groupId = source.groupId;
      if (groupId) {
        if (!groupMap.has(groupId)) groupMap.set(groupId, makeId());
        groupId = groupMap.get(groupId);
      }
      return copyItemAt(source, {
        x: source.x + 20,
        y: source.y + 20,
        groupId,
        walls: project.walls,
      });
    });
    setUndoStack((stack) => [...stack, snapshot(project)]);
    setRedoStack([]);
    setProject((prev) =>
      prev ? { ...prev, items: [...prev.items, ...copies] } : prev
    );
    setSelectedItemIds(copies.map((copy) => copy.id));
    setSelectedWallId(null);
    setSelectedOpeningId(null);
    setSelectedLightId(null);
    setTool("select");
    setToast(`已复制 ${copies.length} 件家具`);
  };

  const duplicateSelectedItem = () => {
    if (selectedItemIds.length > 1) {
      duplicateSelectedItems();
      return;
    }
    if (selectedItemId) {
      duplicateItem(selectedItemId);
      return;
    }
    setToast("请先选择家具");
  };

  const deleteSelectedItems = () => {
    if (!project || selectedItemIds.length === 0) return;
    setUndoStack((stack) => [...stack, snapshot(project)]);
    setRedoStack([]);
    setProject((prev) =>
      prev
        ? {
            ...prev,
            items: prev.items.filter(
              (item) => !selectedItemIds.includes(item.id)
            ),
          }
        : prev
    );
    setSelectedItemIds([]);
    setToast(`已删除 ${selectedItemIds.length} 件家具`);
  };

  const alignSelectedItems = (
    kind: "left" | "center-x" | "right" | "top" | "center-y" | "bottom"
  ) => {
    if (!project || selectedItemIds.length < 2) return;
    const items = project.items.filter((item) =>
      selectedItemIds.includes(item.id)
    );
    if (items.length < 2) return;
    const extents = items.map((item) => ({
      item,
      half: itemHalfExtent(item, item.rotation),
    }));
    const bounds = itemSetBounds(items);
    if (!bounds) return;
    const { minX: left, maxX: right, minY: top, maxY: bottom } = bounds;
    const updates = extents.map(({ item, half }) => {
      let x = item.x;
      let y = item.y;
      if (kind === "left") x = left + half.halfX;
      if (kind === "right") x = right - half.halfX;
      if (kind === "center-x") x = (left + right) / 2;
      if (kind === "top") y = top + half.halfY;
      if (kind === "bottom") y = bottom - half.halfY;
      if (kind === "center-y") y = (top + bottom) / 2;
      return { id: item.id, x, y, rotation: item.rotation };
    });
    const previous = snapshot(project);
    const accepted = updateItems(updates);
    if (accepted) {
      setUndoStack((stack) => [...stack, previous]);
      setRedoStack([]);
      setToast("已对齐家具");
    }
  };

  const distributeSelectedItems = (
    axis: "x" | "y",
    mode: "center" | "gap" = "center"
  ) => {
    if (!project || selectedItemIds.length < 3) {
      setToast("等距分布至少需要 3 件家具");
      return;
    }
    const items = project.items.filter((item) =>
      selectedItemIds.includes(item.id)
    );
    if (items.length < 3) return;
    const sorted = [...items].sort((a, b) =>
      axis === "x" ? a.x - b.x : a.y - b.y
    );
    let updates: Array<{ id: string; x: number; y: number; rotation: number }>;
    if (mode === "gap") {
      const extents = sorted.map((item) => ({
        item,
        half:
          axis === "x"
            ? itemHalfExtent(item, item.rotation).halfX
            : itemHalfExtent(item, item.rotation).halfY,
      }));
      const first = extents[0];
      const last = extents[extents.length - 1];
      const startEdge =
        axis === "x" ? first.item.x - first.half : first.item.y - first.half;
      const endEdge =
        axis === "x" ? last.item.x + last.half : last.item.y + last.half;
      const totalExtent = extents.reduce((sum, entry) => sum + entry.half * 2, 0);
      const gap = (endEdge - startEdge - totalExtent) / (extents.length - 1);
      let cursor = startEdge;
      updates = extents.map(({ item, half }) => {
        const center = cursor + half;
        cursor += half * 2 + gap;
        return {
          id: item.id,
          x: axis === "x" ? center : item.x,
          y: axis === "y" ? center : item.y,
          rotation: item.rotation,
        };
      });
    } else {
      const start = axis === "x" ? sorted[0].x : sorted[0].y;
      const end =
        axis === "x"
          ? sorted[sorted.length - 1].x
          : sorted[sorted.length - 1].y;
      if (Math.abs(end - start) < 0.001) return;
      const step = (end - start) / (sorted.length - 1);
      updates = sorted.map((item, index) => ({
        id: item.id,
        x: axis === "x" ? start + step * index : item.x,
        y: axis === "y" ? start + step * index : item.y,
        rotation: item.rotation,
      }));
    }
    const previous = snapshot(project);
    const accepted = updateItems(updates);
    if (accepted) {
      setUndoStack((stack) => [...stack, previous]);
      setRedoStack([]);
      setToast(mode === "gap" ? "已按间隙等距分布家具" : "已等距分布家具");
    }
  };

  const arraySelectedItems = (config: ItemArrayConfig) => {
    if (!project || selectedItemIds.length === 0) return;
    const sources = project.items.filter((item) =>
      selectedItemIds.includes(item.id)
    );
    if (sources.length === 0) return;
    const bounds = itemSetBounds(sources);
    if (!bounds) return;
    const columns = Math.max(1, Math.min(20, Math.round(config.columns)));
    const rows = Math.max(1, Math.min(20, Math.round(config.rows)));
    const totalItems = columns * rows * sources.length;
    if (columns * rows < 2) {
      setToast("阵列数量至少为 2");
      return;
    }
    if (totalItems > MAX_ARRAY_ITEMS) {
      setToast(`阵列最多生成 ${MAX_ARRAY_ITEMS} 件家具`);
      return;
    }
    const gapX = Math.max(0, config.gapX);
    const gapY = Math.max(0, config.gapY);
    const signX = config.signX < 0 ? -1 : 1;
    const signY = config.signY < 0 ? -1 : 1;
    const stepX = (bounds.width + gapX) * signX;
    const stepY = (bounds.height + gapY) * signY;
    const copies: VfItem[] = [];
    for (let column = 0; column < columns; column += 1) {
      for (let row = 0; row < rows; row += 1) {
        if (column === 0 && row === 0) continue;
        const cellGroups = new Map<string, string>();
        for (const source of sources) {
          let groupId = source.groupId;
          if (groupId) {
            if (!cellGroups.has(groupId)) cellGroups.set(groupId, makeId());
            groupId = cellGroups.get(groupId);
          }
          copies.push(
            copyItemAt(source, {
              x: source.x + column * stepX,
              y: source.y + row * stepY,
              groupId,
              walls: project.walls,
            })
          );
        }
      }
    }
    if (copies.length === 0) return;
    if (project.meta.collisionEnabled) {
      const placed: VfItem[] = [];
      for (const copy of copies) {
        if (
          project.items.some((item) => itemsOverlap(copy, item)) ||
          placed.some((item) => itemsOverlap(copy, item))
        ) {
          setToast("阵列位置与其它家具重叠，已取消");
          return;
        }
        placed.push(copy);
      }
    }
    const previous = snapshot(project);
    setUndoStack((stack) => [...stack, previous]);
    setRedoStack([]);
    setProject((prev) =>
      prev ? { ...prev, items: [...prev.items, ...copies] } : prev
    );
    setSelectedItemIds([
      ...sources.map((item) => item.id),
      ...copies.map((item) => item.id),
    ]);
    setToast(`已创建 ${copies.length} 件阵列家具`);
  };

  const groupSelectedItems = () => {
    if (!project || selectedItemIds.length < 2) return;
    const groupId = makeId();
    const previous = snapshot(project);
    setUndoStack((stack) => [...stack, previous]);
    setRedoStack([]);
    setProject((prev) =>
      prev
        ? {
            ...prev,
            items: prev.items.map((item) =>
              selectedItemIds.includes(item.id)
                ? { ...item, groupId }
                : item
            ),
          }
        : prev
    );
    setToast(`已编组 ${selectedItemIds.length} 件家具`);
  };

  const ungroupSelectedItems = () => {
    if (!project || selectedItemIds.length === 0) return;
    const previous = snapshot(project);
    setUndoStack((stack) => [...stack, previous]);
    setRedoStack([]);
    setProject((prev) =>
      prev
        ? {
            ...prev,
            items: prev.items.map((item) =>
              selectedItemIds.includes(item.id)
                ? { ...item, groupId: undefined }
                : item
            ),
          }
        : prev
    );
    setToast("已解组家具");
  };

  const deleteItem = (itemId: string) => {
    if (!project) return;
    setUndoStack((stack) => [...stack, snapshot(project)]);
    setRedoStack([]);
    setProject((prev) =>
      prev
        ? { ...prev, items: prev.items.filter((item) => item.id !== itemId) }
        : prev
    );
    setSelectedItemIds((current) =>
      current.filter((id) => id !== itemId)
    );
  };

  const deleteSelectedWall = () => {
    if (!project || !selectedWallId) return;
    const nextWalls = project.walls.filter(
      (wall) => wall.id !== selectedWallId
    );
    setUndoStack((stack) => [...stack, snapshot(project)]);
    setRedoStack([]);
    setWalls(nextWalls);
    setSelectedWallId(null);
  };

  const deleteSelection = () => {
    if (selectedLightId) {
      deleteLight(selectedLightId);
      return;
    }
    if (selectedItemIds.length > 0) {
      deleteSelectedItems();
      return;
    }
    if (selectedOpeningId) {
      deleteOpening(selectedOpeningId);
      return;
    }
    deleteSelectedWall();
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (!project) return;
      if (
        (event.ctrlKey || event.metaKey) &&
        (event.key === "a" || event.key === "A") &&
        project.items.length > 0
      ) {
        event.preventDefault();
        selectItems(project.items.map((item) => item.id));
        setToast(`已全选 ${project.items.length} 件家具`);
        return;
      }
      if (
        (event.ctrlKey || event.metaKey) &&
        (event.key === "g" || event.key === "G") &&
        selectedItemIds.length > 0
      ) {
        event.preventDefault();
        if (event.shiftKey) {
          ungroupSelectedItems();
        } else {
          groupSelectedItems();
        }
        return;
      }
      if (
        (event.ctrlKey || event.metaKey) &&
        (event.key === "d" || event.key === "D") &&
        selectedItemIds.length > 0
      ) {
        event.preventDefault();
        duplicateSelectedItems();
        return;
      }
      if (event.key === "Delete" || event.key === "Backspace") {
        if (
          !selectedWallId &&
          selectedItemIds.length === 0 &&
          !selectedOpeningId &&
          !selectedLightId
        ) {
          return;
        }
        event.preventDefault();
        deleteSelection();
      }
      if ((event.key === "r" || event.key === "R") && selectedItemId) {
        event.preventDefault();
        rotateItem(selectedItemId);
      }
      if (event.key === "Escape") {
        setSelectedWallId(null);
        setSelectedItemId(null);
        setSelectedOpeningId(null);
        setSelectedLightId(null);
        setBrushMaterialId(null);
        setTool("select");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    selectedWallId,
    selectedItemId,
    selectedItemIds,
    selectedOpeningId,
    selectedLightId,
    project,
  ]);

  useEffect(() => {
    if (!project) return;
    setSelectedItemIds((current) =>
      current.filter((id) => project.items.some((item) => item.id === id))
    );
    if (
      selectedOpeningId &&
      !project.openings.some((opening) => opening.id === selectedOpeningId)
    ) {
      setSelectedOpeningId(null);
    }
    if (
      selectedLightId &&
      !project.lights.some((light) => light.id === selectedLightId)
    ) {
      setSelectedLightId(null);
    }
  }, [project, selectedOpeningId]);

  const undo = () => {
    if (!project || undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((stack) => stack.slice(0, -1));
    setRedoStack((stack) => [...stack, snapshot(project)]);
    setProject((prev) =>
      prev
        ? withRooms({
            ...prev,
            walls: previous.walls,
            openings: previous.openings,
            items: previous.items,
            cameras: previous.cameras,
            lights: previous.lights,
          })
        : prev
    );
  };

  const redo = () => {
    if (!project || redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((stack) => stack.slice(0, -1));
    setUndoStack((stack) => [...stack, snapshot(project)]);
    setProject((prev) =>
      prev
        ? withRooms({
            ...prev,
            walls: next.walls,
            openings: next.openings,
            items: next.items,
            cameras: next.cameras,
            lights: next.lights,
          })
        : prev
    );
  };

  const save = async () => {
    if (!project) return;
    setSaveState("saving");
    try {
      const saved = await saveProject(project);
      setProject(saved);
      setSaveState("saved");
      setToast("已保存到本地");
    } catch {
      setSaveState("error");
      setToast("保存失败");
    }
  };

  const exportProject = async () => {
    if (!project) return;
    try {
      const result = await downloadBundle(project);
      setToast(
        result.missingCount > 0
          ? `已导出 .vfz，${result.assetCount} 个素材，${result.missingCount} 个缺失`
          : `已导出 .vfz（${result.assetCount} 个素材）`
      );
    } catch {
      setToast("导出工程包失败");
    }
  };

  const exportPlanSvg = () => {
    if (!project) return;
    const svg = buildPlanSvg(project);
    downloadDataUrl(
      `${safeFileName(project.name)}-plan.svg`,
      `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
    );
    setToast("已导出平面图 SVG");
  };

  const printPlan = () => {
    if (!project) return;
    const win = window.open("", "_blank");
    if (!win) {
      setToast("浏览器阻止了打印窗口，请允许弹出窗口");
      return;
    }
    win.document.open();
    win.document.write(buildPlanPrintHtml(project));
    win.document.close();
    win.focus();
    setToast("已打开打印页，可在浏览器中保存为 PDF");
  };

  const exportPlanDxf = () => {
    if (!project) return;
    const dxf = buildPlanDxf(project);
    downloadDataUrl(
      `${safeFileName(project.name)}-plan.dxf`,
      `data:application/dxf;charset=utf-8,${encodeURIComponent(dxf)}`
    );
    setToast("已导出平面图 DXF（R12，mm）");
  };

  const exportBoq = () => {
    if (!project) return;
    const csv = buildBoqCsv(project);
    downloadDataUrl(
      `${safeFileName(project.name)}-boq.csv`,
      `data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`
    );
    setToast("已导出材料清单 CSV（含参考价）");
  };

  const exportBoqExcel = () => {
    if (!project) return;
    const xml = buildBoqExcelXml(project);
    downloadDataUrl(
      `${safeFileName(project.name)}-boq.xls`,
      `data:application/vnd.ms-excel;charset=utf-8,${encodeURIComponent(xml)}`
    );
    setToast("已导出 Excel XML 清单（.xls）");
  };

  const exportConstruction = async () => {
    if (!project) return;
    const sheets = buildElevationSheets(project);
    if (sheets.length === 0) {
      setToast("暂无可导出的墙体立面");
      return;
    }
    try {
      const { default: JSZip } = await import("jszip");
      const base = safeFileName(project.name);
      const zip = new JSZip();
      sheets.forEach((sheet, index) => {
        zip.file(`${base}-elevation-${index + 1}.svg`, sheet.svg);
      });
      zip.file(`${base}-section.svg`, buildSectionSvg(project));
      const blob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${base}-construction.zip`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 10000);
      setToast(`已导出 ${sheets.length} 张立面图 + 1 张剖面图`);
    } catch {
      setToast("导出立面/剖面失败");
    }
  };

  const printConstruction = () => {
    if (!project) return;
    if (project.walls.length === 0) {
      setToast("暂无可打印的墙体立面");
      return;
    }
    const win = window.open("", "_blank");
    if (!win) {
      setToast("浏览器阻止了打印窗口，请允许弹出窗口");
      return;
    }
    win.document.open();
    win.document.write(buildConstructionPrintHtml(project));
    win.document.close();
    win.focus();
    setToast("已打开立面/剖面打印页，可保存为 PDF");
  };

  const printBoq = () => {
    if (!project) return;
    const win = window.open("", "_blank");
    if (!win) {
      setToast("浏览器阻止了打印窗口，请允许弹出窗口");
      return;
    }
    win.document.open();
    win.document.write(buildBoqPrintHtml(project));
    win.document.close();
    win.focus();
    setToast("已打开材料清单打印页，可保存为 PDF");
  };

  const exportDeliveryPackage = async () => {
    if (!project) return;
    try {
      const { bundle, missingCount } = await buildBundle(project);
      const { default: JSZip } = await import("jszip");
      const base = safeFileName(project.name);
      const zip = new JSZip();
      zip.file(`${base}.vfz`, JSON.stringify(bundle));
      zip.file(`${base}-plan.svg`, buildPlanSvg(project));
      zip.file(`${base}-plan.dxf`, buildPlanDxf(project));
      const elevationSheets = buildElevationSheets(project);
      elevationSheets.forEach((sheet, index) => {
        zip.file(`${base}-elevation-${index + 1}.svg`, sheet.svg);
      });
      zip.file(`${base}-section.svg`, buildSectionSvg(project));
      zip.file(`${base}-boq.csv`, buildBoqCsv(project));
      zip.file(`${base}-boq.xls`, buildBoqExcelXml(project));
      zip.file(
        "README.txt",
        [
          "桃瑶洁净室 交付包",
          `项目：${project.name}`,
          `楼层：${project.meta.floorName}`,
          `房间：${project.rooms.length}`,
          `门窗：${project.openings.length}`,
          `家具：${project.items.length}`,
          `灯光：${project.lights.length}`,
          "",
          "内容：",
          `- ${base}.vfz：工程包（含 GLB 素材）`,
          `- ${base}-plan.svg：A3 横向平面图`,
          `- ${base}-plan.dxf：DXF R12 平面图（mm，图层 A-WALL/A-OPEN/A-FURN/A-TEXT/A-DIM）`,
          `- ${base}-elevation-*.svg：${elevationSheets.length} 张 A3 横向室内立面图`,
          `- ${base}-section.svg：A3 横向概念剖面图`,
          `- ${base}-boq.csv：含参考单价/损耗/税金/合计的材料清单`,
          `- ${base}-boq.xls：Excel XML 清单（可直接用 Excel 打开）`,
          "",
          "效果图：在 3D 视图工具栏点击「1080p」导出 PNG。",
          "PDF：打开平面图/立面/剖面/清单打印页，在浏览器打印窗口选择“另存为 PDF”。",
          "价格：清单单价为本地参考估算，不作为正式报价。",
        ].join("\n")
      );
      const blob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${base}-delivery.zip`;
      link.click();
      URL.revokeObjectURL(url);
      setToast(
        missingCount > 0
          ? `已导出交付包，${missingCount} 个素材缺失`
          : "已导出交付包 ZIP"
      );
    } catch {
      setToast("导出交付包失败");
    }
  };

  const back = async () => {
    if (project) await saveProject(project);
    router.push("/");
  };

  const itemConflictIds = useMemo(
    () =>
      project ? findOverlappingItemIds(project.items) : new Set<string>(),
    [project]
  );

  const usedAssetIds = useMemo(
    () =>
      new Set(
        (project?.items ?? [])
          .map((item) => item.assetId)
          .filter((id): id is string => Boolean(id))
      ),
    [project?.items]
  );

  const updateMeta = (patch: Partial<VfProject["meta"]>) => {
    setProject((prev) =>
      prev ? { ...prev, meta: { ...prev.meta, ...patch } } : prev
    );
  };

  const updateCosting = (patch: Partial<VfCosting>) => {
    setProject((prev) => {
      if (!prev) return prev;
      const current = prev.meta.costing ?? DEFAULT_COSTING;
      return {
        ...prev,
        meta: {
          ...prev.meta,
          costing: {
            ...current,
            ...patch,
            prices: {
              ...current.prices,
              ...(patch.prices ?? {}),
            },
          },
        },
      };
    });
  };

  const reverseLookup = (sourceIds: string[]) => {
    if (!project || sourceIds.length === 0) {
      setToast("该清单项没有可反查的模型对象");
      return;
    }
    const wall = project.walls.find((candidate) =>
      sourceIds.includes(candidate.id)
    );
    if (wall) {
      selectWall(wall.id);
      setToast("清单反查：已选中墙体");
      return;
    }
    const opening = project.openings.find((candidate) =>
      sourceIds.includes(candidate.id)
    );
    if (opening) {
      selectOpening(opening.id);
      setToast("清单反查：已选中门窗");
      return;
    }
    const itemIds = project.items
      .filter((candidate) => sourceIds.includes(candidate.id))
      .map((candidate) => candidate.id);
    if (itemIds.length > 0) {
      selectItems(itemIds, false);
      setToast(
        itemIds.length > 1
          ? `清单反查：已选中 ${itemIds.length} 件家具`
          : "清单反查：已选中家具"
      );
      return;
    }
    const light = project.lights.find((candidate) =>
      sourceIds.includes(candidate.id)
    );
    if (light) {
      selectLight(light.id);
      setToast("清单反查：已选中灯具");
      return;
    }
    setToast("该清单项没有可反查的模型对象");
  };

  const updateFinishes = (patch: Partial<VfFinishes>) => {
    setProject((prev) =>
      prev
        ? { ...prev, finishes: { ...prev.finishes, ...patch } }
        : prev
    );
  };

  const updateLighting = (patch: Partial<VfLighting>) => {
    setProject((prev) =>
      prev
        ? { ...prev, lighting: { ...prev.lighting, ...patch } }
        : prev
    );
  };

  const saveCamera = (camera: Omit<VfCamera, "id" | "name">) => {
    if (!project) return;
    const names = new Set(project.cameras.map((entry) => entry.name));
    let index = project.cameras.length + 1;
    let name = `相机 ${index}`;
    while (names.has(name)) {
      index += 1;
      name = `相机 ${index}`;
    }
    const next: VfCamera = { ...camera, id: makeId(), name };
    setUndoStack((stack) => [...stack, snapshot(project)]);
    setRedoStack([]);
    setProject((prev) =>
      prev ? { ...prev, cameras: [...prev.cameras, next] } : prev
    );
    setToast(`已保存${name}`);
  };

  const deleteCamera = (id: string) => {
    if (!project) return;
    const target = project.cameras.find((camera) => camera.id === id);
    if (!target) return;
    setUndoStack((stack) => [...stack, snapshot(project)]);
    setRedoStack([]);
    setProject((prev) =>
      prev
        ? {
            ...prev,
            cameras: prev.cameras.filter((camera) => camera.id !== id),
          }
        : prev
    );
    setToast(`已删除${target.name}`);
  };

  const setWallToolSafe = (next: WallTool) => {
    setWallTool(next);
    setTool("wall");
    setSelectedWallId(null);
    setSelectedItemId(null);
    setSelectedOpeningId(null);
  };

  const toggleMaterialBrush = () => {
    if (brushMaterialId) {
      setBrushMaterialId(null);
      setToast("已关闭材质刷");
      return;
    }
    if (!project || !selectedWallId) {
      setToast("先选中一面墙，再启用材质刷");
      return;
    }
    const wall = project.walls.find((entry) => entry.id === selectedWallId);
    if (!wall) {
      setToast("先选中一面墙，再启用材质刷");
      return;
    }
    const materialId = wall.materialId ?? project.finishes.wall;
    setBrushMaterialId(materialId);
    setTool("select");
    const material =
      MATERIALS.find((entry) => entry.id === materialId)?.name ?? materialId;
    setToast(`材质刷已启用：${material}，点击墙体应用`);
  };

  if (!project) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#090f17] text-sm text-slate-400">
        正在打开设计工具…
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#090f17] text-slate-200">
      <AppChrome
        active="design"
        projectName={project.name}
        onCloseProject={() => void back()}
        onToast={setToast}
      />
      <input
        ref={floorFileRef}
        type="file"
        accept=".dxf,application/dxf,text/plain"
        aria-label="导入 DXF 户型"
        className="sr-only"
        onChange={(event) => {
          void readFloorPlan(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      <DesignTopBar
        project={project}
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
        onBack={() => void back()}
        onUndo={undo}
        onRedo={redo}
        onSave={() => void save()}
        saveState={saveState}
        onExport={() => void exportProject()}
        onDelete={deleteSelection}
        canDelete={
          !!selectedWallId ||
          selectedItemIds.length > 0 ||
          !!selectedOpeningId
        }
        onDuplicate={duplicateSelectedItem}
        canDuplicate={selectedItemIds.length > 0}
        showDimensions={showDimensions}
        onToggleDimensions={() => setShowDimensions((value) => !value)}
        materialBrushActive={Boolean(brushMaterialId)}
        onToggleMaterialBrush={toggleMaterialBrush}
        onSearch={() => {
          setSearchQuery("");
          setSearchOpen(true);
        }}
        onOpenHelp={() => setHelpOpen(true)}
        onCamera={() => {
          setViewMode("3d");
          setRightTab("3d");
          setToast("已切换到 3D 相机视图");
        }}
        onRender={() => {
          setViewMode("3d");
          setRenderSignal((value) => value + 1);
        }}
        onNotifications={() => router.push("/?nav=announcements")}
        onRename={(name) => setProject({ ...project, name })}
        onToast={setToast}
      />

      <div className="flex min-h-0 flex-1">
        <DesignRail
          active={rail}
          onSelect={setRail}
          onOpenAssets={() => router.push("/?nav=assets")}
          onOpenSettings={() => setSettingsOpen(true)}
        />

        <DesignLeftPanel
          activeRail={rail}
          viewMode={viewMode}
          activeLightKind={activeLightKind}
          wallTool={wallTool}
          tool={tool}
          activeAssetId={activeAssetId}
          assets={assets}
          assetBusy={assetBusy}
          assetProgress={assetProgress}
          usedAssetIds={usedAssetIds}
          onPickWallTool={setWallToolSafe}
          onPickOpeningTool={(kind) => {
            setTool(kind);
            setSelectedWallId(null);
            setSelectedItemId(null);
            setSelectedOpeningId(null);
            setSelectedLightId(null);
          }}
          onPickLightTool={(kind) => {
            setActiveLightKind(kind);
            setTool("light");
            setSelectedWallId(null);
            setSelectedItemId(null);
            setSelectedOpeningId(null);
            setSelectedLightId(null);
          }}
          onAddStructure={addStructure}
          onImportFloor={() => floorFileRef.current?.click()}
          onPickAsset={(id) => {
            setActiveAssetId(id);
            setTool("item");
            setSelectedWallId(null);
            setSelectedItemId(null);
            setSelectedOpeningId(null);
          }}
          onImportAssets={(files) => void importAssets(files)}
          onRemoveAsset={(id) => void removeAsset(id)}
          onToast={setToast}
        />

        <main className="relative min-w-0 flex-1 bg-[#090f17]">
          {viewMode === "2d" ? (
            <>
              <DesignCanvas
                walls={project.walls}
                openings={project.openings}
                items={project.items}
                lights={project.lights}
                rooms={project.rooms}
                tool={tool}
                wallShape={wallTool}
                zoom={zoom}
                pan={pan}
                onZoomAt={(nextZoom, screenX, screenY) => {
                  setZoom(nextZoom);
                  setPan((previous) => ({
                    x:
                      screenX -
                      ((screenX - previous.x) * nextZoom) / zoom,
                    y:
                      screenY -
                      ((screenY - previous.y) * nextZoom) / zoom,
                  }));
                }}
                showDimensions={showDimensions}
                showFurniture={showFurniture}
                showLights={showLights}
                showRooms={showRooms}
                defaultWallThickness={mmToUnits(project.meta.wallThickness)}
                selectedWallId={selectedWallId}
                selectedItemIds={selectedItemIds}
                selectedOpeningId={selectedOpeningId}
                selectedLightId={selectedLightId}
                conflictItemIds={itemConflictIds}
                onAddWall={addWall}
                onAddWalls={addWalls}
                onPan={(dx, dy) =>
                  setPan((previous) => ({
                    x: previous.x + dx,
                    y: previous.y + dy,
                  }))
                }
                onSelectWall={selectWall}
                onSelectItem={selectItem}
                onSelectItems={selectItems}
                onSelectOpening={selectOpening}
                onSelectLight={selectLight}
                onMoveWallStart={beginWallMove}
                onMoveWall={moveWall}
                onMoveItemStart={beginItemMove}
                onMoveItems={moveItems}
                onAddOpening={addOpening}
                onAddItem={addItem}
                onDropAsset={placeAssetAt}
                onAddLight={addLight}
                onDuplicate={duplicateSelectedItem}
                canDuplicate={selectedItemIds.length > 0}
                onOpenHelp={() => setHelpOpen(true)}
              />
              {project.walls.length === 0 && (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <CubeMark />
                  <div className="mt-5 text-xs text-slate-400">
                    从左侧选择墙工具开始绘制户型
                  </div>
                  <div className="mt-1 text-[11px] text-slate-600">
                    直墙/弧墙拖拽绘制，矩形墙框选，异形墙连续点击后双击闭合
                  </div>
                </div>
              )}
              <div className="pointer-events-none absolute left-3 top-3 rounded bg-black/20 px-2 py-1 text-[11px] text-slate-500">
                {PROJECT_KIND_LABEL[project.kind]} · 2D 编辑
              </div>
            </>
          ) : (
            <>
              <Design3D
                project={project}
                assets={assets}
                selectedWallId={selectedWallId}
                selectedItemIds={selectedItemIds}
                selectedOpeningId={selectedOpeningId}
                selectedLightId={selectedLightId}
                showCeiling={showCeiling}
                renderSignal={renderSignal}
                onSelectWall={selectWall}
                onSelectItem={selectItem}
                onSelectItems={selectItems}
                onSelectOpening={selectOpening}
                onSelectLight={selectLight}
                onUpdateItem={updateItem}
                onUpdateItems={updateItems}
                onBeginItemEdit={beginItemEdit}
                onSaveCamera={saveCamera}
                onDeleteCamera={deleteCamera}
                onPlaceAsset={placeAssetAt}
              />
              {project.walls.length === 0 && project.items.length === 0 && (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <EmptySceneCube />
                  <div className="mt-1 text-xs text-slate-400">
                    空场景 · 先在 2D 画墙，或从左侧布置家具
                  </div>
                </div>
              )}
            </>
          )}
        </main>

        <DesignRightPanel
          project={project}
          viewMode={viewMode}
          rightTab={rightTab}
          onRightTab={setRightTab}
          wallLayerOpacity={wallLayerOpacity}
          slabLayerOpacity={slabLayerOpacity}
          onWallOpacity={setWallLayerOpacity}
          onSlabOpacity={setSlabLayerOpacity}
          onUpdateMeta={updateMeta}
          onSwitchFloor={switchFloor}
          onAddFloor={addFloor}
          onUpdateFinishes={updateFinishes}
          onUpdateLighting={updateLighting}
          showCeiling={showCeiling}
          onToggleCeiling={() => setShowCeiling((value) => !value)}
          onExportPlanSvg={exportPlanSvg}
          onExportPlanDxf={exportPlanDxf}
          onPrintPlan={printPlan}
          onExportBoq={exportBoq}
          onExportBoqExcel={exportBoqExcel}
          onExportConstruction={exportConstruction}
          onPrintConstruction={printConstruction}
          onPrintBoq={printBoq}
          onExportDelivery={exportDeliveryPackage}
          onUpdateCosting={updateCosting}
          onReverseLookup={reverseLookup}
          onDeleteOpening={deleteOpening}
          onDeleteItem={deleteItem}
          selectedItemId={selectedItemId}
          selectedItemIds={selectedItemIds}
          onSelectItem={selectItem}
          onRotateItem={rotateItem}
          onSetItemRotation={setItemRotation}
          onUpdateItem={updateItem}
          onBeginItemEdit={beginItemEdit}
          onDuplicateItem={duplicateItem}
          onDuplicateItems={duplicateSelectedItems}
          onDeleteItems={deleteSelectedItems}
          onAlignItems={alignSelectedItems}
          onDistributeItems={distributeSelectedItems}
          onGroupItems={groupSelectedItems}
          onUngroupItems={ungroupSelectedItems}
          onArrayItems={arraySelectedItems}
          selectedLightId={selectedLightId}
          onSelectLight={selectLight}
          onUpdateLight={updateLight}
          onBeginLightEdit={beginLightEdit}
          onDeleteLight={deleteLight}
          selectedOpeningId={selectedOpeningId}
          onSelectOpening={selectOpening}
          onUpdateOpening={updateOpening}
          onBeginOpeningEdit={beginOpeningEdit}
          onCenterOpening={centerOpening}
          onUpdateWall={updateWall}
          onBeginWallEdit={beginWallEdit}
          onResetWall={resetWall}
          onDeleteWall={deleteSelectedWall}
          selectedWallId={selectedWallId}
          onSelectWall={selectWall}
          conflictItemIds={itemConflictIds}
          onToast={setToast}
        />
      </div>

      <DesignBottomBar
        viewMode={viewMode}
        onViewMode={setViewMode}
        zoom={zoom}
        onZoom={setZoom}
        onFitZoom={() => {
          setZoom(projectFitZoom(project));
          setPan({ x: 0, y: 0 });
        }}
        floorName={project.meta.floorName}
        onOpenDisplay={() => setDisplayOpen(true)}
        onDuplicate={duplicateSelectedItem}
        canDuplicate={selectedItemIds.length > 0}
        onOpenHelp={() => setHelpOpen(true)}
      />

      {brushMaterialId && (
        <div className="pointer-events-none fixed bottom-14 left-1/2 z-40 -translate-x-1/2 rounded-full bg-[#2f6bff] px-4 py-1.5 text-[11px] text-white shadow-lg">
          材质刷：
          {MATERIALS.find((entry) => entry.id === brushMaterialId)?.name ??
            brushMaterialId}
          · 点击墙体应用 · Esc 退出
        </div>
      )}

      {searchOpen && (
        <DesignSearchDialog
          project={project}
          query={searchQuery}
          onQuery={setSearchQuery}
          onClose={() => setSearchOpen(false)}
          onSelectWall={(id) => {
            setViewMode("2d");
            selectWall(id);
            setSearchOpen(false);
          }}
          onSelectItem={(id) => {
            setViewMode("2d");
            selectItem(id);
            setSearchOpen(false);
          }}
          onSelectOpening={(id) => {
            setViewMode("2d");
            selectOpening(id);
            setSearchOpen(false);
          }}
          onSelectLight={(id) => {
            setViewMode("2d");
            selectLight(id);
            setSearchOpen(false);
          }}
          onSelectCamera={() => {
            setViewMode("3d");
            setRightTab("3d");
            setToast("已切换到 3D，可在相机面板选择机位");
            setSearchOpen(false);
          }}
          onAction={(action) => {
            setSearchOpen(false);
            if (action === "render") {
              setViewMode("3d");
              setRenderSignal((value) => value + 1);
            } else if (action === "export") {
              void exportProject();
            } else if (action === "help") {
              setHelpOpen(true);
            } else if (action === "settings") {
              setSettingsOpen(true);
            } else if (action === "brush") {
              toggleMaterialBrush();
            }
          }}
        />
      )}

      {helpOpen && (
        <DesignHelpDialog
          onClose={() => setHelpOpen(false)}
          onOpenWorkbench={() => router.push("/?nav=help")}
        />
      )}

      {settingsOpen && (
        <DesignSettingsDialog
          project={project}
          showDimensions={showDimensions}
          showCeiling={showCeiling}
          showFurniture={showFurniture}
          showLights={showLights}
          showRooms={showRooms}
          onToggleDimensions={setShowDimensions}
          onToggleCeiling={setShowCeiling}
          onToggleFurniture={setShowFurniture}
          onToggleLights={setShowLights}
          onToggleRooms={setShowRooms}
          onUpdateMeta={updateMeta}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {displayOpen && (
        <DesignDisplayDialog
          showDimensions={showDimensions}
          showFurniture={showFurniture}
          showLights={showLights}
          showRooms={showRooms}
          onToggleDimensions={setShowDimensions}
          onToggleFurniture={setShowFurniture}
          onToggleLights={setShowLights}
          onToggleRooms={setShowRooms}
          onClose={() => setDisplayOpen(false)}
        />
      )}

      {floorImport && (
        <DesignModal
          title="导入 DXF 户型"
          subtitle={floorImport.fileName}
          onClose={() => setFloorImport(null)}
        >
          <div className="space-y-3 text-[11px] leading-5 text-slate-400">
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded border border-white/10 bg-[#1b232e] p-2.5">
                <div className="text-[10px] text-slate-500">墙体</div>
                <div className="mt-0.5 text-lg font-semibold text-slate-200">
                  {floorImport.data.walls.length} 段
                </div>
              </div>
              <div className="rounded border border-white/10 bg-[#1b232e] p-2.5">
                <div className="text-[10px] text-slate-500">单位</div>
                <div className="mt-0.5 text-lg font-semibold text-slate-200">
                  {floorImport.data.unitLabel}
                </div>
              </div>
            </div>
            <div className="rounded border border-white/10 bg-[#1b232e] p-2.5">
              <div className="text-[10px] text-slate-500">范围</div>
              <div className="mt-0.5 text-slate-300">
                {Math.round(unitsToMm(floorImport.data.bounds.maxX - floorImport.data.bounds.minX))} ×{" "}
                {Math.round(unitsToMm(floorImport.data.bounds.maxY - floorImport.data.bounds.minY))} mm
              </div>
              <div className="mt-1 truncate text-[10px] text-slate-500">
                图层：{floorImport.data.layers.join("、") || "0"}
                {floorImport.data.skipped > 0
                  ? ` · 跳过 ${floorImport.data.skipped} 段`
                  : ""}
                {floorImport.data.truncated ? " · 已截断到 2000 段" : ""}
              </div>
            </div>
            <p>
              替换会清空当前楼层的墙体和门窗，保留家具；追加会保留现有墙体。导入后请检查门窗、房间名称和家具位置。
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                className="rounded border border-white/10 px-3 py-1.5 text-[11px] text-slate-300 hover:bg-white/5"
                onClick={() => setFloorImport(null)}
              >
                取消
              </button>
              <button
                type="button"
                className="rounded border border-white/10 px-3 py-1.5 text-[11px] text-slate-300 hover:bg-white/5"
                onClick={() => applyFloorImport("append")}
              >
                追加墙体
              </button>
              <button
                type="button"
                className="rounded bg-[#2f6bff] px-3 py-1.5 text-[11px] text-white hover:bg-[#245ae0]"
                onClick={() => applyFloorImport("replace")}
              >
                替换当前户型
              </button>
            </div>
          </div>
        </DesignModal>
      )}

      {toast && (
        <div className="pointer-events-none fixed left-1/2 top-14 z-50 -translate-x-1/2 rounded-md bg-black/80 px-4 py-2 text-xs text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}

function DesignTopBar({
  project,
  canUndo,
  canRedo,
  onBack,
  onUndo,
  onRedo,
  onSave,
  saveState,
  onExport,
  onDelete,
  canDelete,
  onDuplicate,
  canDuplicate,
  showDimensions,
  onToggleDimensions,
  materialBrushActive,
  onToggleMaterialBrush,
  onSearch,
  onOpenHelp,
  onCamera,
  onRender,
  onNotifications,
  onRename,
  onToast,
}: {
  project: VfProject;
  canUndo: boolean;
  canRedo: boolean;
  onBack: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onSave: () => void;
  saveState: "idle" | "saving" | "saved" | "error";
  onExport: () => void;
  onDelete: () => void;
  canDelete: boolean;
  onDuplicate: () => void;
  canDuplicate: boolean;
  showDimensions: boolean;
  onToggleDimensions: () => void;
  materialBrushActive: boolean;
  onToggleMaterialBrush: () => void;
  onSearch: () => void;
  onOpenHelp: () => void;
  onCamera: () => void;
  onRender: () => void;
  onNotifications: () => void;
  onRename: (name: string) => void;
  onToast: (text: string) => void;
}) {
  return (
    <header className="flex h-10 shrink-0 items-center gap-2 border-b border-white/5 bg-[#0d131a] px-2 text-slate-300">
      <button
        type="button"
        className="flex h-7 w-7 items-center justify-center rounded text-slate-400 hover:bg-white/10 hover:text-white"
        title="返回工作台"
        onClick={onBack}
      >
        <ArrowLeft className="h-4 w-4" />
      </button>
      <div className="flex items-center gap-1.5">
        <span className="flex h-5 w-5 items-center justify-center rounded bg-gradient-to-br from-[#6ea8ff] to-[#2f6bff] text-[10px] font-bold text-white">
          桃
        </span>
        <span className="text-[11px] font-medium text-slate-300">
          桃瑶洁净室
        </span>
        <span className="text-[11px] text-slate-500">
          {PROJECT_KIND_LABEL[project.kind]}
        </span>
      </div>
      <div className="mx-2 h-4 w-px bg-white/10" />
      <input
        className="h-6 w-32 rounded bg-transparent px-1.5 text-xs text-slate-200 outline-none hover:bg-white/5 focus:bg-white/10"
        value={project.name}
        onChange={(e) => onRename(e.target.value)}
      />

      <div className="mx-1 h-4 w-px bg-white/10" />
      <ToolIcon icon={Copy} title="复制家具" onClick={onDuplicate} disabled={!canDuplicate} />
      <ToolIcon icon={FolderOpen} title="打开" onClick={() => onToast("打开项目请返回工作台")} />
      <ToolIcon icon={Undo2} title="撤销" onClick={onUndo} disabled={!canUndo} />
      <ToolIcon icon={Redo2} title="重做" onClick={onRedo} disabled={!canRedo} />
      <ToolIcon icon={Trash2} title="删除选中" onClick={onDelete} disabled={!canDelete} />
      <div className="mx-1 h-4 w-px bg-white/10" />
      <ToolIcon
        icon={Paintbrush}
        title={
          materialBrushActive
            ? "关闭材质刷"
            : "材质刷（先选中一面墙取材质）"
        }
        onClick={onToggleMaterialBrush}
        active={materialBrushActive}
      />
      <ToolIcon
        icon={Ruler}
        title={showDimensions ? "隐藏尺寸" : "显示尺寸"}
        onClick={onToggleDimensions}
        active={showDimensions}
      />
      <ToolIcon icon={Camera} title="相机（切换到 3D）" onClick={onCamera} />
      <ToolIcon icon={ImageIcon} title="渲染出图" onClick={onRender} />

      <div className="flex flex-1 items-center justify-end gap-1">
        <button
          type="button"
          className="flex h-7 items-center gap-1 rounded bg-[#1b232e] px-2 text-[11px] text-slate-300 hover:bg-[#202a36]"
          onClick={onSave}
          title={
            saveState === "saving"
              ? "正在保存"
              : saveState === "error"
                ? "自动保存失败"
                : saveState === "saved"
                  ? "已自动保存"
                  : "未保存"
          }
        >
          <Save className="h-3.5 w-3.5" />
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              saveState === "saving"
                ? "bg-amber-400"
                : saveState === "error"
                  ? "bg-red-400"
                  : saveState === "saved"
                    ? "bg-emerald-400/70"
                    : "bg-slate-600"
            )}
          />
          保存
        </button>
        <button
          type="button"
          className="flex h-7 items-center gap-1 rounded bg-[#1b232e] px-2 text-[11px] text-slate-300 hover:bg-[#202a36]"
          title="导出 .vfz 工程包（含 GLB 素材）"
          onClick={onExport}
        >
          <Download className="h-3.5 w-3.5" />
          导出
        </button>
        <ToolIcon icon={Search} title="搜索方案内容" onClick={onSearch} />
        <ToolIcon icon={Bell} title="本地公告" onClick={onNotifications} />
        <ToolIcon icon={HelpCircle} title="快捷键与帮助" onClick={onOpenHelp} />
      </div>
    </header>
  );
}

function ToolIcon({
  icon: Icon,
  title,
  onClick,
  disabled,
  active,
}: {
  icon: LucideIcon;
  title: string;
  onClick?: () => void;
  disabled?: boolean;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      className={cn(
        "flex h-7 w-7 items-center justify-center rounded text-slate-400 hover:bg-white/10 hover:text-white",
        active && "bg-white/10 text-[#7ab0ff]",
        disabled && "cursor-default opacity-30 hover:bg-transparent"
      )}
      title={title}
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
    >
      <Icon className="h-3.5 w-3.5" />
    </button>
  );
}

function DesignRail({
  active,
  onSelect,
  onOpenAssets,
  onOpenSettings,
}: {
  active: RailKey;
  onSelect: (key: RailKey) => void;
  onOpenAssets: () => void;
  onOpenSettings: () => void;
}) {
  return (
    <aside className="flex w-12 shrink-0 flex-col items-center gap-1 border-r border-white/5 bg-[#0d131a] py-2">
      {RAIL.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.key}
            type="button"
            className={cn(
              "flex w-10 flex-col items-center gap-0.5 rounded py-1.5 text-[9px] text-slate-500 hover:bg-white/5 hover:text-slate-300",
              active === item.key && "bg-white/10 text-[#7ab0ff]"
            )}
            onClick={() => onSelect(item.key)}
          >
            <Icon className="h-4 w-4" />
            {item.label}
          </button>
        );
      })}
      <div className="mt-auto flex flex-col items-center gap-1">
        <button
          type="button"
          className="flex w-10 flex-col items-center gap-0.5 rounded py-1.5 text-[9px] text-slate-500 hover:bg-white/5 hover:text-slate-300"
          title="打开工作台素材库"
          onClick={onOpenAssets}
        >
          <Package className="h-4 w-4" />
          资源
        </button>
        <button
          type="button"
          className="flex w-10 flex-col items-center gap-0.5 rounded py-1.5 text-[9px] text-slate-500 hover:bg-white/5 hover:text-slate-300"
          title="设计器设置"
          onClick={onOpenSettings}
        >
          <Settings className="h-4 w-4" />
          设置
        </button>
      </div>
    </aside>
  );
}

function DesignLeftPanel({
  activeRail,
  viewMode,
  activeLightKind,
  wallTool,
  tool,
  activeAssetId,
  assets,
  assetBusy,
  assetProgress,
  usedAssetIds,
  onPickWallTool,
  onPickOpeningTool,
  onPickLightTool,
  onPickAsset,
  onImportAssets,
  onRemoveAsset,
  onAddStructure,
  onImportFloor,
  onToast,
}: {
  activeRail: RailKey;
  viewMode: "2d" | "3d";
  activeLightKind: VfLightKind;
  wallTool: WallTool;
  tool: VfTool;
  activeAssetId: string | null;
  assets: VfAsset[];
  assetBusy: boolean;
  assetProgress: { done: number; total: number } | null;
  usedAssetIds: Set<string>;
  onPickWallTool: (key: WallTool) => void;
  onPickOpeningTool: (kind: VfOpeningKind) => void;
  onPickLightTool: (kind: VfLightKind) => void;
  onPickAsset: (id: string) => void;
  onImportAssets: (files: File[]) => void;
  onRemoveAsset: (id: string) => void;
  onAddStructure: (
    kind: "column" | "beam" | "stairs" | "duct-reducer"
  ) => void;
  onImportFloor: () => void;
  onToast: (text: string) => void;
}) {
  if (activeRail === "furnish") {
    return (
      <FurniturePanel
        activeAssetId={activeAssetId}
        assets={assets}
        busy={assetBusy}
        progress={assetProgress}
        usedAssetIds={usedAssetIds}
        onPickAsset={onPickAsset}
        onImportAssets={onImportAssets}
        onRemoveAsset={onRemoveAsset}
      />
    );
  }

  return (
    <aside className="flex w-[272px] shrink-0 flex-col border-r border-white/5 bg-[#141920]">
      <div className="flex h-16 items-center justify-between border-b border-white/5 px-3">
        <span className="text-xs font-medium text-slate-200">画户型</span>
      </div>

      <div className="flex-1 overflow-auto p-2">
        <button
          type="button"
          className="flex w-full items-center justify-between rounded px-2 py-2 text-left text-[11px] text-slate-300 hover:bg-white/5"
          onClick={onImportFloor}
          title="导入 LINE/LWPOLYLINE 墙体，支持毫米、厘米、米"
        >
          <span className="flex items-center gap-2">
            <FolderOpen className="h-3.5 w-3.5 text-slate-500" />
            导入 DXF 户型
          </span>
          <ChevronUp className="h-3.5 w-3.5 rotate-180 text-slate-500" />
        </button>

        <SectionTitle>墙</SectionTitle>
        <div className="grid grid-cols-3 gap-2">
          {WALL_TOOLS.map((item) => {
            const Icon = item.icon;
            const active = tool === "wall" && wallTool === item.key;
            return (
              <button
                key={item.key}
                type="button"
                className={cn(
                  "flex h-[96px] flex-col items-center justify-center gap-2 rounded border text-[11px] transition",
                  active
                    ? "border-[#4c8dff] bg-[#1b2b42] text-[#cfe0ff]"
                    : "border-white/10 bg-[#1b232e] text-slate-400 hover:border-white/20 hover:bg-[#202a36]",
                  !item.enabled && "opacity-60"
                )}
                onClick={() => onPickWallTool(item.key)}
              >
                <Icon className="h-7 w-7" />
                {item.label}
              </button>
            );
          })}
        </div>
        <div className="mt-1 px-1 text-[10px] leading-4 text-slate-500">
          {wallTool === "straight"
            ? "拖拽绘制直墙，自动吸附网格"
            : wallTool === "arc"
              ? "拖拽生成半圆弧墙，按住 Shift 反向"
              : wallTool === "rect"
                ? "拖拽生成四段矩形墙"
                : "连续点击添加节点，双击闭合并生成墙体"}
        </div>

        {viewMode === "2d" && (
          <>
            <SectionTitle>门窗</SectionTitle>
            <div className="grid grid-cols-2 gap-2">
              {[
                { kind: "door" as const, label: "门", icon: DoorOpen },
                { kind: "window" as const, label: "窗", icon: Square },
              ].map((item) => {
                const Icon = item.icon;
                const active = tool === item.kind;
                return (
                  <button
                    key={item.kind}
                    type="button"
                    className={cn(
                      "flex h-[58px] flex-col items-center justify-center gap-1 rounded border text-[11px] transition",
                      active
                        ? "border-[#4c8dff] bg-[#1b2b42] text-[#cfe0ff]"
                        : "border-white/10 bg-[#1b232e] text-slate-400 hover:border-white/20 hover:bg-[#202a36]"
                    )}
                    onClick={() => onPickOpeningTool(item.kind)}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {viewMode === "2d" && (
          <>
            <SectionTitle>灯光</SectionTitle>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ["point", "点光源", Lightbulb],
                  ["spot", "射灯", Lightbulb],
                  ["area", "灯带", Minus],
                ] as const
              ).map(([kind, label, Icon]) => {
                const active = tool === "light" && activeLightKind === kind;
                return (
                  <button
                    key={kind}
                    type="button"
                    className={cn(
                      "flex h-[58px] flex-col items-center justify-center gap-1 rounded border text-[10px] transition",
                      active
                        ? "border-[#4c8dff] bg-[#1b2b42] text-[#cfe0ff]"
                        : "border-white/10 bg-[#1b232e] text-slate-400 hover:border-white/20 hover:bg-[#202a36]"
                    )}
                    onClick={() => onPickLightTool(kind)}
                  >
                    <Icon className="h-4 w-4" />
                    {label}
                  </button>
                );
              })}
            </div>
          </>
        )}

        <SectionTitle>结构</SectionTitle>
        <div className="grid grid-cols-3 gap-2">
          {[
            { key: "column" as const, label: "柱子", icon: Box },
            { key: "beam" as const, label: "梁", icon: Minus },
            { key: "stairs" as const, label: "楼梯", icon: Layers },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                className="flex h-[96px] flex-col items-center justify-center gap-2 rounded border border-white/10 bg-[#1b232e] text-[11px] text-slate-400 hover:border-white/20 hover:bg-[#202a36]"
                title={`在户型中心添加${item.label}`}
                onClick={() => onAddStructure(item.key)}
              >
                <Icon className="h-6 w-6" />
                {item.label}
              </button>
            );
          })}
        </div>

        <SectionTitle>洁净室构件</SectionTitle>
        <button
          type="button"
          className="flex h-[72px] w-full flex-col items-center justify-center gap-1.5 rounded border border-white/10 bg-[#1b232e] text-[11px] text-slate-400 transition hover:border-white/20 hover:bg-[#202a36]"
          title="添加参数化矩形风管变径；两端开口尺寸在右侧属性中设置"
          onClick={() => onAddStructure("duct-reducer")}
        >
          <Boxes className="h-6 w-6" />
          风管变径
        </button>
        <div className="mt-1 px-1 text-[10px] leading-4 text-slate-500">
          入口/出口宽高、长度和偏心可在右侧属性面板修改。
        </div>
      </div>
    </aside>
  );
}

function FurniturePanel({
  activeAssetId,
  assets,
  busy,
  progress,
  usedAssetIds,
  onPickAsset,
  onImportAssets,
  onRemoveAsset,
}: {
  activeAssetId: string | null;
  assets: VfAsset[];
  busy: boolean;
  progress: { done: number; total: number } | null;
  usedAssetIds: Set<string>;
  onPickAsset: (id: string) => void;
  onImportAssets: (files: File[]) => void;
  onRemoveAsset: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const [assetFavorites, setAssetFavorites] = useState<string[]>([]);
  const thumbAssets = assets.filter((asset) => Boolean(asset.thumbnail));

  const startAssetDrag = (
    event: ReactDragEvent<HTMLElement>,
    assetId: string
  ) => {
    setDraggedAssetId(assetId);
    event.dataTransfer.effectAllowed = "copy";
    event.dataTransfer.setData("application/x-vf-asset", assetId);
    event.dataTransfer.setData("text/plain", `vf-asset:${assetId}`);
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    const stored = loadFavoriteAssetIds();
    setAssetFavorites(
      stored.filter((id) => thumbAssets.some((asset) => asset.id === id))
    );
  }, [assets]);

  const toggleAssetFavorite = (id: string) => {
    setAssetFavorites((previous) => {
      const next = previous.includes(id)
        ? previous.filter((entry) => entry !== id)
        : [...previous, id];
      saveFavoriteAssetIds(next);
      return next;
    });
  };

  const favoriteAssets = thumbAssets.filter((asset) =>
    assetFavorites.includes(asset.id)
  );
  const keyword = query.trim().toLowerCase();
  const filteredAssets = thumbAssets.filter(
    (asset) => !keyword || asset.name.toLowerCase().includes(keyword)
  );

  return (
    <aside className="flex w-[272px] shrink-0 flex-col border-r border-white/5 bg-[#141920]">
      <div className="flex h-10 items-center justify-between border-b border-white/5 px-3">
        <span className="text-xs font-medium text-slate-200">布置素材</span>
        <button
          type="button"
          className="flex h-6 items-center gap-1 rounded border border-[#4c8dff]/40 bg-[#1b2b42] px-2 text-[9px] text-[#9cc4ff] hover:bg-[#223652] disabled:cursor-wait disabled:opacity-60"
          title="支持一次选择多个 GLB 文件"
          disabled={busy}
          onClick={() => fileRef.current?.click()}
        >
          {busy ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : (
            <Upload className="h-3 w-3" />
          )}
          {busy
            ? progress
              ? `正在导入 ${progress.done}/${progress.total}`
              : "正在导入…"
            : "导入 GLB"}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".glb,model/gltf-binary"
          aria-label="导入 GLB 文件"
          multiple
          className="sr-only"
          onChange={(event) => {
            const files = Array.from(event.target.files ?? []);
            event.target.value = "";
            if (files.length > 0) onImportAssets(files);
          }}
        />
      </div>

      <div className="border-b border-white/5 p-2">
        <label className="flex h-7 items-center gap-1.5 rounded border border-white/10 bg-[#1b232e] px-2">
          <Search className="h-3 w-3 text-slate-500" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索素材"
            className="min-w-0 flex-1 bg-transparent text-[10px] text-slate-200 outline-none placeholder:text-slate-600"
          />
        </label>
      </div>

      <div className="flex-1 overflow-auto p-2">
        {favoriteAssets.length > 0 && !keyword && (
          <div className="mb-2 flex flex-wrap gap-1">
            {favoriteAssets.map((asset) => (
              <button
                key={asset.id}
                type="button"
                draggable
                className="flex h-6 items-center gap-1 rounded border border-amber-300/20 bg-amber-400/5 px-1.5 text-[9px] text-amber-200/80 hover:border-amber-300/40"
                onClick={() => onPickAsset(asset.id)}
                onDragStart={(event) => startAssetDrag(event, asset.id)}
                onDragEnd={() => setDraggedAssetId(null)}
                title="拖到 2D/3D 画布放置"
              >
                <Star className="h-2.5 w-2.5 fill-current" />
                <span className="max-w-[96px] truncate">{asset.name}</span>
              </button>
            ))}
          </div>
        )}

        <div className="mb-1.5 flex items-center justify-between px-1 text-[9px] text-slate-500">
          <span>素材库</span>
          <span>{thumbAssets.length}</span>
        </div>

        {thumbAssets.length === 0 ? (
          <div className="rounded border border-dashed border-white/10 px-2 py-3 text-[10px] leading-5 text-slate-600">
            还没有带缩略图的本地素材。载入真实样板 / 别墅样板，或点击「导入 GLB」添加。
          </div>
        ) : filteredAssets.length === 0 ? (
          <div className="rounded border border-dashed border-white/10 px-2 py-3 text-[10px] text-slate-600">
            没有匹配的素材
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {filteredAssets.map((asset) => {
              const active = asset.id === activeAssetId;
              const used = usedAssetIds.has(asset.id);
              return (
                <div
                  key={asset.id}
                  role="button"
                  tabIndex={0}
                  draggable
                  className={cn(
                    "relative flex h-[112px] cursor-pointer flex-col overflow-hidden rounded border p-1.5 text-left transition",
                    active
                      ? "border-[#4c8dff] bg-[#1b2b42]"
                      : "border-white/10 bg-[#1b232e] hover:border-white/20 hover:bg-[#202a36]"
                  )}
                  onClick={() => onPickAsset(asset.id)}
                  onDragStart={(event) => startAssetDrag(event, asset.id)}
                  onDragEnd={() => setDraggedAssetId(null)}
                  title="点击选中，或拖到 2D/3D 画布放置"
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onPickAsset(asset.id);
                    }
                  }}
                >
                  <img
                    src={asset.thumbnail ?? ""}
                    alt={asset.name}
                    className="h-[62px] w-full rounded-sm bg-[#0f151d] object-contain"
                  />
                  <span className="mt-1 truncate text-[10px] text-slate-300">
                    {asset.name}
                  </span>
                  <span className="text-[8px] text-slate-600">
                    {asset.widthMm}×{asset.depthMm} mm
                  </span>
                  <button
                    type="button"
                    className="absolute right-6 top-1 flex h-4 w-4 items-center justify-center rounded bg-black/55 text-slate-400 hover:text-amber-300"
                    title={
                      assetFavorites.includes(asset.id)
                        ? "取消收藏素材"
                        : "收藏素材"
                    }
                    aria-label={
                      assetFavorites.includes(asset.id)
                        ? `取消收藏${asset.name}`
                        : `收藏${asset.name}`
                    }
                    onClick={(event) => {
                      event.stopPropagation();
                      toggleAssetFavorite(asset.id);
                    }}
                  >
                    <Star
                      className={cn(
                        "h-2.5 w-2.5",
                        assetFavorites.includes(asset.id)
                          ? "fill-amber-300 text-amber-300"
                          : "text-slate-400"
                      )}
                    />
                  </button>
                  <button
                    type="button"
                    className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded bg-black/55 text-slate-400 hover:text-red-400 disabled:cursor-not-allowed disabled:text-slate-700"
                    title={used ? "素材正在使用，无法删除" : "删除本地素材"}
                    disabled={used}
                    onClick={(event) => {
                      event.stopPropagation();
                      onRemoveAsset(asset.id);
                    }}
                  >
                    <Trash2 className="h-2.5 w-2.5" />
                  </button>
                  {used && (
                    <span className="absolute bottom-1 right-1 rounded bg-[#2f6bff]/80 px-1 text-[8px] text-white">
                      使用中
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-3 rounded border border-white/10 bg-[#111a24] p-2 text-[10px] leading-5 text-slate-500">
          只显示带缩略图的本地 GLB 素材。点击选中后在画布放置，或直接拖入 2D/3D 画布。导入后自动生成缩略图并按包围盒估算尺寸，放置后可在属性面板调整。
        </div>
      </div>
    </aside>
  );
}


function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <div className="mb-2 mt-4 flex items-center justify-between px-1 text-[10px] text-slate-500">
      <span>{children}</span>
      <ChevronDown className="h-3 w-3" />
    </div>
  );
}

function DesignRightPanel({
  project,
  viewMode,
  rightTab,
  onRightTab,
  wallLayerOpacity,
  slabLayerOpacity,
  onWallOpacity,
  onSlabOpacity,
  onUpdateMeta,
  onSwitchFloor,
  onAddFloor,
  onUpdateFinishes,
  onUpdateLighting,
  showCeiling,
  onToggleCeiling,
  onExportPlanSvg,
  onExportPlanDxf,
  onPrintPlan,
  onExportBoq,
  onExportBoqExcel,
  onExportConstruction,
  onPrintConstruction,
  onPrintBoq,
  onExportDelivery,
  onUpdateCosting,
  onReverseLookup,
  onDeleteOpening,
  onDeleteItem,
  selectedItemId,
  selectedItemIds,
  onSelectItem,
  onRotateItem,
  onSetItemRotation,
  onUpdateItem,
  onBeginItemEdit,
  onDuplicateItem,
  onDuplicateItems,
  onDeleteItems,
  onAlignItems,
  onDistributeItems,
  onGroupItems,
  onUngroupItems,
  onArrayItems,
  selectedLightId,
  onSelectLight,
  onUpdateLight,
  onBeginLightEdit,
  onDeleteLight,
  selectedOpeningId,
  onSelectOpening,
  onUpdateOpening,
  onBeginOpeningEdit,
  onCenterOpening,
  onUpdateWall,
  onBeginWallEdit,
  onResetWall,
  onDeleteWall,
  selectedWallId,
  onSelectWall,
  conflictItemIds,
  onToast,
}: {
  project: VfProject;
  viewMode: "2d" | "3d";
  rightTab: RightTab;
  onRightTab: (tab: RightTab) => void;
  wallLayerOpacity: number;
  slabLayerOpacity: number;
  onWallOpacity: (value: number) => void;
  onSlabOpacity: (value: number) => void;
  onUpdateMeta: (patch: Partial<VfProject["meta"]>) => void;
  onSwitchFloor: (id: string) => void;
  onAddFloor: (direction: 1 | -1) => void;
  onUpdateFinishes: (patch: Partial<VfFinishes>) => void;
  onUpdateLighting: (patch: Partial<VfLighting>) => void;
  showCeiling: boolean;
  onToggleCeiling: () => void;
  onExportPlanSvg: () => void;
  onExportPlanDxf: () => void;
  onPrintPlan: () => void;
  onExportBoq: () => void;
  onExportBoqExcel: () => void;
  onExportConstruction: () => void | Promise<void>;
  onPrintConstruction: () => void;
  onPrintBoq: () => void;
  onExportDelivery: () => void | Promise<void>;
  onUpdateCosting: (patch: Partial<VfCosting>) => void;
  onReverseLookup: (sourceIds: string[]) => void;
  onDeleteOpening: (id: string) => void;
  onDeleteItem: (id: string) => void;
  selectedItemId: string | null;
  selectedItemIds: string[];
  onSelectItem: (id: string | null, additive?: boolean) => void;
  onRotateItem: (id: string) => void;
  onSetItemRotation: (id: string, rotation: number) => void;
  onUpdateItem: (id: string, patch: Partial<VfItem>) => boolean;
  onBeginItemEdit: () => void;
  onDuplicateItem: (id: string) => void;
  onDuplicateItems: () => void;
  onDeleteItems: () => void;
  onAlignItems: (
    kind: "left" | "center-x" | "right" | "top" | "center-y" | "bottom"
  ) => void;
  onDistributeItems: (axis: "x" | "y", mode: "center" | "gap") => void;
  onGroupItems: () => void;
  onUngroupItems: () => void;
  onArrayItems: (config: ItemArrayConfig) => void;
  selectedLightId: string | null;
  onSelectLight: (id: string | null) => void;
  onUpdateLight: (id: string, patch: Partial<VfLight>) => void;
  onBeginLightEdit: () => void;
  onDeleteLight: (id: string) => void;
  selectedOpeningId: string | null;
  onSelectOpening: (id: string | null) => void;
  onUpdateOpening: (
    id: string,
    patch: Partial<
      Pick<
        VfOpening,
        "width" | "height" | "sill" | "offset" | "hinge" | "swing" | "frame" | "mullions" | "style"
      >
    >
  ) => void;
  onBeginOpeningEdit: () => void;
  onCenterOpening: (id: string) => void;
  onUpdateWall: (
    id: string,
    patch: {
      thickness?: number;
      height?: number;
      materialId?: VfMaterialId;
    }
  ) => void;
  onBeginWallEdit: () => void;
  onResetWall: (id: string) => void;
  onDeleteWall: () => void;
  selectedWallId: string | null;
  onSelectWall: (id: string | null) => void;
  conflictItemIds: Set<string>;
  onToast: (text: string) => void;
}) {
  const totalAreaMm2 = project.rooms.reduce(
    (sum, room) => sum + room.areaMm2,
    0
  );
  const [floorCollapsed, setFloorCollapsed] = useState(false);
  const selectedItems = project.items.filter((item) =>
    selectedItemIds.includes(item.id)
  );
  const lightGroups = Array.from(
    new Set(
      project.lights
        .map((light) => light.group)
        .filter((group): group is string => Boolean(group))
    )
  );
  if (selectedItems.length > 1) {
    const groupIds = Array.from(
      new Set(
        selectedItems
          .map((item) => item.groupId)
          .filter((id): id is string => Boolean(id))
      )
    );
    const grouped =
      groupIds.length === 1 &&
      selectedItems.every((item) => item.groupId === groupIds[0]);
    return (
      <RightPanelFrame activeTab={rightTab} onTab={onRightTab}>
        <MultiItemInspectorPanel
          items={selectedItems}
          grouped={grouped}
          onDuplicate={onDuplicateItems}
          onDelete={onDeleteItems}
          onAlign={onAlignItems}
          onDistribute={onDistributeItems}
          onGroup={onGroupItems}
          onUngroup={onUngroupItems}
          onArray={onArrayItems}
          onClose={() => onSelectItem(null)}
        />
      </RightPanelFrame>
    );
  }

  const selectedItem = selectedItemId
    ? project.items.find((item) => item.id === selectedItemId)
    : undefined;

  if (selectedItem) {
    return (
      <RightPanelFrame activeTab={rightTab} onTab={onRightTab}>
        <ItemInspectorPanel
          item={selectedItem}
          overlaps={conflictItemIds.has(selectedItem.id)}
          insideRoom={isItemInsideRooms(selectedItem, project.rooms)}
          onUpdate={(patch) => onUpdateItem(selectedItem.id, patch)}
          onBeginEdit={onBeginItemEdit}
          onRotate={() => onRotateItem(selectedItem.id)}
          onSetRotation={(rotation) =>
            onSetItemRotation(selectedItem.id, rotation)
          }
          onDuplicate={() => onDuplicateItem(selectedItem.id)}
          onDelete={() => onDeleteItem(selectedItem.id)}
          onArray={onArrayItems}
          onClose={() => onSelectItem(null)}
        />
      </RightPanelFrame>
    );
  }

  const selectedLight = selectedLightId
    ? project.lights.find((light) => light.id === selectedLightId)
    : undefined;
  if (selectedLight) {
    return (
      <RightPanelFrame activeTab={rightTab} onTab={onRightTab}>
        <LightInspectorPanel
          light={selectedLight}
          onUpdate={(patch) => onUpdateLight(selectedLight.id, patch)}
          onBeginEdit={onBeginLightEdit}
          onDelete={() => onDeleteLight(selectedLight.id)}
          onClose={() => onSelectLight(null)}
        />
      </RightPanelFrame>
    );
  }

  const selectedOpening = selectedOpeningId
    ? project.openings.find((opening) => opening.id === selectedOpeningId)
    : undefined;
  const openingWall = selectedOpening
    ? project.walls.find((wall) => wall.id === selectedOpening.wallId)
    : undefined;
  if (selectedOpening && openingWall) {
    return (
      <RightPanelFrame activeTab={rightTab} onTab={onRightTab}>
        <OpeningInspectorPanel
          opening={selectedOpening}
          wall={openingWall}
          floorHeightMm={
            openingWall.height
              ? unitsToMm(openingWall.height)
              : project.meta.floorHeight
          }
          onUpdate={(patch) => onUpdateOpening(selectedOpening.id, patch)}
          onBeginEdit={onBeginOpeningEdit}
          onCenter={() => onCenterOpening(selectedOpening.id)}
          onDelete={() => onDeleteOpening(selectedOpening.id)}
          onClose={() => onSelectOpening(null)}
        />
      </RightPanelFrame>
    );
  }

  const selectedWall = selectedWallId
    ? project.walls.find((wall) => wall.id === selectedWallId)
    : undefined;
  if (selectedWall) {
    return (
      <RightPanelFrame activeTab={rightTab} onTab={onRightTab}>
        <WallInspectorPanel
          wall={selectedWall}
          defaultThicknessMm={project.meta.wallThickness}
          defaultHeightMm={project.meta.floorHeight}
          onUpdate={(patch) => onUpdateWall(selectedWall.id, patch)}
          onBeginEdit={onBeginWallEdit}
          onReset={() => onResetWall(selectedWall.id)}
          onDelete={onDeleteWall}
          onClose={() => onSelectWall(null)}
        />
      </RightPanelFrame>
    );
  }

  if (rightTab === "drawing") {
    return (
      <RightPanelFrame activeTab={rightTab} onTab={onRightTab}>
        <DrawingDeliveryPanel
          project={project}
          onExportPlanSvg={onExportPlanSvg}
          onExportPlanDxf={onExportPlanDxf}
          onPrintPlan={onPrintPlan}
          onExportBoq={onExportBoq}
          onExportBoqExcel={onExportBoqExcel}
          onExportConstruction={onExportConstruction}
          onPrintConstruction={onPrintConstruction}
          onPrintBoq={onPrintBoq}
          onExportDelivery={onExportDelivery}
          onUpdateCosting={onUpdateCosting}
          onReverseLookup={onReverseLookup}
        />
      </RightPanelFrame>
    );
  }

  if (rightTab === "room") {
    return (
      <RightPanelFrame activeTab={rightTab} onTab={onRightTab}>
        <RoomListPanel project={project} />
      </RightPanelFrame>
    );
  }

  return (
    <RightPanelFrame activeTab={rightTab} onTab={onRightTab}>
      <aside className="flex w-[240px] shrink-0 flex-col border-l border-white/5 bg-[#141920]">
        <div className="flex-1 overflow-auto p-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-200">楼层属性</span>
          <button
            type="button"
            className="text-slate-500 hover:text-slate-300"
            title={floorCollapsed ? "展开楼层参数" : "折叠楼层参数"}
            onClick={() => setFloorCollapsed((value) => !value)}
          >
            {floorCollapsed ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronUp className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            className="flex h-8 items-center justify-center gap-1 rounded border border-white/10 bg-[#1b232e] text-[10px] text-slate-300 hover:bg-[#202a36]"
            onClick={() => onAddFloor(1)}
          >
            <Plus className="h-3 w-3" />
            新建上层
          </button>
          <button
            type="button"
            className="flex h-8 items-center justify-center gap-1 rounded border border-white/10 bg-[#1b232e] text-[10px] text-slate-300 hover:bg-[#202a36]"
            onClick={() => onAddFloor(-1)}
          >
            <Plus className="h-3 w-3" />
            新建下层
          </button>
        </div>

        <div className="mt-4 text-[10px] text-slate-500">楼层</div>
        <div className="mt-1 space-y-1">
          {[
            {
              id: project.meta.activeFloorId ?? "",
              name: project.meta.floorName,
              level: project.meta.floorLevel ?? 1,
              wallCount: project.walls.length,
              current: true,
            },
            ...(project.meta.floors ?? []).map((floor) => ({
              id: floor.id,
              name: floor.name,
              level: floor.level,
              wallCount: floor.walls.length,
              current: false,
            })),
          ]
            .sort((a, b) => b.level - a.level)
            .map((floor) => (
              <button
                key={floor.id || floor.name}
                type="button"
                className={cn(
                  "flex h-8 w-full items-center justify-between rounded border px-2 text-[10px]",
                  floor.current
                    ? "border-[#4c8dff] bg-[#1b2b42] text-slate-200"
                    : "border-white/10 bg-[#1b232e] text-slate-400 hover:bg-[#202a36]"
                )}
                onClick={() => {
                  if (!floor.current) onSwitchFloor(floor.id);
                }}
              >
                <span className="flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-slate-500" />
                  {floor.name}
                  {floor.current && (
                    <span className="rounded bg-[#2f6bff]/20 px-1 text-[8px] text-[#9cc4ff]">
                      当前
                    </span>
                  )}
                </span>
                <span className="flex items-center gap-1.5 text-[9px] text-slate-500">
                  {floor.wallCount} 面墙
                  {floor.current ? (
                    <ChevronDown className="h-3 w-3" />
                  ) : (
                    <ChevronUp className="h-3 w-3 rotate-90" />
                  )}
                </span>
              </button>
            ))}
        </div>

        <div className="mt-4 flex items-center justify-between text-[10px] text-slate-500">
          <span>基础参数</span>
          <ChevronUp className="h-3 w-3" />
        </div>
        <div className={floorCollapsed ? "hidden" : "mt-2 space-y-2"}>
          <NumberField
            label="套内使用面积"
            value={areaMm2ToM2(totalAreaMm2).toFixed(2)}
            unit="m²"
            disabled
            onChange={() => undefined}
          />
          <NumberField
            label="层高"
            value={String(project.meta.floorHeight)}
            unit="mm"
            onChange={(value) => onUpdateMeta({ floorHeight: Number(value) || 0 })}
          />
          <NumberField
            label="楼板厚度"
            value={String(project.meta.slabThickness)}
            unit="mm"
            onChange={(value) => onUpdateMeta({ slabThickness: Number(value) || 0 })}
          />
          <label className="flex items-center justify-between gap-2 rounded border border-white/10 bg-[#1b232e] px-2 py-1.5 text-[10px] text-slate-400">
            <span className="flex flex-col">
              <span>家具碰撞</span>
              <span className="text-[9px] text-slate-600">
                移动/旋转时阻止新增重叠；结构梁、彩钢板与观察窗/传递窗嵌墙组合除外
              </span>
            </span>
            <input
              type="checkbox"
              className="h-3.5 w-3.5 accent-[#4c8dff]"
              checked={project.meta.collisionEnabled}
              onChange={(event) =>
                onUpdateMeta({ collisionEnabled: event.target.checked })
              }
            />
          </label>
        </div>

        <div className="mt-4 flex items-center justify-between text-[10px] text-slate-500">
          <span>交付</span>
          <ChevronUp className="h-3 w-3" />
        </div>
        <div className="mt-2 space-y-1.5">
          <button
            type="button"
            className="flex h-8 w-full items-center justify-center gap-1.5 rounded border border-white/10 bg-[#1b232e] text-[10px] text-slate-300 hover:bg-[#202a36]"
            onClick={onExportPlanSvg}
          >
            <Download className="h-3 w-3" />
            导出平面图 SVG
          </button>
          <button
            type="button"
            className="flex h-8 w-full items-center justify-center gap-1.5 rounded border border-white/10 bg-[#1b232e] text-[10px] text-slate-300 hover:bg-[#202a36]"
            onClick={onExportPlanDxf}
          >
            <Download className="h-3 w-3" />
            导出平面图 DXF
          </button>
          <button
            type="button"
            className="flex h-8 w-full items-center justify-center gap-1.5 rounded border border-white/10 bg-[#1b232e] text-[10px] text-slate-300 hover:bg-[#202a36]"
            onClick={onPrintPlan}
          >
            <Ruler className="h-3 w-3" />
            打印平面图 / PDF
          </button>
          <button
            type="button"
            className="flex h-8 w-full items-center justify-center gap-1.5 rounded border border-white/10 bg-[#1b232e] text-[10px] text-slate-300 hover:bg-[#202a36]"
            onClick={() => void onExportConstruction()}
          >
            <Download className="h-3 w-3" />
            导出立面/剖面 ZIP
          </button>
          <button
            type="button"
            className="flex h-8 w-full items-center justify-center gap-1.5 rounded border border-white/10 bg-[#1b232e] text-[10px] text-slate-300 hover:bg-[#202a36]"
            onClick={onPrintConstruction}
          >
            <Ruler className="h-3 w-3" />
            打印立面/剖面 / PDF
          </button>
          <button
            type="button"
            className="flex h-8 w-full items-center justify-center gap-1.5 rounded border border-white/10 bg-[#1b232e] text-[10px] text-slate-300 hover:bg-[#202a36]"
            onClick={onExportBoq}
          >
            <Download className="h-3 w-3" />
            导出材料清单 CSV
          </button>
          <button
            type="button"
            className="flex h-8 w-full items-center justify-center gap-1.5 rounded border border-white/10 bg-[#1b232e] text-[10px] text-slate-300 hover:bg-[#202a36]"
            onClick={onExportBoqExcel}
          >
            <Download className="h-3 w-3" />
            导出清单 Excel
          </button>
          <button
            type="button"
            className="flex h-8 w-full items-center justify-center gap-1.5 rounded border border-white/10 bg-[#1b232e] text-[10px] text-slate-300 hover:bg-[#202a36]"
            onClick={onPrintBoq}
          >
            <Ruler className="h-3 w-3" />
            打印清单 / PDF
          </button>
          <div className="rounded border border-white/10 bg-[#111a24] p-2 text-[9px] leading-4 text-slate-500">
            参考合计 ¥{buildBoqSummary(project).total.toFixed(2)}（含税{" "}
            {Math.round(
              (project.meta.costing ?? DEFAULT_COSTING).taxRate * 100
            )}
            %）
            <br />
            1080p 效果图：切到 3D 视图，点击顶部「1080p」导出。
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between text-[10px] text-slate-500">
          <span>材质</span>
          <ChevronUp className="h-3 w-3" />
        </div>
        <div className="mt-2 space-y-2">
          <MaterialSelect
            label="墙面"
            value={project.finishes.wall}
            onChange={(id) => onUpdateFinishes({ wall: id })}
          />
          <MaterialSelect
            label="地面"
            value={project.finishes.floor}
            onChange={(id) => onUpdateFinishes({ floor: id })}
          />
          <MaterialSelect
            label="吊顶"
            value={project.finishes.ceiling}
            onChange={(id) => onUpdateFinishes({ ceiling: id })}
          />
        </div>

        <div className="mt-4 flex items-center justify-between text-[10px] text-slate-500">
          <span>环境</span>
          <ChevronUp className="h-3 w-3" />
        </div>
        <div className="mt-2 text-[10px] text-slate-500">渲染质量</div>
        <div className="mt-1 grid grid-cols-3 gap-1">
          {(
            [
              ["low", "低"],
              ["medium", "中"],
              ["high", "高"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={cn(
                "h-7 rounded border text-[9px]",
                project.meta.renderQuality === value
                  ? "border-[#4c8dff] bg-[#1b2b42] text-[#cfe0ff]"
                  : "border-white/10 bg-[#1b232e] text-slate-400 hover:bg-[#202a36]"
              )}
              onClick={() => onUpdateMeta({ renderQuality: value })}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="mt-1 text-[9px] text-slate-600">
          低：关闭阴影/后处理 · 中：Bloom + SMAA · 高：Bloom + SSAO + SMAA + 2048 阴影
        </div>
        <div className="mt-2 text-[10px] text-slate-500">环境贴图</div>
        <div className="mt-1 grid grid-cols-3 gap-1">
          {(
            [
              ["studio", "HDR"],
              ["studio-exr", "EXR"],
              ["procedural", "程序化"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={cn(
                "h-7 rounded border text-[9px]",
                project.lighting.environment === value
                  ? "border-[#4c8dff] bg-[#1b2b42] text-[#cfe0ff]"
                  : "border-white/10 bg-[#1b232e] text-slate-400 hover:bg-[#202a36]"
              )}
              onClick={() => onUpdateLighting({ environment: value })}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-4 gap-1">
          {LIGHTING_PRESETS.map((preset) => (
            <button
              key={preset.key}
              type="button"
              className="h-7 rounded border border-white/10 bg-[#1b232e] text-[9px] text-slate-400 hover:bg-[#202a36] hover:text-slate-200"
              onClick={() => onUpdateLighting(preset.values)}
            >
              {preset.label}
            </button>
          ))}
        </div>
        <div className="mt-2 space-y-2">
          <EnvSlider
            label="曝光"
            value={project.lighting.exposure}
            min={0.6}
            max={1.8}
            step={0.02}
            onChange={(value) => onUpdateLighting({ exposure: value })}
          />
          <EnvSlider
            label="环境光"
            value={project.lighting.ambient}
            min={0.2}
            max={2.6}
            step={0.02}
            onChange={(value) => onUpdateLighting({ ambient: value })}
          />
          <EnvSlider
            label="阳光"
            value={project.lighting.sun}
            min={0}
            max={4.5}
            step={0.02}
            onChange={(value) => onUpdateLighting({ sun: value })}
          />
          <EnvSlider
            label="冷暖"
            value={project.lighting.warmth}
            min={-1}
            max={1}
            step={0.02}
            onChange={(value) => onUpdateLighting({ warmth: value })}
          />
          <EnvSlider
            label="环境反射"
            value={project.lighting.ibl}
            min={0}
            max={2}
            step={0.02}
            onChange={(value) => onUpdateLighting({ ibl: value })}
          />
          <EnvSlider
            label="环境旋转"
            value={project.lighting.environmentRotation}
            min={0}
            max={360}
            step={1}
            unit="°"
            decimals={0}
            onChange={(value) =>
              onUpdateLighting({ environmentRotation: value })
            }
          />
          <label className="flex items-center justify-between text-[10px] text-slate-400">
            <span>显示环境背景</span>
            <input
              type="checkbox"
              checked={project.lighting.showEnvironmentBackground}
              onChange={(event) =>
                onUpdateLighting({
                  showEnvironmentBackground: event.target.checked,
                })
              }
              className="h-3.5 w-3.5 accent-[#4c8dff]"
            />
          </label>
          <EnvSlider
            label="背景强度"
            value={project.lighting.backgroundIntensity}
            min={0}
            max={2}
            step={0.02}
            onChange={(value) =>
              onUpdateLighting({ backgroundIntensity: value })
            }
          />
          <EnvSlider
            label="背景模糊"
            value={project.lighting.backgroundBlurriness}
            min={0}
            max={1}
            step={0.05}
            onChange={(value) =>
              onUpdateLighting({ backgroundBlurriness: value })
            }
          />
          <label className="flex items-center justify-between text-[10px] text-slate-400">
            <span>显示吊顶</span>
            <input
              type="checkbox"
              checked={showCeiling}
              onChange={onToggleCeiling}
              className="h-3.5 w-3.5 accent-[#4c8dff]"
            />
          </label>
        </div>

        <div className="mt-4 flex items-center justify-between text-[10px] text-slate-500">
          <span>门窗</span>
          <span className="text-[9px] text-slate-600">
            {project.openings.length} 个
          </span>
        </div>
        <div className="mt-1 space-y-1">
          {project.openings.length === 0 ? (
            <div className="rounded border border-dashed border-white/10 px-2 py-2 text-[10px] text-slate-600">
              在左侧选择「门/窗」，点击墙体放置
            </div>
          ) : (
            project.openings.map((opening) => (
              <div
                key={opening.id}
                className="flex h-7 items-center justify-between rounded border border-white/10 bg-[#1b232e] px-2 text-[10px] text-slate-400"
              >
                <span className="flex items-center gap-1.5">
                  {opening.kind === "door" ? (
                    <DoorOpen className="h-3 w-3 text-slate-500" />
                  ) : (
                    <Square className="h-3 w-3 text-slate-500" />
                  )}
                  {opening.kind === "door" ? "门" : "窗"}
                  <span className="text-slate-600">
                    {Math.round(unitsToMm(opening.width))} mm
                  </span>
                </span>
                <button
                  type="button"
                  className="text-slate-500 hover:text-red-400"
                  title="删除门窗"
                  onClick={() => onDeleteOpening(opening.id)}
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))
          )}
        </div>

        <div className="mt-4 flex items-center justify-between text-[10px] text-slate-500">
          <span>家具</span>
          <span className="text-[9px] text-slate-600">
            {project.items.length} 件
          </span>
        </div>
        <div className="mt-1 space-y-1">
          {project.items.length === 0 ? (
            <div className="rounded border border-dashed border-white/10 px-2 py-2 text-[10px] text-slate-600">
              在左侧「布置」选择家具，点击画布放置
            </div>
          ) : (
            project.items.map((item) => (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelectItem(item.id)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onSelectItem(item.id);
                  }
                }}
                className={`flex h-7 cursor-pointer items-center justify-between rounded border px-2 text-[10px] ${
                  item.id === selectedItemId
                    ? "border-[#4c8dff] bg-[#1b2b42] text-slate-200"
                    : "border-white/10 bg-[#1b232e] text-slate-400 hover:bg-[#202a36]"
                }`}
              >
                <span className="flex min-w-0 items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-sm"
                    style={{
                      background: `linear-gradient(135deg, ${item.color}, ${item.accent})`,
                    }}
                  />
                  <span className="truncate">{item.name}</span>
                </span>
                <span className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    className="text-slate-500 hover:text-[#8fc0ff]"
                    title="旋转 90°"
                    onClick={(event) => {
                      event.stopPropagation();
                      onRotateItem(item.id);
                    }}
                  >
                    <RotateCw className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    className="text-slate-500 hover:text-red-400"
                    title="删除家具"
                    onClick={(event) => {
                      event.stopPropagation();
                      onDeleteItem(item.id);
                    }}
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </span>
              </div>
            ))
          )}
        </div>

        <div className="mt-4 flex items-center justify-between text-[10px] text-slate-500">
          <span>灯光</span>
          <span className="text-[9px] text-slate-600">
            {project.lights.length} 个
          </span>
        </div>
        <div className="mt-1 space-y-1">
          {project.lights.length === 0 ? (
            <div className="rounded border border-dashed border-white/10 px-2 py-2 text-[10px] text-slate-600">
              在左侧「灯光」选择点光源/射灯，点击画布放置
            </div>
          ) : (
            project.lights.map((light) => {
              const active = light.enabled !== false;
              return (
                <div
                  key={light.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectLight(light.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onSelectLight(light.id);
                    }
                  }}
                  className={`flex h-7 cursor-pointer items-center justify-between rounded border px-2 text-[10px] ${
                    light.id === selectedLightId
                      ? "border-[#4c8dff] bg-[#1b2b42] text-slate-200"
                      : "border-white/10 bg-[#1b232e] text-slate-400 hover:bg-[#202a36]"
                  } ${active ? "" : "opacity-50"}`}
                >
                  <span className="flex min-w-0 items-center gap-1.5">
                    <input
                      type="checkbox"
                      className="h-3 w-3 accent-[#4c8dff]"
                      checked={active}
                      onClick={(event) => event.stopPropagation()}
                      onChange={(event) => {
                        onBeginLightEdit();
                        onUpdateLight(light.id, {
                          enabled: event.target.checked,
                        });
                      }}
                    />
                    <Lightbulb className="h-3 w-3 shrink-0 text-slate-500" />
                    <span className="truncate">{light.name}</span>
                    {light.group && (
                      <span className="rounded bg-white/5 px-1 text-[8px] text-slate-500">
                        {light.group}
                      </span>
                    )}
                    {light.ies && (
                      <span className="rounded bg-emerald-500/10 px-1 text-[8px] text-emerald-300/80">
                        IES
                      </span>
                    )}
                  </span>
                  <button
                    type="button"
                    className="text-slate-500 hover:text-red-400"
                    title="删除灯光"
                    onClick={(event) => {
                      event.stopPropagation();
                      onDeleteLight(light.id);
                    }}
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {project.lights.length > 0 && (
          <>
            <div className="mt-3 flex items-center justify-between text-[10px] text-slate-500">
              <span>灯光组</span>
              <button
                type="button"
                className="text-[9px] text-slate-500 hover:text-slate-300"
                onClick={() => {
                  onBeginLightEdit();
                  const allOn = project.lights.every(
                    (light) => light.enabled !== false
                  );
                  project.lights.forEach((light) =>
                    onUpdateLight(light.id, { enabled: !allOn })
                  );
                }}
              >
                {project.lights.every((light) => light.enabled !== false)
                  ? "全部关闭"
                  : "全部开启"}
              </button>
            </div>
            <div className="mt-1 space-y-1">
              {lightGroups.length === 0 ? (
                <div className="rounded border border-dashed border-white/10 px-2 py-2 text-[10px] text-slate-600">
                  在灯光属性中填写灯组名称，可统一开关
                </div>
              ) : (
                lightGroups.map((group) => {
                  const members = project.lights.filter(
                    (light) => light.group === group
                  );
                  const allOn = members.every(
                    (light) => light.enabled !== false
                  );
                  return (
                    <div
                      key={group}
                      className="flex h-7 items-center justify-between rounded border border-white/10 bg-[#1b232e] px-2 text-[10px] text-slate-400"
                    >
                      <span className="truncate">
                        {group}{" "}
                        <span className="text-slate-600">
                          ({members.length})
                        </span>
                      </span>
                      <button
                        type="button"
                        className="text-[9px] text-slate-500 hover:text-slate-200"
                        onClick={() => {
                          onBeginLightEdit();
                          members.forEach((light) =>
                            onUpdateLight(light.id, { enabled: !allOn })
                          );
                        }}
                      >
                        {allOn ? "关闭" : "开启"}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}

        <div className="mt-4 flex items-center justify-between text-[10px] text-slate-500">
          <span>户型不透明度</span>
          <ChevronUp className="h-3 w-3" />
        </div>
        <div className="mt-2 space-y-2">
          <RangeField
            label="墙体"
            value={wallLayerOpacity}
            onChange={onWallOpacity}
          />
          <RangeField
            label="楼板"
            value={slabLayerOpacity}
            onChange={onSlabOpacity}
          />
        </div>

        <div className="mt-4 rounded border border-white/10 bg-[#111a24] p-2 text-[10px] leading-5 text-slate-500">
          提示：直墙拖拽绘制，矩形墙框选生成，弧墙拖拽半圆，异形墙连续点击后双击闭合；柱、梁、楼梯可从左侧「结构」一键添加。
        </div>
      </div>
      </aside>
    </RightPanelFrame>
  );
}

function RoomListPanel({ project }: { project: VfProject }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex h-10 shrink-0 items-center border-b border-white/5 px-3">
        <span className="text-xs font-medium text-slate-200">房间选择</span>
      </div>
      <div className="flex-1 space-y-1.5 overflow-auto p-3">
        {project.rooms.length === 0 ? (
          <div className="rounded border border-dashed border-white/10 px-2 py-3 text-[10px] text-slate-600">
            还没有检测到房间。先闭合墙体。
          </div>
        ) : (
          project.rooms.map((room) => (
            <div
              key={room.id}
              className="flex h-8 items-center justify-between rounded border border-white/10 bg-[#1b232e] px-2 text-[10px] text-slate-400"
            >
              <span className="truncate">{room.name}</span>
              <span className="text-slate-600">{formatArea(room.areaMm2)}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function DrawingDeliveryPanel({
  project,
  onExportPlanSvg,
  onExportPlanDxf,
  onPrintPlan,
  onExportBoq,
  onExportBoqExcel,
  onExportConstruction,
  onPrintConstruction,
  onPrintBoq,
  onExportDelivery,
  onUpdateCosting,
  onReverseLookup,
}: {
  project: VfProject;
  onExportPlanSvg: () => void;
  onExportPlanDxf: () => void;
  onPrintPlan: () => void;
  onExportBoq: () => void;
  onExportBoqExcel: () => void;
  onExportConstruction: () => void | Promise<void>;
  onPrintConstruction: () => void;
  onPrintBoq: () => void;
  onExportDelivery: () => void | Promise<void>;
  onUpdateCosting: (patch: Partial<VfCosting>) => void;
  onReverseLookup: (sourceIds: string[]) => void;
}) {
  const costing = project.meta.costing ?? DEFAULT_COSTING;
  const boq = buildBoqSummary(project);
  const taxPercent = Math.round(costing.taxRate * 100);
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex h-10 shrink-0 items-center border-b border-white/5 px-3">
        <span className="text-xs font-medium text-slate-200">图纸与交付</span>
      </div>
      <div className="flex-1 space-y-2 overflow-auto p-3">
        <div className="rounded border border-white/10 bg-[#1b232e] p-2.5 text-[10px] leading-5 text-slate-400">
          <div className="flex justify-between">
            <span>房间</span>
            <span className="text-slate-200">{project.rooms.length}</span>
          </div>
          <div className="flex justify-between">
            <span>门窗</span>
            <span className="text-slate-200">{project.openings.length}</span>
          </div>
          <div className="flex justify-between">
            <span>家具</span>
            <span className="text-slate-200">{project.items.length}</span>
          </div>
          <div className="flex justify-between">
            <span>相机</span>
            <span className="text-slate-200">{project.cameras.length}</span>
          </div>
          <div className="flex justify-between">
            <span>灯光</span>
            <span className="text-slate-200">{project.lights.length}</span>
          </div>
          <div className="flex justify-between">
            <span>立面</span>
            <span className="text-slate-200">{project.walls.length} 张</span>
          </div>
          <div className="flex justify-between">
            <span>参考合计</span>
            <span className="text-slate-200">
              ¥{buildBoqSummary(project).total.toFixed(2)}
            </span>
          </div>
        </div>
        <button
          type="button"
          className="flex h-8 w-full items-center justify-center gap-1.5 rounded border border-[#4c8dff]/40 bg-[#1b2b42] text-[10px] text-[#8fc0ff] hover:bg-[#20344f]"
          onClick={() => void onExportDelivery()}
        >
          <Download className="h-3 w-3" />
          导出交付包 ZIP
        </button>
        <button
          type="button"
          className="flex h-8 w-full items-center justify-center gap-1.5 rounded border border-white/10 bg-[#1b232e] text-[10px] text-slate-300 hover:bg-[#202a36]"
          onClick={onExportPlanSvg}
        >
          <Download className="h-3 w-3" />
          导出平面图 SVG
        </button>
        <button
          type="button"
          className="flex h-8 w-full items-center justify-center gap-1.5 rounded border border-white/10 bg-[#1b232e] text-[10px] text-slate-300 hover:bg-[#202a36]"
          onClick={onExportPlanDxf}
        >
          <Download className="h-3 w-3" />
          导出平面图 DXF
        </button>
        <button
          type="button"
          className="flex h-8 w-full items-center justify-center gap-1.5 rounded border border-white/10 bg-[#1b232e] text-[10px] text-slate-300 hover:bg-[#202a36]"
          onClick={onPrintPlan}
        >
          <Ruler className="h-3 w-3" />
          打印平面图 / PDF
        </button>
        <button
          type="button"
          className="flex h-8 w-full items-center justify-center gap-1.5 rounded border border-white/10 bg-[#1b232e] text-[10px] text-slate-300 hover:bg-[#202a36]"
          onClick={() => void onExportConstruction()}
        >
          <Download className="h-3 w-3" />
          导出立面/剖面 ZIP
        </button>
        <button
          type="button"
          className="flex h-8 w-full items-center justify-center gap-1.5 rounded border border-white/10 bg-[#1b232e] text-[10px] text-slate-300 hover:bg-[#202a36]"
          onClick={onPrintConstruction}
        >
          <Ruler className="h-3 w-3" />
          打印立面/剖面 / PDF
        </button>
        <button
          type="button"
          className="flex h-8 w-full items-center justify-center gap-1.5 rounded border border-white/10 bg-[#1b232e] text-[10px] text-slate-300 hover:bg-[#202a36]"
          onClick={onExportBoq}
        >
          <Download className="h-3 w-3" />
          导出材料清单 CSV
        </button>
        <button
          type="button"
          className="flex h-8 w-full items-center justify-center gap-1.5 rounded border border-white/10 bg-[#1b232e] text-[10px] text-slate-300 hover:bg-[#202a36]"
          onClick={onExportBoqExcel}
        >
          <Download className="h-3 w-3" />
          导出清单 Excel
        </button>
        <button
          type="button"
          className="flex h-8 w-full items-center justify-center gap-1.5 rounded border border-white/10 bg-[#1b232e] text-[10px] text-slate-300 hover:bg-[#202a36]"
          onClick={onPrintBoq}
        >
          <Ruler className="h-3 w-3" />
          打印清单 / PDF
        </button>
        <div className="rounded border border-white/10 bg-[#1b232e] p-2">
          <div className="flex items-center justify-between text-[9px] text-slate-500">
            <span>计价规则</span>
            <span>参考单价 · 元</span>
          </div>
          <div className="mt-1 grid grid-cols-2 gap-1">
            {COSTING_CATEGORIES.map((category) => (
              <label
                key={category}
                className="flex items-center gap-1 rounded border border-white/10 bg-[#111a24] px-1 py-0.5 text-[8px] text-slate-500"
              >
                <span className="w-8 shrink-0">{category}</span>
                <input
                  key={`${category}-${costing.prices[category] ?? 0}`}
                  type="number"
                  min={0}
                  max={100000}
                  step={1}
                  defaultValue={costing.prices[category] ?? 0}
                  className="min-w-0 flex-1 bg-transparent text-right text-[9px] text-slate-200 outline-none"
                  onBlur={(event) => {
                    const value = Number(event.target.value);
                    if (!Number.isFinite(value)) return;
                    onUpdateCosting({
                      prices: {
                        ...costing.prices,
                        [category]: Math.min(100000, Math.max(0, value)),
                      },
                    });
                  }}
                />
              </label>
            ))}
          </div>
          <div className="mt-1 grid grid-cols-2 gap-1">
            <label className="flex items-center gap-1 rounded border border-white/10 bg-[#111a24] px-1 py-0.5 text-[8px] text-slate-500">
              <span className="shrink-0">损耗</span>
              <input
                key={`loss-${costing.lossRate}`}
                type="number"
                min={0}
                max={50}
                step={1}
                defaultValue={Math.round(costing.lossRate * 100)}
                className="min-w-0 flex-1 bg-transparent text-right text-[9px] text-slate-200 outline-none"
                onBlur={(event) => {
                  const value = Number(event.target.value);
                  if (!Number.isFinite(value)) return;
                  onUpdateCosting({
                    lossRate: Math.min(0.5, Math.max(0, value / 100)),
                  });
                }}
              />
              <span>%</span>
            </label>
            <label className="flex items-center gap-1 rounded border border-white/10 bg-[#111a24] px-1 py-0.5 text-[8px] text-slate-500">
              <span className="shrink-0">税率</span>
              <input
                key={`tax-${costing.taxRate}`}
                type="number"
                min={0}
                max={30}
                step={1}
                defaultValue={taxPercent}
                className="min-w-0 flex-1 bg-transparent text-right text-[9px] text-slate-200 outline-none"
                onBlur={(event) => {
                  const value = Number(event.target.value);
                  if (!Number.isFinite(value)) return;
                  onUpdateCosting({
                    taxRate: Math.min(0.3, Math.max(0, value / 100)),
                  });
                }}
              />
              <span>%</span>
            </label>
          </div>
          <div className="mt-1 text-[8px] leading-3 text-slate-600">
            损耗仅作用于墙面/地面/吊顶/踢脚线
          </div>
        </div>

        <div className="rounded border border-white/10 bg-[#1b232e] p-2">
          <div className="flex items-center justify-between text-[9px] text-slate-500">
            <span>工程量清单</span>
            <span>¥{boq.total.toFixed(2)}</span>
          </div>
          <div className="mt-1 max-h-52 space-y-0.5 overflow-auto">
            {boq.rows.map((row, index) => {
              const lookup = (row.sourceIds ?? []).length > 0;
              return (
                <button
                  key={`${row.category}-${row.name}-${index}`}
                  type="button"
                  disabled={!lookup}
                  title={lookup ? "点击反查模型" : "该汇总项无可反查对象"}
                  className={`flex w-full items-center gap-1 rounded px-1 py-0.5 text-left text-[8px] ${
                    lookup
                      ? "text-slate-400 hover:bg-white/5 hover:text-slate-200"
                      : "cursor-default text-slate-600"
                  }`}
                  onClick={() => onReverseLookup(row.sourceIds ?? [])}
                >
                  <span className="min-w-0 flex-1 truncate">
                    {row.name}
                    {row.lossRate ? " *" : ""}
                  </span>
                  <span className="shrink-0">
                    {row.quantity}
                    {row.unit}
                  </span>
                  <span className="w-12 shrink-0 text-right">
                    ¥{row.amount?.toFixed(0) ?? "0"}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="mt-1 text-[8px] leading-3 text-slate-600">
            点击有来源的清单项可在模型中反查；* 含材料损耗
          </div>
        </div>

        <div className="rounded border border-white/10 bg-[#111a24] p-2 text-[9px] leading-4 text-slate-500">
          参考合计 ¥{boq.total.toFixed(2)}（含税 {taxPercent}%）
          <br />
          1080p 效果图：切到 3D 视图，点击顶部「1080p」导出。
        </div>
      </div>
    </div>
  );
}

const RIGHT_PANEL_TABS: Array<{ key: RightTab; label: string }> = [
  { key: "3d", label: "3D视图" },
  { key: "room", label: "房间选择" },
  { key: "drawing", label: "图纸视图" },
];

function RightPanelTabs({
  active,
  onSelect,
}: {
  active: RightTab;
  onSelect: (tab: RightTab) => void;
}) {
  return (
    <div className="flex h-10 shrink-0 items-center justify-between border-b border-white/5 px-2">
      <div className="flex items-center gap-1">
        {RIGHT_PANEL_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={cn(
              "rounded px-2 py-1 text-[10px] transition",
              active === tab.key
                ? "text-[#6ea8ff]"
                : "text-slate-500 hover:bg-white/5 hover:text-slate-300"
            )}
            onClick={() => onSelect(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="text-slate-600 hover:text-slate-300"
        title="右栏设置"
      >
        <MoreHorizontal className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function RightPanelFrame({
  activeTab,
  onTab,
  children,
}: {
  activeTab: RightTab;
  onTab: (tab: RightTab) => void;
  children: ReactNode;
}) {
  return (
    <aside className="flex w-[240px] shrink-0 flex-col border-l border-white/5 bg-[#141920]">
      <RightPanelTabs active={activeTab} onSelect={onTab} />
      <div className="flex min-h-0 flex-1 flex-col [&>aside]:w-full [&>aside]:min-h-0 [&>aside]:flex-1 [&>aside]:border-l-0 [&>aside]:bg-transparent">
        {children}
      </div>
    </aside>
  );
}

function LightInspectorPanel({
  light,
  onUpdate,
  onBeginEdit,
  onDelete,
  onClose,
}: {
  light: VfLight;
  onUpdate: (patch: Partial<VfLight>) => void;
  onBeginEdit: () => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const iesInputRef = useRef<HTMLInputElement>(null);
  const [iesError, setIesError] = useState<string | null>(null);

  const handleIesFile = async (file: File) => {
    if (file.size > 1024 * 1024) {
      setIesError("IES 文件不能超过 1 MB");
      return;
    }
    try {
      const result = parseIes(await file.text(), file.name);
      if (!result.ok) {
        setIesError(result.error);
        return;
      }
      const profile = result.profile;
      setIesError(null);
      onBeginEdit();
      onUpdate({
        angle: Math.min(120, profile.beamAngle),
        penumbra: Math.min(
          0.95,
          Math.max(0.05, 1 - profile.beamAngle / profile.fieldAngle)
        ),
        ies: profile,
      });
    } catch {
      setIesError("读取 IES 文件失败");
    }
  };

  useEffect(() => {
    setIesError(null);
  }, [light.id]);

  return (
    <aside className="flex min-h-0 flex-1 flex-col bg-[#141920]">
      <div className="flex h-10 shrink-0 items-center justify-between border-b border-white/5 px-3">
        <span className="text-xs font-medium text-slate-200">灯光属性</span>
        <button
          type="button"
          className="text-slate-500 hover:text-slate-200"
          title="返回楼层属性"
          onClick={onClose}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="flex-1 overflow-auto p-3">
        <div className="flex items-center gap-2.5 rounded border border-white/10 bg-[#1b232e] p-2.5">
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
            style={{ background: `${light.color}33`, color: light.color }}
          >
            <Lightbulb className="h-4 w-4" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[11px] font-medium text-slate-200">
              {light.name}
            </span>
            <span className="mt-0.5 block text-[9px] text-slate-500">
              {light.kind === "point"
                ? "点光源"
                : light.kind === "spot"
                  ? "射灯"
                  : "灯带"}{" "}
              · {Math.round(unitsToMm(light.height))} mm
            </span>
          </span>
        </div>

        <div className="mt-2 space-y-2">
          <label className="flex items-center justify-between rounded border border-white/10 bg-[#1b232e] px-2 py-1.5 text-[10px] text-slate-400">
            <span>启用</span>
            <input
              type="checkbox"
              className="h-3.5 w-3.5 accent-[#4c8dff]"
              checked={light.enabled}
              onChange={(event) => {
                onBeginEdit();
                onUpdate({ enabled: event.target.checked });
              }}
            />
          </label>
          <label className="flex items-center gap-2 rounded border border-white/10 bg-[#1b232e] px-2 py-1.5 text-[10px] text-slate-400">
            <span className="w-8 shrink-0">灯组</span>
            <input
              key={light.id}
              defaultValue={light.group ?? ""}
              placeholder="未分组"
              className="min-w-0 flex-1 bg-transparent text-right text-[10px] text-slate-200 outline-none placeholder:text-slate-600"
              onFocus={onBeginEdit}
              onBlur={(event) =>
                onUpdate({ group: event.target.value.trim() || undefined })
              }
            />
          </label>
        </div>

        <InspectorSection title="位置">
          <DimensionField
            label="X 坐标"
            value={unitsToMm(light.x)}
            min={-100000}
            max={100000}
            onFocus={onBeginEdit}
            onCommit={(value) => onUpdate({ x: mmToUnits(value) })}
          />
          <DimensionField
            label="Y 坐标"
            value={unitsToMm(light.y)}
            min={-100000}
            max={100000}
            onFocus={onBeginEdit}
            onCommit={(value) => onUpdate({ y: mmToUnits(value) })}
          />
          <DimensionField
            label="高度"
            value={unitsToMm(light.height)}
            min={100}
            max={6000}
            onFocus={onBeginEdit}
            onCommit={(value) => onUpdate({ height: mmToUnits(value) })}
          />
        </InspectorSection>

        <InspectorSection title="光照">
          <DimensionField
            label="强度"
            value={light.intensity}
            min={0}
            max={2000}
            unit=""
            onFocus={onBeginEdit}
            onCommit={(value) => onUpdate({ intensity: value })}
          />
          {light.kind !== "area" && (
            <DimensionField
              label="距离"
              value={unitsToMm(light.distance)}
              min={100}
              max={20000}
              onFocus={onBeginEdit}
              onCommit={(value) => onUpdate({ distance: mmToUnits(value) })}
            />
          )}
          {light.kind === "area" && (
            <>
              <DimensionField
                label="宽度"
                value={unitsToMm(light.width)}
                min={100}
                max={6000}
                onFocus={onBeginEdit}
                onCommit={(value) => onUpdate({ width: mmToUnits(value) })}
              />
              <DimensionField
                label="深度"
                value={unitsToMm(light.depth)}
                min={50}
                max={2000}
                onFocus={onBeginEdit}
                onCommit={(value) => onUpdate({ depth: mmToUnits(value) })}
              />
              <DimensionField
                label="旋转"
                value={Math.round((light.rotation * 180) / Math.PI)}
                min={0}
                max={359}
                unit="°"
                onFocus={onBeginEdit}
                onCommit={(value) =>
                  onUpdate({ rotation: (value * Math.PI) / 180 })
                }
              />
            </>
          )}
          {light.kind === "spot" && (
            <>
              <DimensionField
                label="角度"
                value={light.angle}
                min={5}
                max={120}
                unit="°"
                onFocus={onBeginEdit}
                onCommit={(value) => onUpdate({ angle: value })}
              />
              <DimensionField
                label="半影"
                value={Math.round(light.penumbra * 100)}
                min={0}
                max={100}
                unit="%"
                onFocus={onBeginEdit}
                onCommit={(value) => onUpdate({ penumbra: value / 100 })}
              />
              <div className="rounded border border-white/10 bg-[#1b232e] p-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-slate-400">IES 配光</span>
                  <button
                    type="button"
                    className="rounded border border-[#4c8dff]/30 bg-[#1b2b42] px-1.5 py-0.5 text-[9px] text-[#8fc0ff] hover:bg-[#20344f]"
                    onClick={() => iesInputRef.current?.click()}
                  >
                    {light.ies ? "替换" : "导入"}
                  </button>
                </div>
                <input
                  ref={iesInputRef}
                  type="file"
                  accept=".ies,text/plain"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = "";
                    if (file) void handleIesFile(file);
                  }}
                />
                {light.ies ? (
                  <div className="mt-1.5 text-[9px] leading-4 text-slate-500">
                    <div className="truncate text-slate-300">
                      {light.ies.name}
                    </div>
                    <div>
                      光束 {light.ies.beamAngle}° · 场角{" "}
                      {light.ies.fieldAngle}° · 峰值{" "}
                      {Math.round(light.ies.maxCandela)} cd
                    </div>
                    <div className="mt-1 flex items-center justify-between">
                      <span>已近似应用到射灯锥角</span>
                      <button
                        type="button"
                        className="text-slate-500 hover:text-red-300"
                        onClick={() => {
                          onBeginEdit();
                          onUpdate({ ies: undefined });
                        }}
                      >
                        移除
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-1 text-[9px] leading-4 text-slate-600">
                    导入 .ies 后按 50% / 10% 峰值角近似射灯配光
                  </div>
                )}
                {iesError && (
                  <div className="mt-1 text-[9px] leading-4 text-red-300">
                    {iesError}
                  </div>
                )}
              </div>
            </>
          )}
          {light.kind !== "area" && (
            <label className="flex items-center justify-between rounded border border-white/10 bg-[#1b232e] px-2 py-1.5 text-[10px] text-slate-400">
              <span>投射阴影</span>
              <input
                type="checkbox"
                className="h-3.5 w-3.5 accent-[#4c8dff]"
                checked={light.shadow}
                onChange={(event) => {
                  onBeginEdit();
                  onUpdate({ shadow: event.target.checked });
                }}
              />
            </label>
          )}
          {light.kind === "area" && (
            <div className="rounded border border-white/10 bg-[#111a24] p-2 text-[9px] leading-4 text-slate-500">
              面光/灯带不支持阴影投射。
            </div>
          )}
        </InspectorSection>

        <InspectorSection title="颜色">
          <div className="grid grid-cols-4 gap-1.5">
            {LIGHT_COLORS.map((color) => (
              <button
                key={color.value}
                type="button"
                title={color.name}
                className={cn(
                  "h-7 rounded border",
                  light.color.toLowerCase() === color.value.toLowerCase()
                    ? "border-[#8fc0ff] ring-1 ring-[#4c8dff]"
                    : "border-white/10 hover:border-white/30"
                )}
                style={{ background: color.value }}
                onClick={() => {
                  onBeginEdit();
                  onUpdate({ color: color.value });
                }}
              />
            ))}
          </div>
        </InspectorSection>

        <button
          type="button"
          className="mt-4 flex h-8 w-full items-center justify-center gap-1.5 rounded border border-red-400/20 bg-red-400/10 text-[10px] text-red-300 hover:bg-red-400/20"
          onClick={onDelete}
        >
          <Trash2 className="h-3 w-3" />
          删除灯光
        </button>
      </div>
    </aside>
  );
}

function ArrayControls({
  onArray,
}: {
  onArray: (config: ItemArrayConfig) => void;
}) {
  const [mode, setMode] = useState<"x" | "y" | "grid">("x");
  const [reverse, setReverse] = useState(false);
  const [count, setCount] = useState("3");
  const [rows, setRows] = useState("2");
  const [gapX, setGapX] = useState("200");
  const [gapY, setGapY] = useState("200");
  const countValue = Math.max(1, Math.min(20, Math.round(Number(count) || 1)));
  const rowValue = Math.max(1, Math.min(20, Math.round(Number(rows) || 1)));
  const columns = mode === "y" ? 1 : countValue;
  const rowsValue = mode === "x" ? 1 : mode === "y" ? countValue : rowValue;
  const total = columns * rowsValue;

  return (
    <InspectorSection title="阵列">
      <div className="grid grid-cols-3 gap-1">
        {(
          [
            ["x", "横向"],
            ["y", "纵向"],
            ["grid", "矩形"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            className={cn(
              "h-7 rounded border text-[9px]",
              mode === value
                ? "border-[#4c8dff] bg-[#1b2b42] text-slate-100"
                : "border-white/10 bg-[#1b232e] text-slate-400 hover:bg-[#202a36]"
            )}
            onClick={() => setMode(value)}
          >
            {label}
          </button>
        ))}
      </div>
      {mode !== "grid" && (
        <div className="grid grid-cols-2 gap-1">
          <button
            type="button"
            className={cn(
              "h-7 rounded border text-[9px]",
              !reverse
                ? "border-[#4c8dff] bg-[#1b2b42] text-slate-100"
                : "border-white/10 bg-[#1b232e] text-slate-400 hover:bg-[#202a36]"
            )}
            onClick={() => setReverse(false)}
          >
            {mode === "x" ? "向右 +X" : "向下 +Y"}
          </button>
          <button
            type="button"
            className={cn(
              "h-7 rounded border text-[9px]",
              reverse
                ? "border-[#4c8dff] bg-[#1b2b42] text-slate-100"
                : "border-white/10 bg-[#1b232e] text-slate-400 hover:bg-[#202a36]"
            )}
            onClick={() => setReverse(true)}
          >
            {mode === "x" ? "向左 -X" : "向上 -Y"}
          </button>
        </div>
      )}
      <NumberField
        label={mode === "grid" ? "列数" : "数量"}
        value={count}
        unit={mode === "grid" ? "列" : "件"}
        onChange={setCount}
      />
      {mode === "grid" && (
        <NumberField label="行数" value={rows} unit="行" onChange={setRows} />
      )}
      {mode !== "y" && (
        <NumberField
          label={mode === "grid" ? "横向间距" : "间距"}
          value={gapX}
          unit="mm"
          onChange={setGapX}
        />
      )}
      {mode !== "x" && (
        <NumberField
          label={mode === "grid" ? "纵向间距" : "间距"}
          value={gapY}
          unit="mm"
          onChange={setGapY}
        />
      )}
      <button
        type="button"
        disabled={total < 2}
        className="flex h-8 w-full items-center justify-center gap-1.5 rounded border border-[#4c8dff]/40 bg-[#1b2b42] text-[10px] text-[#8fc0ff] hover:bg-[#20344f] disabled:cursor-not-allowed disabled:border-white/10 disabled:bg-[#1b232e] disabled:text-slate-600"
        onClick={() =>
          onArray({
            columns,
            rows: rowsValue,
            gapX: mode === "y" ? 0 : mmToUnits(Math.max(0, Number(gapX) || 0)),
            gapY: mode === "x" ? 0 : mmToUnits(Math.max(0, Number(gapY) || 0)),
            signX: mode === "x" && reverse ? -1 : 1,
            signY: mode === "y" && reverse ? -1 : 1,
          })
        }
      >
        <Boxes className="h-3 w-3" />
        创建阵列
      </button>
      <div className="rounded border border-white/10 bg-[#111a24] p-2 text-[9px] leading-4 text-slate-500">
        以当前选择整体为一个单元，按包围盒尺寸和间距复制；开启碰撞时会拒绝重叠。
      </div>
    </InspectorSection>
  );
}

function MultiItemInspectorPanel({
  items,
  grouped,
  onDuplicate,
  onDelete,
  onAlign,
  onDistribute,
  onGroup,
  onUngroup,
  onArray,
  onClose,
}: {
  items: VfItem[];
  grouped: boolean;
  onDuplicate: () => void;
  onDelete: () => void;
  onAlign: (
    kind: "left" | "center-x" | "right" | "top" | "center-y" | "bottom"
  ) => void;
  onDistribute: (axis: "x" | "y", mode: "center" | "gap") => void;
  onGroup: () => void;
  onUngroup: () => void;
  onArray: (config: ItemArrayConfig) => void;
  onClose: () => void;
}) {
  return (
    <aside className="flex w-[240px] shrink-0 flex-col border-l border-white/5 bg-[#141920]">
      <div className="flex h-10 shrink-0 items-center justify-between border-b border-white/5 px-3">
        <span className="text-xs font-medium text-slate-200">多选家具</span>
        <button
          type="button"
          className="text-slate-500 hover:text-slate-200"
          title="取消多选"
          onClick={onClose}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="flex-1 overflow-auto p-3">
        <div className="rounded border border-white/10 bg-[#1b232e] p-2.5 text-[11px] text-slate-300">
          已选 <span className="text-[#8fc0ff]">{items.length}</span> 件家具
        </div>
        <div className="mt-3 space-y-1">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex h-7 items-center gap-1.5 rounded border border-white/10 bg-[#1b232e] px-2 text-[10px] text-slate-400"
            >
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-sm"
                style={{
                  background: `linear-gradient(135deg, ${item.color}, ${item.accent})`,
                }}
              />
              <span className="truncate">{item.name}</span>
            </div>
          ))}
        </div>

        <div className="mt-4 text-[10px] text-slate-500">对齐</div>
        <div className="mt-1.5 grid grid-cols-3 gap-1">
          {(
            [
              ["left", "左对齐"],
              ["center-x", "水平居中"],
              ["right", "右对齐"],
              ["top", "顶对齐"],
              ["center-y", "垂直居中"],
              ["bottom", "底对齐"],
            ] as const
          ).map(([kind, label]) => (
            <button
              key={kind}
              type="button"
              className="h-7 rounded border border-white/10 bg-[#1b232e] text-[9px] text-slate-400 hover:bg-[#202a36] hover:text-slate-200"
              onClick={() => onAlign(kind)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="mt-3 text-[10px] text-slate-500">等距</div>
        <div className="mt-1.5 grid grid-cols-2 gap-1">
          <button
            type="button"
            className="h-7 rounded border border-white/10 bg-[#1b232e] text-[9px] text-slate-400 hover:bg-[#202a36] hover:text-slate-200"
            onClick={() => onDistribute("x", "center")}
          >
            水平等距
          </button>
          <button
            type="button"
            className="h-7 rounded border border-white/10 bg-[#1b232e] text-[9px] text-slate-400 hover:bg-[#202a36] hover:text-slate-200"
            onClick={() => onDistribute("y", "center")}
          >
            垂直等距
          </button>
        </div>
        <div className="mt-1.5 grid grid-cols-2 gap-1">
          <button
            type="button"
            className="h-7 rounded border border-white/10 bg-[#1b232e] text-[9px] text-slate-400 hover:bg-[#202a36] hover:text-slate-200"
            onClick={() => onDistribute("x", "gap")}
          >
            水平间隙
          </button>
          <button
            type="button"
            className="h-7 rounded border border-white/10 bg-[#1b232e] text-[9px] text-slate-400 hover:bg-[#202a36] hover:text-slate-200"
            onClick={() => onDistribute("y", "gap")}
          >
            垂直间隙
          </button>
        </div>

        <ArrayControls onArray={onArray} />

        <div className="mt-4 flex items-center justify-between text-[10px] text-slate-500">
          <span>编组</span>
          <span className="text-[9px] text-slate-600">
            {grouped ? "已编组" : "未编组"}
          </span>
        </div>
        <div className="mt-1.5 grid grid-cols-2 gap-1">
          <button
            type="button"
            className="h-7 rounded border border-white/10 bg-[#1b232e] text-[9px] text-slate-400 hover:bg-[#202a36] hover:text-slate-200"
            onClick={onGroup}
          >
            成组
          </button>
          <button
            type="button"
            disabled={!grouped}
            className="h-7 rounded border border-white/10 bg-[#1b232e] text-[9px] text-slate-400 hover:bg-[#202a36] hover:text-slate-200 disabled:cursor-not-allowed disabled:text-slate-700"
            onClick={onUngroup}
          >
            解组
          </button>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-1.5">
          <button
            type="button"
            className="flex h-8 items-center justify-center gap-1.5 rounded border border-white/10 bg-[#1b232e] text-[10px] text-slate-300 hover:bg-[#202a36]"
            onClick={onDuplicate}
          >
            <Copy className="h-3 w-3" />
            复制全部
          </button>
          <button
            type="button"
            className="flex h-8 items-center justify-center gap-1.5 rounded border border-red-400/20 bg-red-400/10 text-[10px] text-red-300 hover:bg-red-400/20"
            onClick={onDelete}
          >
            <Trash2 className="h-3 w-3" />
            删除全部
          </button>
        </div>
        <div className="mt-3 rounded border border-white/10 bg-[#111a24] p-2 text-[10px] leading-5 text-slate-500">
          按住 Shift 点击家具可继续加选/减选；2D 拖动任意已选家具可整体移动，3D 可拖动整体 gizmo 移动/旋转。
        </div>
      </div>
    </aside>
  );
}

function ItemInspectorPanel({
  item,
  overlaps,
  insideRoom,
  onUpdate,
  onBeginEdit,
  onRotate,
  onSetRotation,
  onDuplicate,
  onDelete,
  onArray,
  onClose,
}: {
  item: VfItem;
  overlaps: boolean;
  insideRoom: boolean;
  onUpdate: (patch: Partial<VfItem>) => boolean | void;
  onBeginEdit: () => void;
  onRotate: () => void;
  onSetRotation: (rotation: number) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onArray: (config: ItemArrayConfig) => void;
  onClose: () => void;
}) {
  const builtin =
    item.catalogId === "imported" ? null : getCatalogDef(item.catalogId);
  const categoryLabel = builtin
    ? CATALOG_CATEGORY_LABEL[builtin.category]
    : "我的素材";
  const cabinetLike =
    item.catalogId === "cabinet" ||
    item.catalogId === "wardrobe" ||
    item.catalogId === "tv-cabinet" ||
    item.catalogId === "sideboard";
  const stairLike = item.catalogId === "stairs";
  const screenLike = item.catalogId === "screen";
  const ductReducerLike = isDuctReducerItem(item);
  const ductSpec = ductReducerLike ? getDuctReducerSpec(item) : null;
  const commitDuctParam = (
    key:
      | "ductLength"
      | "ductInletWidth"
      | "ductInletHeight"
      | "ductOutletWidth"
      | "ductOutletHeight"
      | "ductOffsetWidth"
      | "ductOffsetHeight",
    valueMm: number
  ) => {
    if (!ductSpec) return false;
    const base = {
      ...item.params,
      ...ductReducerParams(ductSpec),
    };
    const nextParams = { ...base, [key]: mmToUnits(valueMm) };
    const nextSpec = getDuctReducerSpec({ ...item, params: nextParams });
    return onUpdate({
      params: nextParams,
      width: nextSpec.width,
      depth: nextSpec.depth,
      height: nextSpec.height,
    });
  };
  const defaultDrawers =
    item.catalogId === "tv-cabinet" || item.catalogId === "sideboard"
      ? 1
      : 0;
  const normalized =
    ((item.rotation % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const rotations = [0, 90, 180, 270];

  return (
    <aside className="flex w-[240px] shrink-0 flex-col border-l border-white/5 bg-[#141920]">
      <div className="flex h-10 shrink-0 items-center justify-between border-b border-white/5 px-3">
        <span className="text-xs font-medium text-slate-200">家具属性</span>
        <button
          type="button"
          className="text-slate-500 hover:text-slate-200"
          title="返回楼层属性"
          onClick={onClose}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="flex-1 overflow-auto p-3">
        <div className="flex items-center gap-2.5 rounded border border-white/10 bg-[#1b232e] p-2.5">
          <span
            className="h-10 w-10 shrink-0 rounded"
            style={{
              background: `linear-gradient(135deg, ${item.color}, ${item.accent})`,
            }}
          />
          <span className="min-w-0">
            <span className="block truncate text-[11px] font-medium text-slate-200">
              {item.name}
            </span>
            <span className="mt-0.5 block text-[9px] text-slate-500">
              {categoryLabel} · {Math.round(unitsToMm(item.width))}×
              {Math.round(unitsToMm(item.depth))} mm
            </span>
          </span>
        </div>

        {(overlaps || (!insideRoom && !item.overhead)) && (
          <div className="mt-2 space-y-1">
            {overlaps && (
              <div className="rounded border border-amber-400/30 bg-amber-400/10 px-2 py-1.5 text-[10px] leading-4 text-amber-200">
                与其他家具重叠，建议微调位置。
              </div>
            )}
            {!insideRoom && !item.overhead && (
              <div className="rounded border border-red-400/30 bg-red-400/10 px-2 py-1.5 text-[10px] leading-4 text-red-200">
                家具中心不在房间内。
              </div>
            )}
          </div>
        )}

        <InspectorSection title="位置">
          <DimensionField
            label="X 坐标"
            value={unitsToMm(item.x)}
            min={-100000}
            max={100000}
            onFocus={onBeginEdit}
            onCommit={(value) => onUpdate({ x: mmToUnits(value) })}
          />
          <DimensionField
            label="Y 坐标"
            value={unitsToMm(item.y)}
            min={-100000}
            max={100000}
            onFocus={onBeginEdit}
            onCommit={(value) => onUpdate({ y: mmToUnits(value) })}
          />
        </InspectorSection>

        {!ductReducerLike && (
          <InspectorSection title="尺寸">
            <DimensionField
              label="宽度"
              value={unitsToMm(item.width)}
              min={100}
              max={6000}
              onFocus={onBeginEdit}
              onCommit={(value) => onUpdate({ width: mmToUnits(value) })}
            />
            <DimensionField
              label="深度"
              value={unitsToMm(item.depth)}
              min={100}
              max={6000}
              onFocus={onBeginEdit}
              onCommit={(value) => onUpdate({ depth: mmToUnits(value) })}
            />
            <DimensionField
              label="高度"
              value={unitsToMm(item.height)}
              min={50}
              max={3000}
              onFocus={onBeginEdit}
              onCommit={(value) => onUpdate({ height: mmToUnits(value) })}
            />
          </InspectorSection>
        )}

        {ductReducerLike && ductSpec && (
          <InspectorSection title="风管变径参数">
            <DimensionField
              label="入口宽"
              value={unitsToMm(ductSpec.inletWidth)}
              min={100}
              max={6000}
              onFocus={onBeginEdit}
              onCommit={(value) => commitDuctParam("ductInletWidth", value)}
            />
            <DimensionField
              label="入口高"
              value={unitsToMm(ductSpec.inletHeight)}
              min={50}
              max={3000}
              onFocus={onBeginEdit}
              onCommit={(value) => commitDuctParam("ductInletHeight", value)}
            />
            <DimensionField
              label="出口宽"
              value={unitsToMm(ductSpec.outletWidth)}
              min={50}
              max={6000}
              onFocus={onBeginEdit}
              onCommit={(value) => commitDuctParam("ductOutletWidth", value)}
            />
            <DimensionField
              label="出口高"
              value={unitsToMm(ductSpec.outletHeight)}
              min={50}
              max={3000}
              onFocus={onBeginEdit}
              onCommit={(value) => commitDuctParam("ductOutletHeight", value)}
            />
            <DimensionField
              label="变径长度"
              value={unitsToMm(ductSpec.length)}
              min={100}
              max={6000}
              onFocus={onBeginEdit}
              onCommit={(value) => commitDuctParam("ductLength", value)}
            />
            <DimensionField
              label="出口水平偏移"
              value={unitsToMm(ductSpec.offsetWidth)}
              min={-3000}
              max={3000}
              onFocus={onBeginEdit}
              onCommit={(value) => commitDuctParam("ductOffsetWidth", value)}
            />
            <DimensionField
              label="出口垂直偏移"
              value={unitsToMm(ductSpec.offsetHeight)}
              min={-3000}
              max={3000}
              onFocus={onBeginEdit}
              onCommit={(value) => commitDuctParam("ductOffsetHeight", value)}
            />
            <DimensionField
              label="离地高度"
              value={unitsToMm(item.elevation ?? 0)}
              min={0}
              max={10000}
              onFocus={onBeginEdit}
              onCommit={(value) => onUpdate({ elevation: mmToUnits(value) })}
            />
            <div className="text-[9px] leading-4 text-slate-600">
              入口/出口宽为断面宽度（平面方向），高为断面高度（竖直方向）；长度沿风管轴线。偏移用于偏心变径，0 为同心。
            </div>
          </InspectorSection>
        )}

        {builtin?.variants && builtin.variants.length > 0 && (
          <InspectorSection title="变体">
            <div className="grid grid-cols-2 gap-1.5">
              {builtin.variants.map((variant) => {
                const active =
                  Math.abs(item.width - variant.width) < 0.01 &&
                  Math.abs(item.depth - variant.depth) < 0.01 &&
                  Math.abs(item.height - variant.height) < 0.01 &&
                  (!variant.params ||
                    (item.params?.doors === variant.params.doors &&
                      item.params?.drawers === variant.params.drawers));
                return (
                  <button
                    key={variant.id}
                    type="button"
                    className={cn(
                      "h-7 rounded border text-[10px]",
                      active
                        ? "border-[#4c8dff] bg-[#1b2b42] text-slate-100"
                        : "border-white/10 bg-[#1b232e] text-slate-400 hover:bg-[#202a36]"
                    )}
                    onClick={() => {
                      onBeginEdit();
                      onUpdate({
                        name: variant.name,
                        width: variant.width,
                        depth: variant.depth,
                        height: variant.height,
                        params: variant.params
                          ? { ...variant.params }
                          : item.params,
                      });
                    }}
                  >
                    {variant.name}
                  </button>
                );
              })}
            </div>
          </InspectorSection>
        )}

        {cabinetLike && (
          <InspectorSection title="柜体参数">
            <DimensionField
              label="门数"
              value={item.params?.doors ?? 2}
              min={0}
              max={6}
              unit="扇"
              onFocus={onBeginEdit}
              onCommit={(value) =>
                onUpdate({
                  params: {
                    ...item.params,
                    doors: Math.min(6, Math.max(0, Math.round(value))),
                  },
                })
              }
            />
            <DimensionField
              label="抽屉"
              value={item.params?.drawers ?? defaultDrawers}
              min={0}
              max={4}
              unit="个"
              onFocus={onBeginEdit}
              onCommit={(value) =>
                onUpdate({
                  params: {
                    ...item.params,
                    drawers: Math.min(4, Math.max(0, Math.round(value))),
                  },
                })
              }
            />
            <div className="text-[9px] leading-4 text-slate-600">
              门数和抽屉实时更新 3D 柜体正面。
            </div>
          </InspectorSection>
        )}

        {stairLike && (
          <InspectorSection title="楼梯参数">
            <DimensionField
              label="步数"
              value={item.params?.steps ?? 14}
              min={3}
              max={30}
              unit="步"
              onFocus={onBeginEdit}
              onCommit={(value) =>
                onUpdate({
                  params: {
                    ...item.params,
                    steps: Math.min(30, Math.max(3, Math.round(value))),
                  },
                })
              }
            />
            <div className="text-[9px] leading-4 text-slate-600">
              步数实时更新 3D 踏步数量，宽度/深度/高度继续使用尺寸字段。
            </div>
          </InspectorSection>
        )}

        {screenLike && (
          <InspectorSection title="造型参数">
            <DimensionField
              label="洞口宽"
              value={unitsToMm(item.params?.holeWidth ?? 80)}
              min={0}
              max={Math.max(0, Math.round(unitsToMm(item.width)))}
              onFocus={onBeginEdit}
              onCommit={(value) =>
                onUpdate({
                  params: {
                    ...item.params,
                    holeWidth: Math.max(0, mmToUnits(value)),
                  },
                })
              }
            />
            <DimensionField
              label="洞口高"
              value={unitsToMm(item.params?.holeHeight ?? 120)}
              min={0}
              max={Math.max(0, Math.round(unitsToMm(item.height)))}
              onFocus={onBeginEdit}
              onCommit={(value) =>
                onUpdate({
                  params: {
                    ...item.params,
                    holeHeight: Math.max(0, mmToUnits(value)),
                  },
                })
              }
            />
            <DimensionField
              label="洞底高"
              value={unitsToMm(item.params?.holeOffset ?? 50)}
              min={0}
              max={Math.max(0, Math.round(unitsToMm(item.height)))}
              onFocus={onBeginEdit}
              onCommit={(value) =>
                onUpdate({
                  params: {
                    ...item.params,
                    holeOffset: Math.max(0, mmToUnits(value)),
                  },
                })
              }
            />
            <div className="text-[9px] leading-4 text-slate-600">
              矩形挖洞参数化；不是任意多边形/布尔建模。
            </div>
          </InspectorSection>
        )}

        <InspectorSection title="朝向">
          <div className="grid grid-cols-4 gap-1.5">
            {rotations.map((degrees) => {
              const radians = (degrees * Math.PI) / 180;
              const active = Math.abs(normalized - radians) < 0.01;
              return (
                <button
                  key={degrees}
                  type="button"
                  className={cn(
                    "h-7 rounded border text-[10px]",
                    active
                      ? "border-[#4c8dff] bg-[#1b2b42] text-slate-100"
                      : "border-white/10 bg-[#1b232e] text-slate-400 hover:bg-[#202a36]"
                  )}
                  onClick={() => onSetRotation(radians)}
                >
                  {degrees}°
                </button>
              );
            })}
          </div>
          <button
            type="button"
            className="mt-1.5 flex h-7 w-full items-center justify-center gap-1.5 rounded border border-white/10 bg-[#1b232e] text-[10px] text-slate-400 hover:bg-[#202a36]"
            onClick={onRotate}
          >
            <RotateCw className="h-3 w-3" />
            旋转 90°
          </button>
          <DimensionField
            label="角度"
            value={Math.round((normalized * 180) / Math.PI)}
            min={0}
            max={359}
            unit="°"
            onFocus={onBeginEdit}
            onCommit={(value) =>
              onUpdate({ rotation: (value * Math.PI) / 180 })
            }
          />
        </InspectorSection>

        <ArrayControls onArray={onArray} />

        {item.catalogId !== "imported" && (
          <InspectorSection title="颜色">
            <div className="grid grid-cols-4 gap-1.5">
              {ITEM_FINISHES.map((finish) => {
                const active =
                  finish.color.toLowerCase() === item.color.toLowerCase();
                return (
                  <button
                    key={finish.id}
                    type="button"
                    title={finish.name}
                    className={cn(
                      "h-7 rounded border",
                      active
                        ? "border-[#8fc0ff] ring-1 ring-[#4c8dff]"
                        : "border-white/10 hover:border-white/30"
                    )}
                    style={{
                      background: `linear-gradient(135deg, ${finish.color}, ${finish.accent})`,
                    }}
                    onClick={() => {
                      onBeginEdit();
                      onUpdate({ color: finish.color, accent: finish.accent });
                    }}
                  />
                );
              })}
            </div>
          </InspectorSection>
        )}

        {item.catalogId === "imported" && (
          <div className="mt-4 rounded border border-white/10 bg-[#111a24] p-2 text-[10px] leading-5 text-slate-500">
            导入的 GLB 使用模型自带材质；可调整位置、尺寸和朝向，模型会按新尺寸缩放。
          </div>
        )}

        <div className="mt-4 grid grid-cols-2 gap-1.5">
          <button
            type="button"
            className="flex h-8 items-center justify-center gap-1.5 rounded border border-white/10 bg-[#1b232e] text-[10px] text-slate-300 hover:bg-[#202a36]"
            onClick={onDuplicate}
          >
            <Copy className="h-3 w-3" />
            复制
          </button>
          <button
            type="button"
            className="flex h-8 items-center justify-center gap-1.5 rounded border border-red-400/20 bg-red-400/10 text-[10px] text-red-300 hover:bg-red-400/20"
            onClick={onDelete}
          >
            <Trash2 className="h-3 w-3" />
            删除
          </button>
        </div>

        <div className="mt-3 rounded border border-white/10 bg-[#111a24] p-2 text-[10px] leading-5 text-slate-500">
          拖动家具可移动；`R` 旋转 90°；`Ctrl/⌘ + D` 复制；`Delete` 删除。
        </div>
      </div>
    </aside>
  );
}

function OpeningInspectorPanel({
  opening,
  wall,
  floorHeightMm,
  onUpdate,
  onBeginEdit,
  onCenter,
  onDelete,
  onClose,
}: {
  opening: VfOpening;
  wall: VfWall;
  floorHeightMm: number;
  onUpdate: (
    patch: Partial<
      Pick<
        VfOpening,
        "width" | "height" | "sill" | "offset" | "hinge" | "swing" | "frame" | "mullions" | "style"
      >
    >
  ) => void;
  onBeginEdit: () => void;
  onCenter: () => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const lengthMm = Math.max(0, Math.round(unitsToMm(wallLength(wall))));
  const widthMm = Math.round(unitsToMm(opening.width));
  const heightMm = Math.round(unitsToMm(opening.height));
  const sillMm = Math.round(unitsToMm(opening.sill));
  const offsetMm = Math.round(unitsToMm(opening.offset));
  const maxWidth = Math.max(300, lengthMm - 20);
  const maxHeight = Math.max(300, floorHeightMm - sillMm);
  const maxSill = Math.max(0, floorHeightMm - heightMm);
  const hasFrame = opening.frame !== false;
  const mullions = Math.max(0, Math.min(4, opening.mullions ?? 0));
  const doorStyle =
    opening.style === "double" || opening.style === "sliding"
      ? opening.style
      : "single";
  const windowStyle =
    opening.style === "sliding" || opening.style === "fixed"
      ? opening.style
      : "casement";

  return (
    <aside className="flex w-[240px] shrink-0 flex-col border-l border-white/5 bg-[#141920]">
      <div className="flex h-10 shrink-0 items-center justify-between border-b border-white/5 px-3">
        <span className="text-xs font-medium text-slate-200">门窗属性</span>
        <button
          type="button"
          className="text-slate-500 hover:text-slate-200"
          title="返回楼层属性"
          onClick={onClose}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="flex-1 overflow-auto p-3">
        <div className="flex items-center gap-2.5 rounded border border-white/10 bg-[#1b232e] p-2.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-[#223047] text-[#9cc4ff]">
            {opening.kind === "door" ? (
              <DoorOpen className="h-5 w-5" />
            ) : (
              <Square className="h-5 w-5" />
            )}
          </span>
          <span className="min-w-0">
            <span className="block text-[11px] font-medium text-slate-200">
              {opening.kind === "door" ? "门" : "窗"}
            </span>
            <span className="mt-0.5 block text-[9px] text-slate-500">
              墙长 {lengthMm} mm · 宽 {widthMm} mm
            </span>
          </span>
        </div>

        <InspectorSection title="位置">
          <DimensionField
            label="墙内位置"
            value={offsetMm}
            min={Math.round(widthMm / 2)}
            max={Math.max(Math.round(widthMm / 2), lengthMm - widthMm / 2)}
            onFocus={onBeginEdit}
            onCommit={(value) => onUpdate({ offset: mmToUnits(value) })}
          />
          <div className="flex h-7 items-center justify-between rounded border border-white/10 bg-[#1b232e] px-2 text-[10px] text-slate-500">
            <span>墙长</span>
            <span className="text-slate-300">{lengthMm} mm</span>
          </div>
          <button
            type="button"
            className="flex h-7 w-full items-center justify-center rounded border border-white/10 bg-[#1b232e] text-[10px] text-slate-400 hover:bg-[#202a36]"
            onClick={onCenter}
          >
            居中
          </button>
        </InspectorSection>

        <InspectorSection title="尺寸">
          <DimensionField
            label="宽度"
            value={widthMm}
            min={300}
            max={maxWidth}
            onFocus={onBeginEdit}
            onCommit={(value) => onUpdate({ width: mmToUnits(value) })}
          />
          <DimensionField
            label="高度"
            value={heightMm}
            min={300}
            max={maxHeight}
            onFocus={onBeginEdit}
            onCommit={(value) => onUpdate({ height: mmToUnits(value) })}
          />
          <DimensionField
            label={opening.kind === "window" ? "窗台高" : "门槛高"}
            value={sillMm}
            min={0}
            max={maxSill}
            onFocus={onBeginEdit}
            onCommit={(value) => onUpdate({ sill: mmToUnits(value) })}
          />
        </InspectorSection>

        {opening.kind === "door" && (
          <InspectorSection title="开启方式">
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  ["single", "单开"],
                  ["double", "双开"],
                  ["sliding", "推拉"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className={cn(
                    "h-7 rounded border text-[10px]",
                    doorStyle === value
                      ? "border-[#4c8dff] bg-[#1b2b42] text-slate-100"
                      : "border-white/10 bg-[#1b232e] text-slate-400 hover:bg-[#202a36]"
                  )}
                  onClick={() => {
                    onBeginEdit();
                    onUpdate({ style: value });
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            {doorStyle === "single" && (
              <div className="grid grid-cols-2 gap-1.5">
                {(["start", "end"] as const).map((hinge) => {
                  const active = (opening.hinge ?? "start") === hinge;
                  return (
                    <button
                      key={hinge}
                      type="button"
                      className={cn(
                        "h-7 rounded border text-[10px]",
                        active
                          ? "border-[#4c8dff] bg-[#1b2b42] text-slate-100"
                          : "border-white/10 bg-[#1b232e] text-slate-400 hover:bg-[#202a36]"
                      )}
                      onClick={() => {
                        onBeginEdit();
                        onUpdate({ hinge });
                      }}
                    >
                      {hinge === "start" ? "左开" : "右开"}
                    </button>
                  );
                })}
              </div>
            )}
            {doorStyle !== "sliding" && (
              <div className="grid grid-cols-2 gap-1.5">
                {(["in", "out"] as const).map((swing) => {
                  const active = (opening.swing ?? "in") === swing;
                  return (
                    <button
                      key={swing}
                      type="button"
                      className={cn(
                        "h-7 rounded border text-[10px]",
                        active
                          ? "border-[#4c8dff] bg-[#1b2b42] text-slate-100"
                          : "border-white/10 bg-[#1b232e] text-slate-400 hover:bg-[#202a36]"
                      )}
                      onClick={() => {
                        onBeginEdit();
                        onUpdate({ swing });
                      }}
                    >
                      {swing === "in" ? "内开" : "外开"}
                    </button>
                  );
                })}
              </div>
            )}
          </InspectorSection>
        )}

        <InspectorSection title="样式">
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              className={cn(
                "h-7 rounded border text-[10px]",
                hasFrame
                  ? "border-[#4c8dff] bg-[#1b2b42] text-slate-100"
                  : "border-white/10 bg-[#1b232e] text-slate-400 hover:bg-[#202a36]"
              )}
              onClick={() => {
                onBeginEdit();
                onUpdate({ frame: true });
              }}
            >
              {opening.kind === "door" ? "有门套" : "有窗框"}
            </button>
            <button
              type="button"
              className={cn(
                "h-7 rounded border text-[10px]",
                !hasFrame
                  ? "border-[#4c8dff] bg-[#1b2b42] text-slate-100"
                  : "border-white/10 bg-[#1b232e] text-slate-400 hover:bg-[#202a36]"
              )}
              onClick={() => {
                onBeginEdit();
                onUpdate({ frame: false });
              }}
            >
              无框
            </button>
          </div>
          {opening.kind === "window" && (
            <>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    ["casement", "平开"],
                    ["sliding", "推拉"],
                    ["fixed", "固定"],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    className={cn(
                      "h-7 rounded border text-[10px]",
                      windowStyle === value
                        ? "border-[#4c8dff] bg-[#1b2b42] text-slate-100"
                        : "border-white/10 bg-[#1b232e] text-slate-400 hover:bg-[#202a36]"
                    )}
                    onClick={() => {
                      onBeginEdit();
                      onUpdate({ style: value });
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="mt-1 flex items-center justify-between text-[10px] text-slate-500">
                <span>竖向分格</span>
                <span className="text-slate-400">{mullions}</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {[0, 1, 2, 3].map((count) => (
                  <button
                    key={count}
                    type="button"
                    className={cn(
                      "h-7 rounded border text-[10px]",
                      mullions === count
                        ? "border-[#4c8dff] bg-[#1b2b42] text-slate-100"
                        : "border-white/10 bg-[#1b232e] text-slate-400 hover:bg-[#202a36]"
                    )}
                    onClick={() => {
                      onBeginEdit();
                      onUpdate({ mullions: count });
                    }}
                  >
                    {count}
                  </button>
                ))}
              </div>
            </>
          )}
        </InspectorSection>

        <div className="mt-4 rounded border border-white/10 bg-[#111a24] p-2 text-[10px] leading-5 text-slate-500">
          修改会实时更新 2D 洞口和 3D 门窗；超出墙体或层高时会自动收边。
        </div>

        <button
          type="button"
          className="mt-3 flex h-8 w-full items-center justify-center gap-1.5 rounded border border-red-400/20 bg-red-400/10 text-[10px] text-red-300 hover:bg-red-400/20"
          onClick={onDelete}
        >
          <Trash2 className="h-3 w-3" />
          删除门窗
        </button>
      </div>
    </aside>
  );
}

function WallInspectorPanel({
  wall,
  defaultThicknessMm,
  defaultHeightMm,
  onUpdate,
  onBeginEdit,
  onReset,
  onDelete,
  onClose,
}: {
  wall: VfWall;
  defaultThicknessMm: number;
  defaultHeightMm: number;
  onUpdate: (patch: {
    thickness?: number;
    height?: number;
    materialId?: VfMaterialId;
  }) => void;
  onBeginEdit: () => void;
  onReset: () => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const lengthMm = Math.round(unitsToMm(wallLength(wall)));
  const thicknessMm = wall.thickness
    ? Math.round(unitsToMm(wall.thickness))
    : defaultThicknessMm;
  const heightMm = wall.height
    ? Math.round(unitsToMm(wall.height))
    : defaultHeightMm;

  return (
    <aside className="flex w-[240px] shrink-0 flex-col border-l border-white/5 bg-[#141920]">
      <div className="flex h-10 shrink-0 items-center justify-between border-b border-white/5 px-3">
        <span className="text-xs font-medium text-slate-200">墙体属性</span>
        <button
          type="button"
          className="text-slate-500 hover:text-slate-200"
          title="返回楼层属性"
          onClick={onClose}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="flex-1 overflow-auto p-3">
        <div className="flex items-center gap-2.5 rounded border border-white/10 bg-[#1b232e] p-2.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-[#223047] text-[#9cc4ff]">
            <Minus className="h-5 w-5" />
          </span>
          <span className="min-w-0">
            <span className="block text-[11px] font-medium text-slate-200">
              墙体
            </span>
            <span className="mt-0.5 block text-[9px] text-slate-500">
              长 {lengthMm} mm · 厚 {thicknessMm} mm
            </span>
          </span>
        </div>

        <InspectorSection title="尺寸">
          <div className="flex h-7 items-center justify-between rounded border border-white/10 bg-[#1b232e] px-2 text-[10px] text-slate-500">
            <span>墙长</span>
            <span className="text-slate-300">{lengthMm} mm</span>
          </div>
          <DimensionField
            label="墙厚"
            value={thicknessMm}
            min={60}
            max={600}
            onFocus={onBeginEdit}
            onCommit={(value) => onUpdate({ thickness: mmToUnits(value) })}
          />
          <DimensionField
            label="墙高"
            value={heightMm}
            min={1000}
            max={6000}
            onFocus={onBeginEdit}
            onCommit={(value) => onUpdate({ height: mmToUnits(value) })}
          />
        </InspectorSection>

        <InspectorSection title="墙面材质">
          <label className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
            <span className="truncate">材质</span>
            <select
              className="h-7 w-[120px] rounded border border-white/10 bg-[#1b232e] px-1.5 text-[10px] text-slate-200 outline-none"
              value={wall.materialId ?? ""}
              onChange={(event) => {
                onBeginEdit();
                const value = event.target.value;
                onUpdate({
                  materialId: value ? (value as VfMaterialId) : undefined,
                });
              }}
            >
              <option value="">跟随楼层</option>
              {MATERIALS.map((material) => (
                <option key={material.id} value={material.id}>
                  {material.name}
                </option>
              ))}
            </select>
          </label>
          <div className="text-[9px] leading-4 text-slate-600">
            未单独设置时使用楼层墙面材质。
          </div>
        </InspectorSection>

        <button
          type="button"
          className="mt-4 flex h-7 w-full items-center justify-center rounded border border-white/10 bg-[#1b232e] text-[10px] text-slate-400 hover:bg-[#202a36]"
          onClick={onReset}
        >
          恢复楼层默认
        </button>

        <button
          type="button"
          className="mt-2 flex h-8 w-full items-center justify-center gap-1.5 rounded border border-red-400/20 bg-red-400/10 text-[10px] text-red-300 hover:bg-red-400/20"
          onClick={onDelete}
        >
          <Trash2 className="h-3 w-3" />
          删除墙体
        </button>
      </div>
    </aside>
  );
}

function InspectorSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="mt-4">
      <div className="mb-1.5 flex items-center justify-between text-[10px] text-slate-500">
        <span>{title}</span>
        <ChevronUp className="h-3 w-3" />
      </div>
      <div className="space-y-1.5">{children}</div>
    </div>
  );
}

function DimensionField({
  label,
  value,
  min,
  max,
  unit = "mm",
  onFocus,
  onCommit,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  unit?: string;
  onFocus: () => void;
  onCommit: (value: number) => boolean | void;
}) {
  const [text, setText] = useState(String(Math.round(value)));
  useEffect(() => {
    setText(String(Math.round(value)));
  }, [value]);
  const commit = () => {
    const parsed = Number(text);
    if (!Number.isFinite(parsed)) {
      setText(String(Math.round(value)));
      return;
    }
    const clamped = Math.min(max, Math.max(min, parsed));
    setText(String(Math.round(clamped)));
    const accepted = onCommit(clamped);
    if (accepted === false) {
      setText(String(Math.round(value)));
    }
  };
  return (
    <label className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
      <span className="truncate">{label}</span>
      <span className="flex h-7 w-[112px] items-center rounded border border-white/10 bg-[#1b232e] px-2">
        <input
          className="min-w-0 flex-1 bg-transparent text-right text-[10px] text-slate-200 outline-none"
          value={text}
          inputMode="numeric"
          onFocus={onFocus}
          onChange={(event) => setText(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
          }}
        />
        <span className="ml-1 text-[9px] text-slate-500">{unit}</span>
      </span>
    </label>
  );
}

function NumberField({
  label,
  value,
  unit,
  onChange,
  disabled,
}: {
  label: string;
  value: string;
  unit: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  return (
    <label className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
      <span className="truncate">{label}</span>
      <span className="flex h-7 w-[112px] items-center rounded border border-white/10 bg-[#1b232e] px-2">
        <input
          className={cn(
            "min-w-0 flex-1 bg-transparent text-right text-[10px] text-slate-200 outline-none",
            disabled && "text-slate-500"
          )}
          value={value}
          disabled={disabled}
          inputMode="numeric"
          onChange={(e) => onChange(e.target.value)}
        />
        <span className="ml-1 text-[9px] text-slate-500">{unit}</span>
      </span>
    </label>
  );
}

function MaterialSelect({
  label,
  value,
  onChange,
}: {
  label: string;
  value: VfMaterialId;
  onChange: (id: VfMaterialId) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
      <span className="truncate">{label}</span>
      <select
        className="h-7 w-[120px] rounded border border-white/10 bg-[#1b232e] px-1.5 text-[10px] text-slate-200 outline-none"
        value={value}
        onChange={(event) => onChange(event.target.value as VfMaterialId)}
      >
        {MATERIALS.map((material) => (
          <option key={material.id} value={material.id}>
            {material.name}
          </option>
        ))}
      </select>
    </label>
  );
}

function EnvSlider({
  label,
  value,
  min,
  max,
  step,
  unit = "",
  decimals = 2,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  decimals?: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="flex items-center gap-2 text-[10px] text-slate-400">
      <span className="w-10 shrink-0">{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-1 flex-1 accent-[#4c8dff]"
      />
      <span className="w-8 text-right text-[9px] text-slate-500">
        {value.toFixed(decimals)}
        {unit}
      </span>
    </label>
  );
}

function RangeField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="flex items-center gap-2 text-[10px] text-slate-400">
      <span className="w-8 shrink-0">{label}</span>
      <input
        type="range"
        min={0}
        max={100}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-1 flex-1 accent-[#4c8dff]"
      />
      <span className="w-8 text-right text-[9px] text-slate-500">{value}%</span>
    </label>
  );
}

function DesignBottomBar({
  viewMode,
  onViewMode,
  zoom,
  onZoom,
  onFitZoom,
  floorName,
  onOpenDisplay,
  onDuplicate,
  canDuplicate,
  onOpenHelp,
}: {
  viewMode: "2d" | "3d";
  onViewMode: (mode: "2d" | "3d") => void;
  zoom: number;
  onZoom: (zoom: number) => void;
  onFitZoom: () => void;
  floorName: string;
  onOpenDisplay: () => void;
  onDuplicate: () => void;
  canDuplicate: boolean;
  onOpenHelp: () => void;
}) {
  return (
    <footer className="flex h-10 shrink-0 items-center gap-2 border-t border-white/5 bg-[#0d131a] px-3 text-[10px] text-slate-400">
      <span className="flex h-6 items-center gap-1 rounded bg-[#202a36] px-2 text-slate-300">
        <Layers className="h-3 w-3" />
        {floorName}
      </span>
      <div className="mx-1 h-4 w-px bg-white/10" />
      <div className="flex items-center gap-0.5 rounded bg-[#0b121a] p-0.5">
        <button
          type="button"
          className={cn(
            "rounded px-2 py-1 text-[10px]",
            viewMode === "2d"
              ? "bg-[#238dfa] text-white"
              : "text-slate-400 hover:text-slate-200"
          )}
          onClick={() => onViewMode("2d")}
        >
          2D
        </button>
        <button
          type="button"
          className={cn(
            "rounded px-2 py-1 text-[10px]",
            viewMode === "3d"
              ? "bg-[#238dfa] text-white"
              : "text-slate-400 hover:text-slate-200"
          )}
          onClick={() => onViewMode("3d")}
        >
          3D
        </button>
      </div>
      <button
        type="button"
        className="flex h-6 w-6 items-center justify-center rounded hover:bg-white/10"
        title="显示控制"
        onClick={onOpenDisplay}
      >
        <Eye className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        className={cn(
          "flex h-6 w-6 items-center justify-center rounded hover:bg-white/10",
          !canDuplicate && "cursor-default opacity-40 hover:bg-transparent"
        )}
        title="复制选中家具"
        onClick={canDuplicate ? onDuplicate : undefined}
        disabled={!canDuplicate}
      >
        <Copy className="h-3.5 w-3.5" />
      </button>

      <div className="flex flex-1 items-center justify-end gap-1">
        <button
          type="button"
          className="flex h-6 w-6 items-center justify-center rounded hover:bg-white/10"
          title="缩小"
          onClick={() => onZoom(Math.max(0.1, Math.round((zoom - 0.1) * 10) / 10))}
        >
          <ZoomOut className="h-3.5 w-3.5" />
        </button>
        <span className="w-10 text-center text-[10px] text-slate-500">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          className="flex h-6 w-6 items-center justify-center rounded hover:bg-white/10"
          title="放大"
          onClick={() => onZoom(Math.min(4, Math.round((zoom + 0.1) * 10) / 10))}
        >
          <ZoomIn className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          className="flex h-6 w-6 items-center justify-center rounded hover:bg-white/10"
          title="适配画布"
          onClick={onFitZoom}
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          className="ml-2 flex h-6 items-center gap-1 rounded px-2 text-[10px] text-slate-500 hover:bg-white/10 hover:text-slate-300"
          onClick={onOpenHelp}
        >
          <CircleHelp className="h-3.5 w-3.5" />
          帮助
        </button>
      </div>
    </footer>
  );
}

function DesignModal({
  title,
  subtitle,
  onClose,
  children,
  width = "max-w-[520px]",
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  width?: string;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-auto bg-black/45 px-4 py-16"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className={cn(
          "w-full overflow-hidden rounded-xl border border-white/10 bg-[#141920] text-slate-200 shadow-2xl",
          width
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/5 px-4 py-3">
          <div>
            <div className="text-sm font-semibold">{title}</div>
            {subtitle && (
              <div className="mt-0.5 text-[11px] text-slate-500">{subtitle}</div>
            )}
          </div>
          <button
            type="button"
            className="rounded p-1 text-slate-500 hover:bg-white/10 hover:text-slate-300"
            title="关闭"
            onClick={onClose}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-[70vh] overflow-auto p-4">{children}</div>
      </div>
    </div>
  );
}

function DesignSearchDialog({
  project,
  query,
  onQuery,
  onClose,
  onSelectWall,
  onSelectItem,
  onSelectOpening,
  onSelectLight,
  onSelectCamera,
  onAction,
}: {
  project: VfProject;
  query: string;
  onQuery: (value: string) => void;
  onClose: () => void;
  onSelectWall: (id: string) => void;
  onSelectItem: (id: string) => void;
  onSelectOpening: (id: string) => void;
  onSelectLight: (id: string) => void;
  onSelectCamera: () => void;
  onAction: (
    action: "render" | "export" | "help" | "settings" | "brush"
  ) => void;
}) {
  const keyword = query.trim().toLowerCase();
  const match = (value: string) =>
    !keyword || value.toLowerCase().includes(keyword);
  const walls = project.walls
    .map((wall, index) => ({ wall, index }))
    .filter(({ wall, index }) =>
      match(`墙体 ${index + 1} 墙 ${Math.round(unitsToMm(wallLength(wall)))} mm`)
    )
    .slice(0, 6);
  const items = project.items.filter((item) => match(item.name)).slice(0, 6);
  const rooms = project.rooms.filter((room) => match(room.name)).slice(0, 4);
  const openings = project.openings
    .filter((opening) =>
      match(`${opening.kind === "door" ? "门" : "窗"} ${opening.width}`)
    )
    .slice(0, 4);
  const lights = project.lights.filter((light) => match(light.name)).slice(0, 4);
  const cameras = project.cameras.filter((camera) => match(camera.name)).slice(0, 4);
  const hasResults =
    walls.length + items.length + rooms.length + openings.length + lights.length + cameras.length >
    0;

  return (
    <DesignModal
      title="搜索方案内容"
      subtitle="搜索墙体、家具、房间、门窗、灯光和相机"
      onClose={onClose}
      width="max-w-[620px]"
    >
      <label className="flex h-9 items-center gap-2 rounded border border-white/10 bg-[#0e151d] px-3 text-slate-400">
        <Search className="h-4 w-4" />
        <input
          autoFocus
          className="h-8 flex-1 bg-transparent text-xs text-slate-200 outline-none placeholder:text-slate-500"
          placeholder="输入名称或尺寸，例如「沙发」「3000 mm」"
          value={query}
          onChange={(event) => onQuery(event.target.value)}
        />
      </label>

      <div className="mt-3 space-y-3">
        {!keyword && (
          <div>
            <div className="mb-1 text-[10px] font-medium text-slate-500">
              快捷操作
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { key: "render" as const, label: "渲染出图" },
                { key: "export" as const, label: "导出工程包" },
                { key: "brush" as const, label: "材质刷" },
                { key: "settings" as const, label: "设计器设置" },
                { key: "help" as const, label: "快捷键帮助" },
              ].map((action) => (
                <button
                  key={action.key}
                  type="button"
                  className="rounded border border-white/10 bg-[#1b232e] px-2 py-2 text-left text-[11px] text-slate-300 hover:bg-[#202a36]"
                  onClick={() => onAction(action.key)}
                >
                  {action.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {rooms.length > 0 && (
          <div>
            <div className="mb-1 text-[10px] font-medium text-slate-500">房间</div>
            {rooms.map((room) => (
              <button
                key={room.id}
                type="button"
                className="flex w-full items-center justify-between gap-2 rounded px-2 py-1.5 text-left text-[11px] text-slate-300 hover:bg-white/5"
                onClick={() => {
                  const wallId = room.wallIds[0];
                  if (wallId) onSelectWall(wallId);
                }}
              >
                <span className="truncate">{room.name}</span>
                <span className="text-[10px] text-slate-500">
                  {formatArea(room.areaMm2)}
                </span>
              </button>
            ))}
          </div>
        )}

        {walls.length > 0 && (
          <div>
            <div className="mb-1 text-[10px] font-medium text-slate-500">墙体</div>
            {walls.map(({ wall, index }) => (
              <button
                key={wall.id}
                type="button"
                className="flex w-full items-center justify-between gap-2 rounded px-2 py-1.5 text-left text-[11px] text-slate-300 hover:bg-white/5"
                onClick={() => onSelectWall(wall.id)}
              >
                <span>墙体 {index + 1}</span>
                <span className="text-[10px] text-slate-500">
                  {Math.round(unitsToMm(wallLength(wall)))} mm
                </span>
              </button>
            ))}
          </div>
        )}

        {items.length > 0 && (
          <div>
            <div className="mb-1 text-[10px] font-medium text-slate-500">家具与结构</div>
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                className="flex w-full items-center justify-between gap-2 rounded px-2 py-1.5 text-left text-[11px] text-slate-300 hover:bg-white/5"
                onClick={() => onSelectItem(item.id)}
              >
                <span className="truncate">{item.name}</span>
                <span className="text-[10px] text-slate-500">
                  {Math.round(unitsToMm(item.width))}×
                  {Math.round(unitsToMm(item.depth))} mm
                </span>
              </button>
            ))}
          </div>
        )}

        {openings.length > 0 && (
          <div>
            <div className="mb-1 text-[10px] font-medium text-slate-500">门窗</div>
            {openings.map((opening) => (
              <button
                key={opening.id}
                type="button"
                className="flex w-full items-center justify-between gap-2 rounded px-2 py-1.5 text-left text-[11px] text-slate-300 hover:bg-white/5"
                onClick={() => onSelectOpening(opening.id)}
              >
                <span>{opening.kind === "door" ? "门" : "窗"}</span>
                <span className="text-[10px] text-slate-500">
                  {Math.round(unitsToMm(opening.width))} mm
                </span>
              </button>
            ))}
          </div>
        )}

        {lights.length > 0 && (
          <div>
            <div className="mb-1 text-[10px] font-medium text-slate-500">灯光</div>
            {lights.map((light) => (
              <button
                key={light.id}
                type="button"
                className="flex w-full items-center justify-between gap-2 rounded px-2 py-1.5 text-left text-[11px] text-slate-300 hover:bg-white/5"
                onClick={() => onSelectLight(light.id)}
              >
                <span className="truncate">{light.name}</span>
                <span className="text-[10px] text-slate-500">
                  {light.enabled === false ? "已关闭" : "已开启"}
                </span>
              </button>
            ))}
          </div>
        )}

        {cameras.length > 0 && (
          <div>
            <div className="mb-1 text-[10px] font-medium text-slate-500">相机</div>
            {cameras.map((camera) => (
              <button
                key={camera.id}
                type="button"
                className="flex w-full items-center justify-between gap-2 rounded px-2 py-1.5 text-left text-[11px] text-slate-300 hover:bg-white/5"
                onClick={onSelectCamera}
              >
                <span className="truncate">{camera.name}</span>
                <span className="text-[10px] text-slate-500">3D 机位</span>
              </button>
            ))}
          </div>
        )}

        {keyword && !hasResults && (
          <div className="py-8 text-center text-xs text-slate-500">
            没有匹配「{query}」的内容
          </div>
        )}
      </div>
    </DesignModal>
  );
}

function DesignHelpDialog({
  onClose,
  onOpenWorkbench,
}: {
  onClose: () => void;
  onOpenWorkbench: () => void;
}) {
  const shortcuts = [
    ["Ctrl / ⌘ + A", "全选家具"],
    ["Ctrl / ⌘ + G", "成组选中家具"],
    ["Ctrl / ⌘ + Shift + G", "解散家具组"],
    ["Ctrl / ⌘ + D", "复制选中家具"],
    ["R", "旋转选中家具 90°"],
    ["Delete / Backspace", "删除当前选择"],
    ["Esc", "取消选择、退出当前工具/材质刷"],
  ];
  return (
    <DesignModal
      title="设计器帮助"
      subtitle="快捷键、绘图方式与本地保存"
      onClose={onClose}
    >
      <div className="space-y-4 text-[11px] leading-5 text-slate-400">
        <div className="rounded border border-white/10 bg-[#1b232e] p-3">
          <div className="mb-1 text-xs font-medium text-slate-200">视图操作</div>
          2D 画布：左键选择或框选，中键拖动平移，滚轮以光标为中心缩放。
          <br />
          3D 视图：左键仅选择，中键拖动平移，右键拖动旋转，滚轮缩放。
        </div>
        <div className="rounded border border-white/10 bg-[#1b232e] p-3">
          <div className="mb-1 text-xs font-medium text-slate-200">绘图</div>
          直墙拖拽绘制；弧墙拖拽生成半圆，按住 Shift 反向；矩形墙拖拽出四段墙；异形墙连续点击节点，双击闭合并生成墙体。
          柱、梁、楼梯从左侧「结构」添加到户型中心，再拖动或旋转。
        </div>
        <div className="rounded border border-white/10 bg-[#1b232e] p-3">
          <div className="mb-2 text-xs font-medium text-slate-200">快捷键</div>
          <div className="space-y-1">
            {shortcuts.map(([keys, action]) => (
              <div key={keys} className="flex items-center justify-between gap-3">
                <span className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                  {keys}
                </span>
                <span className="text-slate-400">{action}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded border border-white/10 bg-[#1b232e] p-3">
          方案会自动保存到当前浏览器。清理站点数据会丢失方案，请在「我的方案」导出工程包备份。
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            className="rounded border border-white/10 px-3 py-1.5 text-[11px] text-slate-300 hover:bg-white/5"
            onClick={onOpenWorkbench}
          >
            打开工作台帮助中心
          </button>
          <button
            type="button"
            className="rounded bg-[#2f6bff] px-3 py-1.5 text-[11px] text-white hover:bg-[#245ae0]"
            onClick={onClose}
          >
            知道了
          </button>
        </div>
      </div>
    </DesignModal>
  );
}

function SettingRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-3 rounded border border-white/10 bg-[#1b232e] px-2.5 py-2 text-[11px] text-slate-300">
      <span className="flex flex-col">
        <span>{label}</span>
        {hint && <span className="text-[10px] text-slate-500">{hint}</span>}
      </span>
      <input
        type="checkbox"
        className="h-3.5 w-3.5 accent-[#4c8dff]"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
    </label>
  );
}

function DesignSettingsDialog({
  project,
  showDimensions,
  showCeiling,
  showFurniture,
  showLights,
  showRooms,
  onToggleDimensions,
  onToggleCeiling,
  onToggleFurniture,
  onToggleLights,
  onToggleRooms,
  onUpdateMeta,
  onClose,
}: {
  project: VfProject;
  showDimensions: boolean;
  showCeiling: boolean;
  showFurniture: boolean;
  showLights: boolean;
  showRooms: boolean;
  onToggleDimensions: (value: boolean) => void;
  onToggleCeiling: (value: boolean) => void;
  onToggleFurniture: (value: boolean) => void;
  onToggleLights: (value: boolean) => void;
  onToggleRooms: (value: boolean) => void;
  onUpdateMeta: (patch: Partial<VfProject["meta"]>) => void;
  onClose: () => void;
}) {
  return (
    <DesignModal
      title="设计器设置"
      subtitle="显示、楼层与渲染参数，修改立即生效"
      onClose={onClose}
    >
      <div className="space-y-4">
        <div>
          <div className="mb-1.5 text-[10px] font-medium text-slate-500">
            2D 显示
          </div>
          <div className="space-y-1.5">
            <SettingRow label="尺寸标注" checked={showDimensions} onChange={onToggleDimensions} />
            <SettingRow label="家具与结构" checked={showFurniture} onChange={onToggleFurniture} />
            <SettingRow label="灯光" checked={showLights} onChange={onToggleLights} />
            <SettingRow label="房间填充与名称" checked={showRooms} onChange={onToggleRooms} />
          </div>
        </div>

        <div>
          <div className="mb-1.5 text-[10px] font-medium text-slate-500">3D</div>
          <SettingRow label="显示吊顶" checked={showCeiling} onChange={onToggleCeiling} />
          <label className="mt-1.5 flex items-center justify-between gap-3 rounded border border-white/10 bg-[#1b232e] px-2.5 py-2 text-[11px] text-slate-300">
            <span>渲染质量</span>
            <select
              className="h-7 rounded border border-white/10 bg-[#0e151d] px-1.5 text-[10px] text-slate-300 outline-none"
              value={project.meta.renderQuality}
              onChange={(event) =>
                onUpdateMeta({
                  renderQuality: event.target.value as "low" | "medium" | "high",
                })
              }
            >
              <option value="low">低</option>
              <option value="medium">中</option>
              <option value="high">高</option>
            </select>
          </label>
        </div>

        <div>
          <div className="mb-1.5 text-[10px] font-medium text-slate-500">
            楼层
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-[10px] text-slate-500">
              层高（mm）
              <input
                type="number"
                min={2000}
                max={6000}
                step={100}
                className="mt-1 h-8 w-full rounded border border-white/10 bg-[#1b232e] px-2 text-[11px] text-slate-200 outline-none focus:border-[#4c8dff]"
                value={project.meta.floorHeight}
                onChange={(event) =>
                  onUpdateMeta({ floorHeight: Number(event.target.value) || 2800 })
                }
              />
            </label>
            <label className="text-[10px] text-slate-500">
              默认墙厚（mm）
              <input
                type="number"
                min={60}
                max={400}
                step={10}
                className="mt-1 h-8 w-full rounded border border-white/10 bg-[#1b232e] px-2 text-[11px] text-slate-200 outline-none focus:border-[#4c8dff]"
                value={project.meta.wallThickness}
                onChange={(event) =>
                  onUpdateMeta({ wallThickness: Number(event.target.value) || 120 })
                }
              />
            </label>
          </div>
          <SettingRow
            label="家具碰撞"
            hint="移动或旋转时阻止新增重叠；结构梁、彩钢板与观察窗/传递窗嵌墙组合不参与碰撞"
            checked={project.meta.collisionEnabled}
            onChange={(value) => onUpdateMeta({ collisionEnabled: value })}
          />
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            className="rounded bg-[#2f6bff] px-3 py-1.5 text-[11px] text-white hover:bg-[#245ae0]"
            onClick={onClose}
          >
            完成
          </button>
        </div>
      </div>
    </DesignModal>
  );
}

function DesignDisplayDialog({
  showDimensions,
  showFurniture,
  showLights,
  showRooms,
  onToggleDimensions,
  onToggleFurniture,
  onToggleLights,
  onToggleRooms,
  onClose,
}: {
  showDimensions: boolean;
  showFurniture: boolean;
  showLights: boolean;
  showRooms: boolean;
  onToggleDimensions: (value: boolean) => void;
  onToggleFurniture: (value: boolean) => void;
  onToggleLights: (value: boolean) => void;
  onToggleRooms: (value: boolean) => void;
  onClose: () => void;
}) {
  return (
    <DesignModal
      title="显示控制"
      subtitle="只影响 2D 视图；3D 场景仍按完整方案渲染"
      onClose={onClose}
      width="max-w-[360px]"
    >
      <div className="space-y-1.5">
        <SettingRow label="尺寸标注" checked={showDimensions} onChange={onToggleDimensions} />
        <SettingRow label="家具与结构" checked={showFurniture} onChange={onToggleFurniture} />
        <SettingRow label="灯光" checked={showLights} onChange={onToggleLights} />
        <SettingRow label="房间填充与名称" checked={showRooms} onChange={onToggleRooms} />
      </div>
      <div className="mt-3 flex justify-end">
        <button
          type="button"
          className="rounded bg-[#2f6bff] px-3 py-1.5 text-[11px] text-white hover:bg-[#245ae0]"
          onClick={onClose}
        >
          完成
        </button>
      </div>
    </DesignModal>
  );
}

function EmptySceneCube() {
  return (
    <svg
      width="80"
      height="64"
      viewBox="0 0 80 64"
      fill="none"
      className="drop-shadow-[0_0_18px_rgba(110,168,255,0.35)]"
    >
      <defs>
        <linearGradient id="vf-cube-top" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f4f8ff" />
          <stop offset="100%" stopColor="#b7d4ff" />
        </linearGradient>
        <linearGradient id="vf-cube-left" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#9cc3ff" />
          <stop offset="100%" stopColor="#5b8cff" />
        </linearGradient>
        <linearGradient id="vf-cube-right" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7aa9ff" />
          <stop offset="100%" stopColor="#2f6bff" />
        </linearGradient>
      </defs>
      <g transform="translate(26 0)">
        <polygon points="14,0 28,8 14,16 0,8" fill="url(#vf-cube-top)" />
        <polygon points="0,8 14,16 14,32 0,24" fill="url(#vf-cube-left)" />
        <polygon points="28,8 14,16 14,32 28,24" fill="url(#vf-cube-right)" />
      </g>
      <g transform="translate(0 22)">
        <polygon points="14,0 28,8 14,16 0,8" fill="url(#vf-cube-top)" />
        <polygon points="0,8 14,16 14,32 0,24" fill="url(#vf-cube-left)" />
        <polygon points="28,8 14,16 14,32 28,24" fill="url(#vf-cube-right)" />
      </g>
      <g transform="translate(52 22)">
        <polygon points="14,0 28,8 14,16 0,8" fill="url(#vf-cube-top)" />
        <polygon points="0,8 14,16 14,32 0,24" fill="url(#vf-cube-left)" />
        <polygon points="28,8 14,16 14,32 28,24" fill="url(#vf-cube-right)" />
      </g>
    </svg>
  );
}

function CubeMark() {
  return (
    <div className="relative h-20 w-20">
      <div className="absolute left-1/2 top-2 h-10 w-10 -translate-x-1/2 rotate-45 rounded-[6px] bg-gradient-to-br from-[#dce9ff] to-[#9cc3ff] shadow-[0_0_30px_rgba(110,168,255,0.25)]" />
      <div className="absolute left-1/2 top-7 h-10 w-10 -translate-x-[90%] rotate-45 rounded-[6px] bg-gradient-to-br from-[#9cc3ff] to-[#5b8cff]" />
      <div className="absolute left-1/2 top-7 h-10 w-10 -translate-x-[10%] rotate-45 rounded-[6px] bg-gradient-to-br from-[#7aa9ff] to-[#2f6bff]" />
    </div>
  );
}
