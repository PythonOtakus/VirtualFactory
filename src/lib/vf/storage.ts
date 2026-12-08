import Dexie, { type Table } from "dexie";
import {
  createEmptyProject,
  makeId,
  COSTING_CATEGORIES,
  DEFAULT_COSTING,
  type VfAsset,
  type VfAssetRecord,
  type VfCamera,
  type VfCosting,
  type VfFloorSnapshot,
  type VfIesProfile,
  type VfItem,
  type VfLight,
  type VfOpening,
  type VfProject,
  type VfProjectKind,
  type VfWall,
} from "@/lib/vf/types";
import { withRooms } from "@/lib/vf/rooms";
import { clampOpenings } from "@/lib/vf/openings";
import { clampItemPosition } from "@/lib/vf/items";
import { mmToUnits } from "@/lib/vf/units";
import {
  DEFAULT_FINISHES,
  DEFAULT_LIGHTING,
  MATERIALS,
} from "@/lib/vf/materials";

const LEGACY_KEY = "vf.projects.v1";

class VfDatabase extends Dexie {
  projects!: Table<VfProject, string>;
  assets!: Table<VfAssetRecord, string>;

  constructor() {
    super("virtual-factory");
    this.version(1).stores({
      projects: "id, updatedAt, name",
    });
    this.version(2).stores({
      projects: "id, updatedAt, name",
      assets: "id, createdAt, name",
    });
  }
}

let database: VfDatabase | null = null;
let migration: Promise<void> | null = null;

function getDb(): VfDatabase {
  if (typeof window === "undefined") {
    throw new Error("项目存储只能在浏览器中使用");
  }
  if (!database) database = new VfDatabase();
  return database;
}

function isWall(value: unknown): value is VfWall {
  if (!value || typeof value !== "object") return false;
  const wall = value as Partial<VfWall>;
  return (
    typeof wall.id === "string" &&
    typeof wall.x1 === "number" &&
    typeof wall.y1 === "number" &&
    typeof wall.x2 === "number" &&
    typeof wall.y2 === "number"
  );
}

function normalizeWall(wall: VfWall): VfWall {
  const thickness = Number.isFinite(wall.thickness)
    ? Math.min(60, Math.max(6, Number(wall.thickness)))
    : undefined;
  const height = Number.isFinite(wall.height)
    ? Math.min(600, Math.max(100, Number(wall.height)))
    : undefined;
  const materialId =
    typeof wall.materialId === "string" &&
    MATERIALS.some((material) => material.id === wall.materialId)
      ? wall.materialId
      : undefined;
  return { ...wall, thickness, height, materialId };
}

function isOpening(value: unknown): value is VfOpening {
  if (!value || typeof value !== "object") return false;
  const opening = value as Partial<VfOpening>;
  return (
    typeof opening.id === "string" &&
    (opening.kind === "door" || opening.kind === "window") &&
    typeof opening.wallId === "string" &&
    typeof opening.offset === "number" &&
    typeof opening.width === "number" &&
    typeof opening.height === "number" &&
    typeof opening.sill === "number"
  );
}

function isItem(value: unknown): value is VfItem {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<VfItem>;
  return (
    typeof item.id === "string" &&
    typeof item.catalogId === "string" &&
    typeof item.name === "string" &&
    typeof item.x === "number" &&
    typeof item.y === "number" &&
    typeof item.rotation === "number" &&
    typeof item.width === "number" &&
    typeof item.depth === "number" &&
    typeof item.height === "number"
  );
}

function isCamera(value: unknown): value is VfCamera {
  if (!value || typeof value !== "object") return false;
  const camera = value as Partial<VfCamera>;
  const vector = (point: unknown) => {
    if (!point || typeof point !== "object") return false;
    const p = point as { x?: unknown; y?: unknown; z?: unknown };
    return (
      typeof p.x === "number" &&
      Number.isFinite(p.x) &&
      typeof p.y === "number" &&
      Number.isFinite(p.y) &&
      typeof p.z === "number" &&
      Number.isFinite(p.z)
    );
  };
  return (
    typeof camera.id === "string" &&
    typeof camera.name === "string" &&
    vector(camera.position) &&
    vector(camera.target) &&
    Number.isFinite(camera.fov)
  );
}

function normalizeCamera(camera: VfCamera): VfCamera {
  return {
    id: camera.id,
    name: camera.name.trim() || "相机",
    position: {
      x: Number(camera.position.x),
      y: Number(camera.position.y),
      z: Number(camera.position.z),
    },
    target: {
      x: Number(camera.target.x),
      y: Number(camera.target.y),
      z: Number(camera.target.z),
    },
    fov: Math.min(100, Math.max(20, Number(camera.fov))),
    twoPoint: camera.twoPoint === true,
    projection: camera.projection === "ortho" ? "ortho" : "perspective",
    zoom:
      Number.isFinite(camera.zoom) && Number(camera.zoom) > 0
        ? Number(camera.zoom)
        : 1,
    orthoSize:
      Number.isFinite(camera.orthoSize) && Number(camera.orthoSize) > 0
        ? Number(camera.orthoSize)
        : undefined,
  };
}

function isLight(value: unknown): value is VfLight {
  if (!value || typeof value !== "object") return false;
  const light = value as Partial<VfLight>;
  return (
    typeof light.id === "string" &&
    (light.kind === "point" ||
      light.kind === "spot" ||
      light.kind === "area") &&
    typeof light.name === "string" &&
    typeof light.x === "number" &&
    typeof light.y === "number" &&
    typeof light.height === "number" &&
    typeof light.intensity === "number" &&
    typeof light.color === "string"
  );
}

function normalizeIes(value: unknown): VfIesProfile | undefined {
  if (!value || typeof value !== "object") return undefined;
  const ies = value as Partial<VfIesProfile>;
  if (typeof ies.name !== "string" || !ies.name.trim()) return undefined;
  const maxCandela = Number(ies.maxCandela);
  const beamAngle = Number(ies.beamAngle);
  const fieldAngle = Number(ies.fieldAngle);
  if (
    !Number.isFinite(maxCandela) ||
    !Number.isFinite(beamAngle) ||
    !Number.isFinite(fieldAngle) ||
    maxCandela <= 0
  ) {
    return undefined;
  }
  const lumens = Number(ies.lumens);
  const watts = Number(ies.watts);
  return {
    name: ies.name.trim(),
    maxCandela: Math.min(1_000_000, maxCandela),
    beamAngle: Math.min(120, Math.max(3, beamAngle)),
    fieldAngle: Math.min(180, Math.max(8, fieldAngle)),
    ...(Number.isFinite(lumens) && lumens > 0
      ? { lumens: Math.round(lumens) }
      : {}),
    ...(Number.isFinite(watts) && watts > 0
      ? { watts: Math.round(watts * 10) / 10 }
      : {}),
  };
}

function normalizeLight(light: VfLight, floorHeight: number): VfLight {
  const kind = light.kind;
  return {
    id: light.id,
    kind,
    name:
      light.name.trim() ||
      (kind === "point" ? "点光源" : kind === "spot" ? "射灯" : "灯带"),
    x: Number(light.x),
    y: Number(light.y),
    height: Math.min(
      Math.max(10, Number(light.height) || 260),
      Math.max(10, floorHeight - 10)
    ),
    intensity: Math.min(
      2000,
      Math.max(
        0,
        Number(light.intensity) || (kind === "area" ? 8 : kind === "spot" ? 95 : 80)
      )
    ),
    color: /^#[0-9a-f]{6}$/i.test(light.color) ? light.color : "#ffd8a8",
    distance: Math.min(2000, Math.max(10, Number(light.distance) || 600)),
    angle: Math.min(120, Math.max(5, Number(light.angle) || 45)),
    penumbra: Math.min(1, Math.max(0, Number(light.penumbra) || 0.35)),
    width: Math.min(2000, Math.max(10, Number(light.width) || 120)),
    depth: Math.min(2000, Math.max(5, Number(light.depth) || 10)),
    rotation: Number.isFinite(light.rotation) ? Number(light.rotation) : 0,
    enabled: light.enabled !== false,
    group:
      typeof light.group === "string" && light.group.trim()
        ? light.group.trim()
        : undefined,
    shadow: light.shadow === true,
    ies: normalizeIes(light.ies),
  };
}

function normalizeItemParams(
  value: unknown
): VfItem["params"] | undefined {
  if (!value || typeof value !== "object") return undefined;
  const input = value as {
    doors?: unknown;
    drawers?: unknown;
    steps?: unknown;
    holeWidth?: unknown;
    holeHeight?: unknown;
    holeOffset?: unknown;
    ductLength?: unknown;
    ductInletWidth?: unknown;
    ductInletHeight?: unknown;
    ductOutletWidth?: unknown;
    ductOutletHeight?: unknown;
    ductOffsetWidth?: unknown;
    ductOffsetHeight?: unknown;
  };
  if (
    input.doors === undefined &&
    input.drawers === undefined &&
    input.steps === undefined &&
    input.holeWidth === undefined &&
    input.holeHeight === undefined &&
    input.holeOffset === undefined &&
    input.ductLength === undefined &&
    input.ductInletWidth === undefined &&
    input.ductInletHeight === undefined &&
    input.ductOutletWidth === undefined &&
    input.ductOutletHeight === undefined &&
    input.ductOffsetWidth === undefined &&
    input.ductOffsetHeight === undefined
  ) {
    return undefined;
  }
  return {
    doors: Math.round(clampNumber(input.doors, 0, 6, 2)),
    drawers: Math.round(clampNumber(input.drawers, 0, 4, 0)),
    ...(input.steps !== undefined
      ? { steps: Math.round(clampNumber(input.steps, 3, 30, 14)) }
      : {}),
    ...(input.holeWidth !== undefined
      ? { holeWidth: Math.round(clampNumber(input.holeWidth, 0, 300, 80)) }
      : {}),
    ...(input.holeHeight !== undefined
      ? { holeHeight: Math.round(clampNumber(input.holeHeight, 0, 300, 120)) }
      : {}),
    ...(input.holeOffset !== undefined
      ? { holeOffset: Math.round(clampNumber(input.holeOffset, 0, 300, 50)) }
      : {}),
    ...(input.ductLength !== undefined
      ? { ductLength: clampNumber(input.ductLength, 10, 600, 65) }
      : {}),
    ...(input.ductInletWidth !== undefined
      ? { ductInletWidth: clampNumber(input.ductInletWidth, 10, 600, 80) }
      : {}),
    ...(input.ductInletHeight !== undefined
      ? { ductInletHeight: clampNumber(input.ductInletHeight, 5, 300, 50) }
      : {}),
    ...(input.ductOutletWidth !== undefined
      ? { ductOutletWidth: clampNumber(input.ductOutletWidth, 10, 600, 40) }
      : {}),
    ...(input.ductOutletHeight !== undefined
      ? { ductOutletHeight: clampNumber(input.ductOutletHeight, 5, 300, 25) }
      : {}),
    ...(input.ductOffsetWidth !== undefined
      ? { ductOffsetWidth: clampNumber(input.ductOffsetWidth, -300, 300, 0) }
      : {}),
    ...(input.ductOffsetHeight !== undefined
      ? { ductOffsetHeight: clampNumber(input.ductOffsetHeight, -300, 300, 0) }
      : {}),
  };
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}

function normalizeCosting(value: unknown): VfCosting {
  const input =
    value && typeof value === "object" ? (value as Partial<VfCosting>) : {};
  const prices: Record<string, number> = {};
  for (const category of COSTING_CATEGORIES) {
    prices[category] = clampNumber(
      input.prices?.[category],
      0,
      100000,
      DEFAULT_COSTING.prices[category] ?? 0
    );
  }
  return {
    prices,
    lossRate: clampNumber(input.lossRate, 0, 0.5, DEFAULT_COSTING.lossRate),
    taxRate: clampNumber(input.taxRate, 0, 0.3, DEFAULT_COSTING.taxRate),
  };
}

function normalizeProject(input: VfProject): VfProject {
  const now = new Date().toISOString();
  const walls = Array.isArray(input.walls)
    ? input.walls.filter(isWall).map(normalizeWall)
    : [];
  const openings = Array.isArray(input.openings)
    ? input.openings.filter(isOpening)
    : [];
  const items = (Array.isArray(input.items) ? input.items.filter(isItem) : []).map(
    (item) => ({
      ...item,
      groupId:
        typeof item.groupId === "string" && item.groupId
          ? item.groupId
          : undefined,
      params: normalizeItemParams(item.params),
      ...clampItemPosition(item, walls),
    })
  );
  const cameras = (
    Array.isArray(input.cameras) ? input.cameras.filter(isCamera) : []
  ).map(normalizeCamera);
  const floorHeight = Number(input.meta?.floorHeight) || 2800;
  const lights = (
    Array.isArray(input.lights) ? input.lights.filter(isLight) : []
  ).map((light) => normalizeLight(light, mmToUnits(floorHeight)));
  return withRooms({
    schemaVersion: 1,
    id: typeof input.id === "string" && input.id ? input.id : makeId(),
    name:
      typeof input.name === "string" && input.name.trim()
        ? input.name
        : "未命名",
    kind: input.kind ?? "commercial",
    createdAt: input.createdAt ?? now,
    updatedAt: input.updatedAt ?? now,
    walls,
    openings: clampOpenings(walls, openings),
    items,
    rooms: Array.isArray(input.rooms) ? input.rooms : [],
    cameras,
    lights,
    finishes: {
      wall: input.finishes?.wall ?? DEFAULT_FINISHES.wall,
      floor: input.finishes?.floor ?? DEFAULT_FINISHES.floor,
      ceiling: input.finishes?.ceiling ?? DEFAULT_FINISHES.ceiling,
    },
    lighting: {
      exposure: Number.isFinite(input.lighting?.exposure)
        ? Number(input.lighting.exposure)
        : DEFAULT_LIGHTING.exposure,
      ambient: Number.isFinite(input.lighting?.ambient)
        ? Number(input.lighting.ambient)
        : DEFAULT_LIGHTING.ambient,
      sun: Number.isFinite(input.lighting?.sun)
        ? Number(input.lighting.sun)
        : DEFAULT_LIGHTING.sun,
      warmth: Number.isFinite(input.lighting?.warmth)
        ? Number(input.lighting.warmth)
        : DEFAULT_LIGHTING.warmth,
      ibl: Number.isFinite(input.lighting?.ibl)
        ? Number(input.lighting.ibl)
        : DEFAULT_LIGHTING.ibl,
      environment:
        input.lighting?.environment === "procedural"
          ? "procedural"
          : input.lighting?.environment === "studio-exr"
            ? "studio-exr"
            : "studio",
      environmentRotation: Number.isFinite(
        input.lighting?.environmentRotation
      )
        ? Number(input.lighting.environmentRotation)
        : DEFAULT_LIGHTING.environmentRotation,
      showEnvironmentBackground: input.lighting?.showEnvironmentBackground === true,
      backgroundIntensity: Number.isFinite(
        input.lighting?.backgroundIntensity
      )
        ? Number(input.lighting.backgroundIntensity)
        : DEFAULT_LIGHTING.backgroundIntensity,
      backgroundBlurriness: Number.isFinite(
        input.lighting?.backgroundBlurriness
      )
        ? Number(input.lighting.backgroundBlurriness)
        : DEFAULT_LIGHTING.backgroundBlurriness,
    },
    meta: {
      floorHeight: Number(input.meta?.floorHeight) || 2800,
      wallThickness: Number(input.meta?.wallThickness) || 120,
      slabThickness: Number(input.meta?.slabThickness) || 120,
      floorName: input.meta?.floorName || "1F",
      floorLevel: Number.isFinite(Number(input.meta?.floorLevel))
        ? Number(input.meta.floorLevel)
        : 1,
      activeFloorId:
        typeof input.meta?.activeFloorId === "string" && input.meta.activeFloorId
          ? input.meta.activeFloorId
          : makeId(),
      floors: Array.isArray(input.meta?.floors)
        ? input.meta.floors
            .filter(
              (floor): floor is VfFloorSnapshot =>
                Boolean(floor) &&
                typeof floor === "object" &&
                typeof floor.id === "string" &&
                typeof floor.name === "string"
            )
            .map((floor) => ({
              id: floor.id,
              name: floor.name,
              level: Number.isFinite(Number(floor.level))
                ? Number(floor.level)
                : 1,
              walls: Array.isArray(floor.walls)
                ? floor.walls.filter(isWall).map(normalizeWall)
                : [],
              openings: Array.isArray(floor.openings)
                ? floor.openings.filter(isOpening)
                : [],
              items: Array.isArray(floor.items)
                ? floor.items.filter(isItem)
                : [],
              rooms: Array.isArray(floor.rooms) ? floor.rooms : [],
              cameras: Array.isArray(floor.cameras)
                ? floor.cameras.filter(isCamera).map(normalizeCamera)
                : [],
              lights: Array.isArray(floor.lights)
                ? floor.lights
                    .filter(isLight)
                    .map((light) => normalizeLight(light, mmToUnits(floorHeight)))
                : [],
              finishes: {
                wall: floor.finishes?.wall ?? DEFAULT_FINISHES.wall,
                floor: floor.finishes?.floor ?? DEFAULT_FINISHES.floor,
                ceiling: floor.finishes?.ceiling ?? DEFAULT_FINISHES.ceiling,
              },
              lighting: {
                ...DEFAULT_LIGHTING,
                ...floor.lighting,
              },
            }))
        : [],
      collisionEnabled:
        typeof input.meta?.collisionEnabled === "boolean"
          ? input.meta.collisionEnabled
          : true,
      renderQuality:
        input.meta?.renderQuality === "low" ||
        input.meta?.renderQuality === "high"
          ? input.meta.renderQuality
          : "medium",
      costing: normalizeCosting(input.meta?.costing),
    },
  });
}

async function ensureMigrated(): Promise<void> {
  if (!migration) {
    migration = (async () => {
      if (typeof window === "undefined") return;
      const raw = window.localStorage.getItem(LEGACY_KEY);
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed) && parsed.length > 0) {
          const db = getDb();
          const existing = await db.projects.count();
          if (existing === 0) {
            const projects = parsed
              .filter((item): item is VfProject => {
                if (!item || typeof item !== "object") return false;
                const p = item as Partial<VfProject>;
                return typeof p.id === "string" && Array.isArray(p.walls);
              })
              .map(normalizeProject);
            if (projects.length) await db.projects.bulkPut(projects);
          }
        }
        window.localStorage.removeItem(LEGACY_KEY);
      } catch {
        // 保留旧数据，便于排查；不阻塞新存储。
      }
    })();
  }
  return migration;
}

export async function listProjects(): Promise<VfProject[]> {
  await ensureMigrated();
  const rows = await getDb().projects.orderBy("updatedAt").reverse().toArray();
  return rows.map(normalizeProject);
}

export async function getProject(id: string): Promise<VfProject | null> {
  await ensureMigrated();
  const row = await getDb().projects.get(id);
  return row ? normalizeProject(row) : null;
}

export async function saveProject(project: VfProject): Promise<VfProject> {
  await ensureMigrated();
  const next = normalizeProject({
    ...project,
    updatedAt: new Date().toISOString(),
  });
  await getDb().projects.put(next);
  return next;
}

export async function deleteProject(id: string): Promise<void> {
  await ensureMigrated();
  await getDb().projects.delete(id);
}

export async function createProject(
  name: string,
  kind: VfProjectKind = "commercial"
): Promise<VfProject> {
  const project = normalizeProject(createEmptyProject(name, kind));
  await saveProject(project);
  return project;
}

export function serializeProject(project: VfProject): string {
  return JSON.stringify(normalizeProject(project), null, 2);
}

export async function importProject(text: string): Promise<VfProject> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("文件不是有效的 JSON");
  }
  if (!parsed || typeof parsed !== "object") {
    throw new Error("文件内容不是工程对象");
  }
  const input = parsed as VfProject;
  if (!Array.isArray(input.walls)) {
    throw new Error("工程缺少 walls 数组");
  }
  const project = normalizeProject({
    ...input,
    id: typeof input.id === "string" && input.id ? input.id : makeId(),
  });
  await saveProject(project);
  return project;
}

export async function listAssets(): Promise<VfAsset[]> {
  await ensureMigrated();
  const rows = await getDb().assets.orderBy("createdAt").reverse().toArray();
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    widthMm: row.widthMm,
    depthMm: row.depthMm,
    heightMm: row.heightMm,
    thumbnail: row.thumbnail,
    createdAt: row.createdAt,
  }));
}

export async function getAssetRecord(
  id: string
): Promise<VfAssetRecord | null> {
  await ensureMigrated();
  return (await getDb().assets.get(id)) ?? null;
}

export async function saveAsset(record: VfAssetRecord): Promise<void> {
  await ensureMigrated();
  await getDb().assets.put(record);
}

/** 只更新缩略图，不重写 GLB Blob（用于内置资产缩略图升级）。 */
export async function updateAssetThumbnail(
  id: string,
  thumbnail: string | null
): Promise<boolean> {
  await ensureMigrated();
  const updated = await getDb().assets.update(id, { thumbnail });
  return updated > 0;
}

export async function deleteAsset(id: string): Promise<void> {
  await ensureMigrated();
  await getDb().assets.delete(id);
}

/**
 * Remove low-poly/test assets that shipped before the realistic asset pack.
 * Custom user imports are never touched.
 */
export async function cleanupDeprecatedAssets(): Promise<void> {
  await ensureMigrated();
  const db = getDb();
  await db.assets.bulkDelete([
    "realistic-sofa",
    "realistic-dining-table",
  ]);
  await db.assets.where("name").equals("sample-sofa").delete();
  await db.assets
    .where("name")
    .anyOf(["奶油色古典沙发", "原木餐桌"])
    .delete();
}
