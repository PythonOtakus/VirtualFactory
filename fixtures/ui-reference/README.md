# UI Reference Captures

这里保存 **Phase 0** 的 UI 参考截图和后续的组件对照材料。

## 目录

```text
fixtures/ui-reference/
├─ README.md
└─ private/                 # 本地参考截图，已 .gitignore，不提交/不外传
   ├─ kujiale-workbench-1360x880.png
   └─ kujiale-design-shell-1360x880.png
```

## 采集信息

| 项 | 值 |
|----|-----|
| 来源 | 本机已登录的酷家乐 Windows 桌面客户端 |
| 客户端版本 | 12.4.4；Electron 20.3.8 |
| 采集时间 | 2026-12-05 |
| 窗口尺寸 | 1360×880（客户端主窗口） |
| DPI | 100% |
| 主题 | 工作台浅色；设计工具深色 |
| 内容 | 工作台、公装设计工具空场景 |

## 使用边界

- 这些截图仅用于本地 UI 对齐和内部评审。
- 不把截图、图标、插画、模型或字体直接用于产品资产。
- 不公开传播、不提交到公开仓库；`private/` 已在 `.gitignore` 中。
- 像素级目标是对齐布局/间距/字号/颜色/组件状态；受版权保护的表达使用原创/可商用替代。

## 视觉回归

`pnpm visual:check` 会用 Playwright 驱动本机 Edge/Chrome，在固定 1360×880、DPR 100% 下：

1. 打开工作台，截图并提取顶栏/左栏/右栏/卡片布局与计算样式。
2. 点击「开始设计」，打开一个空项目，截图并提取设计壳布局。
3. 与 `private/` 中的参考图做 pixelmatch 对比，输出差异图。
4. 写入 `private/visual-report.json`，包含 DOM 盒模型、颜色、字号和 diff 百分比。

输出目录：

```text
fixtures/ui-reference/private/
├─ current/                 # 当前实现截图
├─ diff/                    # 差异图
└─ visual-report.json       # 布局/样式/像素差异报告
```

`current/`、`diff/`、`visual-report.json` 与参考图一样只保存在本地，不提交。

## 后续采集

按 `docs/kujiale/07-ui-spec.md` 的屏幕清单继续补齐：

- 2D 画墙、选中、门窗、尺寸
- 3D 视图、漫游、材质、灯光
- 素材库、搜索、拖拽
- 渲染面板/结果
- 施工图/打印
- 算量报价
- 设置/对话框/错误/空态
