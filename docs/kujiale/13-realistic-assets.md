# 真实室内素材包与客餐厅样板

> 使用 ASSETMCP 搜索/下载 CC0 素材，用 Blender 5.2 做清理、减面/纹理压缩、GLB 导出和缩略图渲染。所有模型均为 CC0 或本项目原创；不包含酷家乐资产。

## 1. 入口

- 工作台首页 → 「AI智能设计平台」→「真实样板」
- 我的方案 →「真实样板」
- 工程包：`public/samples/realistic-living.vfz`（约 24.6 MB，含 18 个现代 GLB）
- 模型库：`public/assets/realistic/models/`
- 缩略图：`public/assets/realistic/thumbnails/`
- 素材清单/许可：`public/assets/realistic/manifest.json`、`CREDITS.md`

载入「真实样板」会把 18 个现代 GLB 写入 IndexedDB 的 `assets` 表，之后可在其他项目中从「布置 → 本地素材库」复用。清单共 23 个模型：18 个现代和 5 个别墅紧凑变体；紧凑变体默认不装入客餐厅样板。

## 2. 模型

### 2.1 Poly Haven CC0（现代）

| 素材 ID | 名称 | 尺寸 mm | 来源 |
|---------|------|---------|------|
| `modern-sofa` | 黑色真皮双人沙发（缩放 1.25） | 2259×1022×887 | `sofa_02` / Kirill Sannikov |
| `realistic-armchair` | 橡木黑皮单人椅 | 820×987×1023 | `modern_arm_chair_01` / Vibrant Nordic |
| `realistic-coffee-table` | 石面橡木茶几 | 600×1202×390 | `modern_coffee_table_01` / Amin |
| `realistic-dining-chair` | 棕色皮餐椅 | 434×576×973 | `dining_chair_02` / James Ray Cock |
| `realistic-plant` | 陶盆绿植 | 701×657×841 | `potted_plant_02` / Rico Cilliers |

### 2.2 Blender 原创（现代）

| 素材 ID | 名称 | 尺寸 mm |
|---------|------|---------|
| `realistic-media-console` | 胡桃木电视柜 + 电视 | 2000×445×1480 |
| `realistic-rug` | 灰色羊毛地毯 | 3000×2000×25 |
| `realistic-floor-lamp` | 亚麻罩落地灯 | 480×480×1620 |
| `modern-dining-table` | 洞石橡木餐桌 | 1800×900×750 |
| `modern-bed` | 米白软包双人床 | 1911×2110×1210 |
| `modern-wardrobe` | 胡桃木格栅衣柜 | 2040×700×2340 |
| `modern-sideboard` | 胡桃木餐边柜 | 1660×506×880 |
| `modern-nightstand` | 胡桃木床头柜（带小灯） | 520×444×895 |
| `modern-bookshelf` | 胡桃木书架 | 1200×350×2015 |
| `modern-bathtub` | 独立椭圆浴缸 | 1700×800×900 |
| `modern-vanity` | 洞石浴室柜 + 镜柜 | 1240×552×1850 |
| `modern-toilet` | 白色坐便器 | 409×612×728 |
| `modern-kitchen-island` | 洞石中岛台 | 1800×900×1142 |

`modern-bed` / `modern-bed-160` / `modern-bed-120` 的床品（被子、枕头）来自 Poly Haven CC0 `GothicBed_01` 的扫描网格，只保留床品部分，另配本项目原创的现代木框和软包床头；不再使用程序化方块被子。这样既有真实布料的褶皱，也保持别墅的现代风格。

### 2.3 别墅专用紧凑变体

这些变体只随别墅样板安装，不增加「真实样板」的 24.6 MB 初始载入量。

| 素材 ID | 名称 | 尺寸 mm |
|---------|------|---------|
| `realistic-plant-small` | 小型陶盆绿植（0.5×） | 351×329×421 |
| `modern-dining-table-compact` | 洞石橡木餐桌（1.2m） | 1200×800×750 |
| `modern-bed-160` | 米白软包双人床（1.6m） | 1600×2010×1090 |
| `modern-bed-120` | 米白软包双人床（1.2m） | 1200×1810×1090 |
| `modern-sideboard-compact` | 胡桃木餐边柜（1.2m） | 1260×491×880 |

模型尺寸由 Blender 场景的世界包围盒写入 manifest；`build-sample.mjs` 再把 mm ÷ 10 写入项目家具尺寸。`validate-sample.mjs` 会逐项比较项目尺寸与模型尺寸，避免缩放比例漂移。Poly Haven 源模型保留 1K 贴图，原创模型使用 512 贴图并以 GLB 内嵌；小型绿植使用 256 贴图以控制体积。

## 3. 贴图与材质

新增 7 组运行时 PBR 材质：

| 材质 ID | 名称 | ambientCG 来源 |
|---------|------|----------------|
| `oak-floor` | 自然橡木地板 | WoodFloor051 |
| `walnut-wood` | 深胡桃木饰面 | Wood051 |
| `carpet-wool` | 灰色羊毛地毯 | Carpet001 |
| `fabric-tweed` | 灰色粗花呢 | Fabric083 |
| `fabric-oatmeal` | 燕麦色织物 | Fabric028 |
| `fabric-linen` | 米白亚麻 | Fabric019（Color 调为米白） |
| `travertine` | 浅色洞石 | Travertine009 |

所有材质包含 Color/NormalGL/Roughness 1K JPG，运行路径 `public/textures/<id>/`，并通过 `MATERIALS` 出现在墙面/地面/吊顶材质选择中。加上原有 5 组，共 12 组本地 PBR 纹理。另有 `door-walnut`（由 Wood051 旋转、提亮得到的独立门胡桃木纹，不与地板共用）和 `glass-sky`（程序生成的窗景天空/远景）两张运行时贴图，不进入材质选择器。

## 4. 客餐厅样板

- 一个 10×6.5 m 的开放客餐厅，65 m²
- 南侧 4 m 推拉窗，东侧 2.6 m 窗，西侧入户门
- 14 件家具：黑色真皮簇绒双人沙发、单人椅、茶几、电视柜+电视、地毯、落地灯、餐边柜、书架、餐桌、4 把餐椅、绿植
- 3 个相机：真实客厅、真实餐厅、真实全景
- 5 盏灯：客厅点光/灯带/电视墙射灯、餐厅点光/灯带
- 地面 `oak-floor`，墙面 `plaster-white`，吊顶 `white-panel`
- 餐椅按餐桌边缘收进，不再与桌沿留出过大空隙

3D 视图使用真实的 GLB 网格和嵌入 PBR 贴图；1080p/批量渲染会强制实体墙并显示吊顶，不把剖墙半透明材质或黑色天花带进成图。黑色真皮沙发直接使用 Poly Haven `sofa_02` 的簇绒皮面和弧形木框，并按客厅尺度统一放大 1.25 倍；旁边橡木黑皮单人椅移到咖啡桌西侧、转向沙发，三者比例更接近真实客厅；双人床、餐椅和餐边柜的软包边角使用圆角/软包几何；餐桌以桌裙连接四腿，不再保留悬空横撑；入户门使用独立胡桃木纹，窗框使用拉丝金属贴图，窗玻璃使用本地天空/远景贴图，落地灯使用米白亚麻灯罩。

## 5. 生成

```bash
# 1) 下载 Poly Haven 1K glTF 源（写入 local-assets，不提交）
node scripts/realistic-assets/download-polyhaven.mjs

# 2) Blender 处理：18 个现代 GLB、5 个别墅紧凑变体、缩略图、manifest
& "E:\Blender\blender.exe" --background --python scripts/realistic-assets/process_models.py

# 3) 打包真实样板 .vfz（内嵌 18 个现代 GLB）
node scripts/realistic-assets/build-sample.mjs

# 4) 校验尺寸、风格和打包结果
node scripts/realistic-assets/validate-sample.mjs
```

Blender 版本：`5.2.2 LTS`。处理脚本使用 EEVEE 渲染 512×512 透明缩略图。

## 6. 已验证

- 首页「真实样板」可导入 `realistic-living.vfz`，18 个现代模型写入 IndexedDB
- 2D 平面：客餐厅 65 m²，14 件家具，无重叠告警
- 3D：沙发、单人椅、茶几、电视柜+电视、餐边柜、书架、餐桌、4 把餐椅、地毯、落地灯和绿植正常加载
- 真实客厅/真实餐厅/真实全景 3 个相机可切换；人视和导出显示吊顶
- 门扇/窗框/窗景/灯罩均有贴图，门扇与门框之间留缝，不再穿模
- 餐桌桌裙与四腿连接，桌下没有悬空横撑
- 真实客厅 1080p：1920×1080，2,732,764 字节，实体墙 + 吊顶；真实餐厅 1080p 3,404,707 字节
- 浏览器控制台无错误
- `modern-bed` / `modern-wardrobe` / `modern-nightstand` / `modern-bathtub` / `modern-vanity` / `modern-toilet` / `modern-kitchen-island` 已进入本地素材库，可在其他项目中复用
- 7 组新材质均可从材质面板选择

## 7. 边界

- 样板统一为现代复古风格：黑色真皮、胡桃木、浅橡木、洞石、黑钢和灰地毯；已删除旧的经典沙发/餐桌和低配程序化模型。
- 模型没有 LOD、Draco 压缩或流式加载；真实样板首次载入约 24.6 MB，别墅样板约 31.5 MB。
- 没有窗帘、挂画、真实灯具发光模型、淋浴房和 4K/8K 贴图；浴缸、浴室柜、坐便器和中岛台已经有专用模型。
- 吊顶默认显示；俯视编辑会自动隐藏，避免遮挡室内。
- 外部模型仅使用 Poly Haven/ambientCG CC0 来源，许可和作者保留在 `CREDITS.md`。
