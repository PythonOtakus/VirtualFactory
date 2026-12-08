# 洁净室部件资产生成

输入参考图：`E:\洁净室图片\<类别>\`（含 `prompt.md` 和现场照片）。输出到 `public/assets/cleanroom/`。

## 流程

```powershell
# 1. 从参考目录生成 1024px 的本地参考缩略图，并写入 refs.json
node scripts/cleanroom/prepare_refs.mjs

# 2. 生成 GLB 内嵌的金属/白漆/织物 PBR 贴图（512/256）
node scripts/cleanroom/prepare_material_textures.mjs

# 3. 用 Blender 5.2 生成 .blend、GLB、512 透明缩略图和 manifest
& 'E:\Blender\blender.exe' --background --python scripts/cleanroom/build_assets.py

# 4. 校验 manifest、GLB 头、网格/材质与缩略图
node scripts/cleanroom/validate_assets.mjs

# 5. 生成资产总览
node scripts/cleanroom/make_preview.mjs

# 6. 生成样板地面 PVC 洁净地板贴图
node scripts/generate-pvc-floor-textures.mjs
```

> 如果使用生产模式 `next start`，Next.js 只在服务启动时扫描 `public/`。生成新的 GLB 后要重新构建并重启服务（`pnpm build && pnpm start`），否则 `/assets/cleanroom/models/*.glb` 会返回 404；`run.bat`/`pnpm dev` 不受影响。

`build_assets.py` 只使用 Blender Python API，不启动 GUI。每个类别写入：

- `local-assets/cleanroom/blends/<类别>.blend`
- `public/assets/cleanroom/models/<类别号>_<中文名称>.glb`
- `public/assets/cleanroom/thumbnails/cleanroom-<类别号>-<变体>.png`

`.blend` 内包含 `00_参数`、`01_主体`、`02_连接件`、`03_材质细节`、`90_参考图`、`99_展示` 集合；参考图已打包并默认隐藏。关键对象带参数/尺寸自定义属性。

## 建模边界

- 米制，Z 向上；GLB 导出时由 Blender 转 Y-up。
- 尺寸未标的照片不作为实测依据；初版使用通用设计参数。
- 07 马蹄口已按用户提供的现场照片重制为矩形钣金件（大端法兰、斜接筒身、小端法兰与螺栓）；水平轴向，大端朝左（-X）、小端朝右（+X），两端法兰竖直；45°/90° 表示端部偏移/斜接关系；11 传递窗仍没有已确认的整体实物参考，按通用结构建模。
- 17 MAU/AHU 功能段待确认，风冷冷凝设备独立成资产。
- 不生成 20 非部件资料中的休息室、道路或切割锯。

## 依赖

- Blender 5.2.2 LTS（`E:\Blender\blender.exe`）
- Node.js + 项目依赖 `sharp`（仅用于参考图缩放和总览图）
