# 洁净室素材库规格

> 与 `docs/virtual-factory.md` 配套。数据源：`models/cleanroom.blend`（Blender MCP 可解析）。

## 1. 目标

将 blend 中可复用的洁净室构件拆为**类型模板**，进入 VirtualFactory 素材库；机电（HEPA / 回风口 / 风管）从 CAD 识别，不再提供一键布置。

## 2. 拆模粒度

| 规则 | 说明 |
|------|------|
| 类型模板 | 每种逻辑构件 1 个 GLB，场景中多实例复用 |
| 装组导出 | 以 Empty 父级为单位（如 `DUCT_Main_01`、`FILTER_HEPA_Unit_01`），子 mesh（含保温）一并导出 |
| 不进库 | 螺栓、滤纸单片、法兰散件；钢梁柱/屋面板（由 3D 程序化装扮，见 §7） |

## 3. 代表件清单

| catalog id | 名称 | 分类 | 说明 |
|------------|------|------|------|
| `wall-panel` | 彩钢板 | 围护 | blend |
| `duct-main` | 矩形送风主管 | 通风 | blend；实例截面可按风量放大 |
| `duct-branch` | 矩形送风支管 | 通风 | 逻辑截面约 400×250 |
| `duct-elbow` | 风管弯头 | 通风 | blend；示意侧接 |
| `duct-cap` | 风管封头 | 通风 | 程序盒子，无 GLB |
| `duct-return` | 矩形回风主管 | 回风 | 复用主管 GLB + 着色 |
| `return-grille` | 回风口 | 回风 | 程序符号，无 GLB |
| `hepa-unit` | HEPA 高效过滤器 | 净化 | blend；仅作末端 |
| `led-fixture` | LED 工矿灯 | 照明 | blend |
| `hang-rod` | 吊杆 | 悬吊 | blend |
| `camera` | 相机 | 相机 | 程序占位 |

侧栏分类：围护 / 通风 / 净化 / 回风 / 照明 / 悬吊 / 相机。

## 4. 导出约定

- 单位：编辑器 **1 = 1 mm**。
- 轴向：glTF **Y-up**；直管沿局部 **+X** 拉伸（`width` = 沿管长，`depth`/`height` = 截面）。
- 输出：`public/catalog/<id>/model.glb` + `thumb.png`。

## 5. 机电来源

机电（HEPA / 回风口 / 风管）从 CAD 识别，不再提供一键布置。识别规则见 [cad-import.md](./cad-import.md)。

## 6. 与手动画墙的关系

- 房间边界仍由正交画墙确定。
- 彩钢板为可选围护构件，不替代墙体几何。

## 7. 其它延后

- 钢结构梁柱 / 屋面**进侧栏素材库**、完整吊架系统、灯光写入工程 JSON（当前：3D 按房间**程序化装扮**钢/屋面/吊灯，不进库、不落档）。
