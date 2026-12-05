"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { View3D } from "@/components/editor/View3D";
import { useEditorStore } from "@/store/editor-store";

const MIN_W = 240;
const MIN_H = 160;
const DEFAULT_W = 288;
const DEFAULT_H = 192;
const CORNER = 14;

type Rect = { x: number; y: number; w: number; h: number };
type Corner = "nw" | "ne" | "sw" | "se";

function clampRect(r: Rect, vw: number, vh: number): Rect {
  const w = Math.max(MIN_W, Math.min(r.w, Math.max(MIN_W, vw - 16)));
  const h = Math.max(MIN_H, Math.min(r.h, Math.max(MIN_H, vh - 16)));
  const x = Math.max(8, Math.min(r.x, Math.max(8, vw - w - 8)));
  const y = Math.max(8, Math.min(r.y, Math.max(8, vh - h - 8)));
  return { x, y, w, h };
}

function resizeFromCorner(
  orig: Rect,
  corner: Corner,
  dx: number,
  dy: number
): Rect {
  let { x, y, w, h } = orig;
  if (corner.includes("e")) w = orig.w + dx;
  if (corner.includes("s")) h = orig.h + dy;
  if (corner.includes("w")) {
    w = orig.w - dx;
    x = orig.x + dx;
  }
  if (corner.includes("n")) {
    h = orig.h - dy;
    y = orig.y + dy;
  }
  // 低于最小尺寸时锁边，避免跳动
  if (w < MIN_W) {
    if (corner.includes("w")) x = orig.x + orig.w - MIN_W;
    w = MIN_W;
  }
  if (h < MIN_H) {
    if (corner.includes("n")) y = orig.y + orig.h - MIN_H;
    h = MIN_H;
  }
  return { x, y, w, h };
}

const CORNER_STYLE: Record<Corner, string> = {
  nw: "left-0 top-0 cursor-nw-resize",
  ne: "right-0 top-0 cursor-ne-resize",
  sw: "bottom-0 left-0 cursor-sw-resize",
  se: "bottom-0 right-0 cursor-se-resize",
};

export function Preview3DFloating() {
  const mode = useEditorStore((s) => s.mode);
  const hostRef = useRef<HTMLDivElement>(null);
  const placedRef = useRef(false);
  const [rect, setRect] = useState<Rect>({
    x: 16,
    y: 16,
    w: DEFAULT_W,
    h: DEFAULT_H,
  });
  const dragRef = useRef<{
    kind: "move" | "resize";
    corner?: Corner;
    startX: number;
    startY: number;
    orig: Rect;
  } | null>(null);

  useEffect(() => {
    const el = hostRef.current?.parentElement;
    if (!el) return;
    const sync = () => {
      const vw = el.clientWidth;
      const vh = el.clientHeight;
      setRect((prev) => {
        if (!placedRef.current) {
          placedRef.current = true;
          return clampRect(
            { x: vw - DEFAULT_W - 16, y: 16, w: DEFAULT_W, h: DEFAULT_H },
            vw,
            vh
          );
        }
        return clampRect(prev, vw, vh);
      });
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const onPointerMove = useCallback((e: PointerEvent) => {
    const d = dragRef.current;
    const parent = hostRef.current?.parentElement;
    if (!d || !parent) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    const vw = parent.clientWidth;
    const vh = parent.clientHeight;
    if (d.kind === "move") {
      setRect(
        clampRect(
          { ...d.orig, x: d.orig.x + dx, y: d.orig.y + dy },
          vw,
          vh
        )
      );
    } else if (d.corner) {
      setRect(clampRect(resizeFromCorner(d.orig, d.corner, dx, dy), vw, vh));
    }
  }, []);

  const onPointerUp = useCallback(() => {
    dragRef.current = null;
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", onPointerUp);
  }, [onPointerMove]);

  const startMove = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragRef.current = {
      kind: "move",
      startX: e.clientX,
      startY: e.clientY,
      orig: { ...rect },
    };
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
  };

  const startResize = (corner: Corner, e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragRef.current = {
      kind: "resize",
      corner,
      startX: e.clientX,
      startY: e.clientY,
      orig: { ...rect },
    };
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
  };

  useEffect(() => {
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    };
  }, [onPointerMove, onPointerUp]);

  return (
    <div
      ref={hostRef}
      className="absolute z-20 overflow-hidden rounded-lg border border-slate-300 bg-white shadow-lg"
      style={{
        left: rect.x,
        top: rect.y,
        width: rect.w,
        height: rect.h,
      }}
    >
      <div
        className="flex h-6 cursor-grab items-center border-b border-slate-200 bg-slate-50 px-2 text-xs text-slate-500 active:cursor-grabbing"
        onPointerDown={startMove}
      >
        <span>{mode === "camera" ? "相机视角" : "3D 预览"}</span>
      </div>
      <div className="relative h-[calc(100%-24px)]">
        <View3D
          className="h-full w-full"
          variant={mode === "camera" ? "camera" : "overview"}
        />
      </div>
      {(Object.keys(CORNER_STYLE) as Corner[]).map((corner) => (
        <div
          key={corner}
          className={`absolute z-10 ${CORNER_STYLE[corner]}`}
          style={{ width: CORNER, height: CORNER }}
          onPointerDown={(e) => startResize(corner, e)}
        />
      ))}
    </div>
  );
}
