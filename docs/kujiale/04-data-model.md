# 04. 数据模型

> 单位：**1 世界单位 = 1 mm**；平面坐标 `x` 向右、`y` 向进深；Z 向上。
> 原则：一个工程文档是唯一真相；2D、3D、施工图、清单都从它派生。

## 1. 顶层结构

```ts
interface ProjectDocument {
  schemaVersion: number;       // 当前 1，后续递增
  id: string;
  name: string;
  createdAt: string;           // ISO
  updatedAt: string;
  units: "mm";
  settings: ProjectSettings;
  floors: Floor[];
  activeFloorId: string;
  materials: MaterialDef[];
  catalogRefs: CatalogRef[];   // 工程引用的素材快照/版本
  cameras: CameraDef[];
  activeCameraId: string | null;
  drawings: DrawingSheet[];
  boq: BoqConfig;
  meta: ProjectMeta;
}
```

## 2. 通用类型

```ts
type Id = string;              // crypto.randomUUID()
type Vec2 = { x: number; y: number };
type Vec3 = { x: number; y: number; z: number };
type Color = string;           // #RRGGBB / #RRGGBBAA

interface Transform {
  position: Vec3;
  rotation: Vec3;              // Euler，弧度
  scale: Vec3;                 // 默认 1,1,1
}

interface LayerRef {
  layerId: Id;
}

interface ProjectSettings {
  gridSize: number;            // mm，默认 100
  snapEnabled: boolean;
  angleSnap: number;           // 弧度，默认 15°
  wallHeight: number;          // 默认 3000
  wallThickness: number;       // 默认 120
  showDimensions: boolean;
  theme: "light" | "dark";
  autosaveMs: number;
}
```

## 3. 楼层与空间

```ts
interface Floor {
  id: Id;
  name: string;                // "1F"
  elevation: number;           // 楼面标高 mm
  height: number;              // 层高 mm
  walls: Wall[];
  openings: Opening[];
  rooms: Room[];
  slabs: Slab[];
  ceilings: Ceiling[];
  columns: Column[];
  beams: Beam[];
  stairs: Stair[];
  items: Item[];
  lights: Light[];
  groups: Group[];
  layers: Layer[];
  annotations: Annotation[];
  dimensions: Dimension[];
}
```

### 3.1 墙

```ts
interface Wall {
  id: Id;
  start: Vec2;                 // 中心线起点
  end: Vec2;                   // 中心线终点
  thickness: number;           // mm
  height: number;              // mm，默认层高
  baseOffset: number;          // 墙底相对楼面，mm
  materialId: Id | null;       // 墙面材质
  exteriorMaterialId?: Id | null;
  interiorMaterialId?: Id | null;
  layerId: Id | null;
  locked: boolean;
  /**
   * 墙段可以由多个共线墙组成；编辑器在端点处做 join。
   * 斜墙允许，正交吸附只是绘制辅助。
   */
  join: "miter" | "butt" | "none";
}
```

**规则**

- 墙是中心线 + 厚度；2D 绘制显示双线。
- 墙高默认取所在楼层 `height`，可单独覆盖。
- 端点连接用图结构；房间检测按墙网闭环。
- 墙体 3D 由参数化网格生成，不直接保存顶点。

### 3.2 洞口（门/窗）

```ts
type OpeningKind = "door" | "window" | "pass" | "niche";

interface Opening {
  id: Id;
  kind: OpeningKind;
  wallId: Id;
  /** 沿墙中心线从 start 到洞口中点的距离，mm */
  offset: number;
  width: number;
  height: number;
  sill: number;                // 窗台高/门底高，mm
  /** 门开启方向：左/右、内/外 */
  hinge: "left" | "right";
  swing: "in" | "out" | "slide" | "none";
  frameMaterialId: Id | null;
  panelMaterialId: Id | null;
  glassMaterialId?: Id | null;
  /** 门/窗样式/族 */
  catalogId?: string;
  /** 翻转 */
  mirrored: boolean;
  layerId: Id | null;
}
```

**规则**

- 洞口必须属于一面墙；墙删除时洞口级联删除。
- 洞口位置用 `offset`（沿墙）而不是绝对坐标，墙移动后跟随。
- 3D 墙体开口优先用参数化/着色器裁剪；需要真实几何时再 CSG。
- 门窗不能超出墙段范围；编辑器做约束。

### 3.3 房间

```ts
interface Room {
  id: Id;
  name: string;
  /** 有序墙 id，闭环；由墙网推导，可缓存 */
  wallIds: Id[];
  /** 多边形顶点（mm），由墙中心线/内边线推导 */
  polygon: Vec2[];
  areaMm2: number;
  perimeterMm: number;
  floorMaterialId: Id | null;
  ceilingMaterialId: Id | null;
  baseboardMaterialId: Id | null;
  /** 房间用途，用于清单/照明/模板 */
  usage: "living" | "bedroom" | "kitchen" | "bath" | "office" | "cleanroom" | "other";
  layerId: Id | null;
}
```

**规则**

- 房间由墙网闭环检测生成；用户只能改名/改用途/改材质，不直接改多边形。
- 面积按内边线多边形计算；显示 m²。
- 房间名称按稳定指纹保留，墙网变化时尽量不丢失。

### 3.4 楼板/吊顶/柱/梁/楼梯

```ts
interface Slab {
  id: Id;
  polygon: Vec2[];
  thickness: number;
  elevation: number;           // 相对楼层
  materialId: Id | null;
  layerId: Id | null;
}

interface Ceiling {
  id: Id;
  polygon: Vec2[];
  height: number;              // 吊顶底标高
  thickness: number;
  materialId: Id | null;
  layerId: Id | null;
}

interface Column {
  id: Id;
  position: Vec2;
  width: number;
  depth: number;
  height: number;
  materialId: Id | null;
  layerId: Id | null;
}

interface Beam {
  id: Id;
  start: Vec2;
  end: Vec2;
  width: number;
  height: number;
  baseOffset: number;
  materialId: Id | null;
  layerId: Id | null;
}

interface Stair {
  id: Id;
  start: Vec2;
  end: Vec2;
  width: number;
  steps: number;
  totalRise: number;
  direction: "up" | "down";
  materialId: Id | null;
  layerId: Id | null;
}
```

## 4. 物件与素材

```ts
type ItemKind =
  | "furniture"
  | "fixture"
  | "appliance"
  | "cabinet"
  | "door"
  | "window"
  | "equipment"
  | "decor"
  | "custom";

interface Item {
  id: Id;
  kind: ItemKind;
  catalogId: string;
  name: string;
  transform: Transform;        // position.x/y 为平面，z 为标高
  /** 包围盒尺寸（mm），用于碰撞/清单；由 GLB 或 catalog 提供 */
  size: { width: number; depth: number; height: number };
  materialOverrides: Record<string, Id>; // 子材质槽 -> 材质
  parentId: Id | null;         // 组合/柜体子件
  groupId: Id | null;
  layerId: Id | null;
  locked: boolean;
  visible: boolean;
  /** 参数化物件的参数 */
  params?: Record<string, number | string | boolean>;
  /** 清单/报价 */
  sku?: string;
  price?: number;
  quantity?: number;
  tags?: string[];
}
```

### 4.1 素材定义

```ts
interface CatalogItemDef {
  id: string;
  version: string;
  name: string;
  category: CatalogCategory;
  subcategory?: string;
  tags: string[];
  size: { width: number; depth: number; height: number };
  /** 本地资源路径或内置 id */
  model?: { glb: string; draco?: boolean; ktx2?: boolean };
  thumb?: string;
  /** 子材质槽默认材质 */
  materialSlots: MaterialSlot[];
  /** 参数化定义（可选） */
  params?: ParamDef[];
  /** 清单信息 */
  sku?: string;
  unit?: "件" | "m" | "m2" | "m3";
  price?: number;
  /** 版权/来源 */
  license: AssetLicense;
}
```

### 4.2 素材引用

工程不直接嵌入 GLB；保存 `catalogRefs`（id/version/hash），打开时解析到本地 catalog。用户导入的自定义 GLB 以 Blob 存入 IndexedDB，并在工程中记录 hash。

```ts
interface CatalogRef {
  catalogId: string;
  version: string;
  contentHash: string;         // 防止素材被替换后工程失真
  source: "builtin" | "user";
}
```

## 5. 材质

```ts
interface MaterialDef {
  id: Id;
  name: string;
  kind: "pbr" | "unlit" | "glass" | "emissive";
  baseColor: Color;
  metalness: number;           // 0–1
  roughness: number;           // 0–1
  opacity: number;             // 0–1
  emissive?: Color;
  emissiveIntensity?: number;
  maps: {
    baseColor?: TextureRef;
    normal?: TextureRef;
    roughness?: TextureRef;
    metalness?: TextureRef;
    ao?: TextureRef;
    emissive?: TextureRef;
  };
  uv: {
    scale: Vec2;
    rotation: number;
    offset: Vec2;
    projection: "uv" | "triplanar" | "box";
  };
  doubleSided: boolean;
  tags: string[];
  license: AssetLicense;
}

interface TextureRef {
  assetId: string;
  /** KTX2/WebP */
  format: "ktx2" | "webp" | "png" | "jpg";
  colorSpace: "srgb" | "linear";
}
```

### 材质赋值优先级

1. 物件子材质覆盖（`Item.materialOverrides`）。
2. 房间/墙/楼板/吊顶的材质字段。
3. 全局默认材质。
4. catalog 默认材质。

## 6. 灯光与相机

```ts
type LightKind = "ambient" | "directional" | "point" | "spot" | "area";

interface Light {
  id: Id;
  kind: LightKind;
  name: string;
  position: Vec3;
  rotation: Vec3;
  color: Color;
  intensity: number;           // 单位按类型
  temperature?: number;        // K
  castShadow: boolean;
  shadowBias?: number;
  /** 聚光/面光 */
  angle?: number;
  penumbra?: number;
  width?: number;
  height?: number;
  /** IES 文件（可选） */
  iesAssetId?: string;
  layerId: Id | null;
}

interface CameraDef {
  id: Id;
  name: string;
  position: Vec3;
  yaw: number;                 // 弧度
  pitch: number;
  fov: number;
  near: number;
  far: number;
  projection: "perspective" | "orthographic";
  /** 两点透视/校正 */
  twoPoint: boolean;
  /** 相机路径（视频渲染） */
  path?: CameraKeyframe[];
  active: boolean;
}
```

## 7. 注释、尺寸、图纸

```ts
interface Annotation {
  id: Id;
  kind: "text" | "leader" | "symbol" | "hatch";
  position: Vec2;
  text?: string;
  style: AnnotationStyle;
  layerId: Id | null;
}

interface Dimension {
  id: Id;
  kind: "linear" | "aligned" | "angular" | "radius" | "diameter" | "chain";
  points: Vec2[];
  offset: number;              // 尺寸线偏移
  textOverride?: string;
  style: DimensionStyle;
  layerId: Id | null;
}

interface DrawingSheet {
  id: Id;
  name: string;
  kind: "plan" | "elevation" | "section" | "detail" | "furniture";
  floorId: Id;
  scale: number;               // 1:50 => 50
  paper: "A4" | "A3" | "A2" | "A1" | "custom";
  orientation: "portrait" | "landscape";
  viewport: { x: number; y: number; width: number; height: number };
  cameraOrDirection?: Vec3;    // 立面/剖面方向
  annotations: Id[];
  dimensions: Id[];
  titleBlock: TitleBlock;
}
```

## 8. 算量报价

```ts
interface BoqConfig {
  currency: string;            // CNY
  taxRate: number;
  priceTableId: string;
  items: BoqItem[];
}

interface BoqItem {
  id: Id;
  category: "wall" | "floor" | "ceiling" | "opening" | "item" | "light" | "mep";
  name: string;
  spec: string;
  unit: "m2" | "m" | "m3" | "件" | "套";
  quantity: number;
  unitPrice: number;
  total: number;
  /** 追溯到模型实体 */
  sourceIds: Id[];
  /** 计算规则/公式版本 */
  ruleId: string;
  note?: string;
}
```

### 算量规则示例

- 墙面面积：房间内周长 × 墙高 − 洞口面积。
- 地面面积：房间多边形面积。
- 吊顶面积：吊顶多边形面积。
- 踢脚线：房间内周长 − 门洞宽度。
- 门窗：按樘/面积统计。
- 家具：按件/套，含 SKU。
- 管线：按长度/管径统计。

规则引擎必须可测试、可版本化；清单项保留 `sourceIds`，支持从清单反查模型。

## 9. 序列化与迁移

### `.vf.json`

```json
{
  "schemaVersion": 1,
  "id": "…",
  "name": "示例方案",
  "units": "mm",
  "createdAt": "2026-12-05T…",
  "updatedAt": "2026-12-05T…",
  "floors": [],
  "materials": [],
  "catalogRefs": [],
  "cameras": [],
  "drawings": [],
  "boq": {},
  "meta": {}
}
```

- 顶层必须包含 `schemaVersion`。
- 大贴图/模型不内联；用 `catalogRefs` / `assets` 引用。
- 可选 `.vfz`：ZIP 内 `project.json` + `assets/`。
- 导入校验：Zod schema + 引用存在性 + 版本迁移。
- 未知字段保留（向前兼容），但迁移时显式处理。

### 迁移

```ts
type Migration = {
  from: number;
  to: number;
  migrate(doc: unknown): unknown;
};
```

- 迁移链按顺序执行；每步有测试样例。
- 失败不覆盖原文件；提示用户导出诊断包。

### 旧 VirtualFactory 项目

当前仓库的洁净室 `.vf.json` 使用 `corners/walls/items` 旧模型，与新模型语义不同。默认**不自动迁移**；如果用户有存量项目，提供一个一次性导入器：

- `corners + walls` → 新 `Wall[]`（中心线）
- 旧 `items` → 新 `Item[]`（保留位置/旋转/尺寸，catalog 映射失败时用占位）
- 旧 `cameras` → 新 `CameraDef[]`
- 旧 MEP/洁净室语义不承诺等价；导入后提示人工复核。

导入器只读旧文件，写新工程；不修改原文件。

## 10. IndexedDB 结构

```text
DB: virtual-factory
├─ projects: id, name, updatedAt, thumbnail, doc
├─ assets: id, name, mime, bytes, blob, hash
├─ settings: key
├─ renderJobs: id, status, createdAt, output
└─ drafts: projectId, doc, updatedAt
```

- `doc` 可整体存；大工程按楼层分片（后续优化）。
- 缩略图单独存，列表页快速加载。
- 自动保存写入 `drafts`，成功后更新 `projects`。

## 11. 派生数据

不要持久化以下数据（可缓存但需可重建）：

- 墙网邻接表、房间检测结果（可缓存，但墙变更后重算）。
- 3D 网格、BVH、法线/切线。
- 施工图图元、尺寸文字位置。
- 算量结果（保存规则版本，打开时重算）。

派生数据必须带 `sourceVersion`，文档变更后失效。

## 12. 测试数据

- `fixtures/projects/`：单房间、三室、两层、异形、门窗密集、材质密集。
- `fixtures/cad/`：真实 DWG/DXF（自有/可公开）。
- `fixtures/models/`：可商用 GLB（家具/门窗/设备/灯具）。
- 每个 fixture 配预期：房间面积、墙长、洞口数量、清单数量、渲染截图。

## 13. 待决策

- 墙端点连接是否支持 T/L/十字自动 join，还是先做简单 miter。
- 洞口 3D 用参数化裁剪还是 CSG；性能测试后定。
- 多楼层是否在 P0 就支持；建议 P0 单层，数据结构预留。
- 自定义 GLB 的材质槽映射规则。
- 计价表的数据格式与导入方式。
