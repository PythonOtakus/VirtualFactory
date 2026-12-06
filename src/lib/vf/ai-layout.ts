import { clampItemPosition, itemsOverlap } from "./items";
import { areaMm2ToM2, mmToUnits } from "./units";
import type { VfAsset, VfItem, VfProject, VfRoom } from "./types";
import { makeId } from "./types";

export type VfAiStyle =
  | "modern"
  | "wood"
  | "cream"
  | "vintage"
  | "wabi"
  | "industrial";

export const AI_STYLES: Array<{
  id: VfAiStyle;
  label: string;
  desc: string;
  keywords: string[];
}> = [
  {
    id: "modern",
    label: "现代简约",
    desc: "石面、皮革、黑白灰",
    keywords: ["现代", "石", "皮", "黑", "灰", "洞石"],
  },
  {
    id: "wood",
    label: "原木风",
    desc: "橡木、胡桃木、暖色",
    keywords: ["橡木", "木", "胡桃", "原木"],
  },
  {
    id: "cream",
    label: "奶油风",
    desc: "米白、软包、低饱和",
    keywords: ["米白", "白", "奶油", "软包", "亚麻"],
  },
  {
    id: "vintage",
    label: "中古风",
    desc: "胡桃木、棕皮、深色",
    keywords: ["胡桃", "棕", "皮", "复古"],
  },
  {
    id: "wabi",
    label: "侘寂风",
    desc: "陶土、石材、留白",
    keywords: ["陶", "石", "灰", "亚麻"],
  },
  {
    id: "industrial",
    label: "工业风",
    desc: "黑色、金属、皮革",
    keywords: ["黑", "金属", "皮", "铁"],
  },
];

type RoomKind =
  | "living"
  | "bedroom"
  | "dining"
  | "kitchen"
  | "bath"
  | "study"
  | "balcony"
  | "entry"
  | "stair"
  | "generic";

type Role =
  | "sofa"
  | "armchair"
  | "coffee"
  | "media"
  | "rug"
  | "plant"
  | "lamp"
  | "bed"
  | "nightstand"
  | "wardrobe"
  | "dining"
  | "chair"
  | "sideboard"
  | "bathtub"
  | "vanity"
  | "toilet"
  | "island"
  | "bookshelf";

const ROLE_PATTERNS: Array<[Role, RegExp]> = [
  ["nightstand", /床头柜/],
  ["bed", /床/],
  ["sofa", /沙发/],
  ["armchair", /单人椅|扶手椅/],
  ["coffee", /茶几/],
  ["media", /电视柜/],
  ["rug", /地毯/],
  ["plant", /绿植|盆栽/],
  ["lamp", /落地灯/],
  ["dining", /餐桌/],
  ["chair", /椅/],
  ["sideboard", /餐边柜|边柜/],
  ["bathtub", /浴缸/],
  ["vanity", /浴室柜|洗手台/],
  ["toilet", /坐便|马桶|便器/],
  ["island", /中岛|岛台/],
  ["bookshelf", /书架|书柜/],
];

const ROLE_LABEL: Record<Role, string> = {
  sofa: "沙发",
  armchair: "单椅",
  coffee: "茶几",
  media: "电视柜",
  rug: "地毯",
  plant: "绿植",
  lamp: "落地灯",
  bed: "床",
  nightstand: "床头柜",
  wardrobe: "衣柜",
  dining: "餐桌",
  chair: "餐椅",
  sideboard: "餐边柜",
  bathtub: "浴缸",
  vanity: "浴室柜",
  toilet: "坐便器",
  island: "中岛台",
  bookshelf: "书架",
};

export type VfAiRoomPlan = {
  roomId: string;
  roomName: string;
  roomKind: RoomKind;
  itemCount: number;
  itemNames: string[];
  notes: string[];
};

export type VfAiLayoutResult = {
  style: VfAiStyle;
  styleLabel: string;
  items: VfItem[];
  rooms: VfAiRoomPlan[];
  warnings: string[];
  totalAreaM2: number;
  replaceExisting: boolean;
};

function roomKind(name: string): RoomKind {
  if (/楼梯/.test(name)) return "stair";
  if (/客厅|起居|客餐厅/.test(name)) return "living";
  if (/主卧|次卧|卧室|儿童房|老人房/.test(name)) return "bedroom";
  if (/餐厅|就餐/.test(name)) return "dining";
  if (/厨房|西厨|中厨/.test(name)) return "kitchen";
  if (/卫|浴|洗手间/.test(name)) return "bath";
  if (/书房|办公|工作间/.test(name)) return "study";
  if (/阳台|露台|庭院/.test(name)) return "balcony";
  if (/玄关|门厅|过道|走廊/.test(name)) return "entry";
  return "generic";
}

function roleOf(asset: VfAsset): Role | null {
  for (const [role, pattern] of ROLE_PATTERNS) {
    if (pattern.test(asset.name)) return role;
  }
  return null;
}

function isSmallRoom(room: VfRoom): boolean {
  return areaMm2ToM2(room.areaMm2) < 12;
}

function styleScore(asset: VfAsset, style: VfAiStyle): number {
  const definition = AI_STYLES.find((entry) => entry.id === style);
  if (!definition) return 0;
  return definition.keywords.reduce(
    (score, keyword) => (asset.name.includes(keyword) ? score + 10 : score),
    0
  );
}

function pickAsset(
  role: Role,
  assets: VfAsset[],
  style: VfAiStyle,
  small: boolean
): VfAsset | null {
  const candidates = assets.filter((asset) => roleOf(asset) === role);
  if (candidates.length === 0) return null;
  return [...candidates].sort((first, second) => {
    const smallScore = (asset: VfAsset) =>
      small && /1\.2|小型|紧凑|窄/.test(asset.name) ? 6 : 0;
    return (
      styleScore(second, style) +
      smallScore(second) -
      (styleScore(first, style) + smallScore(first))
    );
  })[0];
}

function pointInRoom(room: VfRoom, x: number, y: number): boolean {
  let inside = false;
  const polygon = room.polygon;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index++) {
    const a = polygon[index];
    const b = polygon[previous];
    if (
      a.y > y !== b.y > y &&
      x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y || 1) + a.x
    ) {
      inside = !inside;
    }
  }
  return inside;
}

function roomBounds(room: VfRoom) {
  const xs = room.polygon.map((point) => point.x);
  const ys = room.polygon.map((point) => point.y);
  return {
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minY: Math.min(...ys),
    maxY: Math.max(...ys),
  };
}

function fits(
  asset: VfAsset,
  width: number,
  height: number,
  rotation: number
): boolean {
  const itemW = mmToUnits(asset.widthMm);
  const itemD = mmToUnits(asset.depthMm);
  const alongW = rotation === 0 ? itemW : itemD;
  const alongH = rotation === 0 ? itemD : itemW;
  return alongW <= width && alongH <= height;
}

export function suggestAiLayout(
  project: VfProject,
  assets: VfAsset[],
  style: VfAiStyle,
  options: { replaceExisting?: boolean } = {}
): VfAiLayoutResult {
  const replaceExisting = options.replaceExisting === true;
  const definition =
    AI_STYLES.find((entry) => entry.id === style) ?? AI_STYLES[0];
  const warnings: string[] = [];
  const plans: VfAiRoomPlan[] = [];
  const generated: VfItem[] = [];
  const placed = replaceExisting ? [] : [...project.items];
  const usableAssets = assets.filter((asset) => Boolean(asset.thumbnail));

  if (usableAssets.length === 0) {
    return {
      style,
      styleLabel: definition.label,
      items: [],
      rooms: [],
      warnings: [
        "本地素材库为空。先载入真实样板或在素材库导入 GLB，再生成布局。",
      ],
      totalAreaM2: 0,
      replaceExisting,
    };
  }

  const makeItem = (
    asset: VfAsset,
    x: number,
    y: number,
    rotation: number
  ): VfItem => {
    const base: VfItem = {
      id: makeId(),
      catalogId: "imported",
      assetId: asset.id,
      name: asset.name,
      x,
      y,
      rotation,
      width: mmToUnits(asset.widthMm),
      depth: mmToUnits(asset.depthMm),
      height: mmToUnits(asset.heightMm),
      color: "#8d9199",
      accent: "#5c636e",
    };
    return { ...base, ...clampItemPosition(base, project.walls) };
  };

  const place = (
    room: VfRoom,
    asset: VfAsset | null,
    desired: { x: number; y: number; rotation: number },
    options: { overlap?: boolean; note: string[]; label: string }
  ): VfItem | null => {
    if (!asset) {
      warnings.push(`${room.name}：素材库中没有${options.label}，已跳过`);
      return null;
    }
    const bounds = roomBounds(room);
    const width = bounds.maxX - bounds.minX - 16;
    const height = bounds.maxY - bounds.minY - 16;
    if (width <= 10 || height <= 10) {
      options.note.push(`${room.name}：房间过小，未布置${options.label}`);
      return null;
    }
    const rotations = [
      desired.rotation,
      desired.rotation === 0 ? Math.PI / 2 : 0,
    ];
    const rotation =
      rotations.find((value) => fits(asset, width, height, value)) ??
      rotations[0];
    if (!fits(asset, width, height, rotation)) {
      warnings.push(`${room.name}：${asset.name} 放不下，已跳过`);
      return null;
    }
    const offsets = options.overlap
      ? [{ x: 0, y: 0 }]
      : [
          { x: 0, y: 0 },
          { x: 12, y: 0 },
          { x: -12, y: 0 },
          { x: 0, y: 12 },
          { x: 0, y: -12 },
          { x: 18, y: 18 },
          { x: -18, y: 18 },
          { x: 18, y: -18 },
          { x: -18, y: -18 },
        ];
    for (const offset of offsets) {
      const candidate = makeItem(
        asset,
        Math.min(
          bounds.maxX - 8,
          Math.max(bounds.minX + 8, desired.x + offset.x)
        ),
        Math.min(
          bounds.maxY - 8,
          Math.max(bounds.minY + 8, desired.y + offset.y)
        ),
        rotation
      );
      if (
        !options.overlap &&
        placed.some((entry) => itemsOverlap(candidate, entry))
      ) {
        continue;
      }
      generated.push(candidate);
      placed.push(candidate);
      return candidate;
    }
    warnings.push(`${room.name}：${asset.name} 与已有家具重叠，已跳过`);
    return null;
  };

  const totalAreaM2 = project.rooms.reduce(
    (sum, room) => sum + areaMm2ToM2(room.areaMm2),
    0
  );

  for (const room of project.rooms) {
    if (room.polygon.length < 3) continue;
    if (areaMm2ToM2(room.areaMm2) < 2) continue;
    const kind = roomKind(room.name);
    if (kind === "stair") continue;
    const existingInRoom = project.items.filter((item) =>
      pointInRoom(room, item.x, item.y)
    );
    if (!replaceExisting && existingInRoom.length >= 3) {
      plans.push({
        roomId: room.id,
        roomName: room.name,
        roomKind: kind,
        itemCount: 0,
        itemNames: [],
        notes: [
          `已有 ${existingInRoom.length} 件家具，保留现状，未自动布置`,
        ],
      });
      continue;
    }

    const bounds = roomBounds(room);
    const cx = (bounds.minX + bounds.maxX) / 2;
    const cy = (bounds.minY + bounds.maxY) / 2;
    const width = bounds.maxX - bounds.minX;
    const height = bounds.maxY - bounds.minY;
    const small = isSmallRoom(room) || Math.min(width, height) < 260;
    const notes: string[] = [];
    const names: string[] = [];

    const pickAndPlace = (
      role: Role,
      x: number,
      y: number,
      rotation = 0,
      overlap = false
    ) => {
      const asset = pickAsset(role, usableAssets, style, small);
      const item = place(
        room,
        asset,
        { x, y, rotation },
        { overlap, note: notes, label: ROLE_LABEL[role] }
      );
      if (item) names.push(item.name);
      return { asset, item };
    };

    if (kind === "living") {
      const sofa = pickAsset("sofa", usableAssets, style, small);
      const sofaDepth = sofa ? mmToUnits(sofa.depthMm) : 0;
      const sofaWidth = sofa ? mmToUnits(sofa.widthMm) : 0;
      pickAndPlace(
        "sofa",
        cx,
        bounds.maxY - 10 - sofaDepth / 2,
        width >= height ? 0 : Math.PI / 2
      );
      const rug = pickAsset("rug", usableAssets, style, small);
      if (rug) {
        const rugItem = place(
          room,
          rug,
          { x: cx, y: cy, rotation: 0 },
          { overlap: true, note: notes, label: "地毯" }
        );
        if (rugItem) names.push(rugItem.name);
      }
      pickAndPlace(
        "coffee",
        cx,
        cy + Math.min(60, sofaDepth * 0.4),
        0
      );
      const mediaDepth = mmToUnits(
        pickAsset("media", usableAssets, style, small)?.depthMm ?? 400
      );
      pickAndPlace(
        "media",
        cx,
        bounds.minY + 10 + mediaDepth / 2,
        width >= height ? 0 : Math.PI / 2
      );
      pickAndPlace("plant", bounds.maxX - 18, bounds.minY + 18);
      pickAndPlace(
        "lamp",
        cx + sofaWidth / 2 + 12,
        bounds.maxY - 18
      );
      notes.push("客厅按沙发—茶几—电视柜的会客动线布置");
    } else if (kind === "bedroom") {
      const bed = pickAsset("bed", usableAssets, style, small);
      const bedDepth = bed ? mmToUnits(bed.depthMm) : 0;
      const bedWidth = bed ? mmToUnits(bed.widthMm) : 0;
      pickAndPlace(
        "bed",
        cx,
        bounds.maxY - 12 - bedDepth / 2,
        width >= height ? 0 : Math.PI / 2
      );
      pickAndPlace(
        "nightstand",
        cx - bedWidth / 2 - 16,
        bounds.maxY - 24,
        0
      );
      pickAndPlace(
        "nightstand",
        cx + bedWidth / 2 + 16,
        bounds.maxY - 24,
        0
      );
      pickAndPlace(
        "wardrobe",
        bounds.minX + 18,
        cy,
        Math.PI / 2
      );
      pickAndPlace("plant", bounds.maxX - 18, bounds.minY + 18);
      notes.push("卧室以床为中心，两侧床头柜，衣柜沿墙布置");
    } else if (kind === "dining") {
      const table = pickAsset("dining", usableAssets, style, small);
      const tableDepth = table ? mmToUnits(table.depthMm) : 0;
      const tableWidth = table ? mmToUnits(table.widthMm) : 0;
      pickAndPlace("dining", cx, cy, width >= height ? 0 : Math.PI / 2);
      const rotation = width >= height ? 0 : Math.PI / 2;
      const offsetX = rotation === 0 ? tableWidth / 2 + 10 : 0;
      const offsetY = rotation === 0 ? 0 : tableWidth / 2 + 10;
      const chairOffset = tableDepth / 2 + 10;
      if (rotation === 0) {
        pickAndPlace("chair", cx - offsetX, cy - chairOffset / 2, 0);
        pickAndPlace("chair", cx + offsetX, cy - chairOffset / 2, 0);
        pickAndPlace("chair", cx - offsetX, cy + chairOffset / 2, Math.PI);
        pickAndPlace("chair", cx + offsetX, cy + chairOffset / 2, Math.PI);
      } else {
        pickAndPlace("chair", cx, cy - offsetY, Math.PI / 2);
        pickAndPlace("chair", cx, cy + offsetY, -Math.PI / 2);
      }
      pickAndPlace(
        "sideboard",
        bounds.minX + 16,
        bounds.minY + 16,
        Math.PI / 2
      );
      notes.push("餐厅按餐桌居中、餐椅围绕、餐边柜靠墙布置");
    } else if (kind === "bath") {
      pickAndPlace(
        "bathtub",
        bounds.minX + 24,
        cy,
        Math.PI / 2
      );
      pickAndPlace(
        "vanity",
        cx + 10,
        bounds.minY + 18,
        0
      );
      pickAndPlace(
        "toilet",
        bounds.maxX - 18,
        bounds.maxY - 18,
        0
      );
      notes.push("卫浴按浴缸、浴室柜、坐便器分区，注意保留通行宽度");
    } else if (kind === "kitchen") {
      pickAndPlace("island", cx, cy, width >= height ? 0 : Math.PI / 2);
      notes.push("厨房以中岛台为中心；橱柜可在布置面板手动添加");
    } else if (kind === "study") {
      pickAndPlace(
        "bookshelf",
        cx,
        bounds.minY + 14,
        0
      );
      pickAndPlace("armchair", cx, cy + 10, Math.PI);
      pickAndPlace("lamp", bounds.maxX - 18, bounds.maxY - 18);
      notes.push("书房按书架、单椅和阅读灯组成阅读角");
    } else if (kind === "balcony") {
      pickAndPlace("plant", bounds.minX + 18, cy);
      pickAndPlace("armchair", bounds.maxX - 24, cy, Math.PI);
      notes.push("阳台以绿植和单椅形成休闲角");
    } else if (kind === "entry") {
      pickAndPlace("plant", bounds.minX + 18, bounds.minY + 18);
      notes.push("玄关放置绿植，鞋柜需要在素材库补充后手动添加");
    } else {
      pickAndPlace("plant", bounds.minX + 18, bounds.minY + 18);
      notes.push("未识别房间类型，仅放置绿植");
    }

    plans.push({
      roomId: room.id,
      roomName: room.name,
      roomKind: kind,
      itemCount: names.length,
      itemNames: names,
      notes,
    });
  }

  if (generated.length === 0 && warnings.length === 0) {
    warnings.push(
      "没有可自动布置的房间。请确认房间名称包含客厅/卧室/餐厅等，并已绘制闭合墙体。"
    );
  }

  return {
    style,
    styleLabel: definition.label,
    items: generated,
    rooms: plans,
    warnings,
    totalAreaM2,
    replaceExisting,
  };
}
