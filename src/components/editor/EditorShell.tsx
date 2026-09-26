"use client";

import { BottomBar } from "@/components/editor/BottomBar";
import { PropertyPanel } from "@/components/editor/PropertyPanel";
import { Sidebar } from "@/components/editor/Sidebar";
import { TopToolbar } from "@/components/editor/TopToolbar";
import { View2D } from "@/components/editor/View2D";
import { View3D } from "@/components/editor/View3D";
import { useEditorStore } from "@/store/editor-store";

export function EditorShell() {
  const viewMode = useEditorStore((s) => s.viewMode);
  const mode = useEditorStore((s) => s.mode);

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
          {viewMode === "2d" && (
            <div className="absolute right-4 top-4 h-48 w-72 overflow-hidden rounded-lg border border-slate-300 bg-white shadow-lg">
              <div className="border-b border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-500">
                {mode === "camera" ? "相机视角" : "3D 预览"}
              </div>
              <View3D
                className="h-[calc(100%-24px)] w-full"
                variant={mode === "camera" ? "camera" : "overview"}
              />
            </div>
          )}
        </main>
        <PropertyPanel />
      </div>
      <BottomBar />
    </div>
  );
}
