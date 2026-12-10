# 11. 当前实现状态

> 更新时间：2026-12-06
> 说明：Phase 0/1 已收口；Phase 2 已有实时渲染、灯光、相机与视频；Phase 3 已有浏览器 GPU 批量渲染和 WebM；Phase 4 已有立面/剖面、计价清单、Excel XML 和 DXF；Phase 5 已有 GLB 素材库、结构构件、多层切换、DXF 户型导入和本地规则 AI 布局；Phase 6 已开始 PWA/安装基础。Phase 6 仍未完成，不是完整产品。

## 1. 已实现

### 1.1 工作台与工程

| 模块 | 状态 | 文件 |
|------|------|------|
| 自有品牌工作台/设计壳 | ✅ | `Workbench.tsx` + `DesignShell.tsx` |
| 本地项目库/新建/打开/删除 | ✅ | `src/lib/vf/storage.ts` |
| Dexie / IndexedDB 存储 | ✅ | `storage.ts` |
| `.vfz` 工程包（内嵌 GLB）导出/导入 | ✅ | `bundle.ts` + `storage.ts` |
| `.vf.json` 兼容导入 | ✅ | `bundle.ts` + `storage.ts` |
| 自动保存（1.5s 防抖）与保存状态 | ✅ | `DesignShell.tsx` |
| PWA manifest / standalone / 主题色 | ✅ | `src/app/manifest.ts` + `layout.tsx` |
| 原创应用图标（32/192/512/maskable/apple） | ✅ | `public/icons/**` + `scripts/generate-icons.mjs` |
| App-shell Service Worker / 缓存 | ✅ | `public/sw.js` + `PwaRegister.tsx` |
| 撤销/重做 | ✅ | `DesignShell.tsx` |
| 组件画廊 `/gallery` | ✅ | `src/app/gallery/page.tsx` |
| 视觉回归（Playwright + pixelmatch） | ✅ | `scripts/visual-check.mjs` |

### 1.2 2D / 3D 编辑

| 模块 | 状态 | 文件 |
|------|------|------|
| 2D 直墙/矩形墙/拖拽/吸附 | ✅ | `DesignCanvas.tsx` |
| 墙体选择/拖动/删除/撤销 | ✅ | `DesignCanvas.tsx` + `DesignShell.tsx` |
| 逐墙厚度/高度/材质覆盖 | ✅ | `DesignShell.tsx` + `Design3D.tsx` |
| 门窗放置/删除/开向/门套/窗框/分格 | ✅ | `openings.ts` + `DesignCanvas.tsx` + `DesignShell.tsx` |
| 门窗 2D/3D 点选与属性编辑 | ✅ | 同上 |
| 房间检测/面积/尺寸标注 | ✅ | `rooms.ts` + `DesignCanvas.tsx` |
| 3D 墙/地/门窗/家具/灯光 | ✅ | `Design3D.tsx` |
| 7 组 CC0 PBR 贴图材质 | ✅ | `public/textures/**` + `materials.ts` |
| 3D 移动/旋转 gizmo、2D/3D 选中联动 | ✅ | `Design3D.tsx` |
| 3D 拖入素材：半透明原始模型幽灵、200mm 网格吸附、彩钢板/观察窗/传递窗互吸、重叠红色提示、允许重叠例外 | ✅ | `Design3D.tsx` + `items.ts` + `assetDrag.ts` |
| 近墙半透明剖切/手动剖切/第一人称漫游 | ✅ | `Design3D.tsx` |
| 截图/1080p/全景 PNG | ✅ | `Design3D.tsx` |
| 两点透视/正交相机/相机保存切换删除 | ✅ | `types.ts` + `storage.ts` + `Design3D.tsx` |

### 1.3 实时渲染与视频

| 模块 | 状态 | 文件 |
|------|------|------|
| 工作室 HDR/EXR + 程序化 RoomEnvironment | ✅ | `public/hdr/**` + `Design3D.tsx` |
| HDR/EXR 旋转、环境背景、背景强度/模糊 | ✅ | `Design3D.tsx` + `DesignShell.tsx` |
| 日间/黄昏/夜间/阴天光照预设 | ✅ | `DesignShell.tsx` |
| Bloom / SMAA / 高质量 SSAO | ✅ | `Design3D.tsx` |
| 低/中/高实时质量档位 | ✅ | `types.ts` + `storage.ts` + `Design3D.tsx` |
| 点光/射灯/灯带、单灯开关、灯光组 | ✅ | `types.ts` + `storage.ts` + `Design3D.tsx` |
| 3D 灯带外观：线性金属灯槽 + 内嵌发光扩散板，点/射灯保留灯泡符号 | ✅ | `Design3D.tsx` |
| 阴影预算（中 2 / 高 4）自动降级 | ✅ | `Design3D.tsx` |
| IES 配光导入（射灯近似） | ✅ | `ies.ts` + `DesignShell.tsx` |
| GPU 批量渲染（1080p/2K/4K） | ✅ | `Design3D.tsx` + `jszip` |
| 渲染取消/重试/ZIP 下载 | ✅ | `Design3D.tsx` + `jszip` |
| 环绕/相机路径 WebM（4s） | ✅ | `Design3D.tsx` + MediaRecorder |

### 1.4 家具与素材

| 模块 | 状态 | 文件 |
|------|------|------|
| 16 类程序化家具 | ✅ | `catalog.ts` + `furniture3d.ts` |
| 家具放置/选中/拖动/旋转/删除/属性编辑 | ✅ | `DesignCanvas.tsx` + `DesignShell.tsx` |
| 复制/Shift 多选/框选/Ctrl+A | ✅ | `DesignShell.tsx` + `DesignCanvas.tsx` |
| 批量对齐/中心等距/间隙等距 | ✅ | `DesignShell.tsx` |
| 成组/解组/四向阵列/矩形阵列 | ✅ | `types.ts` + `items.ts` + `DesignShell.tsx` |
| 碰撞开关/重叠提示/边界收边 | ✅ | `items.ts` + `DesignShell.tsx` + `Design3D.tsx` |
| 彩钢板 ↔ 传递窗/观察窗设计期嵌墙重叠豁免 + 3D 自动开洞 | ✅ | `items.ts` + `panelOpenings.ts` + `panel3d.ts` |
| 观察窗/传递窗 3D 拖动锁定彩钢板 X/Y 平面，深度轴隐藏 | ✅ | `Design3D.tsx` |
| 本地 GLB 导入/缩略图/搜索/使用中保护 | ✅ | `glb.ts` + `storage.ts` + `DesignShell.tsx` |
| GLB 多文件导入 / 素材收藏 | ✅ | `DesignShell.tsx` + localStorage |
| 布置栏素材拖入 2D 画布（吸附/碰撞/撤销/自动保存） | ✅ | `DesignCanvas.tsx` + `DesignShell.tsx` |
| 直墙/弧墙/矩形墙/异形墙 | ✅ | `DesignCanvas.tsx` + `DesignShell.tsx` |
| 材质刷 / 中键平移 / 显示控制 / 方案搜索 | ✅ | `DesignShell.tsx` |
| 结构柱 / 结构梁 / 直跑楼梯 | ✅ | `catalog.ts` + `furniture3d.ts` + `DesignShell.tsx` |
| 多楼层新建/切换/随工程保存 | ✅ | `types.ts` + `storage.ts` + `DesignShell.tsx` |
| DXF 户型导入（LINE/LWPOLYLINE） | ✅ | `dxf-import.ts` + `DesignShell.tsx` |
| 本地规则 AI 布局（风格/房间/家具匹配） | ✅ | `ai-layout.ts` + `WorkbenchPages.tsx` |
| 素材库/收藏/软装板/设置/帮助/公告页面 | ✅ | `WorkbenchPages.tsx` + `Workbench.tsx` |
| 家具分类/合集筛选 | ✅ | `catalog.ts` + `DesignShell.tsx` |
| 家具尺寸/参数变体 | ✅ | `catalog.ts` + `DesignShell.tsx` |
| 楼梯/造型隔断参数化 | ✅ | `catalog.ts` + `furniture3d.ts` + `DesignShell.tsx` |
| 门窗样式（单开/双开/推拉，平开/推拉/固定） | ✅ | `types.ts` + `openings.ts` + `DesignCanvas.tsx` + `Design3D.tsx` |
| 本地规则布局候选（客厅/卧室/餐厅） | ✅ | `layout.ts` + `DesignShell.tsx` |
| 直跑楼梯参数化（步数） | ✅ | `catalog.ts` + `furniture3d.ts` + `DesignCanvas.tsx` + `DesignShell.tsx` |
| 家具收藏 / 最近使用 | ✅ | `DesignShell.tsx` + localStorage |
| 柜体参数化（门数/抽屉） | ✅ | `types.ts` + `catalog.ts` + `storage.ts` + `furniture3d.ts` |

### 1.5 施工图、清单与交付

| 模块 | 状态 | 文件 |
|------|------|------|
| A3 横向平面图 SVG | ✅ | `drawings.ts` + `DesignShell.tsx` |
| DXF R12 平面图（mm，5 图层） | ✅ | `dxf.ts` + `DesignShell.tsx` |
| 每面墙 A3 室内立面 SVG | ✅ | `drawings.ts` + `DesignShell.tsx` |
| A-A 概念剖面 SVG | ✅ | `drawings.ts` + `DesignShell.tsx` |
| 平面/立面/剖面打印页（浏览器 PDF） | ✅ | `drawings.ts` + `DesignShell.tsx` |
| 材料清单 CSV（参考价/损耗/税金/来源 ID） | ✅ | `boq.ts` + `DesignShell.tsx` |
| SpreadsheetML Excel XML `.xls` | ✅ | `boq.ts` + `DesignShell.tsx` |
| A4 计价清单打印页 | ✅ | `boq.ts` + `DesignShell.tsx` |
| 清单行反查墙体/门窗/家具/灯具 | ✅ | `DesignShell.tsx` |
| 交付 ZIP（工程 + 图纸 + 清单） | ✅ | `DesignShell.tsx` + `jszip` |

### 1.6 别墅样板与演示

| 模块 | 状态 | 文件 |
|------|------|------|
| 云麓别墅 · 一层真实样板（15 房间 / 252 m² / 58 件 GLB 家具） | ✅ | `public/samples/villa-sample.vfz` + 源 `.vf.json` |
| 样板生成脚本（墙体图、门窗、家具、灯光、相机、房间名） | ✅ | `scripts/generate-villa-sample.mjs` |
| 样板几何校验（洞口/墙体/家具重叠/房间） | ✅ | `scripts/validate-villa-sample.mjs` |
| 工作台一键载入样板 | ✅ | `Workbench.tsx` |
| 2D 初始适配缩放 / 「适配画布」 | ✅ | `DesignShell.tsx` |
| 3D 按包围球和 FOV 自动构图 | ✅ | `Design3D.tsx` |
| 地毯不参与家具碰撞 | ✅ | `items.ts` |

### 1.7 真实素材包与客餐厅样板

| 模块 | 状态 | 文件 |
|------|------|------|
| 18 个现代优化 GLB（5 个 Poly Haven CC0 + 13 个 Blender 原创） | ✅ | `public/assets/realistic/models/` |
| 5 个别墅紧凑变体（床/衣柜/餐边柜/餐桌/小绿植） | ✅ | `public/assets/realistic/models/` |
| 512×512 Blender 缩略图与 manifest/credits | ✅ | `public/assets/realistic/` |
| 7 组新 PBR 材质（橡木地板/胡桃木/地毯/粗花呢/燕麦织物/米白亚麻/洞石） | ✅ | `src/lib/vf/materials.ts` + `public/textures/` |
| 65 m² 真实客餐厅样板（14 件家具/3 相机/5 灯） | ✅ | `public/samples/realistic-living.vfz` |
| 首页「真实样板」一键载入并写入 IndexedDB | ✅ | `Workbench.tsx` |
| Blender 处理与素材下载脚本 | ✅ | `scripts/realistic-assets/` |

### 1.8 洁净室完整机电样板

| 模块 | 状态 | 文件 |
|------|------|------|
| ISO 7 洁净生产区 + 三面回风夹道 + AHU 机房 + 人员/物料气锁 | ✅ | `public/samples/cleanroom-sample.vf.json` |
| 新风/送风/回风管、软接、变径、法兰、弯头、马蹄口、风阀、丝杆吊装 | ✅ | 24 个洁净室 GLB + 样板项目 |
| 参数化矩形风管变径（入口/出口宽高、长度、水平/垂直偏心、离地高度） | ✅ | `ducts.ts` + `furniture3d.ts` + `DesignShell.tsx` |
| PBR 材质与 UV：拉丝金属/白漆橘皮/织物法线/玻璃，贴图内嵌 GLB | ✅ | `build_assets.py` + `prepare_material_textures.mjs` |
| 浅灰 PVC 洁净地板：程序化 color/normal/roughness + 旧样板自动迁移 | ✅ | `materials.ts` + `public/textures/pvc-floor` + `cleanroomAssets.ts` |
| 内置洁净室资产本地迁移：覆盖 24 张透明缩略图、07/12 GLB 并同步项目实例尺寸；同时升级旧导入风淋室副本 | ✅ | `cleanroomAssets.ts` |
| 12 风淋室正圆凹座 + 凸起不锈钢球头（每侧 5×2，球头端面出风孔） | ✅ | `build_assets.py` |
| 风淋室门五金：竖向长条拉手、双支座、门头表面闭门器（摇臂 + 鞋板） | ✅ | `build_assets.py` |
| 6 台 FFU、6 组低位回风格栅、2 扇观察窗、5 樘电动平移门、1 樘快速卷帘门 | ✅ | 样板项目 |
| 风淋室、货淋室、嵌入式传递窗、AHU、室外冷凝、配电柜、彩钢夹板、铝型材 | ✅ | 样板项目 |
| 6 盏洁净室 LED + 4 盏辅助照明、6 个样板相机 | ✅ | 样板项目 |
| 一键载入与 24 个 GLB 本地素材包 | ✅ | `public/samples/cleanroom-sample.vfz` + `Workbench.tsx` |
| 样板生成器与完整性校验（房间/洞口/13 类系统/24 资产） | ✅ | `scripts/cleanroom/build_sample.mjs`、`validate_sample.mjs` |

## 2. 验证摘要

- `pnpm typecheck`（`tsc --noEmit`）通过。
- `pnpm build` 通过：
  - `/` 8.21 kB，First Load JS 162 kB
  - `/design` 45.8 kB，First Load JS 200 kB
  - `/gallery` 6.62 kB，First Load JS 118 kB
  - `/manifest.webmanifest` 136 B
- PWA/Lighthouse 基线：manifest 200、standalone、4 个图标、2 个 shortcut；Service Worker `activated`、scope `/`、cache `vf-shell-v36`；Lighthouse Accessibility 0.80、Best Practices 1.00、SEO 1.00。
- PWA 浏览器验证：页面注入 `/manifest.webmanifest`、theme `#0a0f16`、apple-touch-icon；512 图标和 maskable 512 均加载为 512×512；Service Worker 已控制页面，缓存包含 `/`、`/design`、`/gallery`、manifest、图标和别墅样板 `.vfz`。
- 未做真正的断网全流程回归；只确认 app shell/静态资源缓存和 Service Worker 接管。
- 视觉回归：工作台 `13.27%`，设计壳 `5.22%`；关键布局 delta 为 0。
- 当前测试项目：
  - 4 面墙、1 个房间、2 个门窗
  - 3 件家具：三人沙发、茶几、sample-sofa
  - 1 个透视相机
  - 点光源 + 灯带，均启用
  - 碰撞开启
  - `renderQuality=medium`
  - 工作室 HDR，旋转 0°，环境背景关闭
  - 计价规则：120 元 / 5% / 9%
  - 控制台无错误
- 当前另有正式样板 `vf-villa-1f-realistic` 与 `vf-realistic-living-sample`，不作为临时项目清理；旧 `vf-villa-1f-sample` 是程序化历史版本。
- 2D/3D 主路径：画墙、门窗、房间面积、拖动、撤销、保存刷新、家具放置/编辑/多选/gizmo、材质、漫游、剖切均已浏览器实测。
- 相机：两点透视与正交相机可保存/恢复；正交 `orthoSize` 刷新后保留。
- IES：自建合成测试文件解析为 30° 光束、60° 场角、1000 cd，写入 IndexedDB 并刷新保留。
- 批量渲染：1080p 两视角完成 2/2，单张 337,522 字节，ZIP 506,728 字节；4K 单张 1,269,402 字节；取消/重试可用。
- 视频：环绕 1280×720 WebM 31,355 字节；相机路径 1920×1080 WebM 47,411 字节；MediaRecorder 实时录制。
- 立面/剖面：4 张立面 + 1 张剖面的 ZIP 12,466 字节；打印页 5 张 A3；剖面墙厚按 mm 修正。
- 计价清单：修改单价 150、损耗 10%、税率 6% 后合计 13,650.47 元；恢复默认 120/5%/9% 后参考合计 12,799.01 元；Excel XML 10,696 字节。
- DXF：5,023 字节、`AC1009`、45 条 LINE、`A-WALL/A-OPEN/A-FURN/A-TEXT/A-DIM` 图层。
- 交付 ZIP：57,486 字节，包含 `.vfz`、平面图 SVG/DXF、4 张立面、剖面、CSV、Excel XML 和 README。
- 别墅样板：工作台「别墅样板」按钮载入 `vf-villa-1f-realistic`，15 个房间名称由 JSON 保留；2D 自动落到 37% 适配，3D 自动构图后可选择 5 个相机；样板校验 `problems: []`；58 件家具全部为 GLB、21 个素材；客厅人视 1080p PNG 2,355,441 字节、餐厨人视 3,067,227 字节；控制台无错误。
- 样板碰撞：地毯作为地面铺装不参与碰撞；导入地毯使用 `catalogId: "rug"`，别墅样板无重叠告警；2D 的画布全屋可见，不再只显示左上角。
- 近墙剖切：近相机墙体从“整面隐藏”改为 30% 半透明双面材质，关闭「剖墙」显示实体墙；1080p、批量渲染、全景和视频导出时强制实体墙，避免把半透明剖切带进成图。
- 吊顶：默认显示；俯视/高机位自动隐藏，人视相机和 1080p/全景/视频显示吊顶，避免效果图出现黑色天花。
- 楼梯间：保留 3.5×2.5 m（8.75 m²）房间和边界，低配直跑楼梯模型已从样板删除，当前为空房；家政间 2.5×2.5 m（6.25 m²），墙体 70 段。
- 样板门窗：29 个门窗按 1 单位=10 mm 重写并全部通过墙段/层高校验；门宽 0.8–1.8 m、窗高 0.8–1.8 m，3D 已能显示完整窗户。
- 逐房间布局校验：门洞 0.9 m 净空、窗洞前高柜检查通过；玄关鞋柜/隔断、客餐厅、厨房柜体、主卧、次卧、卧室三、书房、衣帽间、卫生间和走廊均已调整。
- 真实素材样板：18 个现代 GLB（5 个 Poly Haven CC0 + 13 个 Blender 原创）随 `realistic-living.vfz` 写入 IndexedDB，65 m² 客餐厅、14 件家具、3 个相机、5 盏灯；真实客厅/餐厅/全景 3D 均正常，控制台无错误；真实客厅 1080p PNG 2,732,764 字节。沙发改为 Poly Haven `sofa_02` 黑色真皮簇绒模型并统一放大 1.25 倍，与橡木黑皮单人椅一致；模型统一为黑色真皮/胡桃木/浅橡木/洞石/黑钢的现代复古风格，新增双人床、衣柜、餐边柜、床头柜、书架、浴缸、浴室柜、坐便器和中岛台。
- PBR 材质：新增 `oak-floor`（WoodFloor051 浅橡木）、`walnut-wood`、`carpet-wool`、`fabric-tweed`、`fabric-oatmeal`、`fabric-linen`、`travertine`，12 组本地纹理均可从材质面板选择。
- 别墅 3D：58 件家具/软装全部是带缩略图的 ASSETMCP/Blender GLB——黑色真皮沙发、1.9/1.6/1.2 m 三种扫描床品软包床、两种衣柜/餐边柜、紧凑餐桌、皮餐椅、床头柜、书架、中岛、浴柜、坐便器、地毯、落地灯和全部 14 处绿植；低配程序化家具、书桌/椅、柜体、地毯、楼梯和隔断已删除。墙面 `plaster-white`、地面 `oak-floor`；门使用独立胡桃木纹。加载工作台时会清理 `sample-sofa` 和已弃用的经典沙发/餐桌素材。
- 布置面板：只读取本地 GLB 素材并过滤掉无缩略图记录；当前显示 23 个素材。内置家具分类、合集、最近使用、收藏和布局候选已从面板移除。
- 门窗与灯具：门扇使用浅橡木纹，窗框使用拉丝金属贴图，玻璃使用本地天空/远景贴图，门扇与门框留 4 cm 伸缩缝并补双侧把手；落地灯灯罩使用米白亚麻贴图和开口灯罩，避免平涂。
- 餐桌：移除悬空横撑，改为与四腿连接的桌裙；沙发和床的软包边角改为多点圆角。
- 家具：目录 16 类；收藏「双门衣柜」、最近使用「绿植」写入 localStorage；临时项目衣柜参数 2 门/0 抽改为 4 门/2 抽后 3D 更新。
- 分类/合集：全部分类 16 件，卧室分类 1 件，卧室基础合集 4 件；家具变体切换「三门衣柜」后宽度 2400 mm、`params.doors=3`，3D 显示三扇门。
- 门窗样式：门切换「双开」后 2D 出现两组门扇/开启弧，3D 显示两扇门板；切换「推拉」后 2D 显示两段错位门扇，3D 显示两片重叠推拉门；恢复「单开」。窗样式支持平开/推拉/固定，推拉窗强制至少 1 根中梃。
- 本地布局候选：空房间「客厅」生成地毯/沙发/电视柜/茶几 4 件并全选，工具栏撤销后恢复 0 件；「卧室」生成床/衣柜/落地灯 3 件；「餐厅」生成餐桌 + 4 把餐椅 5 件。布局是本地规则，重叠候选会自动跳过。
- 直跑楼梯：目录新增「结构 / 直跑楼梯」，2D 绘制踏步线，3D 生成 14 级踏步和两侧扶手；属性面板步数 14→20 后 3D 更新，`params.steps=20` 写入 IndexedDB。测试项目已删除，主项目恢复 3 件家具。
- GLB：一次导入 2 个自建测试 GLB，自动生成缩略图；素材收藏写入 localStorage；500 mm 立方体放置并 3D 显示。
- 测试后主项目恢复为 3 件家具、4 面墙、2 个门窗、2 盏灯；临时项目和测试素材已删除。

## 3. 当前限制

- 墙体仅直墙；没有斜墙、弧墙、墙体拆分/合并/端点数值编辑。
- 墙体高度不影响房间吊顶/地面标高；逐墙材质只在 3D 生效。
- 门已有单开/双开/推拉，窗已有平开/推拉/固定；还没有折叠门、双扇平开窗、把手/门套宽度/颜色和真实节点。
- 3D 没有内置 GLB 家具库、UV 分块编辑、法线强度/贴图缩放 UI、全景预览/VR。
- Phase 2 剩余：帧率自适应/级联阴影、全景预览/VR、完整 IES 光强分布与照度仿真。
- IES 只支持 `TILT=NONE` LM-63，按 50%/10% 峰值角近似射灯锥角；不渲染完整非对称配光。
- Phase 3 是浏览器 WebGL/EffectComposer 串行渲染和 MediaRecorder 实时 WebM，不是 Blender/Cycles/ffmpeg；4K 单次最多 4 视角，1080p/2K 最多 8 视角；任务和视频只在内存中。
- WebM 由 MediaRecorder 生成，部分播放器可能显示时长未知；需要后续 ffmpeg 重封装。
- Phase 4 立面/剖面是室内展开图和中心线概念剖面；没有真实节点、材料填充、吊顶造型和尺寸编辑。
- 清单单价是本地参考价；损耗率是全局值；没有原生 `.xlsx`、直接矢量 PDF、分类损耗规则和 sourceIds 批量面板。
- DXF 为 R12 ASCII、仅平面、标签 ASCII；没有立面/剖面 DXF。
- 造型隔断：目录新增「结构 / 造型隔断」，默认 2000×100×2200 mm、洞口 800×1200 mm、洞底高 500 mm；洞口改为 1000×1600/200 mm 后 3D 生成矩形挖洞框架，`params.holeWidth/Height/Offset` 写入 IndexedDB。测试项目已删除，主项目恢复 3 件家具。
- Phase 5 有 GLB 素材库、素材导入/收藏、门窗样式、结构构件、多层切换和旧程序化资产兼容渲染；低配程序化家具与布局候选已从布置面板下线；已有本地规则 AI 布局（按房间名称、面积、风格和素材名称匹配，可保存为方案副本），仍没有用户自定义合集和任意多边形/布尔建模。
- Phase 6 已开始：有 PWA manifest、原创图标、standalone 和 app-shell Service Worker；PWA 安装需要 localhost/HTTPS，未做 Electron/Tauri、文件关联、自动更新和真正的断网全流程回归。Service Worker 只缓存 app shell/静态资源，不缓存项目数据（IndexedDB 本地保存）和 HDR。
- Lighthouse Accessibility 基线 0.80，仍有未命名按钮、低对比度文字、未关联表单标签和小触控目标。
- 收藏/最近使用是 localStorage，仅本机，不随项目或账号同步。
- 碰撞检查只阻止新增家具重叠；已有重叠允许继续移动；家具与墙体仍是包围盒收边。
- 别墅样板只做一层；没有二层、屋顶、庭院、地下室和真实楼梯洞口。
- 主卫已使用真实浴室柜和坐便器；客卫/次卫只保留真实绿植，没有浴缸和淋浴房专用模型。
- 样板墙体为房间识别分段，70 段墙会生成 70 张单段立面；不是按整面墙合并的施工图。
- 房间命名编辑仍未进入 UI；样板名称随 JSON 保存，普通项目默认「房间 N」。
- 真实素材样板为现代复古风格，18 个 GLB 首次载入约 24.6 MB；没有 LOD、Draco、流式加载、窗帘/挂画专用模型和 4K 贴图；已补充床、衣柜、餐边柜、床头柜、书架、浴缸、浴室柜、坐便器和中岛台，1080p/批量渲染仍强制实体墙。
- 自动保存是整项目写入，没有崩溃恢复草稿、版本历史或增量命令日志。
- 视觉回归只覆盖工作台和设计壳 3D 空场景；没有完整组件状态矩阵。
- 桌面壳、安装包、自动更新和 DWG 导入尚未开始；DXF（LINE/LWPOLYLINE）户型导入已可用。Blender 离线渲染、native `.xlsx` 和直接矢量 PDF 仍未实现。

## 4. 下一步（按优先级）

1. **Phase 6 安装与发布**：修复 Lighthouse 可访问性问题、验证安装/断网主路径，再做 Electron/Tauri 壳、文件关联、自动更新和安装包。
2. **Phase 5 素材库余项**：扩到 30+ 内置资产/内置 GLB 家具库，用户自定义合集/跨设备收藏，任意多边形/布尔自由造型；为本地 AI 布局增加候选评分和方案对比。
3. **Phase 4 施工图细节**：原生 `.xlsx`、直接矢量 PDF、立面/剖面 DXF、真实门窗节点/材料填充/吊顶造型、分类损耗规则、sourceIds 批量面板。
4. **Phase 3 离线渲染收口**：ffmpeg 离线编码、任务持久化/渲染历史、Blender headless 1080p/4K、视频时长/相机缓动编辑。
5. **Phase 2 渲染余项**：帧率自适应/级联阴影、全景预览/VR、完整 IES 光强分布与照度估算。
6. **像素级取证与视觉回归**：补齐 hover/active/disabled/loading/error 状态矩阵；校准左面板卡片高度和 3D 空场景。
7. **架构与测试底座**：schema/Zod/迁移、command log、Zustand 分层、单元/集成/性能测试。
8. **2D/3D 编辑器收口**：斜墙/弧墙、图层、房间改名、2D 相机符号、精确墙体/洞口碰撞。
9. **桌面壳与发布**：Electron/Tauri、文件关联、打印、安全更新、安装包。

## 5. 复现

```bash
cd E:\Projects\VirtualFactory
pnpm install
pnpm dev
# 工作台：http://localhost:3000
# 设计页：http://localhost:3000/design?id=<projectId>
# 组件画廊：http://localhost:3000/gallery
pnpm visual:check
```
