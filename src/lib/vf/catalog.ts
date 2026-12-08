export type VfCatalogId =
  | "sofa"
  | "armchair"
  | "coffee-table"
  | "dining-table"
  | "chair"
  | "cabinet"
  | "bed"
  | "floor-lamp"
  | "wardrobe"
  | "tv-cabinet"
  | "sideboard"
  | "desk"
  | "rug"
  | "plant"
  | "stairs"
  | "column"
  | "beam"
  | "duct-reducer"
  | "screen";

export type VfCatalogVariant = {
  id: string;
  name: string;
  /** 画布单位 */
  width: number;
  depth: number;
  height: number;
  params?: { doors: number; drawers: number };
};

export type VfCatalogDef = {
  id: VfCatalogId;
  name: string;
  category: "living" | "dining" | "bedroom" | "storage" | "lighting" | "decor" | "study" | "structure";
  /** 画布单位（1 = 10mm） */
  width: number;
  depth: number;
  height: number;
  color: string;
  accent: string;
  /** 参数化柜体默认门数/抽屉数 */
  params?: {
    doors?: number;
    drawers?: number;
    steps?: number;
    holeWidth?: number;
    holeHeight?: number;
    holeOffset?: number;
    ductLength?: number;
    ductInletWidth?: number;
    ductInletHeight?: number;
    ductOutletWidth?: number;
    ductOutletHeight?: number;
    ductOffsetWidth?: number;
    ductOffsetHeight?: number;
  };
  /** 尺寸/参数变体 */
  variants?: VfCatalogVariant[];
};

export const CATALOG: VfCatalogDef[] = [
  {
    id: "sofa",
    name: "三人沙发",
    category: "living",
    width: 210,
    depth: 90,
    height: 80,
    color: "#8d9199",
    accent: "#5c636e",
    variants: [
      { id: "sofa-2", name: "双人沙发", width: 160, depth: 90, height: 80 },
      { id: "sofa-3", name: "三人沙发", width: 210, depth: 90, height: 80 },
    ],
  },
  {
    id: "armchair",
    name: "单人沙发",
    category: "living",
    width: 85,
    depth: 85,
    height: 78,
    color: "#b98b5e",
    accent: "#6f4a34",
  },
  {
    id: "coffee-table",
    name: "茶几",
    category: "living",
    width: 120,
    depth: 60,
    height: 40,
    color: "#b98b5e",
    accent: "#6f4a34",
  },
  {
    id: "dining-table",
    name: "餐桌",
    category: "dining",
    width: 160,
    depth: 80,
    height: 75,
    color: "#c9a071",
    accent: "#7a5438",
  },
  {
    id: "chair",
    name: "餐椅",
    category: "dining",
    width: 46,
    depth: 50,
    height: 88,
    color: "#c9a071",
    accent: "#7a5438",
  },
  {
    id: "cabinet",
    name: "储物柜",
    category: "storage",
    width: 120,
    depth: 45,
    height: 180,
    color: "#e6e0d6",
    accent: "#8a6a4f",
    params: { doors: 2, drawers: 0 },
  },
  {
    id: "bed",
    name: "双人床",
    category: "bedroom",
    width: 180,
    depth: 200,
    height: 110,
    color: "#d9d2c6",
    accent: "#8a6a4f",
    variants: [
      { id: "bed-150", name: "1.5 米双人床", width: 150, depth: 200, height: 110 },
      { id: "bed-180", name: "1.8 米双人床", width: 180, depth: 200, height: 110 },
    ],
  },
  {
    id: "floor-lamp",
    name: "落地灯",
    category: "lighting",
    width: 40,
    depth: 40,
    height: 160,
    color: "#e6e6e6",
    accent: "#c9a45c",
  },
  {
    id: "wardrobe",
    name: "双门衣柜",
    category: "storage",
    width: 200,
    depth: 60,
    height: 220,
    color: "#e6e0d6",
    accent: "#8a6a4f",
    params: { doors: 2, drawers: 0 },
    variants: [
      {
        id: "wardrobe-2",
        name: "双门衣柜",
        width: 200,
        depth: 60,
        height: 220,
        params: { doors: 2, drawers: 0 },
      },
      {
        id: "wardrobe-3",
        name: "三门衣柜",
        width: 240,
        depth: 60,
        height: 220,
        params: { doors: 3, drawers: 0 },
      },
      {
        id: "wardrobe-4",
        name: "四门衣柜",
        width: 280,
        depth: 60,
        height: 220,
        params: { doors: 4, drawers: 0 },
      },
    ],
  },
  {
    id: "tv-cabinet",
    name: "电视柜",
    category: "living",
    width: 180,
    depth: 40,
    height: 45,
    color: "#c9a071",
    accent: "#7a5438",
    params: { doors: 2, drawers: 1 },
    variants: [
      {
        id: "tv-160",
        name: "1.6 米电视柜",
        width: 160,
        depth: 40,
        height: 45,
        params: { doors: 2, drawers: 1 },
      },
      {
        id: "tv-180",
        name: "1.8 米电视柜",
        width: 180,
        depth: 40,
        height: 45,
        params: { doors: 2, drawers: 1 },
      },
      {
        id: "tv-200",
        name: "2.0 米电视柜",
        width: 200,
        depth: 40,
        height: 45,
        params: { doors: 2, drawers: 1 },
      },
    ],
  },
  {
    id: "sideboard",
    name: "餐边柜",
    category: "dining",
    width: 140,
    depth: 45,
    height: 85,
    color: "#8a6248",
    accent: "#4f3426",
    params: { doors: 2, drawers: 1 },
    variants: [
      {
        id: "sideboard-120",
        name: "1.2 米餐边柜",
        width: 120,
        depth: 45,
        height: 85,
        params: { doors: 2, drawers: 1 },
      },
      {
        id: "sideboard-140",
        name: "1.4 米餐边柜",
        width: 140,
        depth: 45,
        height: 85,
        params: { doors: 2, drawers: 1 },
      },
    ],
  },
  {
    id: "desk",
    name: "书桌",
    category: "study",
    width: 140,
    depth: 70,
    height: 75,
    color: "#c9a071",
    accent: "#7a5438",
    variants: [
      { id: "desk-120", name: "1.2 米书桌", width: 120, depth: 70, height: 75 },
      { id: "desk-140", name: "1.4 米书桌", width: 140, depth: 70, height: 75 },
    ],
  },
  {
    id: "rug",
    name: "地毯",
    category: "decor",
    width: 240,
    depth: 160,
    height: 2,
    color: "#b98b6e",
    accent: "#7c4f38",
  },
  {
    id: "plant",
    name: "绿植",
    category: "decor",
    width: 60,
    depth: 60,
    height: 140,
    color: "#7d8a6a",
    accent: "#4f5a40",
  },
  {
    id: "stairs",
    name: "直跑楼梯",
    category: "structure",
    width: 100,
    depth: 260,
    height: 280,
    color: "#9aa3ad",
    accent: "#5f6670",
    params: { doors: 0, drawers: 0, steps: 14 },
  },
  {
    id: "column",
    name: "结构柱",
    category: "structure",
    width: 40,
    depth: 40,
    height: 280,
    color: "#b9b9b3",
    accent: "#7d7d76",
  },
  {
    id: "beam",
    name: "结构梁",
    category: "structure",
    width: 300,
    depth: 20,
    height: 40,
    color: "#b9b9b3",
    accent: "#7d7d76",
  },
  {
    id: "duct-reducer",
    name: "矩形风管变径",
    category: "structure",
    width: 65,
    depth: 80,
    height: 50,
    color: "#c9ccd1",
    accent: "#5f6670",
    params: {
      ductLength: 65,
      ductInletWidth: 80,
      ductInletHeight: 50,
      ductOutletWidth: 40,
      ductOutletHeight: 25,
      ductOffsetWidth: 0,
      ductOffsetHeight: 0,
    },
  },
  {
    id: "screen",
    name: "造型隔断",
    category: "structure",
    width: 200,
    depth: 10,
    height: 220,
    color: "#e6e0d6",
    accent: "#8a6a4f",
    params: {
      doors: 0,
      drawers: 0,
      holeWidth: 80,
      holeHeight: 120,
      holeOffset: 50,
    },
  },
];

export function getCatalogDef(id: VfCatalogId): VfCatalogDef {
  return CATALOG.find((item) => item.id === id) ?? CATALOG[0];
}

export const CATALOG_CATEGORY_LABEL: Record<VfCatalogDef["category"], string> = {
  living: "客厅",
  dining: "餐厅",
  bedroom: "卧室",
  storage: "收纳",
  lighting: "灯具",
  decor: "软装",
  study: "书房",
  structure: "结构",
};

export type VfCatalogCollection = {
  id: string;
  name: string;
  itemIds: VfCatalogId[];
};

export const CATALOG_COLLECTIONS: VfCatalogCollection[] = [
  {
    id: "living-basic",
    name: "客厅基础",
    itemIds: ["sofa", "coffee-table", "tv-cabinet", "rug", "plant", "floor-lamp"],
  },
  {
    id: "bedroom-basic",
    name: "卧室基础",
    itemIds: ["bed", "wardrobe", "desk", "floor-lamp"],
  },
  {
    id: "dining-basic",
    name: "餐厅基础",
    itemIds: ["dining-table", "chair", "sideboard"],
  },
];

export type VfItemFinish = {
  id: string;
  name: string;
  color: string;
  accent: string;
};

export const ITEM_FINISHES: VfItemFinish[] = [
  { id: "fog-gray", name: "雾灰", color: "#8d9199", accent: "#5c636e" },
  { id: "ivory", name: "米白", color: "#e6e0d6", accent: "#a89680" },
  { id: "oak", name: "橡木", color: "#c9a071", accent: "#7a5438" },
  { id: "walnut", name: "胡桃木", color: "#8a6248", accent: "#4f3426" },
  { id: "olive", name: "橄榄绿", color: "#7d8a6a", accent: "#4f5a40" },
  { id: "terracotta", name: "陶土", color: "#b98b6e", accent: "#7c4f38" },
  { id: "graphite", name: "石墨", color: "#5c636e", accent: "#343a43" },
];
