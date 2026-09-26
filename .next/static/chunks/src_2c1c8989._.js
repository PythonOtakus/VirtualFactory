(globalThis.TURBOPACK = globalThis.TURBOPACK || []).push(["static/chunks/src_2c1c8989._.js", {

"[project]/src/lib/utils.ts [app-client] (ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "cn": (()=>cn),
    "formatAreaM2": (()=>formatAreaM2),
    "formatMm": (()=>formatMm)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$clsx$40$2$2e$1$2e$1$2f$node_modules$2f$clsx$2f$dist$2f$clsx$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/clsx@2.1.1/node_modules/clsx/dist/clsx.mjs [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$tailwind$2d$merge$40$3$2e$7$2e$0$2f$node_modules$2f$tailwind$2d$merge$2f$dist$2f$bundle$2d$mjs$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/tailwind-merge@3.7.0/node_modules/tailwind-merge/dist/bundle-mjs.mjs [app-client] (ecmascript)");
;
;
function cn(...inputs) {
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$tailwind$2d$merge$40$3$2e$7$2e$0$2f$node_modules$2f$tailwind$2d$merge$2f$dist$2f$bundle$2d$mjs$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["twMerge"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$clsx$40$2$2e$1$2e$1$2f$node_modules$2f$clsx$2f$dist$2f$clsx$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["clsx"])(inputs));
}
function formatAreaM2(areaMm2) {
    return `${(areaMm2 / 1_000_000).toFixed(2)} m²`;
}
function formatMm(value) {
    return `${Math.round(value)}`;
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/components/ui/button.tsx [app-client] (ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "Button": (()=>Button)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/next@15.2.4_react-dom@19.3.0_react@19.3.0__react@19.3.0/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/next@15.2.4_react-dom@19.3.0_react@19.3.0__react@19.3.0/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f40$radix$2d$ui$2b$react$2d$slot$40$1$2e$3$2e$3_$40$types$2b$react$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0$2f$node_modules$2f40$radix$2d$ui$2f$react$2d$slot$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/@radix-ui+react-slot@1.3.3_@types+react@19.3.0_react@19.3.0/node_modules/@radix-ui/react-slot/dist/index.mjs [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$class$2d$variance$2d$authority$40$0$2e$7$2e$1$2f$node_modules$2f$class$2d$variance$2d$authority$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/class-variance-authority@0.7.1/node_modules/class-variance-authority/dist/index.mjs [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$utils$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/utils.ts [app-client] (ecmascript)");
;
;
;
;
;
const buttonVariants = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$class$2d$variance$2d$authority$40$0$2e$7$2e$1$2f$node_modules$2f$class$2d$variance$2d$authority$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cva"])("inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:pointer-events-none disabled:opacity-50", {
    variants: {
        variant: {
            default: "bg-sky-600 text-white hover:bg-sky-500",
            secondary: "bg-slate-100 text-slate-800 hover:bg-slate-200",
            ghost: "hover:bg-slate-100 text-slate-700",
            outline: "border border-slate-200 bg-white hover:bg-slate-50",
            danger: "bg-red-600 text-white hover:bg-red-500"
        },
        size: {
            default: "h-9 px-3",
            sm: "h-8 px-2.5 text-xs",
            icon: "h-8 w-8"
        }
    },
    defaultVariants: {
        variant: "default",
        size: "default"
    }
});
const Button = /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["forwardRef"])(_c = ({ className, variant, size, asChild = false, ...props }, ref)=>{
    const Comp = asChild ? __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f40$radix$2d$ui$2b$react$2d$slot$40$1$2e$3$2e$3_$40$types$2b$react$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0$2f$node_modules$2f40$radix$2d$ui$2f$react$2d$slot$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Slot"] : "button";
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(Comp, {
        className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$utils$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])(buttonVariants({
            variant,
            size,
            className
        })),
        ref: ref,
        ...props
    }, void 0, false, {
        fileName: "[project]/src/components/ui/button.tsx",
        lineNumber: 40,
        columnNumber: 7
    }, this);
});
_c1 = Button;
Button.displayName = "Button";
var _c, _c1;
__turbopack_context__.k.register(_c, "Button$React.forwardRef");
__turbopack_context__.k.register(_c1, "Button");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/catalog/items.ts [app-client] (ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "CATALOG": (()=>CATALOG),
    "CATEGORY_LABELS": (()=>CATEGORY_LABELS)
});
const CATALOG = [
    {
        id: "door-single",
        name: "单开门",
        category: "openings",
        width: 900,
        depth: 120,
        height: 2100,
        color: "#8B7355"
    },
    {
        id: "window-std",
        name: "标准窗",
        category: "openings",
        width: 1500,
        depth: 100,
        height: 1400,
        color: "#7EC8E3"
    },
    {
        id: "desk",
        name: "办公桌",
        category: "furniture",
        width: 1400,
        depth: 700,
        height: 750,
        color: "#C4A574"
    },
    {
        id: "chair",
        name: "椅子",
        category: "furniture",
        width: 500,
        depth: 500,
        height: 900,
        color: "#5B7C99"
    },
    {
        id: "sofa",
        name: "沙发",
        category: "furniture",
        width: 2200,
        depth: 900,
        height: 800,
        color: "#E8E0D5"
    },
    {
        id: "cabinet",
        name: "柜子",
        category: "furniture",
        width: 800,
        depth: 400,
        height: 1800,
        color: "#A09080"
    },
    {
        id: "pendant",
        name: "吊灯",
        category: "lights",
        width: 400,
        depth: 400,
        height: 300,
        color: "#F5D76E"
    },
    {
        id: "downlight",
        name: "筒灯",
        category: "lights",
        width: 150,
        depth: 150,
        height: 80,
        color: "#FFEAA7"
    },
    {
        id: "camera",
        name: "相机",
        category: "cameras",
        width: 200,
        depth: 200,
        height: 200,
        color: "#333333",
        isCamera: true
    }
];
const CATEGORY_LABELS = {
    openings: "门窗",
    furniture: "家具",
    lights: "灯具",
    cameras: "相机"
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/engine/geometry.ts [app-client] (ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "detectRooms": (()=>detectRooms),
    "dist": (()=>dist),
    "ensureOrthogonalWall": (()=>ensureOrthogonalWall),
    "findCornerAt": (()=>findCornerAt),
    "isOrthogonal": (()=>isOrthogonal),
    "polygonArea": (()=>polygonArea),
    "polygonCentroid": (()=>polygonCentroid),
    "snap": (()=>snap),
    "wallLength": (()=>wallLength)
});
const EPS = 0.5;
function snap(value, grid) {
    if (grid <= 0) return value;
    return Math.round(value / grid) * grid;
}
function dist(ax, ay, bx, by) {
    return Math.hypot(bx - ax, by - ay);
}
function isOrthogonal(a, b) {
    return Math.abs(a.x - b.x) < EPS || Math.abs(a.y - b.y) < EPS;
}
function wallLength(doc, wall) {
    const a = doc.corners.find((c)=>c.id === wall.startId);
    const b = doc.corners.find((c)=>c.id === wall.endId);
    if (!a || !b) return 0;
    return dist(a.x, a.y, b.x, b.y);
}
function findCornerAt(corners, x, y, tolerance) {
    return corners.find((c)=>dist(c.x, c.y, x, y) <= tolerance);
}
function polygonArea(points) {
    if (points.length < 3) return 0;
    let sum = 0;
    for(let i = 0; i < points.length; i++){
        const j = (i + 1) % points.length;
        sum += points[i].x * points[j].y - points[j].x * points[i].y;
    }
    return Math.abs(sum) / 2;
}
function polygonCentroid(points) {
    if (!points.length) return {
        x: 0,
        y: 0
    };
    let x = 0;
    let y = 0;
    for (const p of points){
        x += p.x;
        y += p.y;
    }
    return {
        x: x / points.length,
        y: y / points.length
    };
}
function buildAdjacency(doc) {
    const map = new Map();
    const add = (from, to, wallId)=>{
        const list = map.get(from) ?? [];
        list.push({
            to,
            wallId
        });
        map.set(from, list);
    };
    for (const w of doc.walls){
        add(w.startId, w.endId, w.id);
        add(w.endId, w.startId, w.id);
    }
    return map;
}
function cornerMap(doc) {
    return new Map(doc.corners.map((c)=>[
            c.id,
            c
        ]));
}
/** 从 from→at 进入 at 后，选左转（CCW）最大的下一条边，用于绕房间外环 */ function nextLeftTurn(fromId, atId, adj, corners) {
    const at = corners.get(atId);
    const from = corners.get(fromId);
    if (!at || !from) return null;
    const inAngle = Math.atan2(at.y - from.y, at.x - from.x);
    const neighbors = (adj.get(atId) ?? []).filter((e)=>e.to !== fromId);
    if (!neighbors.length) return null;
    let best = null;
    let bestDelta = -Infinity;
    for (const n of neighbors){
        const to = corners.get(n.to);
        if (!to) continue;
        const outAngle = Math.atan2(to.y - at.y, to.x - at.x);
        let delta = outAngle - inAngle;
        while(delta <= -Math.PI)delta += Math.PI * 2;
        while(delta > Math.PI)delta -= Math.PI * 2;
        // 左转优先：delta 越大越「左」（在标准数学角下）
        if (delta > bestDelta) {
            bestDelta = delta;
            best = n;
        }
    }
    return best;
}
function cycleKey(ids) {
    if (!ids.length) return "";
    const n = ids.length;
    const norms = [];
    for(let start = 0; start < n; start++){
        const fwd = Array.from({
            length: n
        }, (_, i)=>ids[(start + i) % n]);
        const rev = Array.from({
            length: n
        }, (_, i)=>ids[(start - i + n) % n]);
        norms.push(fwd.join(","), rev.join(","));
    }
    norms.sort();
    return norms[0];
}
function detectRooms(doc, previous = []) {
    const adj = buildAdjacency(doc);
    const corners = cornerMap(doc);
    const seen = new Set();
    const rooms = [];
    const prevByKey = new Map(previous.map((r)=>[
            cycleKey(r.cornerIds),
            r
        ]));
    for (const wall of doc.walls){
        for (const [a, b] of [
            [
                wall.startId,
                wall.endId
            ],
            [
                wall.endId,
                wall.startId
            ]
        ]){
            const path = [
                a,
                b
            ];
            let from = a;
            let at = b;
            let guard = 0;
            while(guard++ < 256){
                const next = nextLeftTurn(from, at, adj, corners);
                if (!next) break;
                if (next.to === path[0]) {
                    path.push(next.to);
                    break;
                }
                if (path.includes(next.to)) break;
                path.push(next.to);
                from = at;
                at = next.to;
            }
            if (path.length < 4 || path[0] !== path[path.length - 1]) continue;
            const cornerIds = path.slice(0, -1);
            const key = cycleKey(cornerIds);
            if (seen.has(key)) continue;
            const pts = cornerIds.map((id)=>corners.get(id)).filter((c)=>!!c);
            const area = polygonArea(pts);
            // 过滤外轮廓极大环：用面积上限启发式；外环通常最大
            if (area < 1000) continue;
            seen.add(key);
            const old = prevByKey.get(key);
            rooms.push({
                id: old?.id ?? crypto.randomUUID(),
                name: old?.name ?? `房间${rooms.length + 1}`,
                cornerIds,
                areaMm2: area
            });
        }
    }
    // 去掉最大环（视为建筑外轮廓）若存在多个房间
    if (rooms.length > 1) {
        rooms.sort((a, b)=>a.areaMm2 - b.areaMm2);
        const largest = rooms[rooms.length - 1];
        const rest = rooms.slice(0, -1);
        // 若最大环面积明显大于其余之和，视为外轮廓丢弃
        const sumRest = rest.reduce((s, r)=>s + r.areaMm2, 0);
        if (largest.areaMm2 > sumRest * 0.9) {
            return rest.map((r, i)=>({
                    ...r,
                    name: r.name.startsWith("房间") ? `房间${i + 1}` : r.name
                }));
        }
    }
    return rooms.map((r, i)=>({
            ...r,
            name: previous.find((p)=>p.id === r.id)?.name ?? r.name ?? `房间${i + 1}`
        }));
}
function ensureOrthogonalWall(start, endX, endY) {
    const dx = Math.abs(endX - start.x);
    const dy = Math.abs(endY - start.y);
    if (dx >= dy) return {
        x: endX,
        y: start.y
    };
    return {
        x: start.x,
        y: endY
    };
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/types/project.ts [app-client] (ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
/** 工程文档与实体类型。平面坐标：x 横向，y 进深，单位 mm。 */ __turbopack_context__.s({
    "createEmptyDocument": (()=>createEmptyDocument)
});
function createEmptyDocument(name = "未命名户型") {
    return {
        version: 1,
        name,
        meta: {
            wallHeight: 3200,
            wallThickness: 120,
            gridSize: 100
        },
        corners: [],
        walls: [],
        rooms: [],
        items: [],
        cameras: [],
        activeCameraId: null
    };
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/engine/serialize.ts [app-client] (ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "cloneDocument": (()=>cloneDocument),
    "parseDocument": (()=>parseDocument),
    "serializeDocument": (()=>serializeDocument)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$types$2f$project$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/types/project.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$engine$2f$geometry$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/engine/geometry.ts [app-client] (ecmascript)");
;
;
function serializeDocument(doc) {
    return JSON.stringify(doc, null, 2);
}
function parseDocument(json) {
    const raw = JSON.parse(json);
    if (raw.version !== 1) {
        throw new Error("不支持的工程版本");
    }
    const base = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$types$2f$project$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["createEmptyDocument"])(raw.name ?? "未命名户型");
    const merged = {
        ...base,
        ...raw,
        meta: {
            ...base.meta,
            ...raw.meta
        },
        corners: raw.corners ?? [],
        walls: raw.walls ?? [],
        items: raw.items ?? [],
        cameras: raw.cameras ?? [],
        activeCameraId: raw.activeCameraId ?? null,
        rooms: []
    };
    merged.rooms = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$engine$2f$geometry$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["detectRooms"])(merged, raw.rooms ?? []);
    return merged;
}
function cloneDocument(doc) {
    return structuredClone(doc);
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/store/editor-store.ts [app-client] (ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "useEditorStore": (()=>useEditorStore)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$zustand$40$5$2e$0$2e$15_$40$types$2b$react$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0$2f$node_modules$2f$zustand$2f$esm$2f$react$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/zustand@5.0.15_@types+react@19.3.0_react@19.3.0/node_modules/zustand/esm/react.mjs [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$catalog$2f$items$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/catalog/items.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$engine$2f$geometry$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/engine/geometry.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$engine$2f$serialize$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/engine/serialize.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$types$2f$project$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/types/project.ts [app-client] (ecmascript)");
;
;
;
;
;
const HISTORY_LIMIT = 50;
const CORNER_HIT = 150;
function refreshRooms(doc, previous) {
    doc.rooms = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$engine$2f$geometry$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["detectRooms"])(doc, previous.rooms);
}
const useEditorStore = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$zustand$40$5$2e$0$2e$15_$40$types$2b$react$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0$2f$node_modules$2f$zustand$2f$esm$2f$react$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["create"])((set, get)=>({
        doc: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$types$2f$project$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["createEmptyDocument"])(),
        projectId: null,
        tool: "draw",
        mode: "edit",
        viewMode: "2d",
        selection: null,
        drawStartCornerId: null,
        zoom: 0.08,
        panX: 400,
        panY: 300,
        past: [],
        future: [],
        commit: (recipe)=>{
            const { doc, past } = get();
            const snapshot = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$engine$2f$serialize$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cloneDocument"])(doc);
            const draft = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$engine$2f$serialize$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cloneDocument"])(doc);
            recipe(draft);
            refreshRooms(draft, doc);
            set({
                doc: draft,
                past: [
                    ...past.slice(-(HISTORY_LIMIT - 1)),
                    snapshot
                ],
                future: []
            });
        },
        applyLive: (recipe)=>{
            const { doc } = get();
            const draft = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$engine$2f$serialize$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cloneDocument"])(doc);
            recipe(draft);
            refreshRooms(draft, doc);
            set({
                doc: draft
            });
        },
        pushHistoryBefore: (before)=>{
            const { past } = get();
            set({
                past: [
                    ...past.slice(-(HISTORY_LIMIT - 1)),
                    (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$engine$2f$serialize$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cloneDocument"])(before)
                ],
                future: []
            });
        },
        replaceDocument: (doc, projectId = null)=>{
            set({
                doc: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$engine$2f$serialize$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cloneDocument"])(doc),
                projectId,
                past: [],
                future: [],
                selection: null,
                drawStartCornerId: null
            });
        },
        undo: ()=>{
            const { past, doc, future } = get();
            if (!past.length) return;
            const previous = past[past.length - 1];
            set({
                doc: previous,
                past: past.slice(0, -1),
                future: [
                    (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$engine$2f$serialize$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cloneDocument"])(doc),
                    ...future
                ].slice(0, HISTORY_LIMIT),
                selection: null
            });
        },
        redo: ()=>{
            const { past, doc, future } = get();
            if (!future.length) return;
            const next = future[0];
            set({
                doc: next,
                past: [
                    ...past,
                    (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$engine$2f$serialize$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cloneDocument"])(doc)
                ].slice(-HISTORY_LIMIT),
                future: future.slice(1),
                selection: null
            });
        },
        setTool: (tool)=>set({
                tool,
                drawStartCornerId: null
            }),
        setMode: (mode)=>set({
                mode
            }),
        setViewMode: (viewMode)=>set({
                viewMode
            }),
        setSelection: (selection)=>set({
                selection
            }),
        setZoom: (zoom)=>set({
                zoom: Math.min(0.5, Math.max(0.02, zoom))
            }),
        setPan: (panX, panY)=>set({
                panX,
                panY
            }),
        setMeta: (patch)=>{
            get().commit((draft)=>{
                draft.meta = {
                    ...draft.meta,
                    ...patch
                };
            });
        },
        setName: (name)=>{
            get().applyLive((draft)=>{
                draft.name = name;
            });
        },
        beginDraw: (x, y)=>{
            const { doc, tool } = get();
            if (tool !== "draw") return;
            const gx = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$engine$2f$geometry$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["snap"])(x, doc.meta.gridSize);
            const gy = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$engine$2f$geometry$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["snap"])(y, doc.meta.gridSize);
            const hit = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$engine$2f$geometry$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["findCornerAt"])(doc.corners, gx, gy, CORNER_HIT);
            if (hit) {
                set({
                    drawStartCornerId: hit.id
                });
                return;
            }
            const id = crypto.randomUUID();
            get().commit((draft)=>{
                draft.corners.push({
                    id,
                    x: gx,
                    y: gy
                });
            });
            set({
                drawStartCornerId: id
            });
        },
        updateDrawPreview: (x, y)=>{
            const { doc, drawStartCornerId } = get();
            if (!drawStartCornerId) return null;
            const start = doc.corners.find((c)=>c.id === drawStartCornerId);
            if (!start) return null;
            const end = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$engine$2f$geometry$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ensureOrthogonalWall"])(start, (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$engine$2f$geometry$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["snap"])(x, doc.meta.gridSize), (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$engine$2f$geometry$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["snap"])(y, doc.meta.gridSize));
            return end;
        },
        finishDraw: (x, y)=>{
            const { doc, drawStartCornerId, tool } = get();
            if (tool !== "draw" || !drawStartCornerId) return;
            const start = doc.corners.find((c)=>c.id === drawStartCornerId);
            if (!start) {
                set({
                    drawStartCornerId: null
                });
                return;
            }
            const endPos = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$engine$2f$geometry$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ensureOrthogonalWall"])(start, (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$engine$2f$geometry$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["snap"])(x, doc.meta.gridSize), (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$engine$2f$geometry$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["snap"])(y, doc.meta.gridSize));
            if (Math.hypot(endPos.x - start.x, endPos.y - start.y) < doc.meta.gridSize) {
                set({
                    drawStartCornerId: null
                });
                return;
            }
            let nextStartId = null;
            get().commit((draft)=>{
                const startCorner = draft.corners.find((c)=>c.id === drawStartCornerId);
                if (!startCorner) return;
                let end = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$engine$2f$geometry$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["findCornerAt"])(draft.corners, endPos.x, endPos.y, CORNER_HIT);
                if (!end) {
                    end = {
                        id: crypto.randomUUID(),
                        x: endPos.x,
                        y: endPos.y
                    };
                    draft.corners.push(end);
                }
                nextStartId = end.id;
                const exists = draft.walls.some((w)=>w.startId === startCorner.id && w.endId === end.id || w.startId === end.id && w.endId === startCorner.id);
                if (!exists) {
                    draft.walls.push({
                        id: crypto.randomUUID(),
                        startId: startCorner.id,
                        endId: end.id
                    });
                }
            });
            set({
                drawStartCornerId: nextStartId
            });
        },
        cancelDraw: ()=>set({
                drawStartCornerId: null
            }),
        moveCorner: (cornerId, x, y)=>{
            const { doc } = get();
            get().applyLive((draft)=>{
                const c = draft.corners.find((item)=>item.id === cornerId);
                if (!c) return;
                c.x = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$engine$2f$geometry$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["snap"])(x, doc.meta.gridSize);
                c.y = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$engine$2f$geometry$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["snap"])(y, doc.meta.gridSize);
            });
        },
        deleteSelection: ()=>{
            const { selection } = get();
            if (!selection) return;
            get().commit((draft)=>{
                if (selection.type === "wall") {
                    draft.walls = draft.walls.filter((w)=>w.id !== selection.id);
                } else if (selection.type === "item") {
                    draft.items = draft.items.filter((i)=>i.id !== selection.id);
                } else if (selection.type === "camera") {
                    draft.cameras = draft.cameras.filter((c)=>c.id !== selection.id);
                    if (draft.activeCameraId === selection.id) {
                        draft.activeCameraId = draft.cameras[0]?.id ?? null;
                    }
                }
            });
            set({
                selection: null
            });
        },
        placeFromCatalog: (catalogId, x, y)=>{
            const def = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$catalog$2f$items$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["CATALOG"].find((c)=>c.id === catalogId);
            if (!def) return;
            const { doc } = get();
            const gx = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$engine$2f$geometry$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["snap"])(x, doc.meta.gridSize);
            const gy = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$engine$2f$geometry$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["snap"])(y, doc.meta.gridSize);
            if (def.isCamera) {
                get().commit((draft)=>{
                    const cam = {
                        id: crypto.randomUUID(),
                        name: `相机${draft.cameras.length + 1}`,
                        x: gx,
                        y: gy,
                        yaw: 0,
                        height: 1300,
                        fov: 43
                    };
                    draft.cameras.push(cam);
                    draft.activeCameraId = cam.id;
                });
                const cams = get().doc.cameras;
                const last = cams[cams.length - 1];
                if (last) {
                    set({
                        selection: {
                            type: "camera",
                            id: last.id
                        },
                        mode: "camera"
                    });
                }
                return;
            }
            get().commit((draft)=>{
                const item = {
                    id: crypto.randomUUID(),
                    catalogId: def.id,
                    name: def.name,
                    category: def.category,
                    x: gx,
                    y: gy,
                    rotation: 0,
                    width: def.width,
                    depth: def.depth,
                    height: def.height,
                    color: def.color
                };
                draft.items.push(item);
            });
            const items = get().doc.items;
            const last = items[items.length - 1];
            if (last) set({
                selection: {
                    type: "item",
                    id: last.id
                }
            });
        },
        updateItem: (id, patch)=>{
            get().commit((draft)=>{
                const item = draft.items.find((i)=>i.id === id);
                if (item) Object.assign(item, patch);
            });
        },
        updateCamera: (id, patch)=>{
            get().commit((draft)=>{
                const cam = draft.cameras.find((c)=>c.id === id);
                if (cam) Object.assign(cam, patch);
            });
        },
        renameRoom: (id, name)=>{
            get().commit((draft)=>{
                const room = draft.rooms.find((r)=>r.id === id);
                if (room) room.name = name;
            });
        },
        setActiveCamera: (id)=>{
            get().applyLive((draft)=>{
                draft.activeCameraId = id;
            });
        }
    }));
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/components/editor/BottomBar.tsx [app-client] (ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "BottomBar": (()=>BottomBar)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/next@15.2.4_react-dom@19.3.0_react@19.3.0__react@19.3.0/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$ui$2f$button$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/ui/button.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$utils$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/utils.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/store/editor-store.ts [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
"use client";
;
;
;
function BottomBar() {
    _s();
    const viewMode = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "BottomBar.useEditorStore[viewMode]": (s)=>s.viewMode
    }["BottomBar.useEditorStore[viewMode]"]);
    const zoom = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "BottomBar.useEditorStore[zoom]": (s)=>s.zoom
    }["BottomBar.useEditorStore[zoom]"]);
    const setViewMode = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "BottomBar.useEditorStore[setViewMode]": (s)=>s.setViewMode
    }["BottomBar.useEditorStore[setViewMode]"]);
    const setZoom = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "BottomBar.useEditorStore[setZoom]": (s)=>s.setZoom
    }["BottomBar.useEditorStore[setZoom]"]);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "flex h-10 items-center gap-2 border-t border-slate-200 bg-white px-3 text-sm",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: "rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600",
                children: "1F"
            }, void 0, false, {
                fileName: "[project]/src/components/editor/BottomBar.tsx",
                lineNumber: 15,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "mx-1 h-4 w-px bg-slate-200"
            }, void 0, false, {
                fileName: "[project]/src/components/editor/BottomBar.tsx",
                lineNumber: 18,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$ui$2f$button$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Button"], {
                size: "sm",
                variant: viewMode === "2d" ? "default" : "ghost",
                onClick: ()=>setViewMode("2d"),
                children: "2D"
            }, void 0, false, {
                fileName: "[project]/src/components/editor/BottomBar.tsx",
                lineNumber: 19,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$ui$2f$button$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Button"], {
                size: "sm",
                variant: viewMode === "3d" ? "default" : "ghost",
                onClick: ()=>setViewMode("3d"),
                children: "3D"
            }, void 0, false, {
                fileName: "[project]/src/components/editor/BottomBar.tsx",
                lineNumber: 26,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "flex-1"
            }, void 0, false, {
                fileName: "[project]/src/components/editor/BottomBar.tsx",
                lineNumber: 33,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                type: "button",
                className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$utils$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])("rounded px-2 py-0.5 text-xs text-slate-600 hover:bg-slate-100"),
                onClick: ()=>setZoom(zoom * 0.9),
                children: "−"
            }, void 0, false, {
                fileName: "[project]/src/components/editor/BottomBar.tsx",
                lineNumber: 34,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: "w-12 text-center text-xs text-slate-500",
                children: [
                    Math.round(zoom * 1000),
                    "%"
                ]
            }, void 0, true, {
                fileName: "[project]/src/components/editor/BottomBar.tsx",
                lineNumber: 41,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                type: "button",
                className: "rounded px-2 py-0.5 text-xs text-slate-600 hover:bg-slate-100",
                onClick: ()=>setZoom(zoom * 1.1),
                children: "+"
            }, void 0, false, {
                fileName: "[project]/src/components/editor/BottomBar.tsx",
                lineNumber: 44,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/src/components/editor/BottomBar.tsx",
        lineNumber: 14,
        columnNumber: 5
    }, this);
}
_s(BottomBar, "imW71YjCj5JnG0zkHE3Lv0Igxzw=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"]
    ];
});
_c = BottomBar;
var _c;
__turbopack_context__.k.register(_c, "BottomBar");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/components/editor/PropertyPanel.tsx [app-client] (ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "PropertyPanel": (()=>PropertyPanel)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/next@15.2.4_react-dom@19.3.0_react@19.3.0__react@19.3.0/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$ui$2f$button$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/ui/button.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$utils$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/utils.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/store/editor-store.ts [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
"use client";
;
;
;
function PropertyPanel() {
    _s();
    const doc = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "PropertyPanel.useEditorStore[doc]": (s)=>s.doc
    }["PropertyPanel.useEditorStore[doc]"]);
    const selection = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "PropertyPanel.useEditorStore[selection]": (s)=>s.selection
    }["PropertyPanel.useEditorStore[selection]"]);
    const mode = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "PropertyPanel.useEditorStore[mode]": (s)=>s.mode
    }["PropertyPanel.useEditorStore[mode]"]);
    const setMeta = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "PropertyPanel.useEditorStore[setMeta]": (s)=>s.setMeta
    }["PropertyPanel.useEditorStore[setMeta]"]);
    const updateItem = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "PropertyPanel.useEditorStore[updateItem]": (s)=>s.updateItem
    }["PropertyPanel.useEditorStore[updateItem]"]);
    const updateCamera = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "PropertyPanel.useEditorStore[updateCamera]": (s)=>s.updateCamera
    }["PropertyPanel.useEditorStore[updateCamera]"]);
    const renameRoom = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "PropertyPanel.useEditorStore[renameRoom]": (s)=>s.renameRoom
    }["PropertyPanel.useEditorStore[renameRoom]"]);
    const setActiveCamera = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "PropertyPanel.useEditorStore[setActiveCamera]": (s)=>s.setActiveCamera
    }["PropertyPanel.useEditorStore[setActiveCamera]"]);
    const setSelection = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "PropertyPanel.useEditorStore[setSelection]": (s)=>s.setSelection
    }["PropertyPanel.useEditorStore[setSelection]"]);
    const setMode = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "PropertyPanel.useEditorStore[setMode]": (s)=>s.setMode
    }["PropertyPanel.useEditorStore[setMode]"]);
    const item = selection?.type === "item" ? doc.items.find((i)=>i.id === selection.id) : null;
    const camera = selection?.type === "camera" ? doc.cameras.find((c)=>c.id === selection.id) : doc.cameras.find((c)=>c.id === doc.activeCameraId) ?? null;
    const room = selection?.type === "room" ? doc.rooms.find((r)=>r.id === selection.id) : null;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("aside", {
        className: "flex h-full w-72 flex-col border-l border-slate-200 bg-white",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "border-b border-slate-200 px-3 py-2 text-sm font-semibold",
                children: "属性"
            }, void 0, false, {
                fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                lineNumber: 34,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "flex-1 space-y-4 overflow-auto p-3 text-sm",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                        className: "space-y-2",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                                className: "text-xs font-semibold uppercase tracking-wide text-slate-400",
                                children: "楼层属性"
                            }, void 0, false, {
                                fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                                lineNumber: 39,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                className: "flex items-center justify-between gap-2",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "text-slate-600",
                                        children: "层高 (mm)"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                                        lineNumber: 43,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                        type: "number",
                                        className: "w-28 rounded border border-slate-200 px-2 py-1",
                                        value: doc.meta.wallHeight,
                                        onChange: (e)=>setMeta({
                                                wallHeight: Number(e.target.value) || 0
                                            })
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                                        lineNumber: 44,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                                lineNumber: 42,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                className: "flex items-center justify-between gap-2",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "text-slate-600",
                                        children: "墙厚 (mm)"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                                        lineNumber: 52,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                        type: "number",
                                        className: "w-28 rounded border border-slate-200 px-2 py-1",
                                        value: doc.meta.wallThickness,
                                        onChange: (e)=>setMeta({
                                                wallThickness: Number(e.target.value) || 0
                                            })
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                                        lineNumber: 53,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                                lineNumber: 51,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                className: "flex items-center justify-between gap-2",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "text-slate-600",
                                        children: "网格 (mm)"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                                        lineNumber: 63,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("select", {
                                        className: "w-28 rounded border border-slate-200 px-2 py-1",
                                        value: doc.meta.gridSize,
                                        onChange: (e)=>setMeta({
                                                gridSize: Number(e.target.value)
                                            }),
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                                value: 50,
                                                children: "50"
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                                                lineNumber: 69,
                                                columnNumber: 15
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                                value: 100,
                                                children: "100"
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                                                lineNumber: 70,
                                                columnNumber: 15
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                                value: 200,
                                                children: "200"
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                                                lineNumber: 71,
                                                columnNumber: 15
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                                        lineNumber: 64,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                                lineNumber: 62,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                        lineNumber: 38,
                        columnNumber: 9
                    }, this),
                    item && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                        className: "space-y-2",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                                className: "text-xs font-semibold uppercase tracking-wide text-slate-400",
                                children: [
                                    "构件 · ",
                                    item.name
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                                lineNumber: 78,
                                columnNumber: 13
                            }, this),
                            [
                                [
                                    "x",
                                    "X"
                                ],
                                [
                                    "y",
                                    "Y"
                                ],
                                [
                                    "width",
                                    "宽"
                                ],
                                [
                                    "depth",
                                    "深"
                                ],
                                [
                                    "height",
                                    "高"
                                ]
                            ].map(([key, label])=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                    className: "flex items-center justify-between gap-2",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "text-slate-600",
                                            children: label
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                                            lineNumber: 91,
                                            columnNumber: 17
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                            type: "number",
                                            className: "w-28 rounded border border-slate-200 px-2 py-1",
                                            value: Math.round(item[key]),
                                            onChange: (e)=>updateItem(item.id, {
                                                    [key]: Number(e.target.value) || 0
                                                })
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                                            lineNumber: 92,
                                            columnNumber: 17
                                        }, this)
                                    ]
                                }, key, true, {
                                    fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                                    lineNumber: 90,
                                    columnNumber: 15
                                }, this)),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                className: "flex items-center justify-between gap-2",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "text-slate-600",
                                        children: "旋转 (°)"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                                        lineNumber: 103,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                        type: "number",
                                        className: "w-28 rounded border border-slate-200 px-2 py-1",
                                        value: Math.round(item.rotation * 180 / Math.PI),
                                        onChange: (e)=>{
                                            const deg = Number(e.target.value) || 0;
                                            const snapped = Math.round(deg / 90) * 90;
                                            updateItem(item.id, {
                                                rotation: snapped * Math.PI / 180
                                            });
                                        }
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                                        lineNumber: 104,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                                lineNumber: 102,
                                columnNumber: 13
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                        lineNumber: 77,
                        columnNumber: 11
                    }, this),
                    room && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                        className: "space-y-2",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                                className: "text-xs font-semibold uppercase tracking-wide text-slate-400",
                                children: "房间"
                            }, void 0, false, {
                                fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                                lineNumber: 120,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                className: "flex items-center justify-between gap-2",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "text-slate-600",
                                        children: "名称"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                                        lineNumber: 124,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                        className: "w-28 rounded border border-slate-200 px-2 py-1",
                                        value: room.name,
                                        onChange: (e)=>renameRoom(room.id, e.target.value)
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                                        lineNumber: 125,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                                lineNumber: 123,
                                columnNumber: 13
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                        lineNumber: 119,
                        columnNumber: 11
                    }, this),
                    (mode === "camera" || selection?.type === "camera") && camera && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                        className: "space-y-2",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                                className: "text-xs font-semibold uppercase tracking-wide text-slate-400",
                                children: "相机参数"
                            }, void 0, false, {
                                fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                                lineNumber: 136,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                className: "flex items-center justify-between gap-2",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "text-slate-600",
                                        children: "名称"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                                        lineNumber: 140,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                        className: "w-28 rounded border border-slate-200 px-2 py-1",
                                        value: camera.name,
                                        onChange: (e)=>updateCamera(camera.id, {
                                                name: e.target.value
                                            })
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                                        lineNumber: 141,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                                lineNumber: 139,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                className: "flex items-center justify-between gap-2",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "text-slate-600",
                                        children: "高度"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                                        lineNumber: 148,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                        type: "number",
                                        className: "w-28 rounded border border-slate-200 px-2 py-1",
                                        value: camera.height,
                                        onChange: (e)=>updateCamera(camera.id, {
                                                height: Number(e.target.value) || 0
                                            })
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                                        lineNumber: 149,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                                lineNumber: 147,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                className: "flex items-center justify-between gap-2",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "text-slate-600",
                                        children: "FOV"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                                        lineNumber: 159,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                        type: "number",
                                        className: "w-28 rounded border border-slate-200 px-2 py-1",
                                        value: camera.fov,
                                        onChange: (e)=>updateCamera(camera.id, {
                                                fov: Number(e.target.value) || 1
                                            })
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                                        lineNumber: 160,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                                lineNumber: 158,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                className: "flex items-center justify-between gap-2",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "text-slate-600",
                                        children: "朝向 (°)"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                                        lineNumber: 170,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                        type: "number",
                                        className: "w-28 rounded border border-slate-200 px-2 py-1",
                                        value: Math.round(camera.yaw * 180 / Math.PI),
                                        onChange: (e)=>updateCamera(camera.id, {
                                                yaw: (Number(e.target.value) || 0) * Math.PI / 180
                                            })
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                                        lineNumber: 171,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                                lineNumber: 169,
                                columnNumber: 13
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                        lineNumber: 135,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                        className: "space-y-2",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                                className: "text-xs font-semibold uppercase tracking-wide text-slate-400",
                                children: "我的视角"
                            }, void 0, false, {
                                fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                                lineNumber: 186,
                                columnNumber: 11
                            }, this),
                            doc.cameras.length === 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "text-xs text-slate-400",
                                children: "从左侧拖入「相机」占位"
                            }, void 0, false, {
                                fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                                lineNumber: 190,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "space-y-1",
                                children: doc.cameras.map((cam)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$ui$2f$button$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Button"], {
                                        variant: doc.activeCameraId === cam.id ? "default" : "outline",
                                        size: "sm",
                                        className: "w-full justify-start",
                                        onClick: ()=>{
                                            setActiveCamera(cam.id);
                                            setSelection({
                                                type: "camera",
                                                id: cam.id
                                            });
                                            setMode("camera");
                                        },
                                        children: [
                                            cam.name,
                                            " · h=",
                                            (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$utils$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["formatMm"])(cam.height)
                                        ]
                                    }, cam.id, true, {
                                        fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                                        lineNumber: 194,
                                        columnNumber: 15
                                    }, this))
                            }, void 0, false, {
                                fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                                lineNumber: 192,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                        lineNumber: 185,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/components/editor/PropertyPanel.tsx",
                lineNumber: 37,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/src/components/editor/PropertyPanel.tsx",
        lineNumber: 33,
        columnNumber: 5
    }, this);
}
_s(PropertyPanel, "2tOaR0fYAGs/GaqiV7BZ+FEYf8U=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"]
    ];
});
_c = PropertyPanel;
var _c;
__turbopack_context__.k.register(_c, "PropertyPanel");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/components/editor/Sidebar.tsx [app-client] (ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "Sidebar": (()=>Sidebar)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/next@15.2.4_react-dom@19.3.0_react@19.3.0__react@19.3.0/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/next@15.2.4_react-dom@19.3.0_react@19.3.0__react@19.3.0/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$catalog$2f$items$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/catalog/items.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$utils$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/utils.ts [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
"use client";
;
;
;
const ORDER = [
    "openings",
    "furniture",
    "lights",
    "cameras"
];
function Sidebar() {
    _s();
    const [category, setCategory] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])("furniture");
    const items = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useMemo"])({
        "Sidebar.useMemo[items]": ()=>__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$catalog$2f$items$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["CATALOG"].filter({
                "Sidebar.useMemo[items]": (c)=>c.category === category
            }["Sidebar.useMemo[items]"])
    }["Sidebar.useMemo[items]"], [
        category
    ]);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("aside", {
        className: "flex h-full w-64 flex-col border-r border-slate-200 bg-white",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "border-b border-slate-200 px-3 py-2 text-sm font-semibold text-slate-800",
                children: "素材库"
            }, void 0, false, {
                fileName: "[project]/src/components/editor/Sidebar.tsx",
                lineNumber: 19,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "flex gap-1 border-b border-slate-200 p-2",
                children: ORDER.map((key)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        type: "button",
                        className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$utils$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])("flex-1 rounded px-1 py-1.5 text-xs", category === key ? "bg-sky-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"),
                        onClick: ()=>setCategory(key),
                        children: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$catalog$2f$items$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["CATEGORY_LABELS"][key]
                    }, key, false, {
                        fileName: "[project]/src/components/editor/Sidebar.tsx",
                        lineNumber: 24,
                        columnNumber: 11
                    }, this))
            }, void 0, false, {
                fileName: "[project]/src/components/editor/Sidebar.tsx",
                lineNumber: 22,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "grid grid-cols-2 gap-2 overflow-auto p-2",
                children: items.map((item)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        draggable: true,
                        onDragStart: (e)=>{
                            e.dataTransfer.setData("application/vf-catalog", item.id);
                            e.dataTransfer.effectAllowed = "copy";
                        },
                        className: "cursor-grab rounded-md border border-slate-200 bg-slate-50 p-2 hover:border-sky-400 active:cursor-grabbing",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mb-2 aspect-square rounded",
                                style: {
                                    background: item.color
                                }
                            }, void 0, false, {
                                fileName: "[project]/src/components/editor/Sidebar.tsx",
                                lineNumber: 50,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "truncate text-xs font-medium text-slate-700",
                                children: item.name
                            }, void 0, false, {
                                fileName: "[project]/src/components/editor/Sidebar.tsx",
                                lineNumber: 54,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "text-[10px] text-slate-400",
                                children: [
                                    item.width,
                                    "×",
                                    item.depth
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/editor/Sidebar.tsx",
                                lineNumber: 57,
                                columnNumber: 13
                            }, this)
                        ]
                    }, item.id, true, {
                        fileName: "[project]/src/components/editor/Sidebar.tsx",
                        lineNumber: 41,
                        columnNumber: 11
                    }, this))
            }, void 0, false, {
                fileName: "[project]/src/components/editor/Sidebar.tsx",
                lineNumber: 39,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/src/components/editor/Sidebar.tsx",
        lineNumber: 18,
        columnNumber: 5
    }, this);
}
_s(Sidebar, "MritJ/aGYYkg8Nh1nJQve3Dop8Y=");
_c = Sidebar;
var _c;
__turbopack_context__.k.register(_c, "Sidebar");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/engine/storage.ts [app-client] (ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "db": (()=>db),
    "deleteProject": (()=>deleteProject),
    "listProjects": (()=>listProjects),
    "loadProject": (()=>loadProject),
    "saveProject": (()=>saveProject)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$dexie$40$4$2e$4$2e$6$2f$node_modules$2f$dexie$2f$import$2d$wrapper$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/dexie@4.4.6/node_modules/dexie/import-wrapper.mjs [app-client] (ecmascript)");
;
class VirtualFactoryDB extends __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$dexie$40$4$2e$4$2e$6$2f$node_modules$2f$dexie$2f$import$2d$wrapper$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"] {
    projects;
    constructor(){
        super("virtual-factory");
        this.version(1).stores({
            projects: "id, name, updatedAt"
        });
    }
}
const db = new VirtualFactoryDB();
async function listProjects() {
    return db.projects.orderBy("updatedAt").reverse().toArray();
}
async function saveProject(doc, id) {
    const projectId = id ?? crypto.randomUUID();
    await db.projects.put({
        id: projectId,
        name: doc.name,
        updatedAt: Date.now(),
        document: doc
    });
    return projectId;
}
async function loadProject(id) {
    return db.projects.get(id);
}
async function deleteProject(id) {
    await db.projects.delete(id);
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/components/editor/TopToolbar.tsx [app-client] (ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "TopToolbar": (()=>TopToolbar)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/next@15.2.4_react-dom@19.3.0_react@19.3.0__react@19.3.0/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$lucide$2d$react$40$0$2e$484$2e$0_react$40$19$2e$3$2e$0$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$camera$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Camera$3e$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/lucide-react@0.484.0_react@19.3.0/node_modules/lucide-react/dist/esm/icons/camera.js [app-client] (ecmascript) <export default as Camera>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$lucide$2d$react$40$0$2e$484$2e$0_react$40$19$2e$3$2e$0$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$download$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Download$3e$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/lucide-react@0.484.0_react@19.3.0/node_modules/lucide-react/dist/esm/icons/download.js [app-client] (ecmascript) <export default as Download>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$lucide$2d$react$40$0$2e$484$2e$0_react$40$19$2e$3$2e$0$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$folder$2d$open$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__FolderOpen$3e$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/lucide-react@0.484.0_react@19.3.0/node_modules/lucide-react/dist/esm/icons/folder-open.js [app-client] (ecmascript) <export default as FolderOpen>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$lucide$2d$react$40$0$2e$484$2e$0_react$40$19$2e$3$2e$0$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$redo$2d$2$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Redo2$3e$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/lucide-react@0.484.0_react@19.3.0/node_modules/lucide-react/dist/esm/icons/redo-2.js [app-client] (ecmascript) <export default as Redo2>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$lucide$2d$react$40$0$2e$484$2e$0_react$40$19$2e$3$2e$0$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$save$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Save$3e$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/lucide-react@0.484.0_react@19.3.0/node_modules/lucide-react/dist/esm/icons/save.js [app-client] (ecmascript) <export default as Save>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$lucide$2d$react$40$0$2e$484$2e$0_react$40$19$2e$3$2e$0$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$trash$2d$2$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Trash2$3e$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/lucide-react@0.484.0_react@19.3.0/node_modules/lucide-react/dist/esm/icons/trash-2.js [app-client] (ecmascript) <export default as Trash2>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$lucide$2d$react$40$0$2e$484$2e$0_react$40$19$2e$3$2e$0$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$undo$2d$2$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Undo2$3e$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/lucide-react@0.484.0_react@19.3.0/node_modules/lucide-react/dist/esm/icons/undo-2.js [app-client] (ecmascript) <export default as Undo2>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$lucide$2d$react$40$0$2e$484$2e$0_react$40$19$2e$3$2e$0$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$upload$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Upload$3e$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/lucide-react@0.484.0_react@19.3.0/node_modules/lucide-react/dist/esm/icons/upload.js [app-client] (ecmascript) <export default as Upload>");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$ui$2f$button$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/ui/button.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$engine$2f$storage$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/engine/storage.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$engine$2f$serialize$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/engine/serialize.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$utils$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/utils.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/store/editor-store.ts [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
"use client";
;
;
;
;
;
;
const TOOLS = [
    {
        id: "move",
        label: "移动"
    },
    {
        id: "draw",
        label: "画墙"
    },
    {
        id: "delete",
        label: "删除"
    }
];
function TopToolbar() {
    _s();
    const tool = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "TopToolbar.useEditorStore[tool]": (s)=>s.tool
    }["TopToolbar.useEditorStore[tool]"]);
    const mode = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "TopToolbar.useEditorStore[mode]": (s)=>s.mode
    }["TopToolbar.useEditorStore[mode]"]);
    const doc = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "TopToolbar.useEditorStore[doc]": (s)=>s.doc
    }["TopToolbar.useEditorStore[doc]"]);
    const projectId = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "TopToolbar.useEditorStore[projectId]": (s)=>s.projectId
    }["TopToolbar.useEditorStore[projectId]"]);
    const setTool = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "TopToolbar.useEditorStore[setTool]": (s)=>s.setTool
    }["TopToolbar.useEditorStore[setTool]"]);
    const setMode = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "TopToolbar.useEditorStore[setMode]": (s)=>s.setMode
    }["TopToolbar.useEditorStore[setMode]"]);
    const undo = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "TopToolbar.useEditorStore[undo]": (s)=>s.undo
    }["TopToolbar.useEditorStore[undo]"]);
    const redo = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "TopToolbar.useEditorStore[redo]": (s)=>s.redo
    }["TopToolbar.useEditorStore[redo]"]);
    const replaceDocument = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "TopToolbar.useEditorStore[replaceDocument]": (s)=>s.replaceDocument
    }["TopToolbar.useEditorStore[replaceDocument]"]);
    const setName = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "TopToolbar.useEditorStore[setName]": (s)=>s.setName
    }["TopToolbar.useEditorStore[setName]"]);
    const onSave = async ()=>{
        const id = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$engine$2f$storage$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["saveProject"])(doc, projectId ?? undefined);
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"].setState({
            projectId: id
        });
    };
    const onExport = ()=>{
        const blob = new Blob([
            (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$engine$2f$serialize$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["serializeDocument"])(doc)
        ], {
            type: "application/json"
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${doc.name || "virtual-factory"}.vf.json`;
        a.click();
        URL.revokeObjectURL(url);
    };
    const onImport = ()=>{
        const input = document.createElement("input");
        input.type = "file";
        input.accept = ".json,.vf.json";
        input.onchange = async ()=>{
            const file = input.files?.[0];
            if (!file) return;
            const text = await file.text();
            replaceDocument((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$engine$2f$serialize$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["parseDocument"])(text), null);
        };
        input.click();
    };
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("header", {
        className: "flex h-12 items-center gap-2 border-b border-slate-200 bg-white px-3",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "text-sm font-bold tracking-tight text-slate-900",
                children: "VirtualFactory"
            }, void 0, false, {
                fileName: "[project]/src/components/editor/TopToolbar.tsx",
                lineNumber: 70,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                className: "ml-2 w-40 rounded border border-transparent bg-transparent px-2 py-1 text-sm hover:border-slate-200 focus:border-sky-400 focus:outline-none",
                value: doc.name,
                onChange: (e)=>setName(e.target.value)
            }, void 0, false, {
                fileName: "[project]/src/components/editor/TopToolbar.tsx",
                lineNumber: 73,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "mx-2 h-5 w-px bg-slate-200"
            }, void 0, false, {
                fileName: "[project]/src/components/editor/TopToolbar.tsx",
                lineNumber: 78,
                columnNumber: 7
            }, this),
            TOOLS.map((t)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$ui$2f$button$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Button"], {
                    size: "sm",
                    variant: tool === t.id ? "default" : "ghost",
                    onClick: ()=>setTool(t.id),
                    children: t.label
                }, t.id, false, {
                    fileName: "[project]/src/components/editor/TopToolbar.tsx",
                    lineNumber: 80,
                    columnNumber: 9
                }, this)),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "mx-2 h-5 w-px bg-slate-200"
            }, void 0, false, {
                fileName: "[project]/src/components/editor/TopToolbar.tsx",
                lineNumber: 89,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$ui$2f$button$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Button"], {
                size: "sm",
                variant: "ghost",
                onClick: undo,
                title: "撤销",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$lucide$2d$react$40$0$2e$484$2e$0_react$40$19$2e$3$2e$0$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$undo$2d$2$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Undo2$3e$__["Undo2"], {
                    className: "h-4 w-4"
                }, void 0, false, {
                    fileName: "[project]/src/components/editor/TopToolbar.tsx",
                    lineNumber: 91,
                    columnNumber: 9
                }, this)
            }, void 0, false, {
                fileName: "[project]/src/components/editor/TopToolbar.tsx",
                lineNumber: 90,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$ui$2f$button$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Button"], {
                size: "sm",
                variant: "ghost",
                onClick: redo,
                title: "重做",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$lucide$2d$react$40$0$2e$484$2e$0_react$40$19$2e$3$2e$0$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$redo$2d$2$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Redo2$3e$__["Redo2"], {
                    className: "h-4 w-4"
                }, void 0, false, {
                    fileName: "[project]/src/components/editor/TopToolbar.tsx",
                    lineNumber: 94,
                    columnNumber: 9
                }, this)
            }, void 0, false, {
                fileName: "[project]/src/components/editor/TopToolbar.tsx",
                lineNumber: 93,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "mx-2 h-5 w-px bg-slate-200"
            }, void 0, false, {
                fileName: "[project]/src/components/editor/TopToolbar.tsx",
                lineNumber: 96,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$ui$2f$button$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Button"], {
                size: "sm",
                variant: "ghost",
                onClick: onSave,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$lucide$2d$react$40$0$2e$484$2e$0_react$40$19$2e$3$2e$0$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$save$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Save$3e$__["Save"], {
                        className: "h-4 w-4"
                    }, void 0, false, {
                        fileName: "[project]/src/components/editor/TopToolbar.tsx",
                        lineNumber: 98,
                        columnNumber: 9
                    }, this),
                    "保存"
                ]
            }, void 0, true, {
                fileName: "[project]/src/components/editor/TopToolbar.tsx",
                lineNumber: 97,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$ui$2f$button$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Button"], {
                size: "sm",
                variant: "ghost",
                onClick: onExport,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$lucide$2d$react$40$0$2e$484$2e$0_react$40$19$2e$3$2e$0$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$download$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Download$3e$__["Download"], {
                        className: "h-4 w-4"
                    }, void 0, false, {
                        fileName: "[project]/src/components/editor/TopToolbar.tsx",
                        lineNumber: 102,
                        columnNumber: 9
                    }, this),
                    "导出"
                ]
            }, void 0, true, {
                fileName: "[project]/src/components/editor/TopToolbar.tsx",
                lineNumber: 101,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$ui$2f$button$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Button"], {
                size: "sm",
                variant: "ghost",
                onClick: onImport,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$lucide$2d$react$40$0$2e$484$2e$0_react$40$19$2e$3$2e$0$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$upload$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Upload$3e$__["Upload"], {
                        className: "h-4 w-4"
                    }, void 0, false, {
                        fileName: "[project]/src/components/editor/TopToolbar.tsx",
                        lineNumber: 106,
                        columnNumber: 9
                    }, this),
                    "导入"
                ]
            }, void 0, true, {
                fileName: "[project]/src/components/editor/TopToolbar.tsx",
                lineNumber: 105,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$ui$2f$button$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Button"], {
                size: "sm",
                variant: "ghost",
                onClick: ()=>{
                    if (confirm("清空当前户型？")) {
                        replaceDocument({
                            ...doc,
                            corners: [],
                            walls: [],
                            rooms: [],
                            items: [],
                            cameras: [],
                            activeCameraId: null
                        }, projectId);
                    }
                },
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$lucide$2d$react$40$0$2e$484$2e$0_react$40$19$2e$3$2e$0$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$trash$2d$2$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Trash2$3e$__["Trash2"], {
                        className: "h-4 w-4"
                    }, void 0, false, {
                        fileName: "[project]/src/components/editor/TopToolbar.tsx",
                        lineNumber: 129,
                        columnNumber: 9
                    }, this),
                    "清空"
                ]
            }, void 0, true, {
                fileName: "[project]/src/components/editor/TopToolbar.tsx",
                lineNumber: 109,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "flex-1"
            }, void 0, false, {
                fileName: "[project]/src/components/editor/TopToolbar.tsx",
                lineNumber: 132,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$ui$2f$button$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Button"], {
                size: "sm",
                variant: mode === "edit" ? "default" : "outline",
                onClick: ()=>setMode("edit"),
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$lucide$2d$react$40$0$2e$484$2e$0_react$40$19$2e$3$2e$0$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$folder$2d$open$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__FolderOpen$3e$__["FolderOpen"], {
                        className: "h-4 w-4"
                    }, void 0, false, {
                        fileName: "[project]/src/components/editor/TopToolbar.tsx",
                        lineNumber: 138,
                        columnNumber: 9
                    }, this),
                    "编辑"
                ]
            }, void 0, true, {
                fileName: "[project]/src/components/editor/TopToolbar.tsx",
                lineNumber: 133,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$ui$2f$button$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Button"], {
                size: "sm",
                className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$utils$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])(mode === "camera" && "bg-sky-700"),
                variant: mode === "camera" ? "default" : "outline",
                onClick: ()=>setMode("camera"),
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$lucide$2d$react$40$0$2e$484$2e$0_react$40$19$2e$3$2e$0$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$camera$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Camera$3e$__["Camera"], {
                        className: "h-4 w-4"
                    }, void 0, false, {
                        fileName: "[project]/src/components/editor/TopToolbar.tsx",
                        lineNumber: 147,
                        columnNumber: 9
                    }, this),
                    "相机/渲染"
                ]
            }, void 0, true, {
                fileName: "[project]/src/components/editor/TopToolbar.tsx",
                lineNumber: 141,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/src/components/editor/TopToolbar.tsx",
        lineNumber: 69,
        columnNumber: 5
    }, this);
}
_s(TopToolbar, "zQ977F68uqQlCGEt4WtwzkJCNxQ=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"]
    ];
});
_c = TopToolbar;
var _c;
__turbopack_context__.k.register(_c, "TopToolbar");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/components/editor/View2D.tsx [app-client] (ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "View2D": (()=>View2D)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/next@15.2.4_react-dom@19.3.0_react@19.3.0__react@19.3.0/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/next@15.2.4_react-dom@19.3.0_react@19.3.0__react@19.3.0/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$engine$2f$geometry$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/engine/geometry.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$utils$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/utils.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/store/editor-store.ts [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
"use client";
;
;
;
;
function screenToWorld(sx, sy, panX, panY, zoom) {
    return {
        x: (sx - panX) / zoom,
        y: (sy - panY) / zoom
    };
}
function View2D() {
    _s();
    const canvasRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRef"])(null);
    const [preview, setPreview] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(null);
    const [dragCornerId, setDragCornerId] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(null);
    const [dragItemId, setDragItemId] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(null);
    const [panning, setPanning] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(false);
    const lastPan = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRef"])({
        x: 0,
        y: 0
    });
    const doc = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "View2D.useEditorStore[doc]": (s)=>s.doc
    }["View2D.useEditorStore[doc]"]);
    const tool = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "View2D.useEditorStore[tool]": (s)=>s.tool
    }["View2D.useEditorStore[tool]"]);
    const mode = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "View2D.useEditorStore[mode]": (s)=>s.mode
    }["View2D.useEditorStore[mode]"]);
    const selection = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "View2D.useEditorStore[selection]": (s)=>s.selection
    }["View2D.useEditorStore[selection]"]);
    const zoom = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "View2D.useEditorStore[zoom]": (s)=>s.zoom
    }["View2D.useEditorStore[zoom]"]);
    const panX = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "View2D.useEditorStore[panX]": (s)=>s.panX
    }["View2D.useEditorStore[panX]"]);
    const panY = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "View2D.useEditorStore[panY]": (s)=>s.panY
    }["View2D.useEditorStore[panY]"]);
    const drawStartCornerId = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "View2D.useEditorStore[drawStartCornerId]": (s)=>s.drawStartCornerId
    }["View2D.useEditorStore[drawStartCornerId]"]);
    const beginDraw = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "View2D.useEditorStore[beginDraw]": (s)=>s.beginDraw
    }["View2D.useEditorStore[beginDraw]"]);
    const finishDraw = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "View2D.useEditorStore[finishDraw]": (s)=>s.finishDraw
    }["View2D.useEditorStore[finishDraw]"]);
    const updateDrawPreview = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "View2D.useEditorStore[updateDrawPreview]": (s)=>s.updateDrawPreview
    }["View2D.useEditorStore[updateDrawPreview]"]);
    const cancelDraw = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "View2D.useEditorStore[cancelDraw]": (s)=>s.cancelDraw
    }["View2D.useEditorStore[cancelDraw]"]);
    const moveCorner = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "View2D.useEditorStore[moveCorner]": (s)=>s.moveCorner
    }["View2D.useEditorStore[moveCorner]"]);
    const applyLive = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "View2D.useEditorStore[applyLive]": (s)=>s.applyLive
    }["View2D.useEditorStore[applyLive]"]);
    const pushHistoryBefore = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "View2D.useEditorStore[pushHistoryBefore]": (s)=>s.pushHistoryBefore
    }["View2D.useEditorStore[pushHistoryBefore]"]);
    const setSelection = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "View2D.useEditorStore[setSelection]": (s)=>s.setSelection
    }["View2D.useEditorStore[setSelection]"]);
    const deleteSelection = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "View2D.useEditorStore[deleteSelection]": (s)=>s.deleteSelection
    }["View2D.useEditorStore[deleteSelection]"]);
    const placeFromCatalog = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "View2D.useEditorStore[placeFromCatalog]": (s)=>s.placeFromCatalog
    }["View2D.useEditorStore[placeFromCatalog]"]);
    const setPan = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "View2D.useEditorStore[setPan]": (s)=>s.setPan
    }["View2D.useEditorStore[setPan]"]);
    const setZoom = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "View2D.useEditorStore[setZoom]": (s)=>s.setZoom
    }["View2D.useEditorStore[setZoom]"]);
    const setActiveCamera = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "View2D.useEditorStore[setActiveCamera]": (s)=>s.setActiveCamera
    }["View2D.useEditorStore[setActiveCamera]"]);
    const dragSnapshot = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRef"])(doc);
    const draw = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useCallback"])({
        "View2D.useCallback[draw]": ()=>{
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
            const left = -panX / zoom;
            const top = -panY / zoom;
            const right = (w - panX) / zoom;
            const bottom = (h - panY) / zoom;
            const startX = Math.floor(left / grid) * grid;
            const startY = Math.floor(top / grid) * grid;
            ctx.strokeStyle = "#e5e7eb";
            ctx.lineWidth = 1 / zoom;
            ctx.beginPath();
            for(let x = startX; x <= right; x += grid){
                ctx.moveTo(x, top);
                ctx.lineTo(x, bottom);
            }
            for(let y = startY; y <= bottom; y += grid){
                ctx.moveTo(left, y);
                ctx.lineTo(right, y);
            }
            ctx.stroke();
            // rooms fill
            for (const room of doc.rooms){
                const pts = room.cornerIds.map({
                    "View2D.useCallback[draw].pts": (id)=>doc.corners.find({
                            "View2D.useCallback[draw].pts": (c)=>c.id === id
                        }["View2D.useCallback[draw].pts"])
                }["View2D.useCallback[draw].pts"]).filter(Boolean);
                if (pts.length < 3) continue;
                ctx.beginPath();
                pts.forEach({
                    "View2D.useCallback[draw]": (p, i)=>{
                        if (!p) return;
                        if (i === 0) ctx.moveTo(p.x, p.y);
                        else ctx.lineTo(p.x, p.y);
                    }
                }["View2D.useCallback[draw]"]);
                ctx.closePath();
                ctx.fillStyle = selection?.type === "room" && selection.id === room.id ? "rgba(56, 189, 248, 0.18)" : "rgba(255, 255, 255, 0.85)";
                ctx.fill();
                const c = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$engine$2f$geometry$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["polygonCentroid"])(pts);
                ctx.fillStyle = "#334155";
                ctx.font = `${14 / zoom}px sans-serif`;
                ctx.textAlign = "center";
                ctx.fillText(room.name, c.x, c.y - 8 / zoom);
                ctx.fillStyle = "#64748b";
                ctx.font = `${12 / zoom}px sans-serif`;
                ctx.fillText((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$utils$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["formatAreaM2"])(room.areaMm2), c.x, c.y + 12 / zoom);
            }
            // walls
            for (const wall of doc.walls){
                const a = doc.corners.find({
                    "View2D.useCallback[draw].a": (c)=>c.id === wall.startId
                }["View2D.useCallback[draw].a"]);
                const b = doc.corners.find({
                    "View2D.useCallback[draw].b": (c)=>c.id === wall.endId
                }["View2D.useCallback[draw].b"]);
                if (!a || !b) continue;
                const selected = selection?.type === "wall" && selection.id === wall.id;
                ctx.strokeStyle = selected ? "#0284c7" : "#475569";
                ctx.lineWidth = selected ? doc.meta.wallThickness + 40 : doc.meta.wallThickness;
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
                ctx.fillText((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$utils$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["formatMm"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$engine$2f$geometry$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["wallLength"])(doc, wall)), mx, my - 80);
            }
            // corners
            for (const c of doc.corners){
                ctx.fillStyle = "#0ea5e9";
                ctx.beginPath();
                ctx.arc(c.x, c.y, 60, 0, Math.PI * 2);
                ctx.fill();
            }
            // items
            for (const item of doc.items){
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
            for (const cam of doc.cameras){
                const selected = selection?.type === "camera" && selection.id === cam.id || doc.activeCameraId === cam.id;
                ctx.save();
                ctx.translate(cam.x, cam.y);
                ctx.rotate(cam.yaw);
                const fovRad = cam.fov * Math.PI / 180;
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
                const start = doc.corners.find({
                    "View2D.useCallback[draw].start": (c)=>c.id === drawStartCornerId
                }["View2D.useCallback[draw].start"]);
                if (start) {
                    ctx.strokeStyle = "#38bdf8";
                    ctx.lineWidth = doc.meta.wallThickness;
                    ctx.setLineDash([
                        80,
                        60
                    ]);
                    ctx.beginPath();
                    ctx.moveTo(start.x, start.y);
                    ctx.lineTo(preview.x, preview.y);
                    ctx.stroke();
                    ctx.setLineDash([]);
                }
            }
            ctx.restore();
        }
    }["View2D.useCallback[draw]"], [
        doc,
        selection,
        zoom,
        panX,
        panY,
        drawStartCornerId,
        preview
    ]);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "View2D.useEffect": ()=>{
            draw();
        }
    }["View2D.useEffect"], [
        draw
    ]);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "View2D.useEffect": ()=>{
            const onResize = {
                "View2D.useEffect.onResize": ()=>draw()
            }["View2D.useEffect.onResize"];
            window.addEventListener("resize", onResize);
            return ({
                "View2D.useEffect": ()=>window.removeEventListener("resize", onResize)
            })["View2D.useEffect"];
        }
    }["View2D.useEffect"], [
        draw
    ]);
    const getLocal = (e)=>{
        const rect = canvasRef.current.getBoundingClientRect();
        return {
            sx: e.clientX - rect.left,
            sy: e.clientY - rect.top
        };
    };
    const hitTest = (wx, wy)=>{
        for(let i = doc.cameras.length - 1; i >= 0; i--){
            const c = doc.cameras[i];
            if (Math.hypot(c.x - wx, c.y - wy) < 200) return {
                type: "camera",
                id: c.id
            };
        }
        for(let i = doc.items.length - 1; i >= 0; i--){
            const item = doc.items[i];
            const dx = wx - item.x;
            const dy = wy - item.y;
            const cos = Math.cos(-item.rotation);
            const sin = Math.sin(-item.rotation);
            const lx = dx * cos - dy * sin;
            const ly = dx * sin + dy * cos;
            if (Math.abs(lx) <= item.width / 2 && Math.abs(ly) <= item.depth / 2) {
                return {
                    type: "item",
                    id: item.id
                };
            }
        }
        for (const c of doc.corners){
            if (Math.hypot(c.x - wx, c.y - wy) < 120) return {
                type: "corner",
                id: c.id
            };
        }
        for (const wall of doc.walls){
            const a = doc.corners.find((c)=>c.id === wall.startId);
            const b = doc.corners.find((c)=>c.id === wall.endId);
            if (!a || !b) continue;
            const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
            const t = ((wx - a.x) * (b.x - a.x) + (wy - a.y) * (b.y - a.y)) / (len * len);
            if (t < 0 || t > 1) continue;
            const px = a.x + t * (b.x - a.x);
            const py = a.y + t * (b.y - a.y);
            if (Math.hypot(px - wx, py - wy) < doc.meta.wallThickness) {
                return {
                    type: "wall",
                    id: wall.id
                };
            }
        }
        return null;
    };
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("canvas", {
        ref: canvasRef,
        className: "h-full w-full touch-none",
        onDragOver: (e)=>e.preventDefault(),
        onDrop: (e)=>{
            e.preventDefault();
            const catalogId = e.dataTransfer.getData("application/vf-catalog");
            if (!catalogId) return;
            const { sx, sy } = {
                sx: e.clientX - canvasRef.current.getBoundingClientRect().left,
                sy: e.clientY - canvasRef.current.getBoundingClientRect().top
            };
            const world = screenToWorld(sx, sy, panX, panY, zoom);
            placeFromCatalog(catalogId, world.x, world.y);
        },
        onWheel: (e)=>{
            e.preventDefault();
            const factor = e.deltaY > 0 ? 0.9 : 1.1;
            setZoom(zoom * factor);
        },
        onPointerDown: (e)=>{
            const { sx, sy } = getLocal(e);
            const world = screenToWorld(sx, sy, panX, panY, zoom);
            if (e.button === 1 || e.button === 2 || e.button === 0 && e.altKey && tool === "move") {
                setPanning(true);
                lastPan.current = {
                    x: e.clientX,
                    y: e.clientY
                };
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
                    setSelection({
                        type: hit.type,
                        id: hit.id
                    });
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
                setSelection({
                    type: "item",
                    id: hit.id
                });
                setDragItemId(hit.id);
                return;
            }
            if (hit.type === "camera") {
                dragSnapshot.current = structuredClone(doc);
                setSelection({
                    type: "camera",
                    id: hit.id
                });
                setActiveCamera(hit.id);
                setDragItemId(hit.id);
                return;
            }
            if (hit.type === "wall") {
                setSelection({
                    type: "wall",
                    id: hit.id
                });
            }
        },
        onPointerMove: (e)=>{
            const { sx, sy } = getLocal(e);
            const world = screenToWorld(sx, sy, panX, panY, zoom);
            if (panning) {
                setPan(panX + (e.clientX - lastPan.current.x), panY + (e.clientY - lastPan.current.y));
                lastPan.current = {
                    x: e.clientX,
                    y: e.clientY
                };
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
                applyLive((draft)=>{
                    const item = draft.items.find((i)=>i.id === dragItemId);
                    if (item) {
                        item.x = gx;
                        item.y = gy;
                    }
                    const cam = draft.cameras.find((c)=>c.id === dragItemId);
                    if (cam) {
                        cam.x = gx;
                        cam.y = gy;
                    }
                });
            }
        },
        onPointerUp: ()=>{
            if (dragCornerId || dragItemId) {
                pushHistoryBefore(dragSnapshot.current);
            }
            setPanning(false);
            setDragCornerId(null);
            setDragItemId(null);
        },
        onPointerLeave: ()=>{
            if (dragCornerId || dragItemId) {
                pushHistoryBefore(dragSnapshot.current);
            }
            setPanning(false);
            setDragCornerId(null);
            setDragItemId(null);
        },
        onDoubleClick: ()=>cancelDraw(),
        onContextMenu: (e)=>e.preventDefault(),
        "data-mode": mode
    }, void 0, false, {
        fileName: "[project]/src/components/editor/View2D.tsx",
        lineNumber: 271,
        columnNumber: 5
    }, this);
}
_s(View2D, "jUs0nJiq06IsIL8GO07z/Uix+Ac=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"]
    ];
});
_c = View2D;
var _c;
__turbopack_context__.k.register(_c, "View2D");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/components/editor/View3D.tsx [app-client] (ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "View3D": (()=>View3D)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/next@15.2.4_react-dom@19.3.0_react@19.3.0__react@19.3.0/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/next@15.2.4_react-dom@19.3.0_react@19.3.0__react@19.3.0/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$three$40$0$2e$181$2e$2$2f$node_modules$2f$three$2f$build$2f$three$2e$core$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/three@0.181.2/node_modules/three/build/three.core.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$three$40$0$2e$181$2e$2$2f$node_modules$2f$three$2f$build$2f$three$2e$module$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/three@0.181.2/node_modules/three/build/three.module.js [app-client] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/store/editor-store.ts [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
"use client";
;
;
;
function View3D({ className, variant = "overview" }) {
    _s();
    const mountRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRef"])(null);
    const doc = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "View3D.useEditorStore[doc]": (s)=>s.doc
    }["View3D.useEditorStore[doc]"]);
    const mode = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "View3D.useEditorStore[mode]": (s)=>s.mode
    }["View3D.useEditorStore[mode]"]);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "View3D.useEffect": ()=>{
            const mount = mountRef.current;
            if (!mount) return;
            const width = mount.clientWidth || 320;
            const height = mount.clientHeight || 200;
            const scene = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$three$40$0$2e$181$2e$2$2f$node_modules$2f$three$2f$build$2f$three$2e$core$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Scene"]();
            scene.background = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$three$40$0$2e$181$2e$2$2f$node_modules$2f$three$2f$build$2f$three$2e$core$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Color"](0xdbe4ee);
            const renderer = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$three$40$0$2e$181$2e$2$2f$node_modules$2f$three$2f$build$2f$three$2e$module$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["WebGLRenderer"]({
                antialias: true
            });
            renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
            renderer.setSize(width, height);
            renderer.shadowMap.enabled = true;
            mount.appendChild(renderer.domElement);
            const camera = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$three$40$0$2e$181$2e$2$2f$node_modules$2f$three$2f$build$2f$three$2e$core$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["PerspectiveCamera"](45, width / height, 10, 200000);
            const ambient = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$three$40$0$2e$181$2e$2$2f$node_modules$2f$three$2f$build$2f$three$2e$core$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["AmbientLight"](0xffffff, 0.55);
            scene.add(ambient);
            const dir = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$three$40$0$2e$181$2e$2$2f$node_modules$2f$three$2f$build$2f$three$2e$core$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["DirectionalLight"](0xffffff, 0.85);
            dir.position.set(4000, 8000, 3000);
            dir.castShadow = true;
            dir.shadow.mapSize.set(1024, 1024);
            scene.add(dir);
            const root = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$three$40$0$2e$181$2e$2$2f$node_modules$2f$three$2f$build$2f$three$2e$core$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Group"]();
            scene.add(root);
            const rebuild = {
                "View3D.useEffect.rebuild": ()=>{
                    while(root.children.length){
                        const child = root.children[0];
                        root.remove(child);
                        if (child instanceof __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$three$40$0$2e$181$2e$2$2f$node_modules$2f$three$2f$build$2f$three$2e$core$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Mesh"]) {
                            child.geometry.dispose();
                            if (Array.isArray(child.material)) child.material.forEach({
                                "View3D.useEffect.rebuild": (m)=>m.dispose()
                            }["View3D.useEffect.rebuild"]);
                            else child.material.dispose();
                        }
                    }
                    const ground = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$three$40$0$2e$181$2e$2$2f$node_modules$2f$three$2f$build$2f$three$2e$core$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Mesh"](new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$three$40$0$2e$181$2e$2$2f$node_modules$2f$three$2f$build$2f$three$2e$core$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["PlaneGeometry"](50000, 50000), new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$three$40$0$2e$181$2e$2$2f$node_modules$2f$three$2f$build$2f$three$2e$core$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["MeshStandardMaterial"]({
                        color: 0xeef2f7,
                        roughness: 1
                    }));
                    ground.rotation.x = -Math.PI / 2;
                    ground.receiveShadow = true;
                    root.add(ground);
                    const wallMat = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$three$40$0$2e$181$2e$2$2f$node_modules$2f$three$2f$build$2f$three$2e$core$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["MeshStandardMaterial"]({
                        color: 0x94a3b8,
                        roughness: 0.85
                    });
                    const h = doc.meta.wallHeight;
                    const t = doc.meta.wallThickness;
                    for (const wall of doc.walls){
                        const a = doc.corners.find({
                            "View3D.useEffect.rebuild.a": (c)=>c.id === wall.startId
                        }["View3D.useEffect.rebuild.a"]);
                        const b = doc.corners.find({
                            "View3D.useEffect.rebuild.b": (c)=>c.id === wall.endId
                        }["View3D.useEffect.rebuild.b"]);
                        if (!a || !b) continue;
                        const length = Math.hypot(b.x - a.x, b.y - a.y);
                        if (length < 1) continue;
                        const mesh = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$three$40$0$2e$181$2e$2$2f$node_modules$2f$three$2f$build$2f$three$2e$core$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Mesh"](new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$three$40$0$2e$181$2e$2$2f$node_modules$2f$three$2f$build$2f$three$2e$core$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["BoxGeometry"](length, h, t), wallMat);
                        mesh.position.set((a.x + b.x) / 2, h / 2, (a.y + b.y) / 2);
                        mesh.rotation.y = -Math.atan2(b.y - a.y, b.x - a.x);
                        mesh.castShadow = true;
                        mesh.receiveShadow = true;
                        root.add(mesh);
                    }
                    for (const room of doc.rooms){
                        const pts = room.cornerIds.map({
                            "View3D.useEffect.rebuild.pts": (id)=>doc.corners.find({
                                    "View3D.useEffect.rebuild.pts": (c)=>c.id === id
                                }["View3D.useEffect.rebuild.pts"])
                        }["View3D.useEffect.rebuild.pts"]).filter({
                            "View3D.useEffect.rebuild.pts": (c)=>!!c
                        }["View3D.useEffect.rebuild.pts"]);
                        if (pts.length < 3) continue;
                        const shape = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$three$40$0$2e$181$2e$2$2f$node_modules$2f$three$2f$build$2f$three$2e$core$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Shape"]();
                        pts.forEach({
                            "View3D.useEffect.rebuild": (p, i)=>{
                                if (i === 0) shape.moveTo(p.x, -p.y);
                                else shape.lineTo(p.x, -p.y);
                            }
                        }["View3D.useEffect.rebuild"]);
                        shape.closePath();
                        const geo = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$three$40$0$2e$181$2e$2$2f$node_modules$2f$three$2f$build$2f$three$2e$core$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ShapeGeometry"](shape);
                        const floor = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$three$40$0$2e$181$2e$2$2f$node_modules$2f$three$2f$build$2f$three$2e$core$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Mesh"](geo, new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$three$40$0$2e$181$2e$2$2f$node_modules$2f$three$2f$build$2f$three$2e$core$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["MeshStandardMaterial"]({
                            color: 0xffffff,
                            roughness: 0.95,
                            side: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$three$40$0$2e$181$2e$2$2f$node_modules$2f$three$2f$build$2f$three$2e$core$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["DoubleSide"]
                        }));
                        floor.rotation.x = -Math.PI / 2;
                        floor.position.y = 2;
                        floor.receiveShadow = true;
                        root.add(floor);
                    }
                    for (const item of doc.items){
                        const mesh = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$three$40$0$2e$181$2e$2$2f$node_modules$2f$three$2f$build$2f$three$2e$core$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Mesh"](new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$three$40$0$2e$181$2e$2$2f$node_modules$2f$three$2f$build$2f$three$2e$core$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["BoxGeometry"](item.width, item.height, item.depth), new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$three$40$0$2e$181$2e$2$2f$node_modules$2f$three$2f$build$2f$three$2e$core$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["MeshStandardMaterial"]({
                            color: item.color,
                            roughness: 0.7
                        }));
                        mesh.position.set(item.x, item.height / 2, item.y);
                        mesh.rotation.y = -item.rotation;
                        mesh.castShadow = true;
                        root.add(mesh);
                    }
                }
            }["View3D.useEffect.rebuild"];
            rebuild();
            const useCamera = (variant === "camera" || mode === "camera") && doc.activeCameraId;
            const active = doc.cameras.find({
                "View3D.useEffect.active": (c)=>c.id === doc.activeCameraId
            }["View3D.useEffect.active"]);
            if (useCamera && active) {
                camera.fov = active.fov;
                camera.position.set(active.x, active.height, active.y);
                const lookX = active.x + Math.cos(active.yaw) * 1000;
                const lookZ = active.y + Math.sin(active.yaw) * 1000;
                camera.lookAt(lookX, active.height, lookZ);
                camera.updateProjectionMatrix();
            } else {
                // 固定斜视：看向内容中心
                let cx = 0;
                let cy = 0;
                if (doc.corners.length) {
                    cx = doc.corners.reduce({
                        "View3D.useEffect": (s, c)=>s + c.x
                    }["View3D.useEffect"], 0) / doc.corners.length;
                    cy = doc.corners.reduce({
                        "View3D.useEffect": (s, c)=>s + c.y
                    }["View3D.useEffect"], 0) / doc.corners.length;
                }
                camera.position.set(cx + 6000, 7000, cy + 6000);
                camera.lookAt(cx, 0, cy);
            }
            let frame = 0;
            const tick = {
                "View3D.useEffect.tick": ()=>{
                    frame = requestAnimationFrame(tick);
                    renderer.render(scene, camera);
                }
            }["View3D.useEffect.tick"];
            tick();
            const onResize = {
                "View3D.useEffect.onResize": ()=>{
                    const w = mount.clientWidth;
                    const h = mount.clientHeight;
                    camera.aspect = w / Math.max(h, 1);
                    camera.updateProjectionMatrix();
                    renderer.setSize(w, h);
                }
            }["View3D.useEffect.onResize"];
            const ro = new ResizeObserver(onResize);
            ro.observe(mount);
            return ({
                "View3D.useEffect": ()=>{
                    cancelAnimationFrame(frame);
                    ro.disconnect();
                    renderer.dispose();
                    mount.removeChild(renderer.domElement);
                }
            })["View3D.useEffect"];
        }
    }["View3D.useEffect"], [
        doc,
        mode,
        variant
    ]);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        ref: mountRef,
        className: className
    }, void 0, false, {
        fileName: "[project]/src/components/editor/View3D.tsx",
        lineNumber: 175,
        columnNumber: 10
    }, this);
}
_s(View3D, "CCK4fCjR5exLL75wRsbNWuIfEz0=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"]
    ];
});
_c = View3D;
var _c;
__turbopack_context__.k.register(_c, "View3D");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/components/editor/EditorShell.tsx [app-client] (ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "EditorShell": (()=>EditorShell)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/next@15.2.4_react-dom@19.3.0_react@19.3.0__react@19.3.0/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$editor$2f$BottomBar$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/editor/BottomBar.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$editor$2f$PropertyPanel$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/editor/PropertyPanel.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$editor$2f$Sidebar$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/editor/Sidebar.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$editor$2f$TopToolbar$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/editor/TopToolbar.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$editor$2f$View2D$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/editor/View2D.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$editor$2f$View3D$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/editor/View3D.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/store/editor-store.ts [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
"use client";
;
;
;
;
;
;
;
function EditorShell() {
    _s();
    const viewMode = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "EditorShell.useEditorStore[viewMode]": (s)=>s.viewMode
    }["EditorShell.useEditorStore[viewMode]"]);
    const mode = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"])({
        "EditorShell.useEditorStore[mode]": (s)=>s.mode
    }["EditorShell.useEditorStore[mode]"]);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "flex h-screen flex-col bg-slate-100 text-slate-900",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$editor$2f$TopToolbar$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["TopToolbar"], {}, void 0, false, {
                fileName: "[project]/src/components/editor/EditorShell.tsx",
                lineNumber: 17,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "flex min-h-0 flex-1",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$editor$2f$Sidebar$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Sidebar"], {}, void 0, false, {
                        fileName: "[project]/src/components/editor/EditorShell.tsx",
                        lineNumber: 19,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
                        className: "relative min-w-0 flex-1",
                        children: [
                            viewMode === "2d" ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$editor$2f$View2D$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["View2D"], {}, void 0, false, {
                                fileName: "[project]/src/components/editor/EditorShell.tsx",
                                lineNumber: 22,
                                columnNumber: 13
                            }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$editor$2f$View3D$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["View3D"], {
                                className: "h-full w-full",
                                variant: "overview"
                            }, void 0, false, {
                                fileName: "[project]/src/components/editor/EditorShell.tsx",
                                lineNumber: 24,
                                columnNumber: 13
                            }, this),
                            viewMode === "2d" && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "absolute right-4 top-4 h-48 w-72 overflow-hidden rounded-lg border border-slate-300 bg-white shadow-lg",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "border-b border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-500",
                                        children: mode === "camera" ? "相机视角" : "3D 预览"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/editor/EditorShell.tsx",
                                        lineNumber: 28,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$editor$2f$View3D$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["View3D"], {
                                        className: "h-[calc(100%-24px)] w-full",
                                        variant: mode === "camera" ? "camera" : "overview"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/editor/EditorShell.tsx",
                                        lineNumber: 31,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/editor/EditorShell.tsx",
                                lineNumber: 27,
                                columnNumber: 13
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/editor/EditorShell.tsx",
                        lineNumber: 20,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$editor$2f$PropertyPanel$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["PropertyPanel"], {}, void 0, false, {
                        fileName: "[project]/src/components/editor/EditorShell.tsx",
                        lineNumber: 38,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/components/editor/EditorShell.tsx",
                lineNumber: 18,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$editor$2f$BottomBar$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["BottomBar"], {}, void 0, false, {
                fileName: "[project]/src/components/editor/EditorShell.tsx",
                lineNumber: 40,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/src/components/editor/EditorShell.tsx",
        lineNumber: 16,
        columnNumber: 5
    }, this);
}
_s(EditorShell, "AmWY/rQNTk9s+YvNBoQPL8rtgcM=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$store$2f$editor$2d$store$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEditorStore"]
    ];
});
_c = EditorShell;
var _c;
__turbopack_context__.k.register(_c, "EditorShell");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
"[project]/src/app/page.tsx [app-client] (ecmascript)": ((__turbopack_context__) => {
"use strict";

var { g: global, __dirname, k: __turbopack_refresh__, m: module } = __turbopack_context__;
{
__turbopack_context__.s({
    "default": (()=>HomePage)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/next@15.2.4_react-dom@19.3.0_react@19.3.0__react@19.3.0/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$editor$2f$EditorShell$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/editor/EditorShell.tsx [app-client] (ecmascript)");
"use client";
;
;
function HomePage() {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$15$2e$2$2e$4_react$2d$dom$40$19$2e$3$2e$0_react$40$19$2e$3$2e$0_$5f$react$40$19$2e$3$2e$0$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$editor$2f$EditorShell$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["EditorShell"], {}, void 0, false, {
        fileName: "[project]/src/app/page.tsx",
        lineNumber: 6,
        columnNumber: 10
    }, this);
}
_c = HomePage;
var _c;
__turbopack_context__.k.register(_c, "HomePage");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(module, globalThis.$RefreshHelpers$);
}
}}),
}]);

//# sourceMappingURL=src_2c1c8989._.js.map