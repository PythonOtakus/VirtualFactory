import { wallLength } from "./openings";
import { areaMm2ToM2, unitsToMm } from "./units";
import { MATERIALS } from "./materials";
import {
  COSTING_CATEGORIES,
  DEFAULT_COSTING,
  LOSS_CATEGORIES,
  type VfCosting,
  type VfProject,
} from "./types";

export type BoqRow = {
  category: string;
  name: string;
  spec: string;
  quantity: number;
  unit: string;
  note: string;
  unitPrice?: number;
  amount?: number;
  lossRate?: number;
  pricedQuantity?: number;
  sourceIds?: string[];
};

export const BOQ_TAX_RATE = DEFAULT_COSTING.taxRate;

/** 参考单价，仅用于本地估算，不作为正式报价 */
export const DEFAULT_UNIT_PRICES: Record<string, number> = DEFAULT_COSTING.prices;

export type BoqSummary = {
  rows: BoqRow[];
  subtotal: number;
  taxRate: number;
  tax: number;
  total: number;
};

const CATEGORY_ORDER = [
  "墙面",
  "地面",
  "吊顶",
  "踢脚线",
  "门",
  "窗",
  "家具",
  "灯具",
];

function materialName(id: string | undefined, fallback: string): string {
  if (!id) return fallback;
  return MATERIALS.find((material) => material.id === id)?.name ?? fallback;
}

function round(value: number, digits = 2): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function roomPerimeterMm(project: VfProject): number {
  return project.rooms.reduce((sum, room) => {
    let perimeter = 0;
    for (let index = 0; index < room.polygon.length; index += 1) {
      const a = room.polygon[index];
      const b = room.polygon[(index + 1) % room.polygon.length];
      perimeter += unitsToMm(Math.hypot(b.x - a.x, b.y - a.y));
    }
    return sum + perimeter;
  }, 0);
}

export function buildBoqRows(project: VfProject): BoqRow[] {
  const rows: BoqRow[] = [];
  const wallNames = new Map(
    project.walls.map((wall, index) => [wall.id, `墙 ${index + 1}`] as const)
  );
  const wallMaterial = materialName(project.finishes.wall, "墙面材质");
  const floorMaterial = materialName(project.finishes.floor, "地面材质");
  const ceilingMaterial = materialName(project.finishes.ceiling, "吊顶材质");

  project.walls.forEach((wall, index) => {
    const lengthMm = unitsToMm(wallLength(wall));
    const heightMm =
      wall.height !== undefined
        ? unitsToMm(wall.height)
        : project.meta.floorHeight;
    const openingAreaMm2 = project.openings
      .filter((opening) => opening.wallId === wall.id)
      .reduce(
        (sum, opening) =>
          sum + unitsToMm(opening.width) * unitsToMm(opening.height),
        0
      );
    const areaM2 = Math.max(
      0,
      (lengthMm * heightMm - openingAreaMm2) / 1_000_000
    );
    rows.push({
      category: "墙面",
      name: `墙 ${index + 1}`,
      spec: `${Math.round(lengthMm)}×${Math.round(heightMm)} mm`,
      quantity: round(areaM2),
      unit: "m²",
      note: materialName(wall.materialId, wallMaterial),
      sourceIds: [wall.id],
    });
  });

  const floorAreaM2 = project.rooms.reduce(
    (sum, room) => sum + areaMm2ToM2(room.areaMm2),
    0
  );
  if (floorAreaM2 > 0) {
    rows.push({
      category: "地面",
      name: "地面",
      spec: "按房间面积",
      quantity: round(floorAreaM2),
      unit: "m²",
      note: floorMaterial,
      sourceIds: [],
    });
    rows.push({
      category: "吊顶",
      name: "吊顶",
      spec: "按房间面积",
      quantity: round(floorAreaM2),
      unit: "m²",
      note: ceilingMaterial,
      sourceIds: [],
    });
  }

  const totalDoorWidthMm = project.openings
    .filter((opening) => opening.kind === "door")
    .reduce((sum, opening) => sum + unitsToMm(opening.width), 0);
  const baseboardMm = Math.max(0, roomPerimeterMm(project) - totalDoorWidthMm);
  if (baseboardMm > 0) {
    rows.push({
      category: "踢脚线",
      name: "踢脚线",
      spec: "房间内周长 - 门洞",
      quantity: round(baseboardMm / 1000),
      unit: "m",
      note: "按房间周长估算",
      sourceIds: [],
    });
  }

  project.openings.forEach((opening, index) => {
    const isDoor = opening.kind === "door";
    const styleLabel = isDoor
      ? opening.style === "double"
        ? "双开"
        : opening.style === "sliding"
          ? "推拉"
          : "单开"
      : opening.style === "sliding"
        ? "推拉窗"
        : opening.style === "fixed"
          ? "固定窗"
          : "平开窗";
    rows.push({
      category: isDoor ? "门" : "窗",
      name: `${isDoor ? "门" : "窗"} ${index + 1}`,
      spec: `${Math.round(unitsToMm(opening.width))}×${Math.round(
        unitsToMm(opening.height)
      )} mm`,
      quantity: 1,
      unit: "樘",
      note: `${wallNames.get(opening.wallId) ?? "未关联墙体"} · ${styleLabel}`,
      sourceIds: [opening.id],
    });
  });

  const furniture = new Map<string, BoqRow>();
  for (const item of project.items) {
    const width = Math.round(unitsToMm(item.width));
    const depth = Math.round(unitsToMm(item.depth));
    const height = Math.round(unitsToMm(item.height));
    const cabinetParams =
      item.params?.doors !== undefined || item.params?.drawers !== undefined
        ? ` · ${item.params?.doors ?? 0}门${
            item.params?.drawers ? `/${item.params.drawers}抽` : ""
          }`
        : "";
    const paramText =
      item.catalogId === "stairs"
        ? ` · ${item.params?.steps ?? 14}步`
        : item.catalogId === "screen"
          ? ` · 洞${Math.round(unitsToMm(item.params?.holeWidth ?? 80))}×${Math.round(
              unitsToMm(item.params?.holeHeight ?? 120)
            )} mm`
          : cabinetParams;
    const key = `${item.name}|${width}|${depth}|${height}|${paramText}`;
    const existing = furniture.get(key);
    if (existing) {
      existing.quantity += 1;
      existing.sourceIds = [...(existing.sourceIds ?? []), item.id];
      continue;
    }
    furniture.set(key, {
      category: "家具",
      name: item.name,
      spec: `${width}×${depth}×${height} mm${paramText}`,
      quantity: 1,
      unit: "件",
      note:
        item.catalogId === "imported"
          ? `本地 GLB${item.assetId ? ` · ${item.assetId.slice(0, 8)}` : ""}`
          : item.catalogId,
      sourceIds: [item.id],
    });
  }
  rows.push(...furniture.values());

  project.lights.forEach((light, index) => {
    rows.push({
      category: "灯具",
      name: `${light.kind === "point" ? "点光源" : light.kind === "spot" ? "射灯" : "灯带"} ${index + 1}`,
      spec:
        light.kind === "area"
          ? `${Math.round(unitsToMm(light.width))}×${Math.round(
              unitsToMm(light.depth)
            )} mm · ${Math.round(light.intensity)} cd`
          : `${Math.round(unitsToMm(light.height))} mm · ${Math.round(
              light.intensity
            )} cd`,
      quantity: 1,
      unit: "套",
      note: [
        light.group,
        light.color,
        light.ies ? `IES ${light.ies.name}` : null,
      ]
        .filter(Boolean)
        .join(" · "),
      sourceIds: [light.id],
    });
  });

  priceRows(rows, project.meta.costing ?? DEFAULT_COSTING);
  return rows.sort(
    (a, b) =>
      CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category) ||
      a.name.localeCompare(b.name, "zh-CN")
  );
}

function priceRows(rows: BoqRow[], costing: VfCosting): void {
  for (const row of rows) {
    const lossRate = LOSS_CATEGORIES.includes(row.category)
      ? costing.lossRate
      : 0;
    const pricedQuantity = round(row.quantity * (1 + lossRate), 3);
    const unitPrice =
      costing.prices[row.category] ??
      DEFAULT_UNIT_PRICES[row.category] ??
      0;
    row.lossRate = lossRate;
    row.pricedQuantity = pricedQuantity;
    row.unitPrice = unitPrice;
    row.amount = round(pricedQuantity * unitPrice);
  }
}

export function buildBoqSummary(project: VfProject): BoqSummary {
  const rows = buildBoqRows(project);
  const costing = project.meta.costing ?? DEFAULT_COSTING;
  const subtotal = round(
    rows.reduce((sum, row) => sum + (row.amount ?? 0), 0)
  );
  const tax = round(subtotal * costing.taxRate);
  return {
    rows,
    subtotal,
    taxRate: costing.taxRate,
    tax,
    total: round(subtotal + tax),
  };
}

function csvCell(value: string | number): string {
  const text = String(value);
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function buildBoqCsv(project: VfProject): string {
  const { rows, subtotal, taxRate, tax, total } = buildBoqSummary(project);
  const header = [
    "类别",
    "名称",
    "规格",
    "数量",
    "单位",
    "损耗率",
    "计价数量",
    "单价(元)",
    "合价(元)",
    "备注",
    "来源ID",
  ];
  const lines = [
    header,
    ...rows.map((row) => [
      row.category,
      row.name,
      row.spec,
      row.quantity,
      row.unit,
      `${Math.round((row.lossRate ?? 0) * 100)}%`,
      row.pricedQuantity !== undefined ? row.pricedQuantity.toFixed(2) : "",
      row.unitPrice !== undefined ? row.unitPrice.toFixed(2) : "",
      row.amount !== undefined ? row.amount.toFixed(2) : "",
      row.note,
      (row.sourceIds ?? []).join("|"),
    ]),
    ["小计", "", "", "", "", "", "", "", subtotal.toFixed(2), "参考单价", ""],
    [
      `税金 ${Math.round(taxRate * 100)}%`,
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      tax.toFixed(2),
      "按小计",
      "",
    ],
    ["合计", "", "", "", "", "", "", "", total.toFixed(2), "含税参考价", ""],
  ];
  return `\uFEFF${lines
    .map((line) => line.map(csvCell).join(","))
    .join("\r\n")}\r\n`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function buildBoqPrintHtml(project: VfProject): string {
  const { rows, subtotal, taxRate, tax, total } = buildBoqSummary(project);
  const date = new Date().toLocaleDateString("zh-CN");
  const body = rows
    .map(
      (row) => `<tr>
        <td>${escapeHtml(row.category)}</td>
        <td>${escapeHtml(row.name)}</td>
        <td>${escapeHtml(row.spec)}</td>
        <td class="num">${row.quantity}</td>
        <td class="num">${Math.round((row.lossRate ?? 0) * 100)}%</td>
        <td class="num">${row.pricedQuantity?.toFixed(2) ?? ""}</td>
        <td>${escapeHtml(row.unit)}</td>
        <td class="num">${row.unitPrice?.toFixed(2) ?? ""}</td>
        <td class="num">${row.amount?.toFixed(2) ?? ""}</td>
        <td class="note">${escapeHtml(row.note)}</td>
      </tr>`
    )
    .join("");
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(project.name || "未命名")} · 材料清单</title>
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    * { box-sizing: border-box; }
    body { margin: 0; color: #111827; font-family: "Microsoft YaHei", "Noto Sans SC", sans-serif; font-size: 8.5pt; }
    .bar { display: flex; align-items: center; gap: 12px; padding: 10px 16px; background: #111827; color: #e5e7eb; font-size: 13px; }
    .bar button { border: 1px solid #4c8dff; border-radius: 4px; background: #1b2b42; color: #cfe0ff; padding: 6px 12px; cursor: pointer; }
    .bar button:hover { background: #20344f; }
    .sheet { width: 210mm; min-height: 297mm; margin: 12px auto; padding: 10mm; background: #fff; box-shadow: 0 8px 30px rgba(0,0,0,.2); }
    h1 { margin: 0 0 2mm; font-size: 18pt; }
    .meta { margin-bottom: 4mm; color: #64748b; font-size: 9pt; }
    table { width: 100%; border-collapse: collapse; }
    th, td { border: 0.2mm solid #cbd5e1; padding: 1.5mm; vertical-align: top; }
    th { background: #f1f5f9; text-align: left; font-weight: 700; }
    td.num { text-align: right; white-space: nowrap; }
    td.note { color: #64748b; font-size: 8pt; }
    tfoot td { font-weight: 700; background: #f8fafc; }
    .footnote { margin-top: 4mm; color: #94a3b8; font-size: 8pt; }
    @media print {
      body { background: #fff; }
      .bar { display: none; }
      .sheet { width: auto; min-height: 0; margin: 0; padding: 0; box-shadow: none; }
    }
  </style>
</head>
<body>
  <div class="bar">
    <button onclick="window.print()">打印 / 保存 PDF</button>
    <span>在浏览器打印窗口中选择“另存为 PDF”，纸张 A4 纵向。</span>
  </div>
  <div class="sheet">
    <h1>材料与工程量清单</h1>
    <div class="meta">VirtualFactory · ${escapeHtml(
      project.name || "未命名"
    )} · 楼层 ${escapeHtml(project.meta.floorName)} · ${date}</div>
    <table>
      <thead>
        <tr>
          <th>类别</th><th>名称</th><th>规格</th><th>数量</th><th>损耗</th><th>计价量</th><th>单位</th><th>单价</th><th>合价</th><th>备注</th>
        </tr>
      </thead>
      <tbody>${body}</tbody>
      <tfoot>
        <tr><td colspan="8">小计</td><td class="num">${subtotal.toFixed(
          2
        )}</td><td>参考单价</td></tr>
        <tr><td colspan="8">税金 ${Math.round(taxRate * 100)}%</td><td class="num">${tax.toFixed(
          2
        )}</td><td>按小计</td></tr>
        <tr><td colspan="8">合计</td><td class="num">${total.toFixed(
          2
        )}</td><td>含税参考价</td></tr>
      </tfoot>
    </table>
    <div class="footnote">参考单价、损耗率和税率可在图纸视图调整；清单仅用于本地估算，不作为正式报价。</div>
  </div>
</body>
</html>`;
}

export function buildBoqExcelXml(project: VfProject): string {
  const { rows, subtotal, taxRate, tax, total } = buildBoqSummary(project);
  const date = new Date().toLocaleDateString("zh-CN");
  const cell = (value: string | number, type?: "String" | "Number") => {
    const cellType = type ?? (typeof value === "number" ? "Number" : "String");
    return `<Cell><Data ss:Type="${cellType}">${escapeHtml(
      String(value)
    )}</Data></Cell>`;
  };
  const row = (values: Array<string | number>) =>
    `<Row>${values.map((value) => cell(value)).join("")}</Row>`;
  const header = [
    "类别",
    "名称",
    "规格",
    "数量",
    "单位",
    "损耗率",
    "计价数量",
    "单价(元)",
    "合价(元)",
    "备注",
    "来源ID",
  ];
  const body = rows.map((boqRow) =>
    row([
      boqRow.category,
      boqRow.name,
      boqRow.spec,
      boqRow.quantity,
      boqRow.unit,
      `${Math.round((boqRow.lossRate ?? 0) * 100)}%`,
      boqRow.pricedQuantity ?? 0,
      boqRow.unitPrice ?? 0,
      boqRow.amount ?? 0,
      boqRow.note,
      (boqRow.sourceIds ?? []).join("|"),
    ])
  );
  const summary = [
    row(["小计", "", "", "", "", "", "", "", subtotal, "参考单价", ""]),
    row([
      `税金 ${Math.round(taxRate * 100)}%`,
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      tax,
      "按小计",
      "",
    ]),
    row(["合计", "", "", "", "", "", "", "", total, "含税参考价", ""]),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Worksheet ss:Name="项目">
    <Table>
      ${row(["项目", project.name || "未命名"])}
      ${row(["楼层", project.meta.floorName])}
      ${row(["导出日期", date])}
      ${row(["说明", "参考单价，不作为正式报价"])}
    </Table>
  </Worksheet>
  <Worksheet ss:Name="材料清单">
    <Table>
      ${row(header)}
      ${body.join("\n      ")}
      ${summary.join("\n      ")}
    </Table>
  </Worksheet>
</Workbook>`;
}
