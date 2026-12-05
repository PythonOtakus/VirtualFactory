"use client";

import { useState } from "react";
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
import { CadImportDialog } from "@/components/editor/CadImportDialog";
import { parseCadFile, type CadParseResult } from "@/engine/cad";
import { saveProject } from "@/engine/storage";
import { parseDocument, serializeDocument } from "@/engine/serialize";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/store/editor-store";
import type { EditorTool } from "@/types/project";

const TOOLS: { id: EditorTool; label: string; key: string }[] = [
  { id: "move", label: "移动", key: "1" },
  { id: "draw", label: "画墙", key: "2" },
  { id: "delete", label: "删除", key: "3" },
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
  const fitDocumentView = useEditorStore((s) => s.fitDocumentView);
  const setName = useEditorStore((s) => s.setName);
  const [cadOpen, setCadOpen] = useState(false);
  const [cadFileName, setCadFileName] = useState("");
  const [cadParse, setCadParse] = useState<CadParseResult | null>(null);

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
    input.accept = ".json,.vf.json,.dwg,.dxf";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      const lower = file.name.toLowerCase();
      if (lower.endsWith(".dwg") || lower.endsWith(".dxf")) {
        if (
          !confirm(
            "导入 CAD 将替换当前户型（墙/房间/构件/相机清空，层高与环境保留）。可在对话框选择「全量识别」或「快速户型」。继续？"
          )
        ) {
          return;
        }
        try {
          const parsed = await parseCadFile(file);
          setCadFileName(file.name);
          setCadParse(parsed);
          setCadOpen(true);
        } catch (e) {
          alert(e instanceof Error ? e.message : "CAD 解析失败");
        }
        return;
      }
      const text = await file.text();
      replaceDocument(parseDocument(text), null);
      requestAnimationFrame(() => {
        const el = document.querySelector("[data-vf-canvas]");
        fitDocumentView(el?.clientWidth || 960, el?.clientHeight || 640);
      });
    };
    input.click();
  };

  return (
    <>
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
            title={`${t.label} (${t.key})`}
          >
            {t.label}
            <span className="text-[10px] opacity-60">{t.key}</span>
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
        <Button
          size="sm"
          variant="ghost"
          onClick={onImport}
          title="导入 .vf.json / .dwg / .dxf"
        >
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
      {cadParse && (
        <CadImportDialog
          open={cadOpen}
          fileName={cadFileName}
          parse={cadParse}
          onClose={() => {
            setCadOpen(false);
            setCadParse(null);
          }}
        />
      )}
    </>
  );
}
