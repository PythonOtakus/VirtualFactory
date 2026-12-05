# 吊顶与送风.dwg — 图层解析

- 源文件：`docs/cad/ceiling-supply/吊顶与送风.dwg`
- 实体总数：5843
- 图层数：60
- 模型范围（原单位）：约 73701 × 67127，原点偏移 min=(26404, 36862)
- 总览图：[layers/00_all-layers.png](layers/00_all-layers.png)

## VirtualFactory 全量导入（P0）

产品约定见 [docs/cad-import.md](../../cad-import.md)。本图对应内置预设 `cleanroom-supply`：

| 角色 | 典型图层 |
|------|----------|
| wall / metal_enclosure | `…WALL-50厚洁净壁板`、`…A-METAL-S` |
| duct_centerline | `DUCT-送风中心线`、`DUCT-新风中心线` |
| supply_duct 等轮廓 | `DUCT-送风管`、`DUCT-回风管`、`DUCT-新风管` |
| door_window | `…AA-DWXM-WIND` |
| underlay | 轴线/辅助/`0` 等（可选叠画） |
| ignore | 法兰、标注、吊顶网格（P0） |

验收：导入对话框选「全量识别」→ 确认映射 → 2D 见墙网 + 风管 Item + 门窗占位。

## 本工具能解析出的信息
- 模型空间实体（忽略图纸空间）
- LINE / LWPOLYLINE / POLYLINE 线段
- CIRCLE / ARC
- TEXT / MTEXT（部分字段）
- INSERT 块参照（块名与插入点；未炸开块内几何）
- POINT
- 图层名与实体类型统计
- 无法可靠解析：块内部明细、复杂 HATCH 填充边界、部分尺寸关联、外部参照

## 各图层

| # | 图层名 | 叶名 | 含义（启发式） | 线 | 块 | 字 | 预览 |
|---|--------|------|----------------|----|----|----|------|
| 1 | `0` | `0` | 默认层 0：杂项（文字、块、散线混杂，范围常偏大） | 2201 | 57 | 123 | [png](layers/01_0.png) |
| 2 | `DUCT-送风管` | `DUCT-送风管` | 送风管轮廓 | 613 | 0 | 0 | [png](layers/02_DUCT-送风管.png) |
| 3 | `A-New area layout    old_t3$0$AM_0` | `AM_0` | 建筑底图辅助线 / 定位点 | 455 | 0 | 4 | [png](layers/03_A-New_area_layout_old_t3_0_AM_0.png) |
| 4 | `A-New area layout_t3$0$A-METAL-S` | `A-METAL-S` | 金属围护 / 金属壁板 | 404 | 0 | 0 | [png](layers/04_A-New_area_layout_t3_0_A-METAL-S.png) |
| 5 | `DUCT-送风中心线` | `DUCT-送风中心线` | 送风管中心线 | 242 | 0 | 0 | [png](layers/05_DUCT-送风中心线.png) |
| 6 | `DUCT-送风管端线` | `DUCT-送风管端线` | 送风管端线（管端封头/断面示意） | 235 | 0 | 0 | [png](layers/06_DUCT-送风管端线.png) |
| 7 | `A-New area layout_t3$0$WALL-50厚洁净壁板` | `WALL-50厚洁净壁板` | 洁净室壁板墙线（围护主体，VF 导入默认勾选） | 200 | 0 | 0 | [png](layers/07_A-New_area_layout_t3_0_WALL-50厚洁净壁板.png) |
| 8 | `DUCT-送风法兰` | `DUCT-送风法兰` | 送风法兰 | 114 | 0 | 0 | [png](layers/08_DUCT-送风法兰.png) |
| 9 | `H-DUCT-EQU$0$AM_5` | `AM_5` | 暖通设备/风管块内部图层（多随块插入） | 112 | 0 | 0 | [png](layers/09_H-DUCT-EQU_0_AM_5.png) |
| 10 | `DUCT-送风阀门` | `DUCT-送风阀门` | 送风阀门图块 | 0 | 102 | 0 | [png](layers/10_DUCT-送风阀门.png) |
| 11 | `A-New area layout_t3$0$01粗实线` | `01粗实线` | 制图线型分层（线宽/线型） | 99 | 0 | 0 | [png](layers/11_A-New_area_layout_t3_0_01粗实线.png) |
| 12 | `A-New area layout_t3$0$X-A-PLAN$0$AA-DWXM-WIND` | `AA-DWXM-WIND` | 门窗 | 96 | 0 | 0 | [png](layers/12_A-New_area_layout_t3_0_X-A-PLAN_0_AA-DWXM-WIND.png) |
| 13 | `A-New area layout    old_t3$0$_RDI_FIX` | `_RDI_FIX` | 建筑底图辅助线 / 定位点 | 73 | 0 | 0 | [png](layers/13_A-New_area_layout_old_t3_0__RDI_FIX.png) |
| 14 | `A-New area layout_t3$0$_RDI_FIX` | `_RDI_FIX` | 建筑底图辅助线 / 定位点 | 73 | 0 | 0 | [png](layers/14_A-New_area_layout_t3_0__RDI_FIX.png) |
| 15 | `A-New area layout_t3$0$AXIS` | `AXIS` | 建筑轴线 | 30 | 30 | 0 | [png](layers/15_A-New_area_layout_t3_0_AXIS.png) |
| 16 | `H-SUPA-DIMS` | `H-SUPA-DIMS` | 送风系统相关 | 52 | 0 | 48 | [png](layers/16_H-SUPA-DIMS.png) |
| 17 | `-吊顶` | `-吊顶` | 吊顶平面（龙骨/板块/检修口等） | 50 | 0 | 0 | [png](layers/17_-吊顶.png) |
| 18 | `H-DUCT-EQU$0$外框` | `外框` | 风管设备外框 | 36 | 0 | 0 | [png](layers/18_H-DUCT-EQU_0_外框.png) |
| 19 | `A-New area layout    old_t3$0$AXIS` | `AXIS` | 建筑轴线 | 14 | 12 | 0 | [png](layers/19_A-New_area_layout_old_t3_0_AXIS.png) |
| 20 | `A-New area layout_t3$0$DOTE` | `DOTE` | 建筑底图辅助线 / 定位点 | 26 | 0 | 0 | [png](layers/20_A-New_area_layout_t3_0_DOTE.png) |
| 21 | `H-DUCT-EQU$0$标注` | `标注` | 暖通尺寸标注 | 15 | 0 | 0 | [png](layers/21_H-DUCT-EQU_0_标注.png) |
| 22 | `A-New area layout    old_t3$0$DOTE` | `DOTE` | 建筑底图辅助线 / 定位点 | 11 | 0 | 0 | [png](layers/22_A-New_area_layout_old_t3_0_DOTE.png) |
| 23 | `A-New area layout_t3$0$AM_0` | `AM_0` | 建筑底图辅助线 / 定位点 | 10 | 0 | 0 | [png](layers/23_A-New_area_layout_t3_0_AM_0.png) |
| 24 | `DUCT-新风管` | `DUCT-新风管` | 新风管轮廓 | 8 | 0 | 0 | [png](layers/24_DUCT-新风管.png) |
| 25 | `H-DUCT-EQU$0$H-TEXT` | `H-TEXT` | 暖通文字/标签图块 | 0 | 8 | 0 | [png](layers/25_H-DUCT-EQU_0_H-TEXT.png) |
| 26 | `WALL_DIM` | `WALL_DIM` | 墙体相关尺寸标注 | 7 | 0 | 0 | [png](layers/26_WALL_DIM.png) |
| 27 | `H-DUCT-EQU$0$中心线` | `中心线` | 设备/风管中心线 | 6 | 0 | 0 | [png](layers/27_H-DUCT-EQU_0_中心线.png) |
| 28 | `A-New area layout_t3$0$PUB_TEXT` | `PUB_TEXT` | 暖通文字/标签图块 | 4 | 0 | 0 | [png](layers/28_A-New_area_layout_t3_0_PUB_TEXT.png) |
| 29 | `吊顶高度` | `吊顶高度` | 吊顶标高 / 高度标注 | 3 | 0 | 0 | [png](layers/29_吊顶高度.png) |
| 30 | `DIM_LEAD` | `DIM_LEAD` | 引出标注 | 3 | 0 | 1 | [png](layers/30_DIM_LEAD.png) |
| 31 | `H-DUCT-EQU$0$Cond` | `Cond` | 暖通设备/风管块内部图层（多随块插入） | 3 | 0 | 0 | [png](layers/31_H-DUCT-EQU_0_Cond.png) |
| 32 | `A-New area layout_t3$0$WALL_DIM-` | `WALL_DIM-` | 墙体相关尺寸标注 | 0 | 2 | 0 | [png](layers/32_A-New_area_layout_t3_0_WALL_DIM-.png) |
| 33 | `DUCT-回风管` | `DUCT-回风管` | 回风管轮廓 | 2 | 0 | 0 | [png](layers/33_DUCT-回风管.png) |
| 34 | `H-DUCT-EQU$0$管件` | `管件` | 风管管件 | 2 | 0 | 0 | [png](layers/34_H-DUCT-EQU_0_管件.png) |
| 35 | `H-FRES-DIMS` | `H-FRES-DIMS` | 新风 / 室外进风相关 | 2 | 0 | 1 | [png](layers/35_H-FRES-DIMS.png) |
| 36 | `吊顶图层` | `吊顶图层` | 吊顶平面（龙骨/板块/检修口等） | 0 | 1 | 0 | [png](layers/36_吊顶图层.png) |
| 37 | `DUCT-新风中心线` | `DUCT-新风中心线` | 新风管中心线 | 1 | 0 | 0 | [png](layers/37_DUCT-新风中心线.png) |
| 38 | `H-DUCT-FG$0$H-DIMS-PORT-OA` | `H-DIMS-PORT-OA` | 新风 / 室外进风相关 | 0 | 1 | 0 | [png](layers/38_H-DUCT-FG_0_H-DIMS-PORT-OA.png) |
| 39 | `A-New area layout    old_t3$0$AM_5` | `AM_5` | 建筑底图辅助线 / 定位点 | 0 | 0 | 0 | [png](layers/39_A-New_area_layout_old_t3_0_AM_5.png) |
| 40 | `A-New area layout    old_t3$0$AXIS_TEXT` | `AXIS_TEXT` | 暖通文字/标签图块 | 0 | 0 | 0 | [png](layers/40_A-New_area_layout_old_t3_0_AXIS_TEXT.png) |
| 41 | `A-New area layout    old_t3$0$PUB_DIM` | `PUB_DIM` | 公共文字 / 标注 | 0 | 0 | 0 | [png](layers/41_A-New_area_layout_old_t3_0_PUB_DIM.png) |
| 42 | `A-New area layout_t3$0$AXIS_TEXT` | `AXIS_TEXT` | 暖通文字/标签图块 | 0 | 0 | 0 | [png](layers/42_A-New_area_layout_t3_0_AXIS_TEXT.png) |
| 43 | `A-New area layout_t3$0$PUB_DIM` | `PUB_DIM` | 公共文字 / 标注 | 0 | 0 | 0 | [png](layers/43_A-New_area_layout_t3_0_PUB_DIM.png) |
| 44 | `A-SXRY-1-CEI-1-01-电池厂房1$0$key` | `key` | 吊顶平面（龙骨/板块/检修口等） | 0 | 0 | 0 | [png](layers/44_A-SXRY-1-CEI-1-01-电池厂房1_0_key.png) |
| 45 | `Defpoints` | `Defpoints` | AutoCAD Defpoints（不打印） | 0 | 0 | 0 | [png](layers/45_Defpoints.png) |
| 46 | `G-ANNO-TEXT` | `G-ANNO-TEXT` | 暖通文字/标签图块 | 0 | 0 | 4 | [png](layers/46_G-ANNO-TEXT.png) |
| 47 | `H-DUCT-EQU$0$01` | `01` | 暖通设备/风管块内部图层（多随块插入） | 0 | 0 | 0 | [png](layers/47_H-DUCT-EQU_0_01.png) |
| 48 | `H-DUCT-EQU$0$04` | `04` | 暖通设备/风管块内部图层（多随块插入） | 0 | 0 | 0 | [png](layers/48_H-DUCT-EQU_0_04.png) |
| 49 | `H-DUCT-EQU$0$05` | `05` | 暖通设备/风管块内部图层（多随块插入） | 0 | 0 | 0 | [png](layers/49_H-DUCT-EQU_0_05.png) |
| 50 | `H-DUCT-EQU$0$06` | `06` | 暖通设备/风管块内部图层（多随块插入） | 0 | 0 | 0 | [png](layers/50_H-DUCT-EQU_0_06.png) |
| 51 | `H-DUCT-EQU$0$粗实线层` | `粗实线层` | 暖通设备/风管块内部图层（多随块插入） | 0 | 0 | 0 | [png](layers/51_H-DUCT-EQU_0_粗实线层.png) |
| 52 | `H-DUCT-EQU$0$轮廓线` | `轮廓线` | 暖通设备/风管块内部图层（多随块插入） | 0 | 0 | 0 | [png](layers/52_H-DUCT-EQU_0_轮廓线.png) |
| 53 | `H-DUCT-EQU$0$剖面线` | `剖面线` | 暖通设备/风管块内部图层（多随块插入） | 0 | 0 | 0 | [png](layers/53_H-DUCT-EQU_0_剖面线.png) |
| 54 | `H-DUCT-EQU$0$细实线` | `细实线` | 暖通设备/风管块内部图层（多随块插入） | 0 | 0 | 0 | [png](layers/54_H-DUCT-EQU_0_细实线.png) |
| 55 | `H-DUCT-EQU$0$虚实线` | `虚实线` | 暖通设备/风管块内部图层（多随块插入） | 0 | 0 | 0 | [png](layers/55_H-DUCT-EQU_0_虚实线.png) |
| 56 | `H-DUCT-EQU$0$虚线层` | `虚线层` | 暖通设备/风管块内部图层（多随块插入） | 0 | 0 | 0 | [png](layers/56_H-DUCT-EQU_0_虚线层.png) |
| 57 | `H-DUCT-EQU$0$中心线层` | `中心线层` | 设备/风管中心线 | 0 | 0 | 0 | [png](layers/57_H-DUCT-EQU_0_中心线层.png) |
| 58 | `H-DUCT-EQU$0$COMP5_20150806095832` | `COMP5_20150806095832` | 暖通设备/风管块内部图层（多随块插入） | 0 | 0 | 0 | [png](layers/58_H-DUCT-EQU_0_COMP5_20150806095832.png) |
| 59 | `H-DUCT-EQU$0$H-Ngcl-201-EQU-1-01$0$H-提电气条件` | `H-提电气条件` | 提电气条件图层（配合专业） | 0 | 0 | 3 | [png](layers/59_H-DUCT-EQU_0_H-Ngcl-201-EQU-1-01_0_H-提电气条件.png) |
| 60 | `H-DUCT-EQU$0$Text` | `Text` | 暖通文字/标签图块 | 0 | 0 | 2 | [png](layers/60_H-DUCT-EQU_0_Text.png) |

### 1. `0`

- **含义**：默认层 0：杂项（文字、块、散线混杂，范围常偏大）
- **实体类型**：{"TEXT":92,"LINE":1795,"ARC":133,"SOLID":10,"MTEXT":31,"LWPOLYLINE":115,"DIMENSION":27,"INSERT":57,"SPLINE":52,"ATTRIB":12,"CIRCLE":59,"HATCH":3}
- **统计**：线 2201，圆 59，弧 133，文字 123，块 57，点 0，其他 104
- **块名样例**：`A-New area layout_t3$0$风淋室筒灯`, `H-DUCT-EQU$0$ID_3062_袋式滤网-主视`, `H-DUCT-EQU$0$ID_0019_检修门外开-俯视`, `H-DUCT-EQU$0$A$Cec75c552`, `EGFEH`, `A-New area layout    old_t3$0$gehgojer0hoigjerhyr`, `A-New area layout    old_t3$0$rijgtrjgeehrgihreig`, `A-New area layout    old_t3$0$DIFSJIOSDGOWIRGWEGIWE`, `A-New area layout    old_t3$0$FDKSFJODSJFGOWSIRGFJWE`, `A-New area layout    old_t3$0$JDNFOWSIHNFGWIOGEWE`, `A-New area layout    old_t3$0$rtreytejrhrtjrthr`, `A-New area layout    old_t3$0$dsfdsfdsfdsfsd`, `A-New area layout    old_t3$0$안전가이드3`, `A-New area layout    old_t3$0$ewrwerwerwerw`, `A-New area layout    old_t3$0$sliding door`, `*U447`, `A-New area layout_t3$0$X-A-PLAN$0$X-A-PLAN 작업중$0$SD1000-2`, `A-New area layout_t3$0$rtreytejrhrtjrthr`
- **文字样例**："RAC", "RAC", "RAC", "RAC", "RAC", "RAC", "RAC", "RAC", "RAC", "RAC", "RAC", "RAC"
- **预览**：

![0](layers/01_0.png)

### 2. `DUCT-送风管`

- **含义**：送风管轮廓
- **实体类型**：{"LINE":613,"ARC":20}
- **统计**：线 613，圆 0，弧 20，文字 0，块 0，点 0，其他 0
- **预览**：

![DUCT-送风管](layers/02_DUCT-送风管.png)

### 3. `A-New area layout    old_t3$0$AM_0`

- **含义**：建筑底图辅助线 / 定位点
- **实体类型**：{"LINE":445,"TEXT":4,"ARC":8,"LWPOLYLINE":7,"ELLIPSE":12}
- **统计**：线 455，圆 0，弧 8，文字 4，块 0，点 0，其他 12
- **文字样例**："UP", "9 PRESON", "SMD Clean room", "2,000x2,400"
- **预览**：

![A-New area layout    old_t3$0$AM_0](layers/03_A-New_area_layout_old_t3_0_AM_0.png)

### 4. `A-New area layout_t3$0$A-METAL-S`

- **含义**：金属围护 / 金属壁板
- **实体类型**：{"LINE":406}
- **统计**：线 404，圆 0，弧 0，文字 0，块 0，点 0，其他 0
- **预览**：

![A-New area layout_t3$0$A-METAL-S](layers/04_A-New_area_layout_t3_0_A-METAL-S.png)

### 5. `DUCT-送风中心线`

- **含义**：送风管中心线
- **实体类型**：{"LINE":242,"ARC":6}
- **统计**：线 242，圆 0，弧 6，文字 0，块 0，点 0，其他 0
- **预览**：

![DUCT-送风中心线](layers/05_DUCT-送风中心线.png)

### 6. `DUCT-送风管端线`

- **含义**：送风管端线（管端封头/断面示意）
- **实体类型**：{"LINE":235}
- **统计**：线 235，圆 0，弧 0，文字 0，块 0，点 0，其他 0
- **预览**：

![DUCT-送风管端线](layers/06_DUCT-送风管端线.png)

### 7. `A-New area layout_t3$0$WALL-50厚洁净壁板`

- **含义**：洁净室壁板墙线（围护主体，VF 导入默认勾选）
- **实体类型**：{"LINE":200}
- **统计**：线 200，圆 0，弧 0，文字 0，块 0，点 0，其他 0
- **预览**：

![A-New area layout_t3$0$WALL-50厚洁净壁板](layers/07_A-New_area_layout_t3_0_WALL-50厚洁净壁板.png)

### 8. `DUCT-送风法兰`

- **含义**：送风法兰
- **实体类型**：{"LINE":114}
- **统计**：线 114，圆 0，弧 0，文字 0，块 0，点 0，其他 0
- **预览**：

![DUCT-送风法兰](layers/08_DUCT-送风法兰.png)

### 9. `H-DUCT-EQU$0$AM_5`

- **含义**：暖通设备/风管块内部图层（多随块插入）
- **实体类型**：{"ARC":16,"LINE":112,"SPLINE":48,"CIRCLE":4}
- **统计**：线 112，圆 4，弧 16，文字 0，块 0，点 0，其他 48
- **预览**：

![H-DUCT-EQU$0$AM_5](layers/09_H-DUCT-EQU_0_AM_5.png)

### 10. `DUCT-送风阀门`

- **含义**：送风阀门图块
- **实体类型**：{"INSERT":102}
- **统计**：线 0，圆 0，弧 0，文字 0，块 102，点 0，其他 0
- **块名样例**：`00000556Cent_UP`, `00000556Cent_DN`, `00000556Body`
- **预览**：

![DUCT-送风阀门](layers/10_DUCT-送风阀门.png)

### 11. `A-New area layout_t3$0$01粗实线`

- **含义**：制图线型分层（线宽/线型）
- **实体类型**：{"CIRCLE":18,"LINE":99,"HATCH":3}
- **统计**：线 99，圆 18，弧 0，文字 0，块 0，点 0，其他 3
- **预览**：

![A-New area layout_t3$0$01粗实线](layers/11_A-New_area_layout_t3_0_01粗实线.png)

### 12. `A-New area layout_t3$0$X-A-PLAN$0$AA-DWXM-WIND`

- **含义**：门窗
- **实体类型**：{"LINE":96,"ARC":4}
- **统计**：线 96，圆 0，弧 4，文字 0，块 0，点 0，其他 0
- **预览**：

![A-New area layout_t3$0$X-A-PLAN$0$AA-DWXM-WIND](layers/12_A-New_area_layout_t3_0_X-A-PLAN_0_AA-DWXM-WIND.png)

### 13. `A-New area layout    old_t3$0$_RDI_FIX`

- **含义**：建筑底图辅助线 / 定位点
- **实体类型**：{"LINE":73}
- **统计**：线 73，圆 0，弧 0，文字 0，块 0，点 0，其他 0
- **预览**：

![A-New area layout    old_t3$0$_RDI_FIX](layers/13_A-New_area_layout_old_t3_0__RDI_FIX.png)

### 14. `A-New area layout_t3$0$_RDI_FIX`

- **含义**：建筑底图辅助线 / 定位点
- **实体类型**：{"LINE":73}
- **统计**：线 73，圆 0，弧 0，文字 0，块 0，点 0，其他 0
- **预览**：

![A-New area layout_t3$0$_RDI_FIX](layers/14_A-New_area_layout_t3_0__RDI_FIX.png)

### 15. `A-New area layout_t3$0$AXIS`

- **含义**：建筑轴线
- **实体类型**：{"DIMENSION":28,"LINE":30,"INSERT":30}
- **统计**：线 30，圆 0，弧 0，文字 0，块 30，点 0，其他 28
- **块名样例**：`A-New area layout_t3$0$_AXISO`
- **预览**：

![A-New area layout_t3$0$AXIS](layers/15_A-New_area_layout_t3_0_AXIS.png)

### 16. `H-SUPA-DIMS`

- **含义**：送风系统相关
- **实体类型**：{"TEXT":48,"LWPOLYLINE":26}
- **统计**：线 52，圆 0，弧 0，文字 48，块 0，点 0，其他 0
- **文字样例**："SA  900×1000", "FL+3.50", "SA  900×900", "FL+3.50", "SA 500×320", "FL+3.50", "SA 630×500", "FL+3.50", "SA 800×500", "FL+3.50", "SA 800×630", "FL+3.50"
- **预览**：

![H-SUPA-DIMS](layers/16_H-SUPA-DIMS.png)

### 17. `-吊顶`

- **含义**：吊顶平面（龙骨/板块/检修口等）
- **实体类型**：{"LINE":38,"LWPOLYLINE":2,"HATCH":2}
- **统计**：线 50，圆 0，弧 0，文字 0，块 0，点 0，其他 2
- **预览**：

![-吊顶](layers/17_-吊顶.png)

### 18. `H-DUCT-EQU$0$外框`

- **含义**：风管设备外框
- **实体类型**：{"LINE":36,"CIRCLE":9}
- **统计**：线 36，圆 9，弧 0，文字 0，块 0，点 0，其他 0
- **预览**：

![H-DUCT-EQU$0$外框](layers/18_H-DUCT-EQU_0_外框.png)

### 19. `A-New area layout    old_t3$0$AXIS`

- **含义**：建筑轴线
- **实体类型**：{"DIMENSION":14,"LINE":14,"INSERT":12}
- **统计**：线 14，圆 0，弧 0，文字 0，块 12，点 0，其他 14
- **块名样例**：`A-New area layout    old_t3$0$_AXISO`
- **预览**：

![A-New area layout    old_t3$0$AXIS](layers/19_A-New_area_layout_old_t3_0_AXIS.png)

### 20. `A-New area layout_t3$0$DOTE`

- **含义**：建筑底图辅助线 / 定位点
- **实体类型**：{"LINE":26}
- **统计**：线 26，圆 0，弧 0，文字 0，块 0，点 0，其他 0
- **预览**：

![A-New area layout_t3$0$DOTE](layers/20_A-New_area_layout_t3_0_DOTE.png)

### 21. `H-DUCT-EQU$0$标注`

- **含义**：暖通尺寸标注
- **实体类型**：{"LINE":15}
- **统计**：线 15，圆 0，弧 0，文字 0，块 0，点 0，其他 0
- **预览**：

![H-DUCT-EQU$0$标注](layers/21_H-DUCT-EQU_0_标注.png)

### 22. `A-New area layout    old_t3$0$DOTE`

- **含义**：建筑底图辅助线 / 定位点
- **实体类型**：{"LINE":11}
- **统计**：线 11，圆 0，弧 0，文字 0，块 0，点 0，其他 0
- **预览**：

![A-New area layout    old_t3$0$DOTE](layers/22_A-New_area_layout_old_t3_0_DOTE.png)

### 23. `A-New area layout_t3$0$AM_0`

- **含义**：建筑底图辅助线 / 定位点
- **实体类型**：{"LINE":7,"HATCH":2,"LWPOLYLINE":1}
- **统计**：线 10，圆 0，弧 0，文字 0，块 0，点 0，其他 2
- **预览**：

![A-New area layout_t3$0$AM_0](layers/23_A-New_area_layout_t3_0_AM_0.png)

### 24. `DUCT-新风管`

- **含义**：新风管轮廓
- **实体类型**：{"LINE":3,"LWPOLYLINE":2}
- **统计**：线 8，圆 0，弧 0，文字 0，块 0，点 0，其他 0
- **预览**：

![DUCT-新风管](layers/24_DUCT-新风管.png)

### 25. `H-DUCT-EQU$0$H-TEXT`

- **含义**：暖通文字/标签图块
- **实体类型**：{"INSERT":8}
- **统计**：线 0，圆 0，弧 0，文字 0，块 8，点 0，其他 0
- **块名样例**：`H-DUCT-EQU$0$DUCT$0$H-EquipNo`
- **预览**：

![H-DUCT-EQU$0$H-TEXT](layers/25_H-DUCT-EQU_0_H-TEXT.png)

### 26. `WALL_DIM`

- **含义**：墙体相关尺寸标注
- **实体类型**：{"LINE":7,"DIMENSION":28}
- **统计**：线 7，圆 0，弧 0，文字 0，块 0，点 0，其他 28
- **预览**：

![WALL_DIM](layers/26_WALL_DIM.png)

### 27. `H-DUCT-EQU$0$中心线`

- **含义**：设备/风管中心线
- **实体类型**：{"LWPOLYLINE":2}
- **统计**：线 6，圆 0，弧 0，文字 0，块 0，点 0，其他 0
- **预览**：

![H-DUCT-EQU$0$中心线](layers/27_H-DUCT-EQU_0_中心线.png)

### 28. `A-New area layout_t3$0$PUB_TEXT`

- **含义**：暖通文字/标签图块
- **实体类型**：{"LINE":4}
- **统计**：线 4，圆 0，弧 0，文字 0，块 0，点 0，其他 0
- **预览**：

![A-New area layout_t3$0$PUB_TEXT](layers/28_A-New_area_layout_t3_0_PUB_TEXT.png)

### 29. `吊顶高度`

- **含义**：吊顶标高 / 高度标注
- **实体类型**：{"LWPOLYLINE":1}
- **统计**：线 3，圆 0，弧 0，文字 0，块 0，点 0，其他 0
- **预览**：

![吊顶高度](layers/29_吊顶高度.png)

### 30. `DIM_LEAD`

- **含义**：引出标注
- **实体类型**：{"LINE":2,"LWPOLYLINE":1,"TEXT":1}
- **统计**：线 3，圆 0，弧 0，文字 1，块 0，点 0，其他 0
- **文字样例**："Start Point"
- **预览**：

![DIM_LEAD](layers/30_DIM_LEAD.png)

### 31. `H-DUCT-EQU$0$Cond`

- **含义**：暖通设备/风管块内部图层（多随块插入）
- **实体类型**：{"LWPOLYLINE":1}
- **统计**：线 3，圆 0，弧 0，文字 0，块 0，点 0，其他 0
- **预览**：

![H-DUCT-EQU$0$Cond](layers/31_H-DUCT-EQU_0_Cond.png)

### 32. `A-New area layout_t3$0$WALL_DIM-`

- **含义**：墙体相关尺寸标注
- **实体类型**：{"INSERT":2}
- **统计**：线 0，圆 0，弧 0，文字 0，块 2，点 0，其他 0
- **块名样例**：`A-New area layout_t3$0$A$Ca2da0303`, `A-New area layout_t3$0$A$C3246f720`
- **预览**：

![A-New area layout_t3$0$WALL_DIM-](layers/32_A-New_area_layout_t3_0_WALL_DIM-.png)

### 33. `DUCT-回风管`

- **含义**：回风管轮廓
- **实体类型**：{"LINE":2}
- **统计**：线 2，圆 0，弧 0，文字 0，块 0，点 0，其他 0
- **预览**：

![DUCT-回风管](layers/33_DUCT-回风管.png)

### 34. `H-DUCT-EQU$0$管件`

- **含义**：风管管件
- **实体类型**：{"LINE":2}
- **统计**：线 2，圆 0，弧 0，文字 0，块 0，点 0，其他 0
- **预览**：

![H-DUCT-EQU$0$管件](layers/34_H-DUCT-EQU_0_管件.png)

### 35. `H-FRES-DIMS`

- **含义**：新风 / 室外进风相关
- **实体类型**：{"TEXT":1,"LWPOLYLINE":1}
- **统计**：线 2，圆 0，弧 0，文字 1，块 0，点 0，其他 0
- **文字样例**："OA 500×400"
- **预览**：

![H-FRES-DIMS](layers/35_H-FRES-DIMS.png)

### 36. `吊顶图层`

- **含义**：吊顶平面（龙骨/板块/检修口等）
- **实体类型**：{"INSERT":1}
- **统计**：线 0，圆 0，弧 0，文字 0，块 1，点 0，其他 0
- **块名样例**：`A-SXRY-1-CEI-1-01-电池厂房1$0$LVL-KEY3`
- **预览**：

![吊顶图层](layers/36_吊顶图层.png)

### 37. `DUCT-新风中心线`

- **含义**：新风管中心线
- **实体类型**：{"LINE":1}
- **统计**：线 1，圆 0，弧 0，文字 0，块 0，点 0，其他 0
- **预览**：

![DUCT-新风中心线](layers/37_DUCT-新风中心线.png)

### 38. `H-DUCT-FG$0$H-DIMS-PORT-OA`

- **含义**：新风 / 室外进风相关
- **实体类型**：{"INSERT":1}
- **统计**：线 0，圆 0，弧 0，文字 0，块 1，点 0，其他 0
- **块名样例**：`*U324`
- **预览**：

![H-DUCT-FG$0$H-DIMS-PORT-OA](layers/38_H-DUCT-FG_0_H-DIMS-PORT-OA.png)

### 39. `A-New area layout    old_t3$0$AM_5`

- **含义**：建筑底图辅助线 / 定位点
- **实体类型**：{"DIMENSION":1}
- **统计**：线 0，圆 0，弧 0，文字 0，块 0，点 0，其他 1
- **预览**：

![A-New area layout    old_t3$0$AM_5](layers/39_A-New_area_layout_old_t3_0_AM_5.png)

### 40. `A-New area layout    old_t3$0$AXIS_TEXT`

- **含义**：暖通文字/标签图块
- **实体类型**：{"ATTRIB":12}
- **统计**：线 0，圆 0，弧 0，文字 0，块 0，点 0，其他 12
- **预览**：

![A-New area layout    old_t3$0$AXIS_TEXT](layers/40_A-New_area_layout_old_t3_0_AXIS_TEXT.png)

### 41. `A-New area layout    old_t3$0$PUB_DIM`

- **含义**：公共文字 / 标注
- **实体类型**：{"DIMENSION":1}
- **统计**：线 0，圆 0，弧 0，文字 0，块 0，点 0，其他 1
- **预览**：

![A-New area layout    old_t3$0$PUB_DIM](layers/41_A-New_area_layout_old_t3_0_PUB_DIM.png)

### 42. `A-New area layout_t3$0$AXIS_TEXT`

- **含义**：暖通文字/标签图块
- **实体类型**：{"ATTRIB":30}
- **统计**：线 0，圆 0，弧 0，文字 0，块 0，点 0，其他 30
- **预览**：

![A-New area layout_t3$0$AXIS_TEXT](layers/42_A-New_area_layout_t3_0_AXIS_TEXT.png)

### 43. `A-New area layout_t3$0$PUB_DIM`

- **含义**：公共文字 / 标注
- **实体类型**：{"DIMENSION":20}
- **统计**：线 0，圆 0，弧 0，文字 0，块 0，点 0，其他 20
- **预览**：

![A-New area layout_t3$0$PUB_DIM](layers/43_A-New_area_layout_t3_0_PUB_DIM.png)

### 44. `A-SXRY-1-CEI-1-01-电池厂房1$0$key`

- **含义**：吊顶平面（龙骨/板块/检修口等）
- **实体类型**：{"ATTRIB":2}
- **统计**：线 0，圆 0，弧 0，文字 0，块 0，点 0，其他 2
- **预览**：

![A-SXRY-1-CEI-1-01-电池厂房1$0$key](layers/44_A-SXRY-1-CEI-1-01-电池厂房1_0_key.png)

### 45. `Defpoints`

- **含义**：AutoCAD Defpoints（不打印）
- **实体类型**：{}
- **统计**：线 0，圆 0，弧 0，文字 0，块 0，点 0，其他 0
- **预览**：

![Defpoints](layers/45_Defpoints.png)

### 46. `G-ANNO-TEXT`

- **含义**：暖通文字/标签图块
- **实体类型**：{"TEXT":4}
- **统计**：线 0，圆 0，弧 0，文字 4，块 0，点 0，其他 0
- **文字样例**："50mm thickness 2200*1000mm Rockwool Sandwich Panel", "RAC", "Return Air Chase", "50mm thickness Rockwool Sandwich Partition"
- **预览**：

![G-ANNO-TEXT](layers/46_G-ANNO-TEXT.png)

### 47. `H-DUCT-EQU$0$01`

- **含义**：暖通设备/风管块内部图层（多随块插入）
- **实体类型**：{}
- **统计**：线 0，圆 0，弧 0，文字 0，块 0，点 0，其他 0
- **预览**：

![H-DUCT-EQU$0$01](layers/47_H-DUCT-EQU_0_01.png)

### 48. `H-DUCT-EQU$0$04`

- **含义**：暖通设备/风管块内部图层（多随块插入）
- **实体类型**：{}
- **统计**：线 0，圆 0，弧 0，文字 0，块 0，点 0，其他 0
- **预览**：

![H-DUCT-EQU$0$04](layers/48_H-DUCT-EQU_0_04.png)

### 49. `H-DUCT-EQU$0$05`

- **含义**：暖通设备/风管块内部图层（多随块插入）
- **实体类型**：{}
- **统计**：线 0，圆 0，弧 0，文字 0，块 0，点 0，其他 0
- **预览**：

![H-DUCT-EQU$0$05](layers/49_H-DUCT-EQU_0_05.png)

### 50. `H-DUCT-EQU$0$06`

- **含义**：暖通设备/风管块内部图层（多随块插入）
- **实体类型**：{}
- **统计**：线 0，圆 0，弧 0，文字 0，块 0，点 0，其他 0
- **预览**：

![H-DUCT-EQU$0$06](layers/50_H-DUCT-EQU_0_06.png)

### 51. `H-DUCT-EQU$0$粗实线层`

- **含义**：暖通设备/风管块内部图层（多随块插入）
- **实体类型**：{}
- **统计**：线 0，圆 0，弧 0，文字 0，块 0，点 0，其他 0
- **预览**：

![H-DUCT-EQU$0$粗实线层](layers/51_H-DUCT-EQU_0_粗实线层.png)

### 52. `H-DUCT-EQU$0$轮廓线`

- **含义**：暖通设备/风管块内部图层（多随块插入）
- **实体类型**：{}
- **统计**：线 0，圆 0，弧 0，文字 0，块 0，点 0，其他 0
- **预览**：

![H-DUCT-EQU$0$轮廓线](layers/52_H-DUCT-EQU_0_轮廓线.png)

### 53. `H-DUCT-EQU$0$剖面线`

- **含义**：暖通设备/风管块内部图层（多随块插入）
- **实体类型**：{}
- **统计**：线 0，圆 0，弧 0，文字 0，块 0，点 0，其他 0
- **预览**：

![H-DUCT-EQU$0$剖面线](layers/53_H-DUCT-EQU_0_剖面线.png)

### 54. `H-DUCT-EQU$0$细实线`

- **含义**：暖通设备/风管块内部图层（多随块插入）
- **实体类型**：{}
- **统计**：线 0，圆 0，弧 0，文字 0，块 0，点 0，其他 0
- **预览**：

![H-DUCT-EQU$0$细实线](layers/54_H-DUCT-EQU_0_细实线.png)

### 55. `H-DUCT-EQU$0$虚实线`

- **含义**：暖通设备/风管块内部图层（多随块插入）
- **实体类型**：{}
- **统计**：线 0，圆 0，弧 0，文字 0，块 0，点 0，其他 0
- **预览**：

![H-DUCT-EQU$0$虚实线](layers/55_H-DUCT-EQU_0_虚实线.png)

### 56. `H-DUCT-EQU$0$虚线层`

- **含义**：暖通设备/风管块内部图层（多随块插入）
- **实体类型**：{}
- **统计**：线 0，圆 0，弧 0，文字 0，块 0，点 0，其他 0
- **预览**：

![H-DUCT-EQU$0$虚线层](layers/56_H-DUCT-EQU_0_虚线层.png)

### 57. `H-DUCT-EQU$0$中心线层`

- **含义**：设备/风管中心线
- **实体类型**：{}
- **统计**：线 0，圆 0，弧 0，文字 0，块 0，点 0，其他 0
- **预览**：

![H-DUCT-EQU$0$中心线层](layers/57_H-DUCT-EQU_0_中心线层.png)

### 58. `H-DUCT-EQU$0$COMP5_20150806095832`

- **含义**：暖通设备/风管块内部图层（多随块插入）
- **实体类型**：{}
- **统计**：线 0，圆 0，弧 0，文字 0，块 0，点 0，其他 0
- **预览**：

![H-DUCT-EQU$0$COMP5_20150806095832](layers/58_H-DUCT-EQU_0_COMP5_20150806095832.png)

### 59. `H-DUCT-EQU$0$H-Ngcl-201-EQU-1-01$0$H-提电气条件`

- **含义**：提电气条件图层（配合专业）
- **实体类型**：{"TEXT":2,"MTEXT":1}
- **统计**：线 0，圆 0，弧 0，文字 3，块 0，点 0，其他 0
- **文字样例**："A-2F,Upper Steel Platform,Height≥6.2m", "A-1F,Lower Steel Platform,Height≥3.2m", "B-1F Steel Platform, Height shall not exceed that of A-1F Steel Platform ;  It is preferred to be at the same elevation"
- **预览**：

![H-DUCT-EQU$0$H-Ngcl-201-EQU-1-01$0$H-提电气条件](layers/59_H-DUCT-EQU_0_H-Ngcl-201-EQU-1-01_0_H-提电气条件.png)

### 60. `H-DUCT-EQU$0$Text`

- **含义**：暖通文字/标签图块
- **实体类型**：{"MTEXT":2}
- **统计**：线 0，圆 0，弧 0，文字 2，块 0，点 0，其他 0
- **文字样例**："冷凝器", "冷凝器"
- **预览**：

![H-DUCT-EQU$0$Text](layers/60_H-DUCT-EQU_0_Text.png)
