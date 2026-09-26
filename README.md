# VirtualFactory

浏览器端公装户型编辑器：2D 正交画墙 + 占位素材布置 + 浮层 3D 预览 + 相机模式。

规格见 [`docs/virtual-factory.md`](docs/virtual-factory.md)。

## 开发

```bash
pnpm install
pnpm dev
```

打开 [http://localhost:3000](http://localhost:3000)。

## 快捷操作

- 工具栏：移动 / 画墙 / 删除
- 左栏拖素材到 2D 画布
- 滚轮缩放；中键或 Alt+拖 平移
- 双击取消连续画墙
- 顶栏：保存（IndexedDB）、导出 / 导入 `.vf.json`
