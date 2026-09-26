"use client";

import { useMemo, useState } from "react";
import { CATALOG, CATEGORY_LABELS } from "@/catalog/items";
import type { CatalogCategory } from "@/types/project";
import { cn } from "@/lib/utils";

const ORDER: CatalogCategory[] = ["openings", "furniture", "lights", "cameras"];

export function Sidebar() {
  const [category, setCategory] = useState<CatalogCategory>("furniture");
  const items = useMemo(
    () => CATALOG.filter((c) => c.category === category),
    [category]
  );

  return (
    <aside className="flex h-full w-64 flex-col border-r border-slate-200 bg-white">
      <div className="border-b border-slate-200 px-3 py-2 text-sm font-semibold text-slate-800">
        素材库
      </div>
      <div className="flex gap-1 border-b border-slate-200 p-2">
        {ORDER.map((key) => (
          <button
            key={key}
            type="button"
            className={cn(
              "flex-1 rounded px-1 py-1.5 text-xs",
              category === key
                ? "bg-sky-600 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            )}
            onClick={() => setCategory(key)}
          >
            {CATEGORY_LABELS[key]}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2 overflow-auto p-2">
        {items.map((item) => (
          <div
            key={item.id}
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData("application/vf-catalog", item.id);
              e.dataTransfer.effectAllowed = "copy";
            }}
            className="cursor-grab rounded-md border border-slate-200 bg-slate-50 p-2 hover:border-sky-400 active:cursor-grabbing"
          >
            <div
              className="mb-2 aspect-square rounded"
              style={{ background: item.color }}
            />
            <div className="truncate text-xs font-medium text-slate-700">
              {item.name}
            </div>
            <div className="text-[10px] text-slate-400">
              {item.width}×{item.depth}
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}
