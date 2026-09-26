# VirtualFactory V1 规格（已决策）

> 本文档是实现真源。基于 grill-me 决策树结算；**不是** Blueprint3D 二次开发说明书。

## 1. 产品定位

浏览器端、单机可用的**公装户型编辑器**。对标酷家乐的**交互范式**（左素材 / 中 2D / 右属性 + 浮层 3D / 相机模式），不追全量能力与像素级 UI。

| 项 | 决策 |
|----|------|
| 引擎 | **自研**；只借鉴 Blueprint3D 的架构与算法思路，不 fork、不当依赖 |
| 运行形态 | 纯前端；IndexedDB 本地项目；可导出/导入 JSON |
| 账号 / 云 | V1 不做 |
| 素材 | 低精度占位（2D 精灵 + 3D 盒子），后续再换真模 |
| UI 语言 | 中文优先；V1 不做 i18n |

参考交互：`docs/room-layout.png`（户型编辑）、`docs/room-render.png`（相机/渲染模式）。

## 2. V1 必须 / 延后

### 必须

- 正交画墙：移动 / 画墙 / 删除 + 默认 100 mm 吸附（可配 50/100/200）+ 尺寸标注
- 闭环房间：自动面积；默认名「房间 N」，可改名
- 左侧分类占位库 → **拖到 2D** 放置 / 旋转 / 删除
- 右侧属性（全局层高、墙厚；选中物件位置与尺寸）+ **右上浮层 3D** 实时预览
- **相机模式**：2D 相机图标 + FOV 扇形；浮层为该相机画面；多相机名称列表切换
- 撤销 / 重做（全量文档快照，约 50 步）
- 工程 JSON：IndexedDB 列表 + 导出 / 导入文件

### 明确延后（V2+）

多层、第一人称漫游与碰撞、用户上传 GLB、墙洞门窗、斜墙、单墙改厚、参数化管线、PBR / HDR / 后处理、灯光设计器、相机缩略图、矩形一键成房、i18n、账号协作。

## 3. 技术栈

| 层级 | 选型 |
|------|------|
| 应用壳 | Next.js（App Router）+ TypeScript |
| UI | Tailwind CSS + shadcn/ui；中文三栏布局 |
| 2D | Canvas2D |
| 3D | Three.js；编辑态浮层固定斜视；底栏可进极简全页 Orbit |
| 状态 | Zustand 为**唯一真相**；2D / 3D / 属性均为订阅者 |
| 存档 | Dexie / IndexedDB + `.vf.json` 导出导入 |
| 单位 | **1 世界单位 = 1 mm** |

## 4. 架构

```
视图层     左素材栏 | 顶栏 | 中央 2D(+浮层3D) | 右属性栏 | 底栏
交互层     画墙控制器 | 拖拽 | 相机模式 | 输入
业务层     户型几何 | 素材 | 相机 | 撤销 | 存档
渲染适配   Canvas2DAdapter | ThreePreviewAdapter
数据层     Zustand document + IndexedDB
```

目录（实现约定）：

```
src/
├── app/                 # Next.js 路由与全局样式
├── components/editor/   # 三栏 UI、Canvas2D、浮层 3D
├── store/               # Zustand：document、selection、ui、history
├── engine/              # 纯逻辑：几何、房间检测、吸附、序列化
├── catalog/             # 占位素材定义
└── types/               # 工程文档与实体类型
```

## 5. 数据模型（工程文档）

```ts
interface ProjectDocument {
  version: 1
  name: string
  meta: {
    wallHeight: number      // mm，全局层高，默认 3200
    wallThickness: number   // mm，全局墙厚，默认 120
    gridSize: number        // mm，默认 100
  }
  corners: Corner[]         // { id, x, y }  平面 mm，y 为进深
  walls: Wall[]             // { id, startId, endId }
  rooms: Room[]             // 由几何推导后写入缓存；存档时可重算
  items: Item[]             // 家具/门窗/灯占位
  cameras: CameraPoint[]
  activeCameraId: string | null
}
```

- 墙：**仅正交**（水平或垂直）。
- 门窗：普通 `Item`，贴墙放置，**不挖墙洞**。
- 房间名与面积在每次墙网变更后重算；用户改名按房间多边形指纹或稳定 id 尽量保留。

## 6. 交互细则

| 主题 | 约定 |
|------|------|
| 默认模式 | 户型编辑：大 2D + 右上浮层总览 3D（固定斜视，不可 Orbit） |
| 相机模式 | 同布局；浮层渲染选中相机视角；2D 显示 FOV 扇形 |
| 底栏 | 楼层占位显示 `1F`（多层延后）；2D / 3D 切换；缩放百分比 |
| 绘制工具 | 移动 / 画墙 / 删除 |
| 家具旋转 | 默认 90° 吸附；按住 Alt 自由旋转 |
| 相机参数 | 位置 (x,y)、朝向、高度 mm、FOV；多相机名称列表（无缩略图） |
| 占位库分类 | 门窗 / 家具 / 灯具 / 相机 |
| 占位形态 | 2D 色块或简单顶视符号 + 3D Box |
| 光照 | 环境光 + 平行光 + 基础阴影 |
| 撤销 | 每次提交推全量快照；栈深约 50 |

## 7. 与 Blueprint3D 的关系

可借鉴（clean-room 实现，不拷贝源码）：

- Corner–Wall–闭环房间的图结构思路
- 2D 编辑模式拆分（移动 / 画墙 / 删除）
- 2D 标注与吸附的产品行为

不继承：其命令式 `Model` 上帝对象、家具仅 3D 可操作、单层限制、CDN 家具库、demo UI。

## 8. 里程碑（实现顺序）

1. 工程骨架 + Zustand 文档 + 存档/撤销
2. Canvas2D 正交画墙 + 房间检测 + 标注
3. 占位素材拖入 2D + 属性面板 + 浮层 Three 预览
4. 相机模式（FOV 扇形 + 相机画面 + 列表）
5. 导出导入与体验打磨

## 9. 非目标声明

本文档若与旧「基于 Blueprint3D Modern 二次开发」表述冲突，**以本节及第 2–6 节为准**。旧思路已废弃。
