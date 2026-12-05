"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/store/editor-store";

export function BottomBar() {
  const viewMode = useEditorStore((s) => s.viewMode);
  const zoom = useEditorStore((s) => s.zoom);
  const setViewMode = useEditorStore((s) => s.setViewMode);
  const setZoom = useEditorStore((s) => s.setZoom);
  const fitDocumentView = useEditorStore((s) => s.fitDocumentView);

  const onFit = () => {
    const el = document.querySelector("[data-vf-canvas]");
    fitDocumentView(el?.clientWidth || 960, el?.clientHeight || 640);
  };

  return (
    <div className="flex h-10 items-center gap-2 border-t border-slate-200 bg-white px-3 text-sm">
      <span className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
        1F
      </span>
      <div className="mx-1 h-4 w-px bg-slate-200" />
      <Button
        size="sm"
        variant={viewMode === "2d" ? "default" : "ghost"}
        onClick={() => setViewMode("2d")}
      >
        2D
      </Button>
      <Button
        size="sm"
        variant={viewMode === "3d" ? "default" : "ghost"}
        onClick={() => setViewMode("3d")}
      >
        3D
      </Button>
      <div className="flex-1" />
      <Button size="sm" variant="ghost" onClick={onFit} title="适配户型到画布">
        适配
      </Button>
      <button
        type="button"
        className={cn("rounded px-2 py-0.5 text-xs text-slate-600 hover:bg-slate-100")}
        onClick={() => setZoom(zoom * 0.9)}
      >
        −
      </button>
      <span className="w-14 text-center text-xs text-slate-500">
        {zoom >= 0.01
          ? `${Math.round(zoom * 100)}%`
          : `${(zoom * 100).toFixed(1)}%`}
      </span>
      <button
        type="button"
        className="rounded px-2 py-0.5 text-xs text-slate-600 hover:bg-slate-100"
        onClick={() => setZoom(zoom * 1.1)}
      >
        +
      </button>
    </div>
  );
}
