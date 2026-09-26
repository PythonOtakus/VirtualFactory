"use client";

import {
  Camera,
  Download,
  FolderOpen,
  Redo2,
  Save,
  Trash2,
  Undo2,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { saveProject } from "@/engine/storage";
import { parseDocument, serializeDocument } from "@/engine/serialize";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/store/editor-store";
import type { EditorTool } from "@/types/project";

const TOOLS: { id: EditorTool; label: string }[] = [
  { id: "move", label: "移动" },
  { id: "draw", label: "画墙" },
  { id: "delete", label: "删除" },
];

export function TopToolbar() {
  const tool = useEditorStore((s) => s.tool);
  const mode = useEditorStore((s) => s.mode);
  const doc = useEditorStore((s) => s.doc);
  const projectId = useEditorStore((s) => s.projectId);
  const setTool = useEditorStore((s) => s.setTool);
  const setMode = useEditorStore((s) => s.setMode);
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);
  const replaceDocument = useEditorStore((s) => s.replaceDocument);
  const setName = useEditorStore((s) => s.setName);

  const onSave = async () => {
    const id = await saveProject(doc, projectId ?? undefined);
    useEditorStore.setState({ projectId: id });
  };

  const onExport = () => {
    const blob = new Blob([serializeDocument(doc)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${doc.name || "virtual-factory"}.vf.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const onImport = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,.vf.json";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      const text = await file.text();
      replaceDocument(parseDocument(text), null);
    };
    input.click();
  };

  return (
    <header className="flex h-12 items-center gap-2 border-b border-slate-200 bg-white px-3">
      <div className="text-sm font-bold tracking-tight text-slate-900">
        VirtualFactory
      </div>
      <input
        className="ml-2 w-40 rounded border border-transparent bg-transparent px-2 py-1 text-sm hover:border-slate-200 focus:border-sky-400 focus:outline-none"
        value={doc.name}
        onChange={(e) => setName(e.target.value)}
      />
      <div className="mx-2 h-5 w-px bg-slate-200" />
      {TOOLS.map((t) => (
        <Button
          key={t.id}
          size="sm"
          variant={tool === t.id ? "default" : "ghost"}
          onClick={() => setTool(t.id)}
        >
          {t.label}
        </Button>
      ))}
      <div className="mx-2 h-5 w-px bg-slate-200" />
      <Button size="sm" variant="ghost" onClick={undo} title="撤销">
        <Undo2 className="h-4 w-4" />
      </Button>
      <Button size="sm" variant="ghost" onClick={redo} title="重做">
        <Redo2 className="h-4 w-4" />
      </Button>
      <div className="mx-2 h-5 w-px bg-slate-200" />
      <Button size="sm" variant="ghost" onClick={onSave}>
        <Save className="h-4 w-4" />
        保存
      </Button>
      <Button size="sm" variant="ghost" onClick={onExport}>
        <Download className="h-4 w-4" />
        导出
      </Button>
      <Button size="sm" variant="ghost" onClick={onImport}>
        <Upload className="h-4 w-4" />
        导入
      </Button>
      <Button
        size="sm"
        variant="ghost"
        onClick={() => {
          if (confirm("清空当前户型？")) {
            replaceDocument(
              {
                ...doc,
                corners: [],
                walls: [],
                rooms: [],
                items: [],
                cameras: [],
                activeCameraId: null,
              },
              projectId
            );
          }
        }}
      >
        <Trash2 className="h-4 w-4" />
        清空
      </Button>
      <div className="flex-1" />
      <Button
        size="sm"
        variant={mode === "edit" ? "default" : "outline"}
        onClick={() => setMode("edit")}
      >
        <FolderOpen className="h-4 w-4" />
        编辑
      </Button>
      <Button
        size="sm"
        className={cn(mode === "camera" && "bg-sky-700")}
        variant={mode === "camera" ? "default" : "outline"}
        onClick={() => setMode("camera")}
      >
        <Camera className="h-4 w-4" />
        相机/渲染
      </Button>
    </header>
  );
}
