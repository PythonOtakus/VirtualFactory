# CAD 导入（DWG / DXF）

> 产品约定（grill-me）：双入口；全量识别用**封闭角色枚举 + 可编辑映射**；LLM 可选预处理防过拟合；P0 先墙网 + 风管 Item + 门窗占位 + underlay。

## 能力

- 顶栏 **导入** 接受 `.vf.json` / `.dwg` / `.dxf`。
- DWG 由浏览器内 `@mlightcad/libredwg-web`（LibreDWG WASM，**GPL-3.0**）解析；`postinstall`（`scripts/copy-libredwg-wasm.mjs`）会拷贝 wasm 并打补丁。
- DXF：优先 WASM；失败则 ASCII（LINE / LWPOLYLINE）。
- 对话框两种模式：
  1. **快速户型**：只选墙层 → 正交墙 + `detectRooms`（原行为）。
  2. **全量识别**：图层→角色映射表 → 墙网 + 门窗占位 + 中心线风管 Item + 可选参考底图；默认**整表替换**（清空 items/cameras，保留 meta）。

## 图层角色（封闭枚举）

`wall` · `metal_enclosure` · `door_window` · `supply_duct` · `return_duct` · `fresh_duct` · `duct_centerline` · `valve` · `equipment` · `ceiling` · `axis` · `dim` · `text_label` · `ignore` · `underlay`

- 映射来源优先级：用户手改 →「智能识别」(LLM) → 内置「洁净室送风」预设 → 通用层名规则。
- LLM：`POST /api/cad/map-layers`（需服务端 `CAD_LLM_API_KEY` 等）；无 Key 时按钮不可用，规则+预设仍可用。
- `catalogHint` 仅允许现有 catalog id。

## 墙线预处理（行业碎线常态）

建筑工程 DWG 的墙线**本来就不保证闭合**。导入墙网时固定经过：

1. 正交化 / 滤短斜线  
2. **双线塌缩**为中线  
3. **坐标吸附**（共线簇）  
4. **交点延伸闭合**（L/T 口端点延伸到正交墙并打断）  
5. 共线合并、去短段与重叠  
6. 建 Corner/Wall → `detectRooms`

## 全量生成规则（P0）

| 角色 | 生成 |
|------|------|
| `wall` / `metal_enclosure` | 合并进同一墙网（双线塌缩 + 交点闭合） |
| `duct_centerline` | 正交段 → `duct-main` / `duct-branch` / `duct-return`；宽度由平行轮廓估算 |
| `supply_duct` / `return_duct` / `fresh_duct` | 轮廓，供估宽；新风复用主管并 `tags: ["fresh"]` |
| `door_window` | `door` / `window` 占位 Item |
| `valve` / `equipment` | 可识别 INSERT → `equipment-placeholder`；否则忽略 |
| `underlay` / 部分 ignore 示意 | `meta.cadUnderlay` 路径，2D 半透明，不参与房间检测 |
| `ceiling` / `dim` / `axis` / `text_label` | P0 默认 ignore（P1：文字归房、标高） |

HEPA 与回风口从 CAD 识别（块名含 HEPA/高效/FILTER → `hepa-unit`；回风口块 → `return-grille`；回风中心线 → `duct-return`）。部分失败仍提交并列出警告。

## 分期

- **P0**（当前）：双入口、映射、墙、underlay、中心线风管、门窗占位、HEPA/回风口识别、本仓库 `吊顶与送风.dwg` MVP。
- **P1**：房间文字归名、标高、用户保存预设。
- **P2**：阀门细类、吊顶网格、更严几何对齐。

## 本地验收

1. `pnpm install` && `pnpm dev`
2. 导入 `docs/cad/ceiling-supply/吊顶与送风.dwg`（或 `public/fixtures/cad/ceiling-supply.dwg`）→ 选 **全量识别** → 确认映射 → 画布见墙、风管 Item、门窗占位与底图。
3. 开发控制台也可：`__vfImportCadFullFromUrl('/fixtures/cad/ceiling-supply.dwg','ceiling-supply.dwg')`。
4. Fixture：`fixtures/cad/ortho-l.dxf`（快速户型只预勾 WALL）。

### 已知限制

- 交点闭合有延伸上限（默认 1000mm）；超大缺口或非正交墙仍可能不成环；过密交点可能产生小伪房间，可手删。
- 阀门块仅占位；AHU 不做专用模型（块→`equipment-placeholder`）。

## 明确不做（P0）

- 斜墙编辑、服务端转码 DWG  
- 把规则写死为唯一依赖本文件图层名（预设/LLM/手改三轨）
