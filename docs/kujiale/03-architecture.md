# 03. 新架构

> 目标：在允许推翻现有代码的前提下，建立能承载 2D/3D 编辑器、素材库、渲染、施工图、算量和桌面壳的长期架构。
> 原则：本地优先、模块边界清晰、渲染与编辑解耦、可测试、可回滚。

## 1. 技术选型

| 层 | 选型 | 理由 |
|----|------|------|
| 语言 | TypeScript strict | 数据模型/几何/清单都需要强类型 |
| Web 框架 | Next.js 15（App Router）或 Vite + React 19 | 现有仓库是 Next.js；若桌面壳为主，可评估 Vite 纯 SPA |
| UI | React 19 + Tailwind CSS 4 + Radix/shadcn 风格组件 | 快速做高保真组件；设计令牌可控 |
| 2D | Canvas2D + 自研编辑器内核 | 大量线条/文字/吸附，Canvas2D 足够且可控 |
| 3D | Three.js（WebGL2）+ 可选 WebGPU 后端 | 生态成熟；PBR/后处理/相机/GLB 完整 |
| 状态 | Zustand（文档/选择/UI 分层） | 现有经验；避免单一巨型 store |
| 持久化 | Dexie / IndexedDB + `.vf.json` | 本地优先；导出可移植 |
| 几何 | 自研 + `manifold-3d`/`three-bvh-csg`（评估） | 洞口/布尔/碰撞；避免自研全部 CSG |
| 导入 | `@mlightcad/libredwg-web`（DWG）、DXF 解析器、GLTFLoader | 现有已验证 libredwg 方案 |
| 导出 | `pdf-lib`/SVG→PDF、`dxf-writer`、PNG/WebP、ffmpeg | 图纸/清单/视频 |
| 渲染 | Blender headless（Cycles）+ 本地任务队列 | 质量优先；复用现有 Blender 资产管线 |
| 测试 | Vitest + Playwright + pixelmatch/odiff | 单元/交互/视觉回归 |
| 桌面壳 | Electron（优先）或 Tauri 2 | Electron 与酷家乐行为更接近；必须加固 |

### 桌面壳决策（Phase 0 复核）

| 维度 | Electron | Tauri 2 |
|------|----------|---------|
| 与酷家乐行为一致性 | 高（Chromium/Node） | 中（WebView2/WRY） |
| 包体/内存 | 大 | 小 |
| 本地文件/打印/托盘 | 成熟 | 成熟 |
| 渲染一致性 | 高 | 依赖 WebView2 |
| 安全加固 | 需严格配置 | 默认更小 |

**建议**：如果目标是像素级/行为一致，优先 Electron；如果更在意包体和本地资源，选 Tauri。无论哪种，禁止 `nodeIntegration`、启用 sandbox/contextIsolation、IPC 白名单。

## 2. 仓库结构

建议 pnpm workspace：

```text
VirtualFactory/
├─ apps/
│  ├─ web/                  # Next.js/Vite UI，编辑器页面
│  └─ desktop/              # Electron/Tauri 主进程与打包
├─ packages/
│  ├─ schema/               # 文档类型、Zod、迁移、序列化
│  ├─ engine-2d/            # 墙/房间/洞口/吸附/尺寸/命中测试
│  ├─ engine-3d/            # 场景构建、墙体/洞口、材质、灯光、相机
│  ├─ catalog/              # 素材/材质元数据、搜索、变体
│  ├─ render/               # 实时/离线渲染接口、任务队列
│  ├─ drawings/             # 平面/立面/剖面/标注/图框/PDF
│  ├─ boq/                  # 算量规则、价格、导出
│  ├─ import-export/        # DWG/DXF/GLB/JSON/PDF
│  ├─ ui/                   # 设计令牌与通用组件
│  └─ test-fixtures/        # 样例项目、GLB、DWG、材质
├─ fixtures/
│  ├─ projects/             # 样例工程
│  ├─ cad/                  # 真实 DWG/DXF
│  ├─ models/               # 可商用 GLB
│  └─ ui-reference/         # Phase 0 截图/DOM/CSS
├─ docs/
│  └─ kujiale/              # 本方案
└─ scripts/                 # 资产导出、渲染、验证
```

如果不想引入 monorepo，可先保持单 Next.js 应用，但用 `src/modules/*` 强制边界；等 Phase 2 再拆包。**不要**把所有逻辑塞进 `src/engine` 和 `src/store` 两个大目录。

## 3. 运行时拓扑

```text
┌──────────────────────────── UI (React) ────────────────────────────┐
│  TopBar  │  Catalog  │  2D Canvas / 3D Viewport  │  Properties     │
└─────┬──────────┬───────────────┬──────────────────────┬─────────────┘
      │          │               │                      │
      ▼          ▼               ▼                      ▼
┌──────────┐ ┌──────────┐ ┌──────────────┐ ┌──────────────────────┐
│ UI Store │ │ Document │ │ Derived      │ │ Render/Export Jobs   │
│ selection│ │ Store    │ │ Geometry     │ │ (workers / local)    │
└──────────┘ └────┬─────┘ │ Cache        │ └──────────┬───────────┘
                  │       └──────┬───────┘            │
                  ▼              ▼                    ▼
            IndexedDB      2D/3D scene         Blender/ffmpeg
            .vf.json       builders            local worker
```

- **Document Store**：唯一工程真相；只存数据，不存 Three.js 对象。
- **Derived Geometry**：从文档增量计算墙网、房间、洞口、网格、BVH；可缓存/失效。
- **Selection/UI Store**：选择、悬停、工具、面板、对话框；不进入撤销历史。
- **Workers**：DWG 解析、几何布尔、渲染、导出、AI；避免阻塞主线程。
- **Desktop shell**：文件、打印、下载、更新、托盘；通过 IPC 白名单暴露最小 API。

## 4. 数据流

1. 用户操作 → 命令（Command）→ Document Store。
2. Document Store 产生新文档版本 → 派生几何（增量）→ 2D/3D 视图订阅。
3. 渲染/出图/清单从同一份派生数据读取，避免“2D 一套、3D 一套、清单一套”。
4. 保存：防抖写 IndexedDB；导出：序列化为 `.vf.json`。
5. 撤销/重做：命令日志 + 周期快照；大文档不全量复制。

### 命令模型

```ts
type Command = {
  id: string;
  name: string;
  apply(doc: ProjectDocument): void;
  invert(doc: ProjectDocument): Command;
  merge?: (next: Command) => boolean;
};
```

- 连续拖拽合并为一条命令。
- 每个命令带 `affectedIds`，用于增量失效。
- 撤销栈上限 200；快照每 50 条或 30 秒。

## 5. 状态分层

| Store | 内容 | 是否入历史 |
|-------|------|------------|
| `documentStore` | 项目、楼层、墙、洞口、房间、物件、材质、灯光、相机 | 是 |
| `selectionStore` | 当前选择、悬停、多选 | 否 |
| `toolStore` | 当前工具、绘制状态、吸附候选 | 否 |
| `viewStore` | 2D 缩放/平移、3D 相机、面板宽度 | 否 |
| `jobStore` | 渲染/导出/导入任务、进度、错误 | 否 |
| `settingsStore` | 单位、主题、快捷键、缓存 | 否（单独持久化） |

避免一个 `useEditorStore` 同时承载文档、UI、任务和设置。

## 6. 持久化

### 本地

- IndexedDB（Dexie）：
  - `projects`：id、name、updatedAt、thumbnail、document（或分片）
  - `assets`：用户导入的 GLB/贴图（Blob）
  - `settings`：偏好
  - `renderJobs`：任务历史
- 自动保存：文档变更后 1.5s 防抖；崩溃恢复草稿。
- 版本历史：本地保留最近 20 个快照（可选）。

### 文件

- `.vf.json`：完整工程；带 `schemaVersion`、`createdWith`、`checksum`。
- `.vfz`（可选）：ZIP 包，内含 JSON + 贴图/模型，便于交付。
- 导入：JSON、DWG/DXF、GLB/GLTF、图片。
- 导出：JSON、PDF、PNG/WebP、CSV/Excel、DXF（DWG 视许可）。

### 迁移

- `schemaVersion` 单调递增；迁移函数按版本链式执行。
- 导入时先校验再迁移；失败保留原文件并给出可读错误。

## 7. 渲染架构

### 实时

- Three.js `WebGLRenderer`，ACESFilmic tone mapping，sRGB 输出。
- PBR：MeshStandardMaterial/MeshPhysicalMaterial；IBL 用 HDR/EXR 环境贴图。
- 阴影：方向光/聚光灯 shadow map；大场景用级联或烘焙。
- 后处理：Bloom、SMAA/FXAA、可选 SSAO；避免毫米尺度下的伪影。
- 性能：InstancedMesh、BVH、LOD、视锥裁剪、纹理压缩（KTX2）、Worker 生成几何。

### 离线

- 首选 Blender headless：
  - 从场景导出 glTF/GLB（含材质、灯光、相机）。
  - Blender Python 脚本设置 Cycles、采样、降噪、分辨率、全景相机。
  - 输出 PNG/EXR；ffmpeg 合成视频。
- 备选 WebGPU 路径追踪（长期）；Phase 3 评估。
- 任务队列：本地 SQLite/JSON + Worker；支持进度、取消、失败重试。
- 资源限制：同时 1 个渲染任务（可配）；内存/CPU 上限；日志。

### 渲染质量目标

| 模式 | 目标 |
|------|------|
| 实时预览 | 1080p，30–60fps，中高画质 |
| 效果图 | 1080p/4K，Cycles 256–1024 samples + denoise |
| 全景 | 4096×2048 equirectangular |
| 视频 | 1080p，24/30fps，10–30s |

## 8. 性能预算

| 场景 | 目标 |
|------|------|
| 2D 平移/缩放 | 60fps，10k 墙/标注 |
| 3D 预览 | 30fps 最低 / 60fps 目标，100 万三角形内 |
| 文档保存 | < 200ms（不含大贴图） |
| 打开项目 | < 2s（中等项目） |
| DWG 导入 | 10MB 文件 < 10s（Worker） |
| 渲染任务 | 1080p/256samples < 3min（参考机器） |
| 内存 | 编辑态 < 1.5GB |

## 9. 安全架构（从酷家乐的问题反推）

### 必须

- 所有网络请求校验证书；禁止 `rejectUnauthorized: false`。
- 更新包/安装包签名验证；SHA-256 + 公钥；禁止 MD5-only。
- 不执行远程 JS；热更新只允许签名资产/数据，不允许 `require` 远程代码。
- Electron：`nodeIntegration: false`、`contextIsolation: true`、`sandbox: true`；preload 最小 API。
- IPC：每个通道校验 sender/origin；禁止任意文件路径/URL 打开。
- 权限：默认拒绝；按来源和权限类型白名单。
- Fuses：关闭 RunAsNode/NodeOptions/--inspect；启用 ASAR 完整性、OnlyLoadAppFromAsar。
- 安装目录 ACL 受控；不使用 `Authenticated Users: Modify`。
- 遥测默认关闭/本地；不采集硬件 UUID。

### 禁止

- 把 `shell.openPath`、`shell.openExternal`、任意 `store.set`、任意 cookie 读取暴露给渲染进程。
- 对远程页面启用 `nodeIntegration`。
- 把用户可控路径直接传给文件系统/进程启动。

## 10. 从现有代码迁移

### 保留

- Next.js/React/TypeScript/Tailwind 工程经验。
- Three.js 预览、GLB 加载、环境/材质、相机控制的可用部分。
- CAD 导入的 libredwg-web + DXF 解析思路。
- IndexedDB/Dexie 存档经验。
- 浏览器实测 skill 与验证习惯。

### 丢弃/重写

- 洁净室专用数据模型（`enclosure/duct/filter/...`）和 catalog。
- 仅正交墙的几何限制、固定 100mm 吸附的单层模型。
- 单文件 `editor-store.ts` 的巨型状态。
- 当前三栏 UI 的具体实现（保留布局经验，重做组件和令牌）。
- 任何“临时占位/演示”代码。

### 迁移顺序

1. 新建 `packages/schema`，定义新文档模型。
2. 新建 `packages/engine-2d`，先用测试驱动墙/洞口/房间。
3. 新建 `packages/engine-3d`，用新 schema 生成场景。
4. 替换 UI 壳，保留旧代码在一个分支/标签，直到新闭环通过。
5. 删除旧模型与旧测试，避免两套真相。

## 11. 关键架构风险

| 风险 | 影响 | 缓解 |
|------|------|------|
| 2D/3D/清单各自解析模型 | 数据不一致 | 单一派生几何层；所有消费者只读同一份 |
| 全量快照撤销 | 大文档卡顿 | 命令日志 + 增量失效 |
| CSG 洞口性能 | 编辑卡顿 | 墙体用参数化开口/着色器裁剪，避免每次布尔 |
| 渲染质量不足 | 产品观感差 | Blender 离线渲染 + PBR 资产管线 |
| 素材版权 | 商用风险 | 自有/可商用资产；来源清单 |
| 桌面壳安全 | RCE/提权 | 最小权限、签名更新、IPC 白名单 |
| 范围过大 | 长期不可交付 | 垂直切片 + 阶段验收 |
