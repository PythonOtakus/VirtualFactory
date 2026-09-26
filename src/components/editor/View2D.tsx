"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  polygonCentroid,
  wallLength,
} from "@/engine/geometry";
import { formatAreaM2, formatMm } from "@/lib/utils";
import { useEditorStore } from "@/store/editor-store";

function screenToWorld(
  sx: number,
  sy: number,
  panX: number,
  panY: number,
  zoom: number
) {
  return {
    x: (sx - panX) / zoom,
    y: (sy - panY) / zoom,
  };
}

export function View2D() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [preview, setPreview] = useState<{ x: number; y: number } | null>(null);
  const [dragCornerId, setDragCornerId] = useState<string | null>(null);
  const [dragItemId, setDragItemId] = useState<string | null>(null);
  const [panning, setPanning] = useState(false);
  const lastPan = useRef({ x: 0, y: 0 });

  const doc = useEditorStore((s) => s.doc);
  const tool = useEditorStore((s) => s.tool);
  const mode = useEditorStore((s) => s.mode);
  const selection = useEditorStore((s) => s.selection);
  const zoom = useEditorStore((s) => s.zoom);
  const panX = useEditorStore((s) => s.panX);
  const panY = useEditorStore((s) => s.panY);
  const drawStartCornerId = useEditorStore((s) => s.drawStartCornerId);

  const beginDraw = useEditorStore((s) => s.beginDraw);
  const finishDraw = useEditorStore((s) => s.finishDraw);
  const updateDrawPreview = useEditorStore((s) => s.updateDrawPreview);
  const cancelDraw = useEditorStore((s) => s.cancelDraw);
  const moveCorner = useEditorStore((s) => s.moveCorner);
  const applyLive = useEditorStore((s) => s.applyLive);
  const pushHistoryBefore = useEditorStore((s) => s.pushHistoryBefore);
  const setSelection = useEditorStore((s) => s.setSelection);
  const deleteSelection = useEditorStore((s) => s.deleteSelection);
  const placeFromCatalog = useEditorStore((s) => s.placeFromCatalog);
  const setPan = useEditorStore((s) => s.setPan);
  const setZoom = useEditorStore((s) => s.setZoom);
  const setActiveCamera = useEditorStore((s) => s.setActiveCamera);
  const dragSnapshot = useRef(doc);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = "#f3f4f6";
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(panX, panY);
    ctx.scale(zoom, zoom);

    const grid = doc.meta.gridSize;
    const left = (-panX) / zoom;
    const top = (-panY) / zoom;
    const right = (w - panX) / zoom;
    const bottom = (h - panY) / zoom;
    const startX = Math.floor(left / grid) * grid;
    const startY = Math.floor(top / grid) * grid;
    ctx.strokeStyle = "#e5e7eb";
    ctx.lineWidth = 1 / zoom;
    ctx.beginPath();
    for (let x = startX; x <= right; x += grid) {
      ctx.moveTo(x, top);
      ctx.lineTo(x, bottom);
    }
    for (let y = startY; y <= bottom; y += grid) {
      ctx.moveTo(left, y);
      ctx.lineTo(right, y);
    }
    ctx.stroke();

    // rooms fill
    for (const room of doc.rooms) {
      const pts = room.cornerIds
        .map((id) => doc.corners.find((c) => c.id === id))
        .filter(Boolean);
      if (pts.length < 3) continue;
      ctx.beginPath();
      pts.forEach((p, i) => {
        if (!p) return;
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.closePath();
      ctx.fillStyle =
        selection?.type === "room" && selection.id === room.id
          ? "rgba(56, 189, 248, 0.18)"
          : "rgba(255, 255, 255, 0.85)";
      ctx.fill();
      const c = polygonCentroid(pts as { x: number; y: number }[]);
      ctx.fillStyle = "#334155";
      ctx.font = `${14 / zoom}px sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(room.name, c.x, c.y - 8 / zoom);
      ctx.fillStyle = "#64748b";
      ctx.font = `${12 / zoom}px sans-serif`;
      ctx.fillText(formatAreaM2(room.areaMm2), c.x, c.y + 12 / zoom);
    }

    // walls
    for (const wall of doc.walls) {
      const a = doc.corners.find((c) => c.id === wall.startId);
      const b = doc.corners.find((c) => c.id === wall.endId);
      if (!a || !b) continue;
      const selected = selection?.type === "wall" && selection.id === wall.id;
      ctx.strokeStyle = selected ? "#0284c7" : "#475569";
      ctx.lineWidth = (selected ? doc.meta.wallThickness + 40 : doc.meta.wallThickness) ;
      ctx.lineCap = "square";
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      ctx.fillStyle = "#0f172a";
      ctx.font = `${11 / zoom}px sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(formatMm(wallLength(doc, wall)), mx, my - 80);
    }

    // corners
    for (const c of doc.corners) {
      ctx.fillStyle = "#0ea5e9";
      ctx.beginPath();
      ctx.arc(c.x, c.y, 60, 0, Math.PI * 2);
      ctx.fill();
    }

    // items
    for (const item of doc.items) {
      const selected = selection?.type === "item" && selection.id === item.id;
      ctx.save();
      ctx.translate(item.x, item.y);
      ctx.rotate(item.rotation);
      ctx.fillStyle = item.color;
      ctx.strokeStyle = selected ? "#0284c7" : "#334155";
      ctx.lineWidth = selected ? 40 : 20;
      ctx.fillRect(-item.width / 2, -item.depth / 2, item.width, item.depth);
      ctx.strokeRect(-item.width / 2, -item.depth / 2, item.width, item.depth);
      ctx.fillStyle = "#1e293b";
      ctx.font = `${12 / zoom}px sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(item.name, 0, 0);
      ctx.restore();
    }

    // cameras + FOV
    for (const cam of doc.cameras) {
      const selected =
        (selection?.type === "camera" && selection.id === cam.id) ||
        doc.activeCameraId === cam.id;
      ctx.save();
      ctx.translate(cam.x, cam.y);
      ctx.rotate(cam.yaw);
      const fovRad = (cam.fov * Math.PI) / 180;
      const reach = 2500;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, reach, -fovRad / 2, fovRad / 2);
      ctx.closePath();
      ctx.fillStyle = selected ? "rgba(14, 165, 233, 0.25)" : "rgba(100, 116, 139, 0.15)";
      ctx.fill();
      ctx.fillStyle = selected ? "#0284c7" : "#334155";
      ctx.beginPath();
      ctx.moveTo(0, -80);
      ctx.lineTo(120, 0);
      ctx.lineTo(0, 80);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = "#0f172a";
      ctx.font = `${12 / zoom}px sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(cam.name, cam.x, cam.y + 200);
    }

    // draw preview
    if (drawStartCornerId && preview) {
      const start = doc.corners.find((c) => c.id === drawStartCornerId);
      if (start) {
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = doc.meta.wallThickness;
        ctx.setLineDash([80, 60]);
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(preview.x, preview.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    ctx.restore();
  }, [doc, selection, zoom, panX, panY, drawStartCornerId, preview]);

  useEffect(() => {
    draw();
  }, [draw]);

  useEffect(() => {
    const onResize = () => draw();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [draw]);

  const getLocal = (e: React.PointerEvent) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return { sx: e.clientX - rect.left, sy: e.clientY - rect.top };
  };

  const hitTest = (wx: number, wy: number) => {
    for (let i = doc.cameras.length - 1; i >= 0; i--) {
      const c = doc.cameras[i];
      if (Math.hypot(c.x - wx, c.y - wy) < 200) return { type: "camera" as const, id: c.id };
    }
    for (let i = doc.items.length - 1; i >= 0; i--) {
      const item = doc.items[i];
      const dx = wx - item.x;
      const dy = wy - item.y;
      const cos = Math.cos(-item.rotation);
      const sin = Math.sin(-item.rotation);
      const lx = dx * cos - dy * sin;
      const ly = dx * sin + dy * cos;
      if (Math.abs(lx) <= item.width / 2 && Math.abs(ly) <= item.depth / 2) {
        return { type: "item" as const, id: item.id };
      }
    }
    for (const c of doc.corners) {
      if (Math.hypot(c.x - wx, c.y - wy) < 120) return { type: "corner" as const, id: c.id };
    }
    for (const wall of doc.walls) {
      const a = doc.corners.find((c) => c.id === wall.startId);
      const b = doc.corners.find((c) => c.id === wall.endId);
      if (!a || !b) continue;
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const t = ((wx - a.x) * (b.x - a.x) + (wy - a.y) * (b.y - a.y)) / (len * len);
      if (t < 0 || t > 1) continue;
      const px = a.x + t * (b.x - a.x);
      const py = a.y + t * (b.y - a.y);
      if (Math.hypot(px - wx, py - wy) < doc.meta.wallThickness) {
        return { type: "wall" as const, id: wall.id };
      }
    }
    return null;
  };

  return (
    <canvas
      ref={canvasRef}
      className="h-full w-full touch-none"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const catalogId = e.dataTransfer.getData("application/vf-catalog");
        if (!catalogId) return;
        const { sx, sy } = {
          sx: e.clientX - canvasRef.current!.getBoundingClientRect().left,
          sy: e.clientY - canvasRef.current!.getBoundingClientRect().top,
        };
        const world = screenToWorld(sx, sy, panX, panY, zoom);
        placeFromCatalog(catalogId, world.x, world.y);
      }}
      onWheel={(e) => {
        e.preventDefault();
        const factor = e.deltaY > 0 ? 0.9 : 1.1;
        setZoom(zoom * factor);
      }}
      onPointerDown={(e) => {
        const { sx, sy } = getLocal(e);
        const world = screenToWorld(sx, sy, panX, panY, zoom);

        if (e.button === 1 || e.button === 2 || (e.button === 0 && e.altKey && tool === "move")) {
          setPanning(true);
          lastPan.current = { x: e.clientX, y: e.clientY };
          return;
        }

        if (tool === "draw") {
          if (!drawStartCornerId) beginDraw(world.x, world.y);
          else {
            finishDraw(world.x, world.y);
            setPreview(null);
          }
          return;
        }

        const hit = hitTest(world.x, world.y);
        if (tool === "delete") {
          if (hit && hit.type !== "corner") {
            setSelection({ type: hit.type, id: hit.id });
            deleteSelection();
          }
          return;
        }

        if (!hit) {
          setSelection(null);
          return;
        }
        if (hit.type === "corner") {
          dragSnapshot.current = structuredClone(doc);
          setDragCornerId(hit.id);
          return;
        }
        if (hit.type === "item") {
          dragSnapshot.current = structuredClone(doc);
          setSelection({ type: "item", id: hit.id });
          setDragItemId(hit.id);
          return;
        }
        if (hit.type === "camera") {
          dragSnapshot.current = structuredClone(doc);
          setSelection({ type: "camera", id: hit.id });
          setActiveCamera(hit.id);
          setDragItemId(hit.id);
          return;
        }
        if (hit.type === "wall") {
          setSelection({ type: "wall", id: hit.id });
        }
      }}
      onPointerMove={(e) => {
        const { sx, sy } = getLocal(e);
        const world = screenToWorld(sx, sy, panX, panY, zoom);

        if (panning) {
          setPan(panX + (e.clientX - lastPan.current.x), panY + (e.clientY - lastPan.current.y));
          lastPan.current = { x: e.clientX, y: e.clientY };
          return;
        }

        if (drawStartCornerId) {
          setPreview(updateDrawPreview(world.x, world.y));
          return;
        }

        if (dragCornerId) {
          moveCorner(dragCornerId, world.x, world.y);
          return;
        }

        if (dragItemId) {
          const grid = doc.meta.gridSize;
          const gx = Math.round(world.x / grid) * grid;
          const gy = Math.round(world.y / grid) * grid;
          applyLive((draft) => {
            const item = draft.items.find((i) => i.id === dragItemId);
            if (item) {
              item.x = gx;
              item.y = gy;
            }
            const cam = draft.cameras.find((c) => c.id === dragItemId);
            if (cam) {
              cam.x = gx;
              cam.y = gy;
            }
          });
        }
      }}
      onPointerUp={() => {
        if (dragCornerId || dragItemId) {
          pushHistoryBefore(dragSnapshot.current);
        }
        setPanning(false);
        setDragCornerId(null);
        setDragItemId(null);
      }}
      onPointerLeave={() => {
        if (dragCornerId || dragItemId) {
          pushHistoryBefore(dragSnapshot.current);
        }
        setPanning(false);
        setDragCornerId(null);
        setDragItemId(null);
      }}
      onDoubleClick={() => cancelDraw()}
      onContextMenu={(e) => e.preventDefault()}
      data-mode={mode}
    />
  );
}
