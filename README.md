# VirtualFactory

浏览器端**洁净室户型设计**工具：2D 正交画墙 + 洁净室构件拖放 + 浮层 3D（GLB）+ 一键布置机电。

- 产品规格：[`docs/virtual-factory.md`](docs/virtual-factory.md)
- 素材 / 一键布置：[`docs/cleanroom-catalog.md`](docs/cleanroom-catalog.md)
- 场景源：`models/cleanroom.blend`

## 开发

```bash
pnpm install
pnpm dev
# 或双击 run.bat
```

## 重新导出素材

在 Blender 中打开 `models/cleanroom.blend`（需 MCP 或命令行）：

```bash
# 需设置 BLENDER_PATH，或用已连接的 Blender MCP 执行 scripts/export-cleanroom-catalog.py
"C:\Program Files\Blender Foundation\Blender 5.2\blender.exe" -b models/cleanroom.blend --python scripts/export-cleanroom-catalog.py
```

输出到 `public/catalog/<id>/model.glb`。

## 操作提示

- `1`/`2`/`3`：移动 / 画墙 / 删除
- 顶栏「一键布置」：按房间拓扑生成主管、支管、弯头、HEPA
- 左栏拖拽洁净室构件到画布
