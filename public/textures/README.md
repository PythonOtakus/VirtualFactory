# PBR textures

These runtime JPG maps come from two sources:

- 1K JPG maps copied from the ASSETMCP/ambientCG library (CC0 1.0).
- Small procedural maps generated inside this repository.

The three realistic materials marked below are also used by the Blender-created
rug and furniture in `public/assets/realistic/`.

| Runtime folder | Source | Maps |
|----------------|-----------------|------|
| `plaster-white` | ambientCG PaintedPlaster017 | Color, NormalGL, Roughness |
| `concrete-floor` | ambientCG Concrete034 | Color, NormalGL, Roughness |
| `pvc-floor` | 本项目 `scripts/generate-pvc-floor-textures.mjs` 生成 | Color, Normal, Roughness |
| `fabric-gray` | Fabric046 | Color, NormalGL, Roughness |
| `metal-brushed` | Metal032 | Color, NormalGL, Roughness, Metalness |
| `plastic-white` | Plastic007 | Color, NormalGL, Roughness |
| `oak-floor` | WoodFloor051 | Color, NormalGL, Roughness |
| `walnut-wood` | Wood051 | Color, NormalGL, Roughness |
| `carpet-wool` | Carpet001 | Color, NormalGL, Roughness |
| `fabric-tweed` | Fabric083 | Color, NormalGL, Roughness |
| `fabric-oatmeal` | Fabric028 | Color, NormalGL, Roughness |
| `fabric-linen` | Fabric019（Color 调为米白） | Color, NormalGL, Roughness |
| `travertine` | Travertine009 | Color, NormalGL, Roughness |
| `door-walnut` | Wood051（旋转 90°、提亮作为门木纹） | Color, NormalGL, Roughness |
| `glass-sky` | 本项目生成 | Color（窗景天空/远景） |

The original download metadata and source notes are kept in the ASSETMCP
library and in `public/assets/realistic/CREDITS.md`. `door-oak` and `glass-sky`
are runtime-only textures, not PBR material-picker entries.
