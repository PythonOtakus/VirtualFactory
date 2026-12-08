"use client";

import { useEffect, useRef, useState } from "react";
import type {
  DragEvent as ReactDragEvent,
  PointerEvent as ReactPointerEvent,
} from "react";
import {
  makeId,
  type VfItem,
  type VfLight,
  type VfOpening,
  type VfOpeningKind,
  type VfRoom,
  type VfTool,
  type VfWall,
} from "@/lib/vf/types";
import {
  openingSegment,
  wallLength,
  wallSegments,
} from "@/lib/vf/openings";
import { itemCorners } from "@/lib/vf/items";
import { formatArea, unitsToMm } from "@/lib/vf/units";

type Point = { x: number; y: number };

export type WallShape = "straight" | "arc" | "rect" | "custom";

const GRID = 20;
const ARC_SEGMENTS = 12;
const ZOOM_MIN = 0.1;
const ZOOM_MAX = 4;

function snap(value: number): number {
  return Math.round(value / GRID) * GRID;
}

function arcPolyline(
  start: Point,
  end: Point,
  reverse: boolean
): Point[] {
  const cx = (start.x + end.x) / 2;
  const cy = (start.y + end.y) / 2;
  const radius = Math.hypot(end.x - start.x, end.y - start.y) / 2;
  const base = Math.atan2(start.y - cy, start.x - cx);
  const direction = reverse ? -1 : 1;
  const points: Point[] = [];
  for (let index = 0; index <= ARC_SEGMENTS; index += 1) {
    const angle = base + direction * (Math.PI * index) / ARC_SEGMENTS;
    points.push({
      x: snap(cx + Math.cos(angle) * radius),
      y: snap(cy + Math.sin(angle) * radius),
    });
  }
  return points;
}

function polygonWalls(points: Point[]): VfWall[] {
  const walls: VfWall[] = [];
  for (let index = 0; index < points.length; index += 1) {
    const start = points[index];
    const end = points[(index + 1) % points.length];
    if (Math.hypot(end.x - start.x, end.y - start.y) < 2) continue;
    walls.push({
      id: makeId(),
      x1: start.x,
      y1: start.y,
      x2: end.x,
      y2: end.y,
    });
  }
  return walls;
}

function distanceToSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function projectOnWall(
  wall: VfWall,
  x: number,
  y: number
): { distance: number; distanceToWall: number } {
  const dx = wall.x2 - wall.x1;
  const dy = wall.y2 - wall.y1;
  const len2 = dx * dx + dy * dy || 1;
  const t = Math.max(
    0,
    Math.min(1, ((x - wall.x1) * dx + (y - wall.y1) * dy) / len2)
  );
  const px = wall.x1 + t * dx;
  const py = wall.y1 + t * dy;
  return {
    distance: t * Math.sqrt(len2),
    distanceToWall: Math.hypot(x - px, y - py),
  };
}

export function DesignCanvas({
  walls,
  openings,
  items,
  lights,
  rooms,
  tool,
  wallShape,
  zoom,
  pan,
  onZoomAt,
  showDimensions,
  showFurniture,
  showLights,
  showRooms,
  defaultWallThickness,
  selectedWallId,
  selectedItemIds,
  selectedOpeningId,
  selectedLightId,
  conflictItemIds,
  onAddWall,
  onAddWalls,
  onPan,
  onSelectWall,
  onSelectItem,
  onSelectItems,
  onSelectOpening,
  onSelectLight,
  onMoveWallStart,
  onMoveWall,
  onMoveItemStart,
  onMoveItems,
  onAddOpening,
  onAddItem,
  onDropAsset,
  onAddLight,
  onDuplicate,
  canDuplicate,
  onOpenHelp,
}: {
  walls: VfWall[];
  openings: VfOpening[];
  items: VfItem[];
  lights: VfLight[];
  rooms: VfRoom[];
  tool: VfTool;
  wallShape: WallShape;
  zoom: number;
  pan: { x: number; y: number };
  onZoomAt: (zoom: number, screenX: number, screenY: number) => void;
  showDimensions: boolean;
  showFurniture: boolean;
  showLights: boolean;
  showRooms: boolean;
  defaultWallThickness: number;
  selectedWallId: string | null;
  selectedItemIds: string[];
  selectedOpeningId: string | null;
  selectedLightId: string | null;
  conflictItemIds: Set<string>;
  onAddWall: (wall: VfWall) => void;
  onAddWalls: (walls: VfWall[]) => void;
  onPan: (dx: number, dy: number) => void;
  onSelectWall: (id: string | null) => void;
  onSelectItem: (id: string | null, additive?: boolean) => void;
  onSelectItems: (ids: string[], additive?: boolean) => void;
  onSelectOpening: (id: string | null) => void;
  onSelectLight: (id: string | null) => void;
  onMoveWallStart: () => void;
  onMoveWall: (id: string, x1: number, y1: number, x2: number, y2: number) => void;
  onMoveItemStart: () => void;
  onMoveItems: (positions: Array<{ id: string; x: number; y: number }>) => void;
  onAddOpening: (wallId: string, offset: number, kind: VfOpeningKind) => void;
  onAddItem: (x: number, y: number) => void;
  onDropAsset: (assetId: string, x: number, y: number) => void;
  onAddLight: (x: number, y: number) => void;
  onDuplicate: () => void;
  canDuplicate: boolean;
  onOpenHelp: () => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [draft, setDraft] = useState<VfWall | null>(null);
  const [draftReverse, setDraftReverse] = useState(false);
  const [marquee, setMarquee] = useState<{
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  } | null>(null);
  const [polyPoints, setPolyPoints] = useState<Point[]>([]);
  const [polyHover, setPolyHover] = useState<Point | null>(null);
  const [assetDragOver, setAssetDragOver] = useState(false);
  const [panning, setPanning] = useState(false);
  const startRef = useRef<{ point: Point; reverse: boolean } | null>(null);
  const panRef = useRef<{ x: number; y: number } | null>(null);
  const polyRef = useRef<Point[]>([]);
  const polyClickRef = useRef<{ at: number; point: Point } | null>(null);
  const marqueeRef = useRef<{
    start: Point;
    current: Point;
    additive: boolean;
    moved: boolean;
  } | null>(null);
  const dragRef = useRef<{
    wall: VfWall;
    start: Point;
    moved: boolean;
  } | null>(null);
  const itemDragRef = useRef<{
    items: VfItem[];
    start: Point;
    moved: boolean;
  } | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      polyRef.current = [];
      polyClickRef.current = null;
      setPolyPoints([]);
      setPolyHover(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const { width, height } = entry.contentRect;
      setSize({ width: Math.max(1, width), height: Math.max(1, height) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const screenX = event.clientX - rect.left;
      const screenY = event.clientY - rect.top;
      const unit =
        event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1;
      const factor = Math.exp(-event.deltaY * unit * 0.0015);
      const nextZoom = Math.min(
        ZOOM_MAX,
        Math.max(ZOOM_MIN, zoom * factor)
      );
      if (Math.abs(nextZoom - zoom) < 0.0001) return;
      onZoomAt(nextZoom, screenX, screenY);
    };
    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", onWheel);
  }, [zoom, onZoomAt]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || size.width === 0 || size.height === 0) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.floor(size.width * dpr);
    canvas.height = Math.floor(size.height * dpr);
    canvas.style.width = `${size.width}px`;
    canvas.style.height = `${size.height}px`;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#090f17";
    ctx.fillRect(0, 0, size.width, size.height);

    ctx.save();
    ctx.scale(zoom, zoom);
    ctx.translate(pan.x / zoom, pan.y / zoom);

    const worldLeft = -pan.x / zoom;
    const worldTop = -pan.y / zoom;
    const worldW = size.width / zoom;
    const worldH = size.height / zoom;

    // Grid
    ctx.lineWidth = 1 / zoom;
    const gridStartX = Math.floor(worldLeft / GRID) * GRID;
    const gridStartY = Math.floor(worldTop / GRID) * GRID;
    for (let x = gridStartX; x <= worldLeft + worldW; x += GRID) {
      ctx.strokeStyle = x % (GRID * 5) === 0 ? "#1c2634" : "#111a26";
      ctx.beginPath();
      ctx.moveTo(x, worldTop);
      ctx.lineTo(x, worldTop + worldH);
      ctx.stroke();
    }
    for (let y = gridStartY; y <= worldTop + worldH; y += GRID) {
      ctx.strokeStyle = y % (GRID * 5) === 0 ? "#1c2634" : "#111a26";
      ctx.beginPath();
      ctx.moveTo(worldLeft, y);
      ctx.lineTo(worldLeft + worldW, y);
      ctx.stroke();
    }

    // Rooms
    if (showRooms) {
      for (const room of rooms) {
        if (room.polygon.length < 3) continue;
        ctx.beginPath();
        room.polygon.forEach((point, index) => {
          if (index === 0) ctx.moveTo(point.x, point.y);
          else ctx.lineTo(point.x, point.y);
        });
        ctx.closePath();
        ctx.fillStyle = "rgba(47, 107, 255, 0.07)";
        ctx.fill();
        ctx.strokeStyle = "rgba(110, 168, 255, 0.18)";
        ctx.lineWidth = 1 / zoom;
        ctx.stroke();
      }
    }

    // Walls (split around openings)
    ctx.lineCap = "round";
    for (const wall of walls) {
      const selected = wall.id === selectedWallId;
      const thickness = wall.thickness ?? defaultWallThickness;
      const outerWidth = Math.max(3, thickness * 0.75) + (selected ? 2 : 0);
      const innerWidth = Math.max(2, thickness * 0.42) + (selected ? 1 : 0);
      const segments = wallSegments(wall, openings);
      for (const segment of segments) {
        ctx.strokeStyle = selected ? "#ffd166" : "#2f5f9e";
        ctx.lineWidth = outerWidth;
        ctx.beginPath();
        ctx.moveTo(segment.x1, segment.y1);
        ctx.lineTo(segment.x2, segment.y2);
        ctx.stroke();

        ctx.strokeStyle = selected ? "#fff3c4" : "#8fc0ff";
        ctx.lineWidth = innerWidth;
        ctx.beginPath();
        ctx.moveTo(segment.x1, segment.y1);
        ctx.lineTo(segment.x2, segment.y2);
        ctx.stroke();
      }

      if (selected) {
        for (const [x, y] of [
          [wall.x1, wall.y1],
          [wall.x2, wall.y2],
        ]) {
          ctx.beginPath();
          ctx.arc(x, y, 6 / zoom, 0, Math.PI * 2);
          ctx.fillStyle = "#ffd166";
          ctx.fill();
          ctx.strokeStyle = "#1b232e";
          ctx.lineWidth = 2 / zoom;
          ctx.stroke();
        }
      }
    }

    // Opening symbols
    const roomCenter =
      rooms.length > 0
        ? rooms.reduce(
            (sum, room) => {
              for (const point of room.polygon) {
                sum.x += point.x;
                sum.y += point.y;
                sum.count += 1;
              }
              return sum;
            },
            { x: 0, y: 0, count: 0 }
          )
        : null;
    const centerPoint =
      roomCenter && roomCenter.count > 0
        ? {
            x: roomCenter.x / roomCenter.count,
            y: roomCenter.y / roomCenter.count,
          }
        : null;
    for (const opening of openings) {
      const selected = opening.id === selectedOpeningId;
      const wall = walls.find((item) => item.id === opening.wallId);
      if (!wall) continue;
      const segment = openingSegment(wall, opening);
      if (!segment) continue;
      const length = wallLength(wall);
      if (length <= 0) continue;
      const ux = (wall.x2 - wall.x1) / length;
      const uy = (wall.y2 - wall.y1) / length;
      const nx = -uy;
      const ny = ux;
      const insideSign = centerPoint
        ? nx * (centerPoint.x - (wall.x1 + wall.x2) / 2) +
            ny * (centerPoint.y - (wall.y1 + wall.y2) / 2) >=
          0
          ? 1
          : -1
        : 1;
      const swingSign =
        (opening.swing === "out" ? -1 : 1) * insideSign;
      const openX = nx * swingSign;
      const openY = ny * swingSign;
      const frame = opening.frame !== false;

      if (opening.kind === "door") {
        const style =
          opening.style === "double" || opening.style === "sliding"
            ? opening.style
            : "single";
        if (style === "sliding") {
          const midX = (segment.x1 + segment.x2) / 2;
          const midY = (segment.y1 + segment.y2) / 2;
          const ox = nx * 2.2;
          const oy = ny * 2.2;
          ctx.strokeStyle = selected ? "#ffd166" : "#d8e7ff";
          ctx.lineWidth = (selected ? 2.2 : 1.6) / zoom;
          ctx.beginPath();
          ctx.moveTo(segment.x1 + ox, segment.y1 + oy);
          ctx.lineTo(midX + ox, midY + oy);
          ctx.moveTo(midX - ox, midY - oy);
          ctx.lineTo(segment.x2 - ox, segment.y2 - oy);
          ctx.stroke();
        } else {
          const leafWidth =
            style === "double" ? opening.width / 2 : opening.width;
          const hinges =
            style === "double"
              ? [
                  { x: segment.x1, y: segment.y1, end: false },
                  { x: segment.x2, y: segment.y2, end: true },
                ]
              : [
                  opening.hinge === "end"
                    ? { x: segment.x2, y: segment.y2, end: true }
                    : { x: segment.x1, y: segment.y1, end: false },
                ];
          for (const hinge of hinges) {
            const closedX = hinge.end ? -ux : ux;
            const closedY = hinge.end ? -uy : uy;
            const leaf = {
              x: hinge.x + openX * leafWidth,
              y: hinge.y + openY * leafWidth,
            };
            ctx.strokeStyle = selected ? "#ffd166" : "#d8e7ff";
            ctx.lineWidth = (selected ? 2.2 : 1.5) / zoom;
            ctx.beginPath();
            ctx.moveTo(hinge.x, hinge.y);
            ctx.lineTo(leaf.x, leaf.y);
            ctx.stroke();

            const closedAngle = Math.atan2(closedY, closedX);
            const openAngle = Math.atan2(openY, openX);
            let delta = openAngle - closedAngle;
            while (delta > Math.PI) delta -= Math.PI * 2;
            while (delta < -Math.PI) delta += Math.PI * 2;
            ctx.beginPath();
            ctx.arc(
              hinge.x,
              hinge.y,
              leafWidth,
              closedAngle,
              openAngle,
              delta < 0
            );
            ctx.strokeStyle = selected
              ? "rgba(255, 209, 102, 0.75)"
              : "rgba(199, 221, 255, 0.45)";
            ctx.setLineDash([4 / zoom, 4 / zoom]);
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }

        if (frame) {
          for (const point of [
            { x: segment.x1, y: segment.y1 },
            { x: segment.x2, y: segment.y2 },
          ]) {
            ctx.strokeStyle = selected ? "#ffd166" : "#b9d8ff";
            ctx.lineWidth = 2 / zoom;
            ctx.beginPath();
            ctx.moveTo(point.x - nx * 4, point.y - ny * 4);
            ctx.lineTo(point.x + nx * 4, point.y + ny * 4);
            ctx.stroke();
          }
        }
      } else {
        for (const sign of [-1, 1]) {
          const ox = nx * sign * 2.2;
          const oy = ny * sign * 2.2;
          ctx.strokeStyle = selected ? "#ffd166" : "#b9d8ff";
          ctx.lineWidth = (selected ? 2.2 : frame ? 1.6 : 1.1) / zoom;
          ctx.beginPath();
          ctx.moveTo(segment.x1 + ox, segment.y1 + oy);
          ctx.lineTo(segment.x2 + ox, segment.y2 + oy);
          ctx.stroke();
        }
        ctx.strokeStyle = selected
          ? "rgba(255, 209, 102, 0.75)"
          : "rgba(185, 216, 255, 0.5)";
        ctx.lineWidth = 1 / zoom;
        ctx.beginPath();
        ctx.moveTo(segment.x1, segment.y1);
        ctx.lineTo(segment.x2, segment.y2);
        ctx.stroke();

        const mullions = Math.max(
          opening.style === "sliding" ? 1 : 0,
          Math.min(4, opening.mullions ?? 0)
        );
        for (let index = 1; index <= mullions; index += 1) {
          const t = index / (mullions + 1);
          const px = segment.x1 + (segment.x2 - segment.x1) * t;
          const py = segment.y1 + (segment.y2 - segment.y1) * t;
          ctx.strokeStyle = selected ? "#ffd166" : "#b9d8ff";
          ctx.lineWidth = 1.4 / zoom;
          ctx.beginPath();
          ctx.moveTo(px - nx * 2.6, py - ny * 2.6);
          ctx.lineTo(px + nx * 2.6, py + ny * 2.6);
          ctx.stroke();
        }
      }
    }

    // Furniture items
    if (showFurniture) {
      for (const item of items) {
      const selected = selectedItemIds.includes(item.id);
      const conflict = conflictItemIds.has(item.id);
      ctx.save();
      ctx.translate(item.x, item.y);
      ctx.rotate(-item.rotation);
      ctx.fillStyle = conflict ? "#ef444455" : `${item.color}55`;
      ctx.strokeStyle = conflict
        ? "#ef4444"
        : selected
          ? "#ffd166"
          : item.accent;
      ctx.lineWidth = (selected || conflict ? 2.5 : 1.5) / zoom;
      ctx.beginPath();
      ctx.rect(-item.width / 2, -item.depth / 2, item.width, item.depth);
      ctx.fill();
      ctx.stroke();
      if (item.catalogId === "stairs") {
        const steps = Math.max(
          3,
          Math.min(30, Math.round(item.params?.steps ?? 14))
        );
        ctx.strokeStyle = selected ? "#ffd166" : item.accent;
        ctx.lineWidth = 1 / zoom;
        for (let index = 1; index < steps; index += 1) {
          const y = -item.depth / 2 + (item.depth * index) / steps;
          ctx.beginPath();
          ctx.moveTo(-item.width / 2, y);
          ctx.lineTo(item.width / 2, y);
          ctx.stroke();
        }
      }
      if (item.catalogId === "screen") {
        const holeW = Math.max(
          0,
          Math.min(item.width - 2, item.params?.holeWidth ?? 80)
        );
        if (holeW > 2) {
          ctx.fillStyle = "rgba(9, 15, 23, 0.85)";
          ctx.fillRect(-holeW / 2, -item.depth / 2, holeW, item.depth);
          ctx.strokeStyle = selected ? "#ffd166" : item.accent;
          ctx.lineWidth = 1 / zoom;
          ctx.setLineDash([3 / zoom, 3 / zoom]);
          ctx.strokeRect(-holeW / 2, -item.depth / 2, holeW, item.depth);
          ctx.setLineDash([]);
        }
      }
      if (selected) {
        ctx.setLineDash([6 / zoom, 4 / zoom]);
        ctx.strokeStyle = "rgba(255, 209, 102, 0.7)";
        ctx.lineWidth = 1 / zoom;
        ctx.strokeRect(
          -item.width / 2 - 4 / zoom,
          -item.depth / 2 - 4 / zoom,
          item.width + 8 / zoom,
          item.depth + 8 / zoom
        );
        ctx.setLineDash([]);
      }
      ctx.fillStyle = conflict ? "#ffb4b4" : selected ? "#ffe6a8" : "#aebdcc";
      ctx.font = `${10 / zoom}px "Segoe UI", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      if (item.width > 30 && item.depth > 20) {
        ctx.fillText(conflict ? `${item.name} · 重叠` : item.name, 0, 0);
      }
      ctx.restore();
      }
    }

    // Lights
    if (showLights) {
      for (const light of lights) {
      const selected = light.id === selectedLightId;
      ctx.save();
      ctx.translate(light.x, light.y);
      if (light.kind === "area") {
        ctx.rotate(light.rotation);
        ctx.fillStyle = `${light.color}33`;
        ctx.fillRect(
          -light.width / 2,
          -light.depth / 2,
          light.width,
          light.depth
        );
        ctx.strokeStyle = selected ? "#ffd166" : light.color;
        ctx.lineWidth = (selected ? 2.5 : 1.5) / zoom;
        ctx.strokeRect(
          -light.width / 2,
          -light.depth / 2,
          light.width,
          light.depth
        );
        ctx.fillStyle = selected ? "#ffe6a8" : "#9fb4c8";
        ctx.font = `${9 / zoom}px "Segoe UI", sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("灯带", 0, -light.depth / 2 - 12 / zoom);
      } else {
        ctx.fillStyle = `${light.color}33`;
        ctx.beginPath();
        ctx.arc(0, 0, selected ? 13 : 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = selected ? "#ffd166" : light.color;
        ctx.lineWidth = (selected ? 2.5 : 1.5) / zoom;
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.stroke();
        if (light.kind === "spot") {
          ctx.beginPath();
          ctx.moveTo(-9, 0);
          ctx.lineTo(9, 0);
          ctx.moveTo(0, -9);
          ctx.lineTo(0, 9);
          ctx.stroke();
        }
        ctx.fillStyle = selected ? "#ffe6a8" : "#9fb4c8";
        ctx.font = `${9 / zoom}px "Segoe UI", sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(light.kind === "point" ? "点光" : "射灯", 0, -16 / zoom);
      }
      ctx.restore();
      }
    }

    // Marquee selection
    if (marquee) {
      const x = Math.min(marquee.x1, marquee.x2);
      const y = Math.min(marquee.y1, marquee.y2);
      const width = Math.abs(marquee.x2 - marquee.x1);
      const height = Math.abs(marquee.y2 - marquee.y1);
      ctx.fillStyle = "rgba(47, 107, 255, 0.12)";
      ctx.fillRect(x, y, width, height);
      ctx.strokeStyle = "#6ea8ff";
      ctx.lineWidth = 1 / zoom;
      ctx.setLineDash([6 / zoom, 4 / zoom]);
      ctx.strokeRect(x, y, width, height);
      ctx.setLineDash([]);
    }

    // Draft
    if (draft) {
      ctx.strokeStyle = "#c7ddff";
      ctx.lineWidth = 2 / zoom;
      ctx.setLineDash([8 / zoom, 6 / zoom]);
      if (wallShape === "rect") {
        const x = Math.min(draft.x1, draft.x2);
        const y = Math.min(draft.y1, draft.y2);
        const width = Math.abs(draft.x2 - draft.x1);
        const height = Math.abs(draft.y2 - draft.y1);
        ctx.strokeRect(x, y, width, height);
        ctx.setLineDash([]);
        ctx.fillStyle = "#dbe8ff";
        ctx.font = `${12 / zoom}px "Segoe UI", sans-serif`;
        ctx.textAlign = "left";
        ctx.fillText(
          `${Math.round(unitsToMm(width))} × ${Math.round(unitsToMm(height))} mm`,
          x,
          y - 8 / zoom
        );
      } else if (wallShape === "arc") {
        const points = arcPolyline(
          { x: draft.x1, y: draft.y1 },
          { x: draft.x2, y: draft.y2 },
          draftReverse
        );
        ctx.beginPath();
        points.forEach((point, index) => {
          if (index === 0) ctx.moveTo(point.x, point.y);
          else ctx.lineTo(point.x, point.y);
        });
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "#dbe8ff";
        ctx.font = `${12 / zoom}px "Segoe UI", sans-serif`;
        ctx.textAlign = "left";
        ctx.fillText(
          `弧长 ${Math.round(unitsToMm(wallLength(draft)) * Math.PI / 2)} mm`,
          draft.x2 + 10 / zoom,
          draft.y2 - 10 / zoom
        );
      } else {
        ctx.beginPath();
        ctx.moveTo(draft.x1, draft.y1);
        ctx.lineTo(draft.x2, draft.y2);
        ctx.stroke();
        ctx.setLineDash([]);

        const len = Math.round(unitsToMm(wallLength(draft)));
        ctx.fillStyle = "#dbe8ff";
        ctx.font = `${12 / zoom}px "Segoe UI", sans-serif`;
        ctx.textAlign = "left";
        ctx.fillText(`${len} mm`, draft.x2 + 10 / zoom, draft.y2 - 10 / zoom);
      }
    }

    // Polygon wall draft
    if (wallShape === "custom" && polyPoints.length > 0) {
      ctx.strokeStyle = "rgba(199, 221, 255, 0.9)";
      ctx.lineWidth = 2 / zoom;
      ctx.setLineDash([8 / zoom, 6 / zoom]);
      ctx.beginPath();
      polyPoints.forEach((point, index) => {
        if (index === 0) ctx.moveTo(point.x, point.y);
        else ctx.lineTo(point.x, point.y);
      });
      if (polyHover) ctx.lineTo(polyHover.x, polyHover.y);
      ctx.stroke();
      if (polyPoints.length >= 2 && polyHover) {
        ctx.lineTo(polyPoints[0].x, polyPoints[0].y);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      for (const point of polyPoints) {
        ctx.beginPath();
        ctx.arc(point.x, point.y, 4 / zoom, 0, Math.PI * 2);
        ctx.fillStyle = "#ffd166";
        ctx.fill();
      }
      ctx.fillStyle = "#dbe8ff";
      ctx.font = `${12 / zoom}px "Segoe UI", sans-serif`;
      ctx.textAlign = "left";
      const last = polyHover ?? polyPoints[polyPoints.length - 1];
      ctx.fillText(
        `${polyPoints.length} 个点 · 双击闭合`,
        last.x + 10 / zoom,
        last.y - 10 / zoom
      );
    }

    // Dimensions
    if (showDimensions) {
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (const wall of walls) {
        const length = wallLength(wall);
        if (length < 8) continue;
        const ux = (wall.x2 - wall.x1) / length;
        const uy = (wall.y2 - wall.y1) / length;
        const nx = -uy;
        const ny = ux;
        const mx = (wall.x1 + wall.x2) / 2;
        const my = (wall.y1 + wall.y2) / 2;
        const lx = mx + nx * 14;
        const ly = my + ny * 14;
        ctx.strokeStyle = "rgba(110, 140, 170, 0.25)";
        ctx.lineWidth = 1 / zoom;
        ctx.beginPath();
        ctx.moveTo(mx + nx * 6, my + ny * 6);
        ctx.lineTo(lx, ly);
        ctx.stroke();
        ctx.fillStyle = "#6f86a0";
        ctx.font = `${10 / zoom}px "Segoe UI", sans-serif`;
        ctx.fillText(`${Math.round(unitsToMm(length))} mm`, lx + nx * 7, ly + ny * 7);
      }
    }

    // Room labels
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (showRooms) {
      for (const room of rooms) {
      if (room.polygon.length < 3) continue;
      const cx =
        room.polygon.reduce((sum, point) => sum + point.x, 0) /
        room.polygon.length;
      const cy =
        room.polygon.reduce((sum, point) => sum + point.y, 0) /
        room.polygon.length;
      ctx.fillStyle = "#8fa7c0";
      ctx.font = `${12 / zoom}px "Segoe UI", sans-serif`;
      ctx.fillText(room.name, cx, cy - 8 / zoom);
      ctx.fillStyle = "#5f7690";
      ctx.font = `${11 / zoom}px "Segoe UI", sans-serif`;
      ctx.fillText(formatArea(room.areaMm2), cx, cy + 8 / zoom);
      }
    }

    ctx.restore();
  }, [
    walls,
    openings,
    items,
    lights,
    rooms,
    draft,
    draftReverse,
    polyPoints,
    polyHover,
    marquee,
    size,
    zoom,
    pan,
    defaultWallThickness,
    selectedWallId,
    selectedItemIds,
    selectedOpeningId,
    selectedLightId,
    conflictItemIds,
    showDimensions,
    showFurniture,
    showLights,
    showRooms,
    wallShape,
  ]);

  const pointFromEvent = (e: ReactPointerEvent<HTMLCanvasElement>): Point => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: snap((e.clientX - rect.left - pan.x) / zoom),
      y: snap((e.clientY - rect.top - pan.y) / zoom),
    };
  };

  const pointFromClient = (clientX: number, clientY: number): Point | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: snap((clientX - rect.left - pan.x) / zoom),
      y: snap((clientY - rect.top - pan.y) / zoom),
    };
  };

  const hasAssetDrag = (e: ReactDragEvent<HTMLDivElement>) =>
    e.dataTransfer.types.includes("application/x-vf-asset");

  const onAssetDragOver = (e: ReactDragEvent<HTMLDivElement>) => {
    if (!hasAssetDrag(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
    setAssetDragOver(true);
  };

  const onAssetDragLeave = (e: ReactDragEvent<HTMLDivElement>) => {
    if (
      e.relatedTarget instanceof Node &&
      e.currentTarget.contains(e.relatedTarget)
    ) {
      return;
    }
    setAssetDragOver(false);
  };

  const onAssetDrop = (e: ReactDragEvent<HTMLDivElement>) => {
    const assetId = e.dataTransfer.getData("application/x-vf-asset");
    setAssetDragOver(false);
    if (!assetId) return;
    e.preventDefault();
    const point = pointFromClient(e.clientX, e.clientY);
    if (point) onDropAsset(assetId, point.x, point.y);
  };

  const nearestWall = (p: Point, tolerance = 12) =>
    walls
      .map((wall) => {
        const projection = projectOnWall(wall, p.x, p.y);
        return {
          wall,
          ...projection,
        };
      })
      .filter((entry) => entry.distanceToWall <= tolerance)
      .sort((a, b) => a.distanceToWall - b.distanceToWall)[0];

  const hitItem = (p: Point): VfItem | null => {
    if (!showFurniture) return null;
    for (let index = items.length - 1; index >= 0; index -= 1) {
      const item = items[index];
      const dx = p.x - item.x;
      const dy = p.y - item.y;
      const cos = Math.cos(item.rotation);
      const sin = Math.sin(item.rotation);
      const lx = cos * dx - sin * dy;
      const ly = sin * dx + cos * dy;
      if (Math.abs(lx) <= item.width / 2 && Math.abs(ly) <= item.depth / 2) {
        return item;
      }
    }
    return null;
  };

  const hitLight = (p: Point): VfLight | null => {
    if (!showLights) return null;
    let best: { light: VfLight; distance: number } | null = null;
    for (const light of lights) {
      if (light.kind === "area") {
        const dx = p.x - light.x;
        const dy = p.y - light.y;
        const cos = Math.cos(light.rotation);
        const sin = Math.sin(light.rotation);
        const lx = cos * dx + sin * dy;
        const ly = -sin * dx + cos * dy;
        if (
          Math.abs(lx) <= light.width / 2 + 4 &&
          Math.abs(ly) <= light.depth / 2 + 4
        ) {
          return light;
        }
        continue;
      }
      const distance = Math.hypot(p.x - light.x, p.y - light.y);
      if (distance <= 10 && (!best || distance < best.distance)) {
        best = { light, distance };
      }
    }
    return best?.light ?? null;
  };

  const hitOpening = (p: Point): VfOpening | null => {
    let best: { opening: VfOpening; distance: number } | null = null;
    for (const opening of openings) {
      const wall = walls.find((item) => item.id === opening.wallId);
      if (!wall) continue;
      const segment = openingSegment(wall, opening);
      if (!segment) continue;
      const distance = distanceToSegment(
        p.x,
        p.y,
        segment.x1,
        segment.y1,
        segment.x2,
        segment.y2
      );
      if (distance <= 8 && (!best || distance < best.distance)) {
        best = { opening, distance };
      }
    }
    return best?.opening ?? null;
  };

  const finishPolygon = (points: Point[]) => {
    if (points.length >= 3) {
      onAddWalls(polygonWalls(points));
    }
    polyRef.current = [];
    polyClickRef.current = null;
    setPolyPoints([]);
    setPolyHover(null);
  };

  const appendPolyPoint = (point: Point) => {
    const last = polyRef.current[polyRef.current.length - 1];
    if (last && Math.hypot(last.x - point.x, last.y - point.y) < 2) return;
    const next = [...polyRef.current, point];
    polyRef.current = next;
    setPolyPoints(next);
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const p = pointFromEvent(e);

    if (e.button === 1) {
      e.preventDefault();
      setPanning(true);
      panRef.current = { x: e.clientX, y: e.clientY };
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore synthetic capture failures
      }
      return;
    }

    if (tool === "wall" && wallShape === "custom") {
      const now = Date.now();
      const lastClick = polyClickRef.current;
      if (
        lastClick &&
        now - lastClick.at < 420 &&
        Math.hypot(lastClick.point.x - p.x, lastClick.point.y - p.y) < 8 &&
        polyRef.current.length >= 3
      ) {
        finishPolygon(polyRef.current);
        return;
      }
      appendPolyPoint(p);
      polyClickRef.current = { at: now, point: p };
      return;
    }

    if (tool === "door" || tool === "window") {
      const hit = nearestWall(p);
      if (!hit) return;
      onAddOpening(hit.wall.id, hit.distance, tool);
      return;
    }

    if (tool === "item") {
      onAddItem(p.x, p.y);
      return;
    }

    if (tool === "light") {
      onAddLight(p.x, p.y);
      return;
    }

    if (tool === "select") {
      const light = hitLight(p);
      if (light) {
        onSelectLight(light.id);
        return;
      }
      const item = hitItem(p);
      if (item) {
        if (e.shiftKey) {
          onSelectItem(item.id, true);
          return;
        }
        const dragIds = selectedItemIds.includes(item.id)
          ? selectedItemIds
          : [item.id];
        if (!selectedItemIds.includes(item.id)) {
          onSelectItem(item.id);
        }
        itemDragRef.current = {
          items: items.filter((entry) => dragIds.includes(entry.id)),
          start: p,
          moved: false,
        };
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // ignore synthetic capture failures
        }
        return;
      }
      const opening = hitOpening(p);
      if (opening) {
        onSelectOpening(opening.id);
        return;
      }
      const hit = nearestWall(p, 10);
      if (hit) {
        onSelectWall(hit.wall.id);
        dragRef.current = { wall: hit.wall, start: p, moved: false };
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // ignore synthetic capture failures
        }
        return;
      }
      if (!e.shiftKey) {
        onSelectWall(null);
        onSelectItem(null);
        onSelectOpening(null);
        onSelectLight(null);
      }
      dragRef.current = null;
      marqueeRef.current = {
        start: p,
        current: p,
        additive: e.shiftKey,
        moved: false,
      };
      setMarquee(null);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore synthetic capture failures
      }
      return;
    }

    if (tool !== "wall") return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Synthetic pointer events in tests may not have an active capture.
    }
    startRef.current = { point: p, reverse: e.shiftKey };
    setDraftReverse(e.shiftKey);
    setDraft({ id: "draft", x1: p.x, y1: p.y, x2: p.x, y2: p.y });
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const p = pointFromEvent(e);
    if (panRef.current) {
      const previous = panRef.current;
      panRef.current = { x: e.clientX, y: e.clientY };
      onPan(e.clientX - previous.x, e.clientY - previous.y);
      return;
    }
    if (tool === "wall" && wallShape === "custom") {
      setPolyHover(p);
      return;
    }
    if (marqueeRef.current) {
      const marquee = marqueeRef.current;
      marquee.current = p;
      if (Math.hypot(p.x - marquee.start.x, p.y - marquee.start.y) > 4) {
        marquee.moved = true;
      }
      if (marquee.moved) {
        setMarquee({
          x1: marquee.start.x,
          y1: marquee.start.y,
          x2: p.x,
          y2: p.y,
        });
      }
      return;
    }
    if (itemDragRef.current) {
      const { items: dragItems, start, moved } = itemDragRef.current;
      const dx = p.x - start.x;
      const dy = p.y - start.y;
      if (!moved && Math.hypot(dx, dy) < GRID / 2) return;
      if (!moved) {
        itemDragRef.current.moved = true;
        onMoveItemStart();
      }
      onMoveItems(
        dragItems.map((item) => ({
          id: item.id,
          x: snap(item.x + dx),
          y: snap(item.y + dy),
        }))
      );
      return;
    }
    if (dragRef.current) {
      const { wall, start, moved } = dragRef.current;
      const dx = p.x - start.x;
      const dy = p.y - start.y;
      if (!moved && Math.hypot(dx, dy) < GRID / 2) return;
      if (!moved) {
        dragRef.current.moved = true;
        onMoveWallStart();
      }
      onMoveWall(
        wall.id,
        snap(wall.x1 + dx),
        snap(wall.y1 + dy),
        snap(wall.x2 + dx),
        snap(wall.y2 + dy)
      );
      return;
    }
    if (tool !== "wall" || !startRef.current) return;
    setDraftReverse(e.shiftKey);
    setDraft({
      id: "draft",
      x1: startRef.current.point.x,
      y1: startRef.current.point.y,
      x2: p.x,
      y2: p.y,
    });
  };

  const finish = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (panRef.current) {
      panRef.current = null;
      setPanning(false);
      return;
    }
    if (tool === "wall" && wallShape === "custom") {
      return;
    }
    if (marqueeRef.current) {
      const marquee = marqueeRef.current;
      marqueeRef.current = null;
      setMarquee(null);
      if (!marquee.moved) return;
      const minX = Math.min(marquee.start.x, marquee.current.x);
      const maxX = Math.max(marquee.start.x, marquee.current.x);
      const minY = Math.min(marquee.start.y, marquee.current.y);
      const maxY = Math.max(marquee.start.y, marquee.current.y);
      const ids = showFurniture
        ? items
            .filter((item) => {
              const corners = itemCorners(item);
              const xs = corners.map((corner) => corner.x);
              const ys = corners.map((corner) => corner.y);
              return !(
                Math.max(...xs) < minX ||
                Math.min(...xs) > maxX ||
                Math.max(...ys) < minY ||
                Math.min(...ys) > maxY
              );
            })
            .map((item) => item.id)
        : [];
      onSelectItems(ids, marquee.additive);
      return;
    }
    if (itemDragRef.current) {
      itemDragRef.current = null;
      return;
    }
    if (dragRef.current) {
      dragRef.current = null;
      return;
    }
    if (!startRef.current) return;
    const p = pointFromEvent(e);
    const start = startRef.current;
    startRef.current = null;
    setDraft(null);
    if (Math.hypot(p.x - start.point.x, p.y - start.point.y) < GRID) return;
    if (wallShape === "rect") {
      const x1 = Math.min(start.point.x, p.x);
      const x2 = Math.max(start.point.x, p.x);
      const y1 = Math.min(start.point.y, p.y);
      const y2 = Math.max(start.point.y, p.y);
      onAddWalls(
        polygonWalls([
          { x: x1, y: y1 },
          { x: x2, y: y1 },
          { x: x2, y: y2 },
          { x: x1, y: y2 },
        ])
      );
      return;
    }
    if (wallShape === "arc") {
      const points = arcPolyline(start.point, p, start.reverse);
      onAddWalls(polygonWalls(points).slice(0, points.length - 1));
      return;
    }
    onAddWall({
      id: makeId(),
      x1: start.point.x,
      y1: start.point.y,
      x2: p.x,
      y2: p.y,
    });
  };

  return (
    <div
      ref={wrapRef}
      className={`relative h-full w-full overflow-hidden ${
        assetDragOver ? "ring-2 ring-inset ring-[#4c8dff]" : ""
      }`}
      onDragEnter={onAssetDragOver}
      onDragOver={onAssetDragOver}
      onDragLeave={onAssetDragLeave}
      onDrop={onAssetDrop}
    >
      <canvas
        ref={canvasRef}
        className="block touch-none"
        style={{
          cursor: panning
            ? "grabbing"
            : tool === "select"
              ? "default"
              : "crosshair",
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finish}
        onAuxClick={(e) => {
          if (e.button === 1) e.preventDefault();
        }}
        onMouseDown={(e) => {
          if (e.button === 1) e.preventDefault();
        }}
        onPointerCancel={() => {
          startRef.current = null;
          panRef.current = null;
          setPanning(false);
          dragRef.current = null;
          itemDragRef.current = null;
          marqueeRef.current = null;
          polyRef.current = [];
          polyClickRef.current = null;
          setPolyPoints([]);
          setPolyHover(null);
          setDraft(null);
          setMarquee(null);
        }}
      />
      {assetDragOver && (
        <div className="pointer-events-none absolute inset-3 z-10 flex items-center justify-center rounded-lg border-2 border-dashed border-[#4c8dff]/70 bg-[#2f6bff]/10 text-xs font-medium text-[#9cc4ff]">
          松开鼠标，将素材放置到画布
        </div>
      )}
    </div>
  );
}
