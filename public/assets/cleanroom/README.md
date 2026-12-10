# 桃瑶洁净室 部件库

由 `E:\洁净室图片` 的 19 个部件子目录整理建模，使用 Blender 5.2 生成。`20_非部件资料` 未纳入部件库。

- 24 个 GLB 资产 / 19 个部件类别
- 512×512 缩略图
- 模型单位为米；`manifest.json` 中尺寸为毫米
- PBR 材质：镀锌钢/不锈钢/铝型材使用程序化拉丝 color + normal 贴图；白色喷塑使用细橘皮 color + normal；深灰金属/铜管使用法线细节；红/蓝织物使用织物法线；玻璃使用低粗糙度透明材质。所有网格带盒式 UV，贴图内嵌 GLB（512/256，24 个 GLB 总计约 17.3 MB）；缩略图为 512×512 透明背景 PNG。
- 参考照片只用于结构、比例和安装关系；文件名含“尺寸未标”的照片不作为实测毫米依据
- 参考照片不随本目录分发

## 资产

| 类别 | 资产 |
|---|---|
| 01 丝杆与吊装 | `cleanroom-01-screw-hanger` 丝杆吊装总成 |
| 02 铝型材 | `cleanroom-02-aluminum-frame` 铝型材框架 |
| 03 彩钢板 | `cleanroom-03-cleanroom-panel` 机制彩钢夹芯板 |
| 04 矩形风管直管 | `cleanroom-04-rect-duct` 矩形风管直管 |
| 05 风管变径 | `cleanroom-05-reducer-concentric`、`cleanroom-05-reducer-eccentric` |
| 06 风管法兰与螺栓 | `cleanroom-06-duct-flange` |
| 07 风管马蹄口 | `cleanroom-07-saddle-90`、`cleanroom-07-saddle-45` |
| 08 风阀 | `cleanroom-08-damper` |
| 09 风管弯头 | `cleanroom-09-elbow-90` |
| 10 高效过滤器 | `cleanroom-10-ffu` |
| 11 传递窗 | `cleanroom-11-pass-box` |
| 12 风淋室 | `cleanroom-12-air-shower` |
| 13 货淋室 | `cleanroom-13-cargo-shower` |
| 14 配电柜 | `cleanroom-14-electrical-cabinet` |
| 15 电动门 | `cleanroom-15-sliding-door`、`cleanroom-15-roller-door` |
| 16 回风过滤 | `cleanroom-16-return-grille` |
| 17 MAU/AHU | `cleanroom-17-ahu`、`cleanroom-17-outdoor-condenser` |
| 18 风管软连接 | `cleanroom-18-flex-straight`、`cleanroom-18-flex-bent` |
| 19 洁净观察窗 | `cleanroom-19-cleanroom-window` |

## 重要限制

- 这是**参数化方案模型**，不是可制造施工图。除参考图能确认的结构关系外，尺寸均采用通用设计参数。
- 07 马蹄口已按现场参考照片重制为矩形钣金件（大端法兰、斜接筒身、小端法兰与螺栓）；采用水平轴向：大端朝左（-X）、小端朝右（+X），两端法兰均在竖直平面内；45°/90° 表示端部偏移/斜接关系；11 传递窗仍没有已确认的整体实物参考，采用通用结构建模。
- 17 的 MAU/AHU 仅凭外观无法逐台确认功能段，模型名称保留“功能段待确认”；室外风冷冷凝设备单独成资产。
- 风管法兰螺栓、喷嘴、百叶等重复件是视觉表达，不替代五金表或加工图。
- 12 风淋室：每侧 5 排×2 列正圆风口，外圈为下沉安装座，中心为凸起的不锈钢球形喷嘴，球头端面设黑色出风孔；门扇配竖向长条拉手（双支座 + 安装底板）和门头表面闭门器（机身、端盖、摇臂、鞋板）。缩略图改为更正面视角以展示内部阵列。
- 彩钢板芯材、岩棉纤维、密封胶等不可见内部结构只做了简化表达。

## 文件

- `manifest.json`：资产清单、毫米尺寸、来源参考图文件名、限制说明
- `models/*.glb`：可直接导入 Three.js / VirtualFactory 的 GLB
- `thumbnails/*.png`：512×512 缩略图
- `preview.jpg`：资产总览

Blender 源文件保存于 `local-assets/cleanroom/blends/`，该目录默认不提交。
