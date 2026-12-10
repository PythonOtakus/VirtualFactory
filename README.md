# 桃瑶洁净室

本地优先的空间设计工具：工作台、2D 户型、3D 场景、材质、渲染、施工图与算量。产品交互对标酷家乐的专业设计工作流；实现为独立净室代码，不使用酷家乐的代码/模型/贴图/字体/图标。

## 当前状态

已完成核心编辑切片：

- 共享应用顶栏 + 工作台（快捷菜单、项目卡片、右侧运营卡片）
- 设计工具深色三栏壳（户型/墙工具、楼层属性、底部 2D/3D）
- 2D 直墙拖拽、网格吸附、选择/删除、墙体拖动、逐墙厚度/高度/材质覆盖、门窗洞口、门窗宽/高/窗台/位置编辑、门扇开向、门套/窗框/窗分格、尺寸标注、房间检测/面积、撤销/重做
- Dexie/IndexedDB 项目存储、`.vfz` 工程包导出/导入（内嵌 GLB 素材）、`.vf.json` 兼容导入、项目列表/删除
- 门窗：放置/删除/尺寸/位置/开向/门套/窗框/分格，支持单开/双开/推拉门和平开/推拉/固定窗
- GLB-only 布置面板：只显示带缩略图的本地素材，支持搜索、收藏、删除保护和 2D/3D 放置；低配程序化目录与布局候选已从新项目界面下线
- 真实素材样板：18 个现代 GLB（黑色真皮簇绒双人沙发、单人椅、石面茶几、洞石餐桌、皮餐椅、绿植、电视柜+电视、羊毛地毯、落地灯、双人床、衣柜、餐边柜、床头柜、书架、浴缸、浴室柜、坐便器、中岛台），另有 5 个别墅紧凑变体；7 组新 PBR 材质；首页「真实样板」一键载入 65 m² 客餐厅，18 个现代模型写入本地素材库后可复用
- 别墅样板：一键载入「云麓别墅 · 一层真实样板」，15 个房间、252 m²、70 段墙、29 个门窗、58 件家具（全部 GLB / 21 个素材）、22 盏灯、5 个相机；墙面/地面使用 PBR 贴图，门/窗/灯具独立贴图，覆盖公共区/私密区/主卧套间/餐厨/书房与走廊
- 素材放置：2D 放置/选中/拖动/旋转/删除，支持从「布置」素材栏直接拖入 2D 画布（落点吸附网格、沿用碰撞/撤销/自动保存）；属性面板可编辑位置、尺寸、朝向、颜色；支持复制、Shift 多选、2D/3D 框选、Ctrl+A 全选、批量拖动/复制/删除、批量对齐、中心/间隙等距、成组/解组、四向线性/矩形阵列、3D 多选整体移动/旋转、碰撞开关和重叠检测
- PWA：manifest、原创图标、standalone、主题色和 app-shell Service Worker；生产环境可安装
- 本地 GLB 素材库：支持一次多选导入 `.glb`、自动生成缩略图、IndexedDB 存储、搜索、收藏、使用中保护，3D 按项目尺寸加载实际模型；工作台启动时自动清理旧 `sample-sofa`、经典沙发/餐桌等弃用素材，样板素材保留缩略图
- `.vfz` 工程包：项目 JSON + GLB base64 + 缩略图，支持跨浏览器恢复项目和素材
- 工作台：素材库（导入/搜索/收藏/下载/删除）、软装板与 CSV 清单、方案工程包导出、设置、帮助、诊断信息、本地公告和本地规则 AI 布局
- 设计器：直墙/弧墙/矩形墙/异形墙、材质刷、平移、显示控制、方案搜索、结构柱/梁/楼梯、DXF 户型导入和多楼层切换
- 洁净室部件库：19 类 24 个参数化 GLB（丝杆吊装、铝型材、彩钢板、风管直管/变径/法兰/弯头/软接、风阀、FFU、传递窗、风淋/货淋、配电柜、电动门、回风过滤、AHU/MAU、观察窗），含 512×512 透明背景缩略图与毫米尺寸清单；矩形风管变径支持入口/出口断面宽高、长度、水平/垂直偏心和离地高度参数；45°/90° 马蹄口按现场参考照片重制为水平轴向矩形钣金件；12 风淋室内部风口按参考照片重制为每侧 5 排×2 列正圆凹座 + 凸起不锈钢球头，门扇配竖向长条拉手和门头表面闭门器；彩钢板与观察窗/传递窗允许嵌墙重叠并在 3D 自动开洞，窗/传递窗拖动锁定彩钢板平面；金属/白色喷塑/织物/玻璃使用内嵌 PBR 贴图与 UV
- 洁净室完整机电样板：196 m² 整场，含 ISO 7 洁净生产区、三面回风夹道、AHU/MAU 机房、新风/送风/回风管、6 台 FFU、风淋/货淋/传递窗、电动门/卷帘门、10 盏 LED 和 6 个相机；地面采用浅灰 PVC 洁净地板；工作台「洁净室样板」一键载入，24 个 GLB 全部写入本地素材库
- 自有品牌界面：工作台/设计页不包含酷家乐、群核、美间等第三方品牌字样
- 12 组 ambientCG CC0 PBR 贴图材质（墙面/地面/织物/金属/塑料 + 橡木地板/胡桃木/羊毛地毯/粗花呢/燕麦织物/米白亚麻/洞石）+ 程序化 PVC 洁净地板，墙/地/顶实时切换
- Three.js 3D 场景：墙体/地面/门窗洞口、环境光/曝光/冷暖/IBL、工作室 HDR/EXR/程序化环境、HDR 旋转/环境背景/背景强度/背景模糊、日间/黄昏/夜间/阴天预设、Bloom/SMAA/SSAO 后处理、低/中/高质量档位、点光源/射灯/灯带及阴影、单灯开关/灯光组、阴影预算自动降级、吊顶开关、轨道相机、两点透视、正交相机、相机保存/切换/删除、近墙半透明剖切（可关闭）、第一人称漫游、手动剖切、截图、1080p 效果图、全景 PNG、GPU 批量渲染队列（1080p/2K/4K、取消/重试/ZIP）、环绕/相机路径 WebM 视频、3D 点选家具/墙体/门窗/灯光、3D 移动/旋转 gizmo、2D/3D 选中联动
- 交付：A3 横向平面图 SVG、DXF R12 平面图、每面墙室内立面 SVG、概念剖面 SVG、浏览器打印/保存 PDF、可编辑计价规则（分类单价/损耗率/税率）的清单 CSV/SpreadsheetML `.xls` 和 A4 打印清单
- UI 参考截图采集（本地私有，已 gitignore）

Blender 离线效果图渲染、native `.xlsx`/直接矢量 PDF、DWG 导入和桌面壳尚未开始。

当前 Phase 0/1 里程碑已收口：编辑、自动保存、相机、1080p、平面图、清单、交付 ZIP 和视觉回归可用；Phase 2 已推进到 IBL/后处理/灯光/相机/IES，Phase 3 已有浏览器 GPU 批量渲染和 WebM 视频，Phase 4 已有立面/剖面、计价规则、Excel XML 和 DXF，Phase 5 已扩充 GLB 素材库、结构构件、多层切换、DXF 户型导入和本地规则 AI 布局，Phase 6 已开始 PWA/安装基础，Phase 6 仍未完成。
Phase 2 目前是 Poly Haven CC0 HDR/EXR + 程序化 RoomEnvironment + HDR 旋转/环境背景/背景强度/背景模糊 + 四个光照预设 + Bloom/SMAA/SSAO + 低/中/高质量档位 + 点光源/射灯/灯带及阴影 + 单灯开关/灯光组 + 阴影预算自动降级 + 两点透视/正交相机 + 2048×1024 全景 + IES 配光近似，还没有帧率自适应/级联阴影、全景预览/VR 和完整 IES 光强分布渲染。
Phase 3 目前是浏览器内串行 GPU 批量渲染（当前视角/保存相机、1080p/2K/4K、取消/重试、ZIP）和 4 秒环绕/相机路径 WebM，还不是 Blender headless/ffmpeg 管线，也没有任务持久化、渲染历史和音频。
Phase 4 目前是每面墙 A3 室内立面、沿中心线的概念剖面、A3 立面/剖面打印页、可编辑分类单价/损耗/税率的计价清单、CSV/SpreadsheetML `.xls` 和 DXF R12 平面图；还没有原生 `.xlsx`、直接矢量 PDF、立面/剖面 DXF、分类损耗规则和 sourceIds 批量面板。
Phase 5 目前是 GLB 素材库、素材导入/缩略图/收藏、门窗样式、结构柱/梁/楼梯、多楼层切换、DXF 户型导入和本地规则 AI 布局；低配程序化家具、分类合集和布局候选已从新项目布置面板下线；还没有用户自定义合集和任意多边形/布尔自由造型。
Phase 6 目前有 PWA manifest、原创图标、standalone 和 app-shell Service Worker；安装需要 localhost/HTTPS，还没有 Electron/Tauri 壳、文件关联、自动更新和完整断网回归。Lighthouse Accessibility 基线 0.80。

## 开发

```bash
pnpm install
pnpm dev
pnpm visual:check   # 1360×880 截图 + DOM 盒模型 + pixelmatch 差异图
node scripts/generate-icons.mjs   # 从 public/icons/vf-icon.svg 重新生成 PWA 图标
node scripts/generate-villa-sample.mjs   # 重新生成别墅样板 .vf.json + 内嵌 GLB 的 .vfz
node scripts/validate-villa-sample.mjs   # 校验样板洞口、家具、墙体和房间
node scripts/realistic-assets/download-polyhaven.mjs   # 下载 CC0 glTF 源到 local-assets
node scripts/realistic-assets/build-sample.mjs          # 打包真实客餐厅 .vfz
node scripts/cleanroom/prepare_refs.mjs                 # 生成洁净室参考图缩略图
E:\Blender\blender.exe --background --python scripts/cleanroom/build_assets.py  # 生成洁净室部件 GLB
node scripts/cleanroom/validate_assets.mjs              # 校验部件库清单、GLB 与缩略图
node scripts/cleanroom/make_preview.mjs                 # 生成部件库总览 preview.jpg
node scripts/cleanroom/build_sample.mjs                 # 生成洁净室完整机电样板 .vfz / .vf.json
node scripts/cleanroom/validate_sample.mjs              # 校验样板房间、门窗、13 类系统与 24 个资产
node scripts/cleanroom/prepare_material_textures.mjs    # 生成 GLB 内嵌的金属/白漆/织物 PBR 贴图
# Blender 处理见 docs/kujiale/13-realistic-assets.md、scripts/cleanroom/README.md
# 或双击 run.bat
```

- 工作台：`http://localhost:3000`
- 设计工具：`http://localhost:3000/design?id=<projectId>`
- 组件画廊：`http://localhost:3000/gallery`
- 别墅样板：工作台点击「别墅样板」，或导入 `public/samples/villa-sample.vfz`（源 JSON 为同名 `.vf.json`）
- 洁净室样板：工作台点击「洁净室样板」，或导入 `public/samples/cleanroom-sample.vfz`；设计与校核说明见 `docs/kujiale/14-cleanroom-sample.md`

## 规划文档

完整逆向分析与实施计划在 [`docs/kujiale/README.md`](docs/kujiale/README.md)：

- [`01-reverse-engineering.md`](docs/kujiale/01-reverse-engineering.md)：酷家乐桌面端逆向
- [`02-product-scope.md`](docs/kujiale/02-product-scope.md)：范围与复刻矩阵
- [`03-architecture.md`](docs/kujiale/03-architecture.md)：新架构
- [`04-data-model.md`](docs/kujiale/04-data-model.md)：数据模型
- [`07-ui-spec.md`](docs/kujiale/07-ui-spec.md)：像素级 UI 方法
- [`08-roadmap-testing.md`](docs/kujiale/08-roadmap-testing.md)：路线图与验收
- [`09-legal-assets.md`](docs/kujiale/09-legal-assets.md)：资产许可与净室边界
- [`11-implementation-status.md`](docs/kujiale/11-implementation-status.md)：当前实现状态
- [`12-villa-sample.md`](docs/kujiale/12-villa-sample.md)：一层别墅样板与生成校验
- [`13-realistic-assets.md`](docs/kujiale/13-realistic-assets.md)：ASSETMCP + Blender 真实室内素材与客餐厅样板

## 验证

每个改动必须浏览器实测：打开受影响页面、完成主路径、确认可见结果、无新增致命错误。当前切片已通过：

- `tsc --noEmit`、`next build`
- 工作台/设计页浏览器渲染
- 画墙、选择/删除、墙体拖动、逐墙厚度/高度/材质、门窗、门窗 2D/3D 点选与尺寸编辑、门扇开向、门套/窗框/分格、尺寸、房间面积、保存/刷新恢复、撤销/重做、项目列表
- `.vfz` 导出/导入（含 GLB 素材）、`.vf.json` 兼容导入
- 家具放置/选中/拖动/旋转/删除、属性编辑、复制、Shift 多选、2D/3D 框选、Ctrl+A 全选、批量拖动/复制/删除、批量对齐、中心/间隙等距、成组/解组、四向线性/矩形阵列、3D 多选整体 gizmo、碰撞阻挡、重叠告警、3D 家具同步
- GLB 导入/缩略图/搜索/IndexedDB 持久化/3D 加载，保存刷新后恢复
- 3D 点选家具/墙体/门窗，选中同步 2D 与属性面板
- 3D 移动/旋转 gizmo，移动吸附 100 mm、旋转吸附 15°，支持撤销/重做和边界收边
- 3D 相机保存/切换/删除，支持两点透视和正交投影，刷新后相机列表和视角保留
- 1080p 效果图导出（1920×1080 PNG）与 2048×1024 全景 PNG
- 两点透视/正交视图，可随相机保存/恢复；背景强度/模糊可调；中 2/高 4 阴影预算自动降级
- IES 配光导入（TILT=NONE），按 50%/10% 峰值角近似射灯锥角；支持保存刷新、灯光徽标和清单备注
- GPU 批量渲染队列：当前视角/保存相机、1080p/2K/4K、按任务取消/重试、单张 PNG 和 ZIP 下载；输出自动隐藏网格/gizmo/灯光编辑器辅助
- 环绕/相机路径 WebM：4 秒、720p/1080p，按保存顺序插值透视相机；录制后恢复画布和后处理
- GLB 素材库：23 个当前素材全部有缩略图；旧 `sample-sofa`、经典沙发/餐桌自动清理，布置面板不再显示无缩略图或无 GLB 的家具
- 旧程序化目录/布局候选：仅保留旧项目兼容渲染，已从新项目布置面板下线
- 门窗样式：双开门在 2D 生成两组开启弧、3D 生成两扇门板；推拉门在 2D/3D 生成错位双扇；窗支持平开/推拉/固定
- 别墅样板：首页/我的方案一键载入 15 个房间、58 件家具（全部 GLB，21 个素材）、22 盏灯、5 个相机；ASSETMCP 沙发/床/餐桌/餐椅/衣柜/书架/边柜/中岛/浴柜/坐便器与 PBR 墙面/橡木地板；房间名随 JSON 保留，2D 初始 37% 适配、3D 自动构图；校验脚本 `problems: []`；客厅人视 1080p 2,355,441 字节、餐厨人视 3,067,227 字节；控制台无错误
- 真实素材样板：首页「真实样板」载入 18 个现代 GLB / 14 件家具 / 65 m² 客餐厅，3 个真实相机；18 个模型写入本地素材库；真实客厅 1080p 2,732,764 字节，`oak-floor` / `walnut-wood` / `carpet-wool` / `fabric-tweed` / `fabric-oatmeal` / `fabric-linen` / `travertine` 7 组新材质可选；3D/1080p 显示吊顶，黑色真皮沙发、床、门/窗/灯贴图已细化，无控制台错误。别墅紧凑床/衣柜/边柜/餐桌/小绿植变体只在别墅素材库安装，不增加真实样板载入体积。
- PWA：manifest `standalone`、4 个图标、2 个 shortcut，Service Worker 已接管页面并缓存 app shell；Lighthouse Accessibility 0.80 / Best Practices 1.00 / SEO 1.00
- GLB 多导入与收藏：一次导入 2 个测试 GLB，自动生成缩略图；素材收藏写入 localStorage；500 mm 立方体可放置并 3D 显示
- 交付：A3 横向平面图 SVG、DXF 平面图、每面墙立面 SVG、概念剖面 SVG、浏览器打印 PDF、计价清单 CSV/`.xls` 和 A4 打印页
- 计价清单 CSV：墙面/地面/吊顶/踢脚线/门窗/家具/灯具，含参考单价、损耗率、计价数量、合价、小计、税率和合计
- 计价规则：分类单价、材料损耗率、税率可编辑并持久化；清单行可反查墙体/门窗/家具/灯具
- Excel 导出：SpreadsheetML `.xls`（两个工作表，含来源 ID），不是原生 `.xlsx`
- 视觉回归：1360×880/DPR 100% 固定截图，工作台/设计壳布局 delta 为 0；当前 pixelmatch 差异为工作台 13.27%、设计壳 5.22%，剩余主要是品牌文案、图标/插画和空场景状态
- 右面板 3D视图/房间选择/图纸视图 tabs，图纸视图集中提供平面图、立面/剖面、打印 PDF 和计价清单
- 设计壳左面板三列墙/结构卡片，3D 视图隐藏门窗工具；3D 空场景使用原创等轴测方块和提示
- 自动保存：1.5s 防抖写入 IndexedDB，保存按钮显示保存中/已自动保存/失败状态
- 组件画廊：`/gallery` 展示设计令牌、按钮、输入、Tabs、卡片和状态
- 交付包 ZIP：图纸视图一键导出 `.vfz` + 平面图 SVG/DXF + 每面墙立面 SVG + 剖面 SVG + 计价清单 CSV/`.xls` + README
- 贴图材质切换、3D 地面纹理、HDR/EXR 环境、两点透视/正交、全景导出、IES 配光导入、近墙半透明剖切、漫游、截图

## 说明

- 本地 GLB 素材保存在 IndexedDB 的 `assets` 表；`.vfz` 会把项目 JSON、GLB base64 和缩略图打包，`.vf.json` 仅保存 `assetId`。
- 家具成组目前是扁平组，不支持嵌套组、组命名或组内单独编辑；2D 支持组整体拖动，组旋转需逐件旋转或切到 3D 用整体旋转 gizmo。
- 阵列支持 +X/-X/+Y/-Y 四向线性和矩形模式，按选择整体包围盒偏移；暂不支持环形/路径阵列或阵列后参数化编辑，最多 20 列/行、总计 200 件。
- 间隙等距按旋转包围盒边缘计算，不按实际家具轮廓；间隙为负时可能产生重叠，开启碰撞时可能被阻止。
- 当前 P0 最小闭环：单房间 → 保存相机 → 1080p PNG → 平面图 SVG/打印 PDF → 材料清单 CSV。
- 1080p 是 Three.js 离屏实时渲染，不是 Blender/Cycles；平面图/立面/剖面/清单 PDF 通过浏览器打印生成。清单支持分类参考单价、全局损耗率和税率，可导出 CSV 和 SpreadsheetML `.xls`，但还没有原生 `.xlsx`、分类损耗规则和直接矢量 PDF。1080p 支持透视/正交视图；全景导出为 2048×1024 等距圆柱 PNG，暂无预览/VR。
- Phase 3 批量渲染在浏览器 WebGL/EffectComposer 中串行执行，视频用 MediaRecorder 实时录制 WebM，不是 Blender headless/ffmpeg；4K 单次最多 4 个视角、1080p/2K 最多 8 个；任务结果和视频只在内存中，刷新后丢失；视频固定 4 秒、无音频/4K 视频/相机缓动编辑/任务持久化；部分播放器可能显示 WebM 时长未知，需要后续 ffmpeg 重封装。
- Phase 5 目前是 GLB 素材库、素材导入/收藏、门窗样式、结构柱/梁/楼梯、多楼层切换、DXF 户型导入和本地规则 AI 布局；低配程序化家具与布局候选已从布置面板下线；还没有用户自定义合集和任意多边形/布尔自由造型。
- PWA 安装需要 localhost/HTTPS；Service Worker 只缓存 app shell 和静态资源，不缓存项目数据或 HDR；还没有 Electron/Tauri 壳、文件关联、自动更新和完整断网回归。
- Lighthouse Accessibility 目前 0.80，仍有未命名按钮、低对比度文字、未关联表单标签和小触控目标，发布前需要修复。
- Phase 4 立面是每面墙的 A3 室内展开图，剖面是沿建筑中心线的概念剖面；门窗已有单开/双开/推拉门和平开/推拉/固定窗，但用矩形/分格近似，没有折叠门、双扇平开窗、把手、门套细节、材料填充、房间边界、吊顶造型和尺寸编辑；清单支持分类单价、全局损耗率和税率编辑，可导出 CSV 和 SpreadsheetML `.xls`，清单行可反查模型。DXF 为 R12 ASCII、mm、仅平面，图层为 `A-WALL/A-OPEN/A-FURN/A-TEXT/A-DIM`，文字标签为 ASCII；还没有原生 `.xlsx`、直接矢量 PDF、立面/剖面 DXF、分类损耗规则和 sourceIds 批量面板。
- 相机保存轨道视角的 position/target/fov、两点透视和正交投影/zoom，暂不支持 2D 相机符号、移轴幅度、FOV 编辑和重命名。
- IES 目前只支持 TILT=NONE 的 LM-63 文件，按垂直配光提取 50%/10% 峰值角近似射灯锥角；不渲染完整光强分布，不支持非对称配光、TILT=INCLUDE 和面光灯 IES。测试用的是自建合成配光，不代表真实灯具。
- 视觉回归目前只有工作台和设计壳 3D 空场景两张参考图；左面板结构卡片高度和 3D 空场景插画/文案仍与参考图有差异。
- 交付包 ZIP 包含 `.vfz`、平面图 SVG/DXF、每面墙立面 SVG、剖面 SVG、计价清单 CSV/`.xls` 和 README，不包含 1080p 效果图和 PDF；效果图在 3D 工具栏单独导出，PDF 通过打印页保存。
- 自动保存为 1.5s 防抖整项目写入，没有崩溃恢复草稿和版本历史；关闭页面过快仍可能丢失最后一次修改。
- `.vfz` 目前是未压缩 JSON 包，导入限制 100 MB；后续会改为 ZIP 压缩并做版本迁移。
- 目前支持未压缩的 `.glb`；模型尺寸按 1 单位 = 1 米估算，导入后可在家具属性中调整。Draco/KTX2 压缩和外部贴图 `.gltf` 暂不支持。
- `assets/textures/**` 保留原始 PBR 下载与来源记录；运行时使用 `public/textures/**` 中的 CC0 子集。`public/hdr/studio_small_09_1k.hdr/.exr` 为 Poly Haven CC0 环境贴图，来源见 `public/hdr/README.md`。
- 旧洁净室源码、旧 CAD 脚本、旧 public 资产和旧文档已清理；`models/cleanroom.blend` 作为可选资产管线参考保留，不再被应用引用。
- `@mlightcad/libredwg-web` 依赖与 postinstall 已移除；CAD 导入将在后续阶段重新接入。
- UI 参考截图位于 `fixtures/ui-reference/private/`，已加入 `.gitignore`，仅用于本地对齐。
