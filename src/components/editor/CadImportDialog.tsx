"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  buildDefaultMappings,
  buildDocumentFromSegments,
  buildFullDocument,
  CAD_LAYER_ROLE_LABELS,
  CAD_LAYER_ROLES,
  sanitizeMappings,
  wallLayersFromMappings,
  type CadLayerMapping,
  type CadLayerRole,
  type CadParseResult,
  type CadUnit,
} from "@/engine/cad";
import { aimCameraAtNearestWall } from "@/engine/cameraAim";
import { useEditorStore } from "@/store/editor-store";

type Props = {
  open: boolean;
  fileName: string;
  parse: CadParseResult;
  onClose: () => void;
};

type ImportMode = "walls" | "full";

function ensureCamera(next: {
  cameras: Array<{
    id: string;
    name: string;
    x: number;
    y: number;
    height: number;
    yaw: number;
    fov: number;
  }>;
  corners: Array<{ x: number; y: number }>;
  walls: unknown[];
  activeCameraId: string | null;
}) {
  if (next.cameras.length || !next.corners.length) return;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const c of next.corners) {
    minX = Math.min(minX, c.x);
    minY = Math.min(minY, c.y);
    maxX = Math.max(maxX, c.x);
    maxY = Math.max(maxY, c.y);
  }
  const cam = {
    id: crypto.randomUUID(),
    name: "相机1",
    x: minX + (maxX - minX) * 0.35,
    y: minY + (maxY - minY) * 0.5,
    height: 1300,
    yaw: 0,
    fov: 60,
  };
  cam.yaw = aimCameraAtNearestWall(
    next as Parameters<typeof aimCameraAtNearestWall>[0],
    cam
  );
  next.cameras = [cam];
  next.activeCameraId = cam.id;
}

export function CadImportDialog({ open, fileName, parse, onClose }: Props) {
  const doc = useEditorStore((s) => s.doc);
  const replaceDocument = useEditorStore((s) => s.replaceDocument);
  const fitDocumentView = useEditorStore((s) => s.fitDocumentView);
  const setMode = useEditorStore((s) => s.setMode);
  const setTool = useEditorStore((s) => s.setTool);

  const defaults = useMemo(
    () => buildDefaultMappings(parse.layers),
    [parse.layers]
  );
  const [mode, setImportMode] = useState<ImportMode>("full");
  const [unit, setUnit] = useState<CadUnit>("mm");
  const [wallThickness, setWallThickness] = useState<number>(120);
  const [mappings, setMappings] = useState<CadLayerMapping[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  /** 全量模式：勾选的层参与生成，未勾选视为 ignore */
  const [included, setIncluded] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [llmBusy, setLlmBusy] = useState(false);
  const [llmOk, setLlmOk] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const allLayerNames = useMemo(
    () => parse.layers.map((l) => l.name),
    [parse.layers]
  );

  useEffect(() => {
    setMappings(defaults);
    setSelected(new Set(wallLayersFromMappings(defaults)));
    setIncluded(new Set(parse.layers.map((l) => l.name)));
    setUnit("mm");
    setWallThickness(120);
    setError(null);
    setImportMode("full");
  }, [fileName, defaults, parse.layers]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/cad/map-layers")
      .then((r) => r.json())
      .then((j: { configured?: boolean }) => {
        if (!cancelled) setLlmOk(Boolean(j.configured));
      })
      .catch(() => {
        if (!cancelled) setLlmOk(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  if (!open) return null;

  const setRole = (layer: string, role: CadLayerRole) => {
    setMappings((prev) =>
      prev.map((m) =>
        m.layer === layer
          ? { ...m, role, evidence: "用户手改", confidence: 1 }
          : m
      )
    );
  };

  const toggleWall = (name: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  const toggleIncluded = (name: string) => {
    setIncluded((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  const wallsAllSelected =
    allLayerNames.length > 0 && allLayerNames.every((n) => selected.has(n));
  const includedAllSelected =
    allLayerNames.length > 0 && allLayerNames.every((n) => included.has(n));

  const setAllWalls = (on: boolean) => {
    setSelected(on ? new Set(allLayerNames) : new Set());
  };

  const setAllIncluded = (on: boolean) => {
    setIncluded(on ? new Set(allLayerNames) : new Set());
  };

  const onSmartMap = async () => {
    setLlmBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/cad/map-layers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          layers: parse.layers.map((l) => ({
            name: l.name,
            segmentCount: l.segmentCount,
            insertCount: l.insertCount ?? 0,
          })),
        }),
      });
      const data = (await res.json()) as {
        mappings?: unknown[];
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || "智能识别失败");
      const cleaned = sanitizeMappings(
        data.mappings ?? [],
        parse.layers.map((l) => l.name)
      );
      if (!cleaned.length) throw new Error("LLM 未返回有效映射");
      const byLayer = new Map(cleaned.map((m) => [m.layer, m]));
      const next = mappings.map((m) => byLayer.get(m.layer) ?? m);
      setMappings(next);
      setSelected(new Set(wallLayersFromMappings(next)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "智能识别失败");
    } finally {
      setLlmBusy(false);
    }
  }

  const onConfirm = () => {
    setBusy(true);
    setError(null);
    try {
      const baseName = fileName.replace(/\.(dwg|dxf)$/i, "") || "CAD 户型";
      if (mode === "walls") {
        if (!selected.size) {
          setError("请至少选择一个图层");
          setBusy(false);
          return;
        }
        const { doc: next, report } = buildDocumentFromSegments(
          parse.segments,
          { unit, selectedLayers: [...selected], wallThickness },
          { ...doc.meta, cadUnderlay: undefined },
          baseName
        );
        if (!next.walls.length) {
          setError(
            `未生成墙体（丢弃斜线 ${report.discardedSlanted}、过短 ${report.discardedShort}）。请改选图层或单位。`
          );
          setBusy(false);
          return;
        }
        ensureCamera(next);
        replaceDocument(next, null);
        setTool("move");
        if (next.activeCameraId) setMode("camera");
        requestAnimationFrame(() => {
          const el = document.querySelector("[data-vf-canvas]");
          fitDocumentView(el?.clientWidth || 960, el?.clientHeight || 640);
        });
        alert(
          `CAD 快速户型：墙 ${report.walls} · 房间 ${report.rooms}`
        );
        onClose();
        return;
      }

      const effectiveMappings = mappings.map((m) =>
        included.has(m.layer)
          ? m
          : {
              ...m,
              role: "ignore" as CadLayerRole,
              evidence: "未勾选",
              confidence: 1,
            }
      );
      const { doc: next, report } = buildFullDocument(
        parse.segments,
        parse.inserts ?? [],
        effectiveMappings,
        { unit, wallThickness },
        { ...doc.meta, cadUnderlay: undefined },
        baseName,
        parse.texts ?? []
      );
      if (!next.walls.length) {
        setError(
          [
            "未生成墙体，已中止提交。",
            ...report.warnings,
          ].join(" ")
        );
        setBusy(false);
        return;
      }
      ensureCamera(next);
      replaceDocument(next, null);
      setTool("move");
      if (next.activeCameraId) setMode("camera");
      requestAnimationFrame(() => {
        const el = document.querySelector("[data-vf-canvas]");
        fitDocumentView(el?.clientWidth || 960, el?.clientHeight || 640);
      });
      const tip = [
        `墙 ${report.walls}`,
        `房间 ${report.rooms}`,
        `风管 ${report.ducts}`,
        `门窗 ${report.openings}`,
        report.equipment ? `设备 ${report.equipment}` : null,
        report.hepa ? `HEPA ${report.hepa}` : null,
        report.returnGrille ? `回风口 ${report.returnGrille}` : null,
        report.underlaySegments
          ? `底图 ${report.underlaySegments} 段`
          : null,
        ...(report.warnings.length
          ? [`警告：${report.warnings.join("；")}`]
          : []),
      ]
        .filter(Boolean)
        .join(" · ");
      alert(`CAD 全量导入完成：${tip}`);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "导入失败");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35">
      <div
        className="flex max-h-[min(720px,92vh)] w-[min(560px,96vw)] flex-col rounded-lg border border-slate-200 bg-white shadow-xl"
        role="dialog"
        aria-labelledby="cad-import-title"
      >
        <div className="border-b border-slate-100 px-4 py-3">
          <h2
            id="cad-import-title"
            className="text-base font-semibold text-slate-900"
          >
            导入 CAD
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {fileName} · 将替换当前户型（保留层高/环境）
          </p>
        </div>

        <div className="space-y-3 overflow-auto px-4 py-3 text-sm">
          {parse.warnings.map((w) => (
            <p key={w} className="text-xs text-amber-700">
              {w}
            </p>
          ))}

          <div className="flex gap-2">
            <button
              type="button"
              className={`flex-1 rounded border px-2 py-1.5 text-xs ${
                mode === "full"
                  ? "border-teal-600 bg-teal-50 text-teal-900"
                  : "border-slate-200 text-slate-600"
              }`}
              onClick={() => setImportMode("full")}
            >
              全量识别
            </button>
            <button
              type="button"
              className={`flex-1 rounded border px-2 py-1.5 text-xs ${
                mode === "walls"
                  ? "border-teal-600 bg-teal-50 text-teal-900"
                  : "border-slate-200 text-slate-600"
              }`}
              onClick={() => setImportMode("walls")}
            >
              快速户型（仅墙）
            </button>
          </div>

          <label className="block text-xs font-medium text-slate-600">
            图纸单位
          </label>
          <select
            className="w-full rounded border border-slate-200 px-2 py-1.5"
            value={unit}
            onChange={(e) => setUnit(e.target.value as CadUnit)}
          >
            <option value="mm">毫米 (mm) — 与编辑器 1:1</option>
            <option value="m">米 (m) — 导入时 ×1000</option>
          </select>

          <label className="block text-xs font-medium text-slate-600">
            墙厚（mm；双线测厚优先，缺省用图层默认）
          </label>
          <input
            type="number"
            min={30}
            max={600}
            step={10}
            className="w-full rounded border border-slate-200 px-2 py-1.5"
            value={wallThickness}
            onChange={(e) => setWallThickness(Number(e.target.value) || 120)}
          />

          {mode === "full" ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-medium text-slate-600">
                  图层 → 角色映射（可改）
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={!llmOk || llmBusy}
                  onClick={onSmartMap}
                  title={
                    llmOk
                      ? "调用服务端 LLM 识别"
                      : "未配置 CAD_LLM_API_KEY"
                  }
                >
                  {llmBusy ? "识别中…" : "智能识别"}
                </Button>
              </div>
              <div className="max-h-64 space-y-1 overflow-auto rounded border border-slate-100 p-2">
                <label className="flex cursor-pointer items-center gap-2 border-b border-slate-100 px-1 pb-1.5 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={includedAllSelected}
                    ref={(el) => {
                      if (el) {
                        el.indeterminate =
                          included.size > 0 && !includedAllSelected;
                      }
                    }}
                    onChange={(e) => setAllIncluded(e.target.checked)}
                  />
                  全选（{included.size}/{allLayerNames.length}）
                </label>
                {mappings.map((m) => (
                  <div
                    key={m.layer}
                    className="flex items-start gap-2 rounded px-1 py-1 hover:bg-slate-50"
                  >
                    <input
                      type="checkbox"
                      className="mt-0.5"
                      checked={included.has(m.layer)}
                      onChange={() => toggleIncluded(m.layer)}
                      aria-label={`选用 ${m.layer}`}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-medium text-slate-800">
                        {m.layer}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {m.evidence} · {(m.confidence * 100).toFixed(0)}%
                      </span>
                    </span>
                    <select
                      className="max-w-[140px] shrink-0 rounded border border-slate-200 px-1 py-0.5 text-[11px]"
                      value={m.role}
                      disabled={!included.has(m.layer)}
                      onChange={(e) =>
                        setRole(m.layer, e.target.value as CadLayerRole)
                      }
                    >
                      {CAD_LAYER_ROLES.map((r) => (
                        <option key={r} value={r}>
                          {CAD_LAYER_ROLE_LABELS[r]}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="text-xs font-medium text-slate-600">
                墙图层（预勾来自映射中的壁板/围护）
              </div>
              <div className="max-h-56 space-y-1 overflow-auto rounded border border-slate-100 p-2">
                <label className="flex cursor-pointer items-center gap-2 border-b border-slate-100 px-1 pb-1.5 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={wallsAllSelected}
                    ref={(el) => {
                      if (el) {
                        el.indeterminate =
                          selected.size > 0 && !wallsAllSelected;
                      }
                    }}
                    onChange={(e) => setAllWalls(e.target.checked)}
                  />
                  全选（{selected.size}/{allLayerNames.length}）
                </label>
                {parse.layers.map((l) => (
                  <label
                    key={l.name}
                    className="flex cursor-pointer items-start gap-2 rounded px-1 py-1 hover:bg-slate-50"
                  >
                    <input
                      type="checkbox"
                      className="mt-0.5"
                      checked={selected.has(l.name)}
                      onChange={() => toggleWall(l.name)}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-slate-800">
                        {l.name}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {l.segmentCount} 段 · {l.reason}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            </>
          )}

          {error && <p className="text-xs text-red-600">{error}</p>}
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-100 px-4 py-3">
          <Button size="sm" variant="ghost" onClick={onClose} disabled={busy}>
            取消
          </Button>
          <Button size="sm" onClick={onConfirm} disabled={busy}>
            {busy ? "生成中…" : mode === "full" ? "确认全量导入" : "确认导入墙网"}
          </Button>
        </div>
      </div>
    </div>
  );
}
