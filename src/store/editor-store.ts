import { create } from "zustand";
import { CATALOG } from "@/catalog/items";
import {
  detectRooms,
  ensureOrthogonalWall,
  findCornerAt,
  moveWallAlongNormal,
  pruneOrphanCorners,
  snap,
} from "@/engine/geometry";
import { cloneDocument } from "@/engine/serialize";
import { aimCameraAtNearestWall } from "@/engine/cameraAim";
import {
  computeFitView,
  ZOOM_MAX,
  ZOOM_MIN,
} from "@/engine/viewFit";
import {
  createEmptyDocument,
  type AppMode,
  type CameraPoint,
  type EditorTool,
  type Item,
  type ProjectDocument,
  type ViewMode,
} from "@/types/project";
import {
  PREVIEW_ENV_PRESETS,
  resolvePreviewEnv,
  type PreviewEnv,
  type PreviewEnvPresetId,
} from "@/engine/previewEnv";

const HISTORY_LIMIT = 50;
const CORNER_HIT = 150;

type Selection =
  | { type: "wall"; id: string }
  | { type: "item"; id: string }
  | { type: "camera"; id: string }
  | { type: "room"; id: string }
  | null;

interface EditorState {
  doc: ProjectDocument;
  projectId: string | null;
  tool: EditorTool;
  mode: AppMode;
  viewMode: ViewMode;
  selection: Selection;
  drawStartCornerId: string | null;
  zoom: number;
  panX: number;
  panY: number;
  past: ProjectDocument[];
  future: ProjectDocument[];
  commit: (recipe: (draft: ProjectDocument) => void) => void;
  /** 拖拽过程中改文档，不写入历史 */
  applyLive: (recipe: (draft: ProjectDocument) => void) => void;
  /** 拖拽结束：把当前文档前一帧推入历史 */
  pushHistoryBefore: (before: ProjectDocument) => void;
  replaceDocument: (doc: ProjectDocument, projectId?: string | null) => void;
  /** 将当前文档适配进 2D 视口 */
  fitDocumentView: (viewportW?: number, viewportH?: number) => void;
  undo: () => void;
  redo: () => void;
  setTool: (tool: EditorTool) => void;
  setMode: (mode: AppMode) => void;
  setViewMode: (viewMode: ViewMode) => void;
  setSelection: (selection: Selection) => void;
  setZoom: (zoom: number) => void;
  setPan: (x: number, y: number) => void;
  setMeta: (patch: Partial<ProjectDocument["meta"]>) => void;
  /** 拖动环境滑条：不写历史 */
  setPreviewEnv: (patch: Partial<PreviewEnv>) => void;
  /** 一键预设：写入历史 */
  applyPreviewEnvPreset: (id: PreviewEnvPresetId) => void;
  setName: (name: string) => void;
  beginDraw: (x: number, y: number) => void;
  updateDrawPreview: (x: number, y: number) => { x: number; y: number } | null;
  finishDraw: (x: number, y: number) => void;
  cancelDraw: () => void;
  moveCorner: (cornerId: string, x: number, y: number) => void;
  moveWall: (wallId: string, x: number, y: number) => void;
  deleteSelection: () => void;
  deleteEntity: (
    type: "wall" | "item" | "camera" | "corner",
    id: string
  ) => void;
  placeFromCatalog: (catalogId: string, x: number, y: number) => void;
  updateItem: (id: string, patch: Partial<Item>) => void;
  updateCamera: (id: string, patch: Partial<CameraPoint>) => void;
  renameRoom: (id: string, name: string) => void;
  setActiveCamera: (id: string | null) => void;
}

function refreshRooms(doc: ProjectDocument, previous: ProjectDocument): void {
  doc.rooms = detectRooms(doc, previous.rooms);
}

export const useEditorStore = create<EditorState>((set, get) => ({
  doc: createEmptyDocument(),
  projectId: null,
  tool: "move",
  mode: "edit",
  viewMode: "2d",
  selection: null,
  drawStartCornerId: null,
  zoom: 0.08,
  panX: 400,
  panY: 300,
  past: [],
  future: [],

  commit: (recipe) => {
    const { doc, past } = get();
    const snapshot = cloneDocument(doc);
    const draft = cloneDocument(doc);
    recipe(draft);
    refreshRooms(draft, doc);
    set({
      doc: draft,
      past: [...past.slice(-(HISTORY_LIMIT - 1)), snapshot],
      future: [],
    });
  },

  applyLive: (recipe) => {
    const { doc } = get();
    const draft = cloneDocument(doc);
    recipe(draft);
    refreshRooms(draft, doc);
    set({ doc: draft });
  },

  pushHistoryBefore: (before) => {
    const { past } = get();
    set({
      past: [...past.slice(-(HISTORY_LIMIT - 1)), cloneDocument(before)],
      future: [],
    });
  },

  replaceDocument: (doc, projectId = null) => {
    set({
      doc: cloneDocument(doc),
      projectId,
      past: [],
      future: [],
      selection: null,
      drawStartCornerId: null,
    });
  },

  fitDocumentView: (viewportW = 960, viewportH = 640) => {
    const { doc } = get();
    const fit = computeFitView(doc, viewportW, viewportH);
    if (!fit) return;
    set({ zoom: fit.zoom, panX: fit.panX, panY: fit.panY });
  },

  undo: () => {
    const { past, doc, future } = get();
    if (!past.length) return;
    const previous = past[past.length - 1];
    set({
      doc: previous,
      past: past.slice(0, -1),
      future: [cloneDocument(doc), ...future].slice(0, HISTORY_LIMIT),
      selection: null,
    });
  },

  redo: () => {
    const { past, doc, future } = get();
    if (!future.length) return;
    const next = future[0];
    set({
      doc: next,
      past: [...past, cloneDocument(doc)].slice(-HISTORY_LIMIT),
      future: future.slice(1),
      selection: null,
    });
  },

  setTool: (tool) => {
    set({ tool, drawStartCornerId: null });
    get().applyLive((draft) => {
      pruneOrphanCorners(draft);
    });
  },
  setMode: (mode) => set({ mode }),
  setViewMode: (viewMode) => set({ viewMode }),
  setSelection: (selection) => set({ selection }),
  setZoom: (zoom) =>
    set({ zoom: Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, zoom)) }),
  setPan: (panX, panY) => set({ panX, panY }),

  setMeta: (patch) => {
    get().commit((draft) => {
      draft.meta = { ...draft.meta, ...patch };
    });
  },

  setPreviewEnv: (patch) => {
    get().applyLive((draft) => {
      const cur = resolvePreviewEnv(draft.meta);
      draft.meta.previewEnv = {
        ...cur,
        ...patch,
        tone: "custom",
      };
    });
  },

  applyPreviewEnvPreset: (id) => {
    get().commit((draft) => {
      draft.meta.previewEnv = { ...PREVIEW_ENV_PRESETS[id] };
    });
  },

  setName: (name) => {
    get().applyLive((draft) => {
      draft.name = name;
    });
  },

  beginDraw: (x, y) => {
    const { doc, tool } = get();
    if (tool !== "draw") return;
    const gx = snap(x, doc.meta.gridSize);
    const gy = snap(y, doc.meta.gridSize);
    const hit = findCornerAt(doc.corners, gx, gy, CORNER_HIT);
    if (hit) {
      set({ drawStartCornerId: hit.id });
      return;
    }
    const id = crypto.randomUUID();
    get().commit((draft) => {
      draft.corners.push({ id, x: gx, y: gy });
    });
    set({ drawStartCornerId: id });
  },

  updateDrawPreview: (x, y) => {
    const { doc, drawStartCornerId } = get();
    if (!drawStartCornerId) return null;
    const start = doc.corners.find((c) => c.id === drawStartCornerId);
    if (!start) return null;
    const end = ensureOrthogonalWall(
      start,
      snap(x, doc.meta.gridSize),
      snap(y, doc.meta.gridSize)
    );
    return end;
  },

  finishDraw: (x, y) => {
    const { doc, drawStartCornerId, tool } = get();
    if (tool !== "draw" || !drawStartCornerId) return;
    const start = doc.corners.find((c) => c.id === drawStartCornerId);
    if (!start) {
      set({ drawStartCornerId: null });
      return;
    }
    const endPos = ensureOrthogonalWall(
      start,
      snap(x, doc.meta.gridSize),
      snap(y, doc.meta.gridSize)
    );
    if (Math.hypot(endPos.x - start.x, endPos.y - start.y) < doc.meta.gridSize) {
      set({ drawStartCornerId: null });
      return;
    }

    let nextStartId: string | null = null;
    get().commit((draft) => {
      const startCorner = draft.corners.find((c) => c.id === drawStartCornerId);
      if (!startCorner) return;
      let end = findCornerAt(draft.corners, endPos.x, endPos.y, CORNER_HIT);
      if (!end) {
        end = { id: crypto.randomUUID(), x: endPos.x, y: endPos.y };
        draft.corners.push(end);
      }
      nextStartId = end.id;
      const exists = draft.walls.some(
        (w) =>
          (w.startId === startCorner.id && w.endId === end!.id) ||
          (w.startId === end!.id && w.endId === startCorner.id)
      );
      if (!exists) {
        draft.walls.push({
          id: crypto.randomUUID(),
          startId: startCorner.id,
          endId: end.id,
        });
      }
    });
    set({ drawStartCornerId: nextStartId });
  },

  cancelDraw: () => {
    set({ drawStartCornerId: null });
    get().applyLive((draft) => {
      pruneOrphanCorners(draft);
    });
  },

  moveCorner: (cornerId, x, y) => {
    const { doc } = get();
    get().applyLive((draft) => {
      const c = draft.corners.find((item) => item.id === cornerId);
      if (!c) return;
      c.x = snap(x, doc.meta.gridSize);
      c.y = snap(y, doc.meta.gridSize);
    });
  },

  moveWall: (wallId, x, y) => {
    const { doc } = get();
    get().applyLive((draft) => {
      moveWallAlongNormal(draft, wallId, x, y, doc.meta.gridSize);
    });
  },

  deleteSelection: () => {
    const { selection } = get();
    if (!selection || selection.type === "room") return;
    get().deleteEntity(selection.type, selection.id);
  },

  deleteEntity: (type, id) => {
    get().commit((draft) => {
      if (type === "wall") {
        draft.walls = draft.walls.filter((w) => w.id !== id);
      } else if (type === "item") {
        draft.items = draft.items.filter((i) => i.id !== id);
      } else if (type === "camera") {
        draft.cameras = draft.cameras.filter((c) => c.id !== id);
        if (draft.activeCameraId === id) {
          draft.activeCameraId = draft.cameras[0]?.id ?? null;
        }
      } else if (type === "corner") {
        draft.walls = draft.walls.filter(
          (w) => w.startId !== id && w.endId !== id
        );
      }
      pruneOrphanCorners(draft);
    });
    set({ selection: null, drawStartCornerId: null });
  },

  placeFromCatalog: (catalogId, x, y) => {
    const def = CATALOG.find((c) => c.id === catalogId);
    if (!def) return;
    const { doc } = get();
    const gx = snap(x, doc.meta.gridSize);
    const gy = snap(y, doc.meta.gridSize);

    if (def.isCamera) {
      get().commit((draft) => {
        const cam: CameraPoint = {
          id: crypto.randomUUID(),
          name: `相机${draft.cameras.length + 1}`,
          x: gx,
          y: gy,
          yaw: 0,
          height: 1300,
          fov: 60,
        };
        cam.yaw = aimCameraAtNearestWall(draft, cam);
        draft.cameras.push(cam);
        draft.activeCameraId = cam.id;
      });
      const cams = get().doc.cameras;
      const last = cams[cams.length - 1];
      if (last) {
        set({ selection: { type: "camera", id: last.id }, mode: "camera" });
      }
      return;
    }

    get().commit((draft) => {
      const hanging =
        def.category === "duct" ||
        def.category === "filter" ||
        def.category === "lighting" ||
        def.category === "hang";
      const elevation = hanging
        ? Math.max(2400, draft.meta.wallHeight - 400)
        : 0;
      const item: Item = {
        id: crypto.randomUUID(),
        catalogId: def.id,
        name: def.name,
        category: def.category,
        x: gx,
        y: gy,
        rotation: 0,
        width: def.width,
        depth: def.depth,
        height: def.height,
        color: def.color,
        elevation,
      };
      draft.items.push(item);
    });
    const items = get().doc.items;
    const last = items[items.length - 1];
    if (last) set({ selection: { type: "item", id: last.id } });
  },

  updateItem: (id, patch) => {
    get().commit((draft) => {
      const item = draft.items.find((i) => i.id === id);
      if (item) Object.assign(item, patch);
    });
  },

  updateCamera: (id, patch) => {
    get().commit((draft) => {
      const cam = draft.cameras.find((c) => c.id === id);
      if (cam) Object.assign(cam, patch);
    });
  },

  renameRoom: (id, name) => {
    get().applyLive((draft) => {
      const room = draft.rooms.find((r) => r.id === id);
      if (room) room.name = name;
    });
  },

  setActiveCamera: (id) => {
    get().applyLive((draft) => {
      draft.activeCameraId = id;
    });
  },
}));

if (process.env.NODE_ENV === "development") {
  (globalThis as unknown as { __vfStore?: typeof useEditorStore }).__vfStore =
    useEditorStore;
}
