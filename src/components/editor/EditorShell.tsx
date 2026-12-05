"use client";

import { useEffect } from "react";
import { BottomBar } from "@/components/editor/BottomBar";
import { Preview3DFloating } from "@/components/editor/Preview3DFloating";
import { PropertyPanel } from "@/components/editor/PropertyPanel";
import { Sidebar } from "@/components/editor/Sidebar";
import { TopToolbar } from "@/components/editor/TopToolbar";
import { View2D } from "@/components/editor/View2D";
import { View3D } from "@/components/editor/View3D";
import "@/engine/devCadImport";
import { cloneDocument } from "@/engine/serialize";
import { useEditorStore } from "@/store/editor-store";

/** 相机连续操控：线速度 mm/s、角速度 rad/s */
const MOVE_SPEED = 2800;
const TURN_SPEED = (90 * Math.PI) / 180; // 90°/s

const CAM_KEYS = new Set(["w", "a", "s", "d", "q", "e"]);

function resolveCamId(): string | null {
  const { selection, doc } = useEditorStore.getState();
  if (selection?.type === "camera") return selection.id;
  return doc.activeCameraId;
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.isContentEditable
  );
}

export function EditorShell() {
  const viewMode = useEditorStore((s) => s.viewMode);
  const setTool = useEditorStore((s) => s.setTool);
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);
  const deleteSelection = useEditorStore((s) => s.deleteSelection);

  useEffect(() => {
    const pressed = new Set<string>();
    let raf = 0;
    let lastT = 0;
    let historyPushed = false;

    const stopLoop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      lastT = 0;
      historyPushed = false;
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!pressed.size) {
        stopLoop();
        return;
      }
      const camId = resolveCamId();
      if (!camId) {
        stopLoop();
        pressed.clear();
        return;
      }

      const dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 0;
      lastT = now;
      if (dt <= 0) return;

      const store = useEditorStore.getState();
      const cam = store.doc.cameras.find((c) => c.id === camId);
      if (!cam) return;

      let dx = 0;
      let dy = 0;
      let dyaw = 0;

      // WASD 相对屏幕：W上 S下 A左 D右（画布 Y 向下）
      if (pressed.has("w")) dy -= 1;
      if (pressed.has("s")) dy += 1;
      if (pressed.has("a")) dx -= 1;
      if (pressed.has("d")) dx += 1;
      // +yaw 在屏幕上为逆时针（与 rotate(-yaw) 一致）
      if (pressed.has("q")) dyaw += TURN_SPEED;
      if (pressed.has("e")) dyaw -= TURN_SPEED;

      const len = Math.hypot(dx, dy);
      if (len > 1e-6) {
        dx = (dx / len) * MOVE_SPEED * dt;
        dy = (dy / len) * MOVE_SPEED * dt;
      } else {
        dx = 0;
        dy = 0;
      }
      dyaw *= dt;

      if (dx === 0 && dy === 0 && dyaw === 0) return;

      if (!historyPushed) {
        store.pushHistoryBefore(cloneDocument(store.doc));
        historyPushed = true;
      }

      store.applyLive((draft) => {
        const c = draft.cameras.find((x) => x.id === camId);
        if (!c) return;
        c.x += dx;
        c.y += dy;
        c.yaw += dyaw;
      });
    };

    const ensureLoop = () => {
      if (!raf) {
        lastT = 0;
        raf = requestAnimationFrame(tick);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;

      const key = e.key.toLowerCase();

      if (CAM_KEYS.has(key) && resolveCamId()) {
        if (e.repeat) {
          e.preventDefault();
          return;
        }
        e.preventDefault();
        pressed.add(key);
        ensureLoop();
        return;
      }

      if (e.key === "1") {
        e.preventDefault();
        setTool("move");
        return;
      }
      if (e.key === "2") {
        e.preventDefault();
        setTool("draw");
        return;
      }
      if (e.key === "3") {
        e.preventDefault();
        setTool("delete");
        return;
      }
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        deleteSelection();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && key === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
        return;
      }
      if (
        (e.ctrlKey || e.metaKey) &&
        (key === "y" || (key === "z" && e.shiftKey))
      ) {
        e.preventDefault();
        redo();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (CAM_KEYS.has(key)) {
        pressed.delete(key);
        if (!pressed.size) stopLoop();
      }
    };

    const onBlur = () => {
      pressed.clear();
      stopLoop();
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      stopLoop();
    };
  }, [setTool, undo, redo, deleteSelection]);

  return (
    <div className="flex h-screen flex-col bg-slate-100 text-slate-900">
      <TopToolbar />
      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <main className="relative min-w-0 flex-1">
          {viewMode === "2d" ? (
            <View2D />
          ) : (
            <View3D className="h-full w-full" variant="overview" />
          )}
          {viewMode === "2d" && <Preview3DFloating />}
        </main>
        <PropertyPanel />
      </div>
      <BottomBar />
    </div>
  );
}
