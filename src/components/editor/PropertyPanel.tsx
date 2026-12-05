"use client";

import { Button } from "@/components/ui/button";
import {
  PREVIEW_ENV_PRESET_LABELS,
  resolvePreviewEnv,
  type PreviewEnvPresetId,
} from "@/engine/previewEnv";
import { formatMm } from "@/lib/utils";
import { useEditorStore } from "@/store/editor-store";

export function PropertyPanel() {
  const doc = useEditorStore((s) => s.doc);
  const selection = useEditorStore((s) => s.selection);
  const mode = useEditorStore((s) => s.mode);
  const setMeta = useEditorStore((s) => s.setMeta);
  const setPreviewEnv = useEditorStore((s) => s.setPreviewEnv);
  const applyPreviewEnvPreset = useEditorStore((s) => s.applyPreviewEnvPreset);
  const updateItem = useEditorStore((s) => s.updateItem);
  const updateCamera = useEditorStore((s) => s.updateCamera);
  const renameRoom = useEditorStore((s) => s.renameRoom);
  const setActiveCamera = useEditorStore((s) => s.setActiveCamera);
  const setSelection = useEditorStore((s) => s.setSelection);
  const setMode = useEditorStore((s) => s.setMode);

  const env = resolvePreviewEnv(doc.meta);

  const item =
    selection?.type === "item"
      ? doc.items.find((i) => i.id === selection.id)
      : null;
  const camera =
    selection?.type === "camera"
      ? doc.cameras.find((c) => c.id === selection.id)
      : doc.cameras.find((c) => c.id === doc.activeCameraId) ?? null;
  const room =
    selection?.type === "room"
      ? doc.rooms.find((r) => r.id === selection.id)
      : null;

  return (
    <aside className="flex h-full w-72 flex-col border-l border-slate-200 bg-white">
      <div className="border-b border-slate-200 px-3 py-2 text-sm font-semibold">
        属性
      </div>
      <div className="flex-1 space-y-4 overflow-auto p-3 text-sm">
        <section className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            楼层属性
          </h3>
          <label className="flex items-center justify-between gap-2">
            <span className="text-slate-600">层高 (mm)</span>
            <input
              type="number"
              className="w-28 rounded border border-slate-200 px-2 py-1"
              value={doc.meta.wallHeight}
              onChange={(e) => setMeta({ wallHeight: Number(e.target.value) || 0 })}
            />
          </label>
          <label className="flex items-center justify-between gap-2">
            <span className="text-slate-600">墙厚 (mm)</span>
            <input
              type="number"
              className="w-28 rounded border border-slate-200 px-2 py-1"
              value={doc.meta.wallThickness}
              onChange={(e) =>
                setMeta({ wallThickness: Number(e.target.value) || 0 })
              }
            />
          </label>
          <label className="flex items-center justify-between gap-2">
            <span className="text-slate-600">网格 (mm)</span>
            <select
              className="w-28 rounded border border-slate-200 px-2 py-1"
              value={doc.meta.gridSize}
              onChange={(e) => setMeta({ gridSize: Number(e.target.value) })}
            >
              <option value={50}>50</option>
              <option value={100}>100</option>
              <option value={200}>200</option>
            </select>
          </label>
        </section>

        <section className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            环境
          </h3>
          <div className="flex gap-1">
            {(Object.keys(PREVIEW_ENV_PRESET_LABELS) as PreviewEnvPresetId[]).map(
              (id) => (
                <button
                  key={id}
                  type="button"
                  className={`flex-1 rounded border px-1 py-1.5 text-[11px] leading-tight ${
                    env.tone === id
                      ? "border-sky-500 bg-sky-50 text-sky-800"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                  onClick={() => applyPreviewEnvPreset(id)}
                >
                  {PREVIEW_ENV_PRESET_LABELS[id]}
                </button>
              )
            )}
          </div>
          <label className="block space-y-1">
            <div className="flex justify-between text-slate-600">
              <span>曝光</span>
              <span className="tabular-nums text-slate-400">
                {env.exposure.toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              min={0.6}
              max={1.8}
              step={0.02}
              className="w-full"
              value={env.exposure}
              onChange={(e) =>
                setPreviewEnv({ exposure: Number(e.target.value) })
              }
            />
          </label>
          <label className="block space-y-1">
            <div className="flex justify-between text-slate-600">
              <span>环境光</span>
              <span className="tabular-nums text-slate-400">
                {env.ambient.toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              min={0.05}
              max={1.2}
              step={0.02}
              className="w-full"
              value={env.ambient}
              onChange={(e) =>
                setPreviewEnv({ ambient: Number(e.target.value) })
              }
            />
          </label>
          <label className="block space-y-1">
            <div className="flex justify-between text-slate-600">
              <span>阳光</span>
              <span className="tabular-nums text-slate-400">
                {env.sun.toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              min={0.1}
              max={1.5}
              step={0.02}
              className="w-full"
              value={env.sun}
              onChange={(e) => setPreviewEnv({ sun: Number(e.target.value) })}
            />
          </label>
          <label className="block space-y-1">
            <div className="flex justify-between text-slate-600">
              <span>冷暖</span>
              <span className="tabular-nums text-slate-400">
                {env.warmth > 0.05
                  ? "暖"
                  : env.warmth < -0.05
                    ? "冷"
                    : "中"}
              </span>
            </div>
            <input
              type="range"
              min={-1}
              max={1}
              step={0.05}
              className="w-full"
              value={env.warmth}
              onChange={(e) =>
                setPreviewEnv({ warmth: Number(e.target.value) })
              }
            />
          </label>
          <label className="flex items-center justify-between gap-2 text-slate-600">
            <span>Bloom</span>
            <input
              type="checkbox"
              checked={env.bloom}
              onChange={(e) => setPreviewEnv({ bloom: e.target.checked })}
            />
          </label>
        </section>

        {item && (
          <section className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              构件 · {item.name}
            </h3>
            {(
              [
                ["x", "X"],
                ["y", "Y"],
                ["width", "宽"],
                ["depth", "深"],
                ["height", "高"],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="flex items-center justify-between gap-2">
                <span className="text-slate-600">{label}</span>
                <input
                  type="number"
                  className="w-28 rounded border border-slate-200 px-2 py-1"
                  value={Math.round(item[key])}
                  onChange={(e) =>
                    updateItem(item.id, { [key]: Number(e.target.value) || 0 })
                  }
                />
              </label>
            ))}
            <label className="flex items-center justify-between gap-2">
              <span className="text-slate-600">旋转 (°)</span>
              <input
                type="number"
                className="w-28 rounded border border-slate-200 px-2 py-1"
                value={Math.round((item.rotation * 180) / Math.PI)}
                onChange={(e) => {
                  const deg = Number(e.target.value) || 0;
                  const snapped = Math.round(deg / 90) * 90;
                  updateItem(item.id, { rotation: (snapped * Math.PI) / 180 });
                }}
              />
            </label>
          </section>
        )}

        {room && (
          <section className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              房间
            </h3>
            <label className="flex items-center justify-between gap-2">
              <span className="text-slate-600">名称</span>
              <input
                className="w-28 rounded border border-slate-200 px-2 py-1"
                value={room.name}
                onChange={(e) => renameRoom(room.id, e.target.value)}
              />
            </label>
          </section>
        )}

        {(mode === "camera" || selection?.type === "camera") && camera && (
          <section className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              相机参数
            </h3>
            <label className="flex items-center justify-between gap-2">
              <span className="text-slate-600">名称</span>
              <input
                className="w-28 rounded border border-slate-200 px-2 py-1"
                value={camera.name}
                onChange={(e) => updateCamera(camera.id, { name: e.target.value })}
              />
            </label>
            <label className="flex items-center justify-between gap-2">
              <span className="text-slate-600">高度</span>
              <input
                type="number"
                className="w-28 rounded border border-slate-200 px-2 py-1"
                value={camera.height}
                onChange={(e) =>
                  updateCamera(camera.id, { height: Number(e.target.value) || 0 })
                }
              />
            </label>
            <label className="flex items-center justify-between gap-2">
              <span className="text-slate-600">FOV</span>
              <input
                type="number"
                className="w-28 rounded border border-slate-200 px-2 py-1"
                value={camera.fov}
                onChange={(e) =>
                  updateCamera(camera.id, { fov: Number(e.target.value) || 1 })
                }
              />
            </label>
            <label className="flex items-center justify-between gap-2">
              <span className="text-slate-600">朝向 (°)</span>
              <input
                type="number"
                className="w-28 rounded border border-slate-200 px-2 py-1"
                value={Math.round((camera.yaw * 180) / Math.PI)}
                onChange={(e) =>
                  updateCamera(camera.id, {
                    yaw: ((Number(e.target.value) || 0) * Math.PI) / 180,
                  })
                }
              />
            </label>
          </section>
        )}

        <section className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            我的视角
          </h3>
          {doc.cameras.length === 0 && (
            <p className="text-xs text-slate-400">从左侧拖入「相机」占位</p>
          )}
          <div className="space-y-1">
            {doc.cameras.map((cam) => (
              <Button
                key={cam.id}
                variant={doc.activeCameraId === cam.id ? "default" : "outline"}
                size="sm"
                className="w-full justify-start"
                onClick={() => {
                  setActiveCamera(cam.id);
                  setSelection({ type: "camera", id: cam.id });
                  setMode("camera");
                }}
              >
                {cam.name} · h={formatMm(cam.height)}
              </Button>
            ))}
          </div>
        </section>
      </div>
    </aside>
  );
}
