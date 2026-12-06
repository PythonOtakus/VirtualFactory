# 01. 逆向分析：酷家乐桌面端与业务模块

> 分析对象：`E:\kujiale`（Windows 客户端，安装版本 12.4.4）
> 分析方式：REA 7.0.0 静态分析 + 本机运行日志 + 公开页面 HTML；未启动应用、未抓取登录态流量、未修改目标。
> 分析日期：2026-12-05

## 1. 目标身份

| 项目 | 观察值 |
|------|--------|
| 安装目录 | `E:\kujiale` |
| 主程序 | `酷家乐.exe`，152,202,088 字节，SHA-256 `64e746fee3eae15ec11b987496f6be737e01f57b443ed5a3906e177ecbf3b0de` |
| FileVersion / ProductVersion | `12.4.4` / `12.4.4` |
| ProductName / Company | `kujiale` / 杭州群核信息技术有限公司 |
| Authenticode | Valid；DigiCert；证书 2024-10-08 至 2027-10-10 |
| 安装器 | Inno Setup 5.6.1；安装日期 2026-12-05 |
| 协议 | `kujiale://` → `酷家乐.exe --open-url="%1"`；声明支持 `.dwg/.dxf` |
| Electron | `20.3.8`（根目录 `version`；代码中的 Chrome 104 回退值一致） |
| 本地壳 | `resources/app.asar`，5,590,150 字节，SHA-256 `69af09bd06fe27bedb3a9f0498a83a3f4c369f647e4cbc4c8dff75d25b86a85b` |
| 壳 package.json | `@qunhe-main/app-pedestal` 3.0.2，`productName: 酷家乐` |
| 远程主应用 | 目录 SHA-256 `abfbf7b1831c81f14976203d4bcfbfd20b99d08959a9f23c75b5a6bf836c75fc` |
| 远程主应用清单 | MD5 `182a3d0191e9e90b50ff96836000ddc6`，publishTime `2026-04-30T03:49:41.591Z` |

### REA Evidence

| 内容 | Evidence ID |
|------|-------------|
| `app.asar` 完整分析 | `ev_5684cc438d77faea2cd4665e5f2ecc1349e9ea1305e636599de8390865f38b28` |
| `app.asar` summary 视图 | `ev_63438dc41644b0412e13301a396ec27aff6987301183ee06626082cac2b82fe6` |
| 远程主应用完整分析 | `ev_7a358a88519cf9eb4bd27fe42e9669782605c99617601cef20415a7a5027b38b` |
| 远程主应用 summary 视图 | `ev_f4eb1781e3acb95e0829ed4f32d641fa1fc8bf1dd5db49a1e9dc1d4febf7ed65` |
| Electron fuses | `ev_5eaa16c9d8a100a51bf0a08da6793add6052d47ec847d8eab66621fb1bdc6c78` |
| Release exposure | `ev_dd03039287746eebc7221c93d440497e9e033c970c50487820036e21ac6de3a8` |

工作副本（临时目录）：

- `app-evidence.json`（约 209 MB）
- `main-app-evidence.json`（约 109 MB）
- ASAR 解包目录：213/213 成员完整性校验通过
- 美化后的 `main.js` / `app.js` / preload 脚本

## 2. 架构

```text
酷家乐.exe (Electron 20.3.8)
├─ resources/app.asar                    ← 本地基座 3.0.2
│  ├─ dist/main.js                       ← PedestalApp、配置、请求、热更新
│  └─ dist/pages/loading/                ← loading 窗口
├─ %APPDATA%\酷家乐\main-cache\<assetMd5>\
│  ├─ manifest.json                      ← assetUrl / assetMd5 / publishTime
│  └─ files\
│     ├─ app.js                          ← 远程主应用（Electron 主进程）
│     ├─ preload/browser-window.js       ← qhElectronApi
│     ├─ preload/webview.js              ← webview / OAuth
│     └─ pages/debug/                    ← 调试页
└─ https://www.kujiale.com/pub/site/desktop/kujiale/major-2024
   └─ 远程 Web UI（未包含在安装目录）
```

关键结论：

- 本地 `app.asar` 是**加载器/基座**，不是完整业务前端。
- 真正的 Electron 主进程业务在远程 ZIP 的 `files/app.js` 中。
- Web UI 是 `www.kujiale.com` 的远程页面，桌面端通过 UA、cookie、preload API 与其集成。
- 远程 ZIP 的 `app.js` 通过 `RequireInterceptorService` 拦截 `require("@qunhe/qh-client")`，获得基座暴露的 `StoreService`、`RequestService`、`ConfigrationService`、`SystemInfoService` 等宿主能力。

## 3. 启动与热更新链

1. `main.js` 获取单实例锁，清空应用菜单，进入 `PedestalApp.bootstrap()`。
2. `CriticalStepService` 初始化 Environment、Ktracker、RequireInterceptor、RequestService、MainLoaderService。
3. 若无 `app.qhdi`，`QhdiService` 生成设备标识并写入 cookie。
4. 若无本地主应用，`MainLoaderService`：
   - 请求 `/pub/site/desktop/kujiale-electron-main?_t=...`
   - 从 HTML `#qhClientMainManifest` 解析清单
   - `downloadFile(assetUrl, { md5: assetMd5 })`
   - 解压到 `%APPDATA%\酷家乐\main-cache\<assetMd5>\files`
5. 显示 loading 窗口；首次初始化后带 `--CRITICAL-INIT-RELAUNCH` 重启。
6. `loadMainFromLocal()`：
   ```js
   manifest = require(cacheDir/assetMd5/manifest.json)
   mainFile = require(cacheDir/assetMd5/files/app.js)
   ```
7. `executeMain()` 调用 `mainFile.onBootstrap()`，创建 `MainApp`。
8. `registerAutoUpdate()`：启动检查一次、每 4 小时、周二/周四 19–21 点额外检查；新版本下载后调用 `onPatch()`，下次启动生效。
9. 主应用创建主窗口，加载 `major-2024`。
10. 渲染进程发出 `app.render-state-change` 后显示主窗口。

运行日志（2026-12-05 17:28）观察到：

- 请求 `kujiale-electron-main`
- 下载 `dist.zip`
- 加载主应用 `182a3d01…`
- 打开 `https://www.kujiale.com/pub/site/desktop/kujiale/major-2024?...&utm_source=zhannei_denglu`
- 自动更新检查返回空数据

## 4. 原生服务与窗口

### 4.1 基座（`app.asar`）

| 服务 | 作用 |
|------|------|
| `PedestalApp` | 壳启动入口 |
| `ConfigrationService` | 产品名、版本、站点域名、发布路径、UA、渠道 |
| `CriticalStepService` | 关键初始化与重启 |
| `LoadingService` | 1280×720 无边框 loading 窗口 |
| `MainLoaderService` | 清单、下载、解压、`require` 主应用、自动更新 |
| `QhdiService` | 设备标识 `qhdi` 与 cookie |
| `RequestService` | Axios、cookie、下载、TLS 配置 |
| `RequireInterceptorService` | 拦截 `@qunhe/qh-client` |
| `QhAppService` | relaunch、单实例参数过滤 |
| `ScheduleService` | 定时任务 |
| `SecondInstanceService` | 第二实例时间文件 |
| `StoreService` | `config-v2.json`、内存 store |
| `SystemInfoService` | systeminformation 封装 |
| `KtrackerService` | 埋点 SDK 初始化 |

### 4.2 远程主应用（`files/app.js`）

| 服务/窗口 | 作用 |
|-----------|------|
| `MainApp` | 主应用服务注册与启动 |
| `BzLauncherService` | 启动顺序、命令行开关、权限、窗口 |
| `BzMajorWindowService` | 主工作区窗口 |
| `BzSecondaryWindowService` | 关于/下载/推送/客服/更新/偏好等子窗口 |
| `BzWidgetService` | 桌面悬浮组件、上传窗口、菜单窗口 |
| `BzDownloadWindowService` | 下载管理、打开文件/文件夹 |
| `BzAutoUpdaterService` | 安装包检查、下载、静默启动 |
| `BzLiveService` | OBS 下载、配置、启动直播/录制 |
| `BzSnsLoginService` | 第三方 OAuth 登录窗口 |
| `BzCrashReporterService` | Crashpad、应用指标、崩溃上报 |
| `BzRequestService` | JWT 用户 ID、埋点、登出/户型钩子 |
| `BzArgvManagerService` | `kujiale://`、`--open-url`、`--open-file` |
| `BzFsStorage` | `kv-cache` 按来源隔离存储 |
| `BzMenuService` / `BzTrayService` | 菜单、托盘、快捷键 |
| `BzLimitCheckerService` | 渲染进程内存风险 |
| `KtrackerService` | 埋点 |

### 4.3 窗口尺寸（来自主应用配置）

| 窗口 | URL | 尺寸 |
|------|-----|------|
| major | `/pub/site/desktop/kujiale/major-2024` | 1356×880，最小 1155×770 |
| about | `/pub/site/desktop/kujiale/about-2024` | 388×284 |
| download | `/pub/site/desktop/kujiale/download-2024` | 600×522 |
| pushnews | `/pub/site/desktop/kujiale/pushnews-2024` | 285×104 |
| qiyu | `/pub/site/desktop/kujiale/qiyu-2024` | 834×655 |
| update | `/pub/site/desktop/kujiale/update-2024` | 338×422 |
| preference | `/pub/site/desktop/kujiale/preference-2024` | 560×432 |
| widget | `/pub/site/desktop/kujiale/widget` | 130×36 |
| widget-upload | `/pub/site/desktop/widget-upload-2024` | 280×160 |
| widget-menu | `/pub/site/desktop/widget-menu-2024` | 100×116 |

## 5. 业务模块清单（公开页面证据）

`https://www.kujiale.com/pub/site/desktop/kujiale/major-2024` 的公开 HTML 暴露了产品导航和场景配置。抓取日期 2026-12-05，页面可能随版本变化。

### 5.1 设计场景（`__KJL_START_DESIGN_SCENE_MENU_CONFIG__`）

- 3D 场景创作
- 花园设计
- 婚礼设计
- 陈列设计
- 酷家乐·家装设计
- 酷空间·公装设计
- 美间·提案设计
- 酷家乐·别墅设计

### 5.2 产品导航（`g_configDesktopMajor.industryConfig`）

| 分组 | 模块 |
|------|------|
| 设计 | 户型设计、硬装设计、橱衣柜设计、照明设计、水暖电设计、门窗设计 |
| 营销 | 效果图渲染、视频渲染、图生视频、虚拟棚拍 2.0、酷家乐 AI |
| 落地 | 装修施工图、定制家具图纸、算量报价、照明仿真 |
| 建模 | 自由造型、参数化建模 |
| 资源 | 户型库、模型库、模板中心、应用市场 |
| 服务 | 找设计师、品牌馆 |

### 5.3 Web UI 入口结构（公开页面）

`major-2024` 不是一个单体页面，而是微前端宿主：

- 页面标题：`酷家乐 - 酷家乐云设计`
- `meta feBu`：`kujiale-site-desktop-kujiale-major-2024`
- 加载 `up-seed` 主包、`site-pedestal.js` 和 `-fe-up-site-core-micro` 的 `start-design` 微应用。
- 通过 `window.__KJL_START_DESIGN_SCENE_MENU_CONFIG__` 注入场景菜单。
- 通过 `window.g_configDesktopMajor.industryConfig` 注入行业导航/产品入口。
- 通过 UA 判断：非 PC 客户端访问时跳转 `/pcenter?from=desktop_major`；桌面客户端 UA 含 `kujialeclient`。

对复刻的启示：我们的前端可以是单体 Next.js/React，不必复制微前端；但**模块边界要清晰**，尤其是“项目壳 / 设计工作台 / 渲染 / 图纸 / 清单”之间的路由和状态隔离。

### 5.4 对复刻范围的含义

用户明确排除“云账号”和“直播商城”，因此以下模块作为本地能力复刻，不依赖酷家乐云：

- 户型/硬装/门窗/水暖电/照明设计
- 3D 场景、材质、灯光、相机
- 素材/模型/材质库
- 实时与离线渲染、全景、视频
- 施工图、定制家具图纸
- 算量报价
- AI 辅助（本地模型或可选外部服务，不作为云账号的一部分）
- 自由造型、参数化建模
- 项目本地管理、导入导出、桌面壳

不建议复刻：账号/登录、云项目、多人协作、商城/订单/支付、直播带货、酷家乐品牌与内容资产。

## 6. 网络端点（桌面端原生层）

| 用途 | 端点 |
|------|------|
| 主应用清单 | `https://www.kujiale.com/pub/site/desktop/kujiale-electron-main?_t=...` |
| 主应用 ZIP | `https://qhstaticssl.kujiale.com/site/desktop/main-asset/<md5>/dist.zip` |
| 主工作区 | `https://www.kujiale.com/pub/site/desktop/kujiale/major-2024` |
| 安装包检查 | `/desktop-publish/api/installer` |
| 更新统计 | `/faas/api/p/site/desktop-publish/stat` |
| 崩溃上报 | `https://mc.kujiale.com:8880/api/v1/log/desktop-crash-report` |
| 行为统计 | `https://actionstat.kujiale.com/api/toolbehaviors/<name>/log` |
| Ktracker | `mc.kujiale.com:8880` 的 event/exception/performance/trace |
| Ktracker 配置 | `https://pub-cps.kujiale.com/cps/api/client/config` |
| AB 配置 | `/api/ab/app/config` |
| OBS 配置/下载 | `/api/live/auto/obs`；`qhstaticssl.kujiale.com/download/OBS-*.zip` |
| 登出/户型钩子 | `/api/logout`、`/api/huxing/config` |
| AI/模型上传 | `/pub/site/aigc/chat`、`/pub/site/brandgoods/model/uploader` |

## 7. 本地数据

`%APPDATA%\酷家乐`：

- `config-v2.json`：`app.qhdi`、`app.qhdiUuid`、`app.mainAssetMd5`、`app.versions`、`debug.*`、`crash.*`、导航白名单、快捷键。
- `main-cache/<assetMd5>/files`：远程主应用。
- `kv-cache`：按来源隔离的 `fsStorage`。
- `kujiale.log`：运行日志。
- `sharedb/download-db.json`：下载历史（含 `savePath`）。
- `Network/Cookies`：Chromium cookie 数据库。
- `Crashpad`、`KtrackerCache`、`Storage`、`Session Storage`、`.second-instance`。

## 8. 安全姿态（复刻时不要重复）

| 问题 | 观察 | 复刻要求 |
|------|------|----------|
| TLS 校验关闭 | 基座 `RequestService.createAxios()` 设置 `rejectUnauthorized: false` | 新实现必须校验证书；禁止全局关闭 |
| 远程代码热更新 | ZIP 仅 MD5 校验后在主进程 `require()` | 更新包必须签名 + SHA-256；禁止任意远程 `require` |
| 安装包静默执行 | 自动更新下载后 `spawn(installer, ["/silent"])` | 执行前验证 Authenticode；失败即拒绝 |
| `nodeIntegration` | widget 菜单窗口对远程页面启用 | 禁用；启用 sandbox/contextIsolation |
| IPC 无来源校验 | 80+ handler，仅 `fsStorage` 按 origin 隔离 | 每个 IPC 校验 sender/origin；最小权限 |
| 权限全放行 | `setPermissionRequestHandler(() => true)` | 默认拒绝；按来源/权限白名单 |
| 本地 ACL 宽松 | `Authenticated Users` 对安装目录/`app.asar` 有 Modify | 安装目录受控；启用 ASAR 完整性 |
| Fuses | RunAsNode/NodeOptions/--inspect 开启，ASAR 完整性关闭 | 生产关闭；只从 ASAR 加载 |
| 遥测 | 设备 UUID、硬件信息、页面 URL | 本地优先；默认不上报；明确同意 |

## 9. 证据限制与未知

- 纯静态分析；未启动应用，未抓取登录态流量。
- 远程 Web UI 的完整页面、组件树、DOM/CSS、登录后状态尚未采集。
- REA 的 `electron_semantics` 摘要为空/部分，原因是 Electron 通过外部/条件绑定加载；源码直接检查补足了边界事实。
- REA 语义图达到节点/alias 预算，覆盖为 partial；动态调用与动态属性仍有大量 unknown。
- 公开 HTML 只能证明模块名称和入口，不代表每个模块的当前交互细节。
- 像素级 UI 规格必须在 Phase 0 通过实际截图、DOM/CSS 和交互录制补齐。

## 10. 对复刻的直接启示

1. **不要把“桌面端”只做成一个网页**：文件关联、项目本地存储、下载、打印、导出、窗口/托盘、自动更新都是产品的一部分；但实现方式应比酷家乐更安全。
2. **业务核心是“数据模型 + 编辑器 + 渲染 + 出图/清单”**，不是窗口壳。
3. **素材库和渲染质量决定产品观感**；Phase 0 要优先建立资产管线。
4. **施工图/算量是业务闭环**：没有图纸和清单，产品只是 3D 玩具。
5. **像素级复刻的前提是可测量的 UI 证据**：截图、DOM、CSS、组件状态、动效、快捷键，一个都不能少。
