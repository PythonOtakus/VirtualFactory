"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  paintCadUnderlay,
  paintCadUnderlayHidden,
  paintCanvasBackground,
  paintCorners,
  paintDimensions,
  paintGrid,
  paintRoomLabels,
  paintRooms,
  paintWallPreview,
  paintWalls,
  roomLabelAnchor,
  roomPolygon,
  textLodForZoom,
} from "@/components/editor/paint2d";
import { pointInPolygon } from "@/engine/geometry";
import { useEditorStore } from "@/store/editor-store";
import type { ProjectDocument } from "@/types/project";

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

function worldToScreen(
  x: number,
  y: number,
  panX: number,
  panY: number,
  zoom: number
) {
  return { sx: x * zoom + panX, sy: y * zoom + panY };
}

export function View2D() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [preview, setPreview] = useState<{ x: number; y: number } | null>(null);
  const [dragCornerId, setDragCornerId] = useState<string | null>(null);
  const [dragWallId, setDragWallId] = useState<string | null>(null);
  const [dragItemId, setDragItemId] = useState<string | null>(null);
  const [panning, setPanning] = useState(false);
  const [editingRoomId, setEditingRoomId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const editInputRef = useRef<HTMLInputElement>(null);
  const lastPan = useRef({ x: 0, y: 0 });
  const renameSnapshot = useRef<ProjectDocument | null>(null);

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
  const moveWall = useEditorStore((s) => s.moveWall);
  const applyLive = useEditorStore((s) => s.applyLive);
  const pushHistoryBefore = useEditorStore((s) => s.pushHistoryBefore);
  const setSelection = useEditorStore((s) => s.setSelection);
  const deleteEntity = useEditorStore((s) => s.deleteEntity);
  const placeFromCatalog = useEditorStore((s) => s.placeFromCatalog);
  const setPan = useEditorStore((s) => s.setPan);
  const setZoom = useEditorStore((s) => s.setZoom);
  const setActiveCamera = useEditorStore((s) => s.setActiveCamera);
  const renameRoom = useEditorStore((s) => s.renameRoom);
  const dragSnapshot = useRef(doc);

  const beginRoomEdit = useCallback(
    (roomId: string) => {
      const room = doc.rooms.find((r) => r.id === roomId);
      if (!room) return;
      renameSnapshot.current = structuredClone(doc);
      setEditingRoomId(roomId);
      setEditingName(room.name);
      setSelection({ type: "room", id: roomId });
      requestAnimationFrame(() => {
        editInputRef.current?.focus();
        editInputRef.current?.select();
      });
    },
    [doc, setSelection]
  );

  const commitRoomEdit = useCallback(() => {
    if (!editingRoomId) return;
    const name = editingName.trim() || "未命名房间";
    renameRoom(editingRoomId, name);
    if (renameSnapshot.current) {
      pushHistoryBefore(renameSnapshot.current);
    }
    setEditingRoomId(null);
  }, [editingRoomId, editingName, renameRoom, pushHistoryBefore]);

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

    paintCanvasBackground(ctx, w, h);

    ctx.save();
    ctx.translate(panX, panY);
    ctx.scale(zoom, zoom);

    paintGrid(ctx, zoom, panX, panY, w, h, doc.meta.gridSize);
    paintCadUnderlay(ctx, doc, zoom);
    paintCadUnderlayHidden(ctx, doc, zoom);
    paintRooms(
      ctx,
      doc,
      zoom,
      selection?.type === "room" ? selection.id : null
    );
    paintWalls(
      ctx,
      doc,
      zoom,
      selection?.type === "wall" ? selection.id : null
    );
    paintDimensions(ctx, doc, zoom);
    paintCorners(ctx, doc, zoom, tool === "move" || tool === "draw");

    const textLod = textLodForZoom(zoom);
    const showItemLabels = textLod === "detail";
    const showCamLabels = textLod !== "overview";

    // items：送风主管/支管/封头、HEPA、回风管/回风口
    for (const item of doc.items) {
      const selected = selection?.type === "item" && selection.id === item.id;
      const sx = item.scaleX ?? 1;
      ctx.save();
      ctx.translate(item.x, item.y);
      ctx.rotate(item.rotation);

      if (item.catalogId === "hepa-unit") {
        const s = Math.max(item.width, item.depth) * 0.92;
        ctx.fillStyle = selected ? "#e8f4fc" : "#f7fafc";
        ctx.strokeStyle = selected ? "#2b7bb9" : "#4a7c9b";
        ctx.lineWidth = selected ? 36 : 22;
        ctx.fillRect(-s / 2, -s / 2, s, s);
        ctx.strokeRect(-s / 2, -s / 2, s, s);
        ctx.beginPath();
        ctx.moveTo(-s * 0.32, -s * 0.32);
        ctx.lineTo(s * 0.32, s * 0.32);
        ctx.moveTo(s * 0.32, -s * 0.32);
        ctx.lineTo(-s * 0.32, s * 0.32);
        ctx.moveTo(-s * 0.28, 0);
        ctx.lineTo(s * 0.28, 0);
        ctx.moveTo(0, -s * 0.28);
        ctx.lineTo(0, s * 0.28);
        ctx.strokeStyle = selected ? "#2b7bb9" : "#3d6f8c";
        ctx.lineWidth = 18;
        ctx.stroke();
        if (showItemLabels) {
          ctx.fillStyle = "#1e4a5f";
          ctx.font = `bold ${Math.max(11, 14 / zoom)}px sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("HEPA", 0, s * 0.38);
        }
      } else if (item.catalogId === "return-grille") {
        const w = item.width;
        const d = item.depth;
        ctx.fillStyle = selected ? "#d6eaf4" : "#c5dce8";
        ctx.strokeStyle = selected ? "#2b7bb9" : "#3d6f8c";
        ctx.lineWidth = selected ? 32 : 20;
        ctx.fillRect(-w / 2, -d / 2, w, d);
        ctx.strokeRect(-w / 2, -d / 2, w, d);
        const lines = 4;
        ctx.beginPath();
        for (let i = 1; i < lines; i++) {
          const yy = -d / 2 + (d * i) / lines;
          ctx.moveTo(-w * 0.4, yy);
          ctx.lineTo(w * 0.4, yy);
        }
        ctx.strokeStyle = "#2f5f75";
        ctx.lineWidth = 12;
        ctx.stroke();
        if (showItemLabels) {
          ctx.fillStyle = "#1e4a5f";
          ctx.font = `bold ${Math.max(10, 12 / zoom)}px sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("回", 0, 0);
        }
      } else if (item.catalogId === "door" || item.catalogId === "window") {
        const w = item.width * sx;
        const d = Math.max(item.depth, 80);
        ctx.fillStyle =
          item.catalogId === "door"
            ? selected
              ? "#c4a574"
              : "#b8956a"
            : selected
              ? "#a8d4ec"
              : "#8ec4e0";
        ctx.strokeStyle = selected ? "#2b7bb9" : "#555555";
        ctx.lineWidth = selected ? 28 : 16;
        ctx.fillRect(-w / 2, -d / 2, w, d);
        ctx.strokeRect(-w / 2, -d / 2, w, d);
        if (item.catalogId === "door") {
          ctx.beginPath();
          ctx.arc(-w / 2, 0, w * 0.85, -Math.PI / 2, 0);
          ctx.stroke();
        }
      } else if (item.catalogId === "equipment-placeholder") {
        // 小方块标记，避免被看成未闭合墙段
        const s = 220;
        ctx.fillStyle = selected ? "#fde68a" : "#fef3c7";
        ctx.strokeStyle = selected ? "#2b7bb9" : "#d97706";
        ctx.lineWidth = selected ? 28 : 16;
        ctx.fillRect(-s / 2, -s / 2, s, s);
        ctx.strokeRect(-s / 2, -s / 2, s, s);
        if (showItemLabels) {
          ctx.fillStyle = "#92400e";
          ctx.font = `${Math.max(10, 11 / zoom)}px sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("设备", 0, 0);
        }
      } else {
        const isSupplyMain = item.catalogId === "duct-main";
        const isReturnMain = item.catalogId === "duct-return";
        const isBranch = item.catalogId === "duct-branch";
        const isCap = item.catalogId === "duct-cap";
        const isDuct =
          isSupplyMain || isReturnMain || isBranch || isCap;
        const w = item.width * sx;
        const d = item.depth;
        if (isDuct) {
          // 风管用半透明青灰描边+中线，避免实心黑条被当成「未闭合墙」
          if (isReturnMain) {
            ctx.fillStyle = selected
              ? "rgba(56, 189, 248, 0.28)"
              : "rgba(125, 211, 252, 0.2)";
            ctx.strokeStyle = selected ? "#0284c7" : "#0369a1";
          } else {
            ctx.fillStyle = selected
              ? "rgba(45, 212, 191, 0.28)"
              : "rgba(94, 234, 212, 0.18)";
            ctx.strokeStyle = selected ? "#0f766e" : "#0d9488";
          }
          ctx.lineWidth = selected ? 36 : 22;
          ctx.fillRect(-w / 2, -d / 2, w, d);
          ctx.strokeRect(-w / 2, -d / 2, w, d);
          ctx.beginPath();
          ctx.moveTo(-w / 2, 0);
          ctx.lineTo(w / 2, 0);
          ctx.setLineDash([80, 60]);
          ctx.lineWidth = 14;
          ctx.stroke();
          ctx.setLineDash([]);
        } else {
          ctx.fillStyle = item.color;
          ctx.strokeStyle = selected ? "#2b7bb9" : "#555555";
          ctx.lineWidth = selected ? 36 : 18;
          ctx.fillRect(-w / 2, -d / 2, w, d);
          ctx.strokeRect(-w / 2, -d / 2, w, d);
        }
      }
      ctx.restore();
    }

    // cameras + FOV
    for (const cam of doc.cameras) {
      const selected =
        (selection?.type === "camera" && selection.id === cam.id) ||
        doc.activeCameraId === cam.id;
      ctx.save();
      ctx.translate(cam.x, cam.y);
      // canvas Y 向下，取反后 +yaw 在屏幕上为逆时针
      ctx.rotate(-cam.yaw);
      const fovRad = (cam.fov * Math.PI) / 180;
      const reach = 2500;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, reach, -fovRad / 2, fovRad / 2);
      ctx.closePath();
      ctx.fillStyle = selected
        ? "rgba(43, 123, 185, 0.22)"
        : "rgba(100, 116, 139, 0.12)";
      ctx.fill();
      ctx.fillStyle = selected ? "#2b7bb9" : "#444444";
      ctx.beginPath();
      ctx.moveTo(0, -80);
      ctx.lineTo(120, 0);
      ctx.lineTo(0, 80);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      if (showCamLabels) {
        ctx.fillStyle = "#222222";
        ctx.font = `${12 / zoom}px sans-serif`;
        ctx.textAlign = "center";
        ctx.fillText(cam.name, cam.x, cam.y + 200);
      }
    }

    if (drawStartCornerId && preview) {
      const start = doc.corners.find((c) => c.id === drawStartCornerId);
      if (start) {
        paintWallPreview(
          ctx,
          start.x,
          start.y,
          preview.x,
          preview.y,
          doc.meta.wallThickness,
          zoom
        );
      }
    }

    // 标签最后绘制，不被墙/尺寸/家具挡住
    paintRoomLabels(
      ctx,
      doc,
      zoom,
      selection?.type === "room" ? selection.id : null,
      editingRoomId
    );

    ctx.restore();
  }, [
    doc,
    selection,
    zoom,
    panX,
    panY,
    drawStartCornerId,
    preview,
    tool,
    editingRoomId,
  ]);

  useEffect(() => {
    draw();
  }, [draw]);

  useEffect(() => {
    const onResize = () => draw();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [draw]);

  const getLocal = (e: { clientX: number; clientY: number }) => {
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
      const sx = item.scaleX ?? 1;
      const hw = (item.width * sx) / 2;
      const hd = item.depth / 2;
      const dx = wx - item.x;
      const dy = wy - item.y;
      const cos = Math.cos(-item.rotation);
      const sin = Math.sin(-item.rotation);
      const lx = dx * cos - dy * sin;
      const ly = dx * sin + dy * cos;
      if (Math.abs(lx) <= hw && Math.abs(ly) <= hd) {
        return { type: "item" as const, id: item.id };
      }
    }

    let bestWall: { id: string; dist: number } | null = null;
    for (const wall of doc.walls) {
      const a = doc.corners.find((c) => c.id === wall.startId);
      const b = doc.corners.find((c) => c.id === wall.endId);
      if (!a || !b) continue;
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const t = ((wx - a.x) * (b.x - a.x) + (wy - a.y) * (b.y - a.y)) / (len * len);
      if (t < 0 || t > 1) continue;
      const px = a.x + t * (b.x - a.x);
      const py = a.y + t * (b.y - a.y);
      const d = Math.hypot(px - wx, py - wy);
      const threshold = Math.max(doc.meta.wallThickness, 80);
      if (d < threshold && (!bestWall || d < bestWall.dist)) {
        bestWall = { id: wall.id, dist: d };
      }
    }

    let bestCorner: { id: string; dist: number } | null = null;
    for (const c of doc.corners) {
      const d = Math.hypot(c.x - wx, c.y - wy);
      if (d < 100 && (!bestCorner || d < bestCorner.dist)) {
        bestCorner = { id: c.id, dist: d };
      }
    }

    // 移动模式：墙身优先（便于沿法线拖墙）；端点很近时仍可拖角点
    if (tool === "move") {
      if (bestCorner && bestCorner.dist < 60) {
        return { type: "corner" as const, id: bestCorner.id };
      }
      if (bestWall) return { type: "wall" as const, id: bestWall.id };
      if (bestCorner) return { type: "corner" as const, id: bestCorner.id };
    } else {
      if (bestCorner) return { type: "corner" as const, id: bestCorner.id };
      if (bestWall) return { type: "wall" as const, id: bestWall.id };
    }

    // 点到地板：选中房间
    for (let i = doc.rooms.length - 1; i >= 0; i--) {
      const room = doc.rooms[i];
      const pts = roomPolygon(doc, room.id);
      if (pts.length >= 3 && pointInPolygon(wx, wy, pts)) {
        return { type: "room" as const, id: room.id };
      }
    }
    return null;
  };

  const editAnchor = editingRoomId
    ? roomLabelAnchor(doc, editingRoomId)
    : null;
  const editScreen = editAnchor
    ? worldToScreen(editAnchor.x, editAnchor.y, panX, panY, zoom)
    : null;

  return (
    <div className="relative h-full w-full" data-vf-canvas>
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
          if (editingRoomId) {
            commitRoomEdit();
          }
          const { sx, sy } = getLocal(e);
          const world = screenToWorld(sx, sy, panX, panY, zoom);

          if (
            e.button === 1 ||
            e.button === 2 ||
            (e.button === 0 && e.altKey && tool === "move")
          ) {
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
            if (!hit) return;
            if (hit.type === "room") return;
            if (hit.type === "corner") {
              deleteEntity("corner", hit.id);
            } else {
              deleteEntity(hit.type, hit.id);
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
            if (tool === "move") {
              dragSnapshot.current = structuredClone(doc);
              setDragWallId(hit.id);
            }
            return;
          }
          if (hit.type === "room") {
            setSelection({ type: "room", id: hit.id });
          }
        }}
        onPointerMove={(e) => {
          const { sx, sy } = getLocal(e);
          const world = screenToWorld(sx, sy, panX, panY, zoom);

          if (panning) {
            setPan(
              panX + (e.clientX - lastPan.current.x),
              panY + (e.clientY - lastPan.current.y)
            );
            lastPan.current = { x: e.clientX, y: e.clientY };
            return;
          }

          if (drawStartCornerId) {
            setPreview(updateDrawPreview(world.x, world.y));
            return;
          }

          if (dragWallId) {
            moveWall(dragWallId, world.x, world.y);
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
          if (dragCornerId || dragItemId || dragWallId) {
            pushHistoryBefore(dragSnapshot.current);
          }
          setPanning(false);
          setDragCornerId(null);
          setDragWallId(null);
          setDragItemId(null);
        }}
        onPointerLeave={() => {
          if (dragCornerId || dragItemId || dragWallId) {
            pushHistoryBefore(dragSnapshot.current);
          }
          setPanning(false);
          setDragCornerId(null);
          setDragWallId(null);
          setDragItemId(null);
        }}
        onDoubleClick={(e) => {
          if (tool === "draw") {
            cancelDraw();
            return;
          }
          const { sx, sy } = getLocal(e);
          const world = screenToWorld(sx, sy, panX, panY, zoom);
          const hit = hitTest(world.x, world.y);
          if (hit?.type === "room") {
            beginRoomEdit(hit.id);
            return;
          }
          // 双击空白处若在房间内也进入编辑
          for (const room of doc.rooms) {
            const pts = roomPolygon(doc, room.id);
            if (pts.length >= 3 && pointInPolygon(world.x, world.y, pts)) {
              beginRoomEdit(room.id);
              return;
            }
          }
        }}
        onContextMenu={(e) => e.preventDefault()}
        data-mode={mode}
      />
      {editScreen && editingRoomId && (
        <input
          ref={editInputRef}
          className="absolute z-20 -translate-x-1/2 -translate-y-1/2 rounded border border-sky-500 bg-white px-2 py-1 text-center text-sm font-medium text-slate-800 shadow-md outline-none"
          style={{
            left: editScreen.sx,
            top: editScreen.sy - 8,
            minWidth: 96,
          }}
          value={editingName}
          onChange={(e) => {
            setEditingName(e.target.value);
            renameRoom(editingRoomId, e.target.value);
          }}
          onBlur={commitRoomEdit}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === "Enter") {
              e.preventDefault();
              commitRoomEdit();
            }
            if (e.key === "Escape") {
              e.preventDefault();
              const prev = renameSnapshot.current?.rooms.find(
                (r) => r.id === editingRoomId
              )?.name;
              renameRoom(editingRoomId, prev ?? "房间");
              setEditingRoomId(null);
            }
          }}
        />
      )}
    </div>
  );
}
