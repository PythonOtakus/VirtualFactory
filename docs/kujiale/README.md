# 酷家乐业务复刻：逆向分析与实施总纲

> 状态：**已进入 Phase 1 垂直切片实现；Phase 0 UI 取证与像素级验收仍未完成。**
> 目标仓库：`E:\Projects\VirtualFactory`
> 逆向对象：`E:\kujiale`（酷家乐 Windows 桌面客户端，安装版本 12.4.4）
> 分析日期：2026-12-05
>
> 本方案用于取代 `docs/virtual-factory.md` 中的洁净室 V1 范围；旧文档保留为历史记录，直到新代码落地后再决定是否归档。

## 1. 这次要做什么

把桃瑶洁净室从当前的“洁净室户型编辑器”重做为**本地优先、单用户、高保真**的空间设计产品，业务范围对齐酷家乐除“云账号”和“直播商城”之外的主要模块，包括：

- 户型/硬装/门窗/水暖电设计
- 3D 场景、材质、灯光、相机与漫游
- 素材库、模型库、材质库
- 实时预览、效果图/全景/视频渲染
- 装修施工图、定制家具图纸
- 算量报价
- AI 辅助设计（本地或可选外部服务）
- 自由造型、参数化建模
- 项目本地管理、导入导出、桌面外壳

“像素级复刻”在本方案中的定义是：**布局、间距、字号字重、颜色、组件状态、动效和交互反馈高保真对齐**；图标、插画、模型、贴图、字体等受版权保护的表达使用自有或可商用替代，不直接复制酷家乐资产。详见 [`09-legal-assets.md`](./09-legal-assets.md)。

## 2. 关键决策

| 决策 | 结论 |
|------|------|
| 现有代码 | 可以全部推翻；保留经过验证的工具链和工程经验，不保留洁净室领域模型 |
| 运行形态 | 本地优先、单用户；不做云账号、云同步、多人协作、直播商城 |
| UI 目标 | 高保真 / 像素级布局与交互；素材与品牌表达原创 |
| 技术栈 | Next.js + React + TypeScript + Three.js + Zustand + Dexie；桌面壳优先 Electron，Phase 0 复核 |
| 渲染 | 实时 Three.js 预览 + 本地离线渲染（Blender headless 优先） |
| 数据 | `.vf.json` + IndexedDB；本地项目列表；无云依赖 |
| 验证 | 每个改动必须浏览器实测；像素对比 + 交互验收 + 性能预算 |
| 实施方式 | 先 Phase 0 取证与基座，再按垂直切片交付，不一次性铺开 |

## 3. 逆向结论摘要

| 事实 | 观察 |
|------|------|
| 桌面端本质 | Electron 20.3.8 外壳 + 远程 Web UI + 可热更新的主进程 JS |
| 安装版本 | `12.4.4`；壳 `@qunhe-main/app-pedestal 3.0.2` |
| 主程序 | `酷家乐.exe`，Authenticode 有效，杭州群核，DigiCert |
| 本地壳 | `resources/app.asar`，213 个成员，SHA-256 `69af09bd…a85b` |
| 远程主应用 | ZIP 下载后在主进程 `require()`；MD5 `182a3d01…ddc6` |
| 业务 UI | `www.kujiale.com/pub/site/desktop/kujiale/major-2024` 等远程页面 |
| 主要页面 | major / about / download / pushnews / qiyu / update / preference / widget |
| 关键安全教训 | TLS 校验被关闭、更新仅 MD5、远程 `require`、`nodeIntegration`、IPC 无来源校验、权限全放行 |

完整证据链、模块清单和网络端点见 [`01-reverse-engineering.md`](./01-reverse-engineering.md)。

## 4. 文档索引

| 文档 | 内容 |
|------|------|
| [`01-reverse-engineering.md`](./01-reverse-engineering.md) | 逆向范围、证据、架构、启动链、原生模块、业务模块、端点、安全与未知 |
| [`02-product-scope.md`](./02-product-scope.md) | 产品范围、角色、模块优先级、像素级定义、验收口径 |
| [`03-architecture.md`](./03-architecture.md) | 新架构、仓库结构、运行时、状态、持久化、性能、安全 |
| [`04-data-model.md`](./04-data-model.md) | 工程/楼层/墙/洞口/房间/物件/材质/灯光/相机/图纸/清单数据模型 |
| [`05-editor-and-rendering.md`](./05-editor-and-rendering.md) | 2D 编辑器、3D 场景、材质、灯光、实时与离线渲染 |
| [`06-catalog-drawings-boq.md`](./06-catalog-drawings-boq.md) | 素材库、施工图、算量报价、AI、参数化建模、导入导出 |
| [`07-ui-spec.md`](./07-ui-spec.md) | 像素级 UI 规格、设计令牌、组件状态、截图矩阵、对比方法 |
| [`08-roadmap-testing.md`](./08-roadmap-testing.md) | 阶段计划、里程碑、测试策略、性能预算、风险登记 |
| [`09-legal-assets.md`](./09-legal-assets.md) | 净室边界、资产/字体/图标许可、商标、商用发布检查 |
| [`10-implementation-backlog.md`](./10-implementation-backlog.md) | Epic/Task 拆分、依赖、首批 Sprint |
| [`11-implementation-status.md`](./11-implementation-status.md) | 当前实现状态、已验证路径、下一步 |
| [`12-villa-sample.md`](./12-villa-sample.md) | 可载入的一层别墅样板：房间表、设计说明、生成校验与边界 |
| [`13-realistic-assets.md`](./13-realistic-assets.md) | ASSETMCP + Blender 真实室内素材包、客餐厅样板、贴图与许可 |
| [`14-cleanroom-sample.md`](./14-cleanroom-sample.md) | 洁净室完整机电样板：ISO 7、三面回风夹道、AHU/新风/送风/回风、FFU、风淋/货淋、LED、门窗、生成校验与规范依据 |

## 5. 阅读顺序

1. 先读 `01` 和 `02`，确认“复刻什么、不做什么、像素级如何验收”。
2. 再读 `03` 和 `04`，确认架构与数据模型。
3. 进入实现前读 `05`、`06`、`07`，按垂直切片拆任务。
4. 每个阶段用 `08` 的验收与测试口径收口。
5. 商用发布前必须走 `09` 的法律与资产检查。

## 6. 证据与边界

- 本文档的逆向部分基于 **REA 7.0.0** 对 `app.asar`、远程主应用目录、PE fuses、release exposure 的静态分析，以及本机运行日志和公开页面 HTML。
- 没有启动酷家乐、没有抓取登录态流量、没有修改 `E:\kujiale`。
- 远程 Web UI 的完整页面、登录后状态和交互细节尚未采集；`07-ui-spec.md` 把这项列为 **Phase 0 必须完成**。
- “像素级”在未取得 UI 截图/DOM/CSS 证据前不能宣称完成；本方案只定义目标和方法。

## 7. 下一步

Phase 0 的第一件事是建立 UI 证据库：

1. 在固定分辨率/DPI 下截取酷家乐桌面端的全部主页面、子窗口、对话框和关键状态。
2. 用浏览器工具记录 DOM、CSS 变量、字体、间距、颜色、动效和快捷键。
3. 用 REA 分析远程页面导出的公开脚本，补齐交互行为。
4. 把截图和规格落成 `fixtures/ui-reference/` 与 `07-ui-spec.md` 的具体条目。
5. 再开始 Phase 1 的垂直切片。
