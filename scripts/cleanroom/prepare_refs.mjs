import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const sourceRoot = "E:/洁净室图片";
const projectRoot = "E:/Projects/VirtualFactory";
const outputDir = path.join(projectRoot, "local-assets", "cleanroom", "refs");
await fs.mkdir(outputDir, { recursive: true });

const categories = [
  ["01_丝杆与吊装", ["全牙丝杆梁夹与螺母", "冲孔槽钢与连接件", "风管底部槽钢丝杆连接"]],
  ["02_铝型材", ["墙板与顶板拼接", "墙顶收边框架与风管"]],
  ["03_彩钢板", ["夹芯板企口折边截面", "双扇洁净门与观察窗", "四组低位回风格栅与观察窗"]],
  ["04_矩形风管直管", ["矩形直管端部", "法兰角部与螺栓孔"]],
  ["05_风管变径", ["多规格矩形过渡段_原042", "矩形大小头与吊装"]],
  ["06_风管法兰与螺栓", ["冲孔法兰条正视", "法兰角部与螺栓孔"]],
  ["07_风管马蹄口", []],
  ["08_风阀", ["手动多叶风阀整体", "多叶调节阀内部叶片"]],
  ["09_风管弯头", ["矩形九十度弯头正视", "矩形圆弧弯头侧视"]],
  ["10_高效过滤器", ["高效送风箱体正视", "高效送风口与顶板"]],
  ["11_传递窗", []],
  ["12_风淋室", ["单人风淋室正视", "通道式风淋喷嘴阵列"]],
  ["13_货淋室", ["货淋通道双端卷帘门", "货淋通道及蓝色卷帘门内部"]],
  ["14_配电柜", ["配电控制柜与货淋室", "空调箱体检修门及电控区域"]],
  ["15_电动门", ["双扇平移门与风淋设备_原003", "货淋通道双端卷帘门"]],
  ["16_回风过滤", ["四组低位回风格栅正视", "回风夹道滤网及边框"]],
  ["17_MAU与AHU", ["室外空调箱体与钢平台全景", "风冷设备顶部轴流风机"]],
  ["18_风管软连接", ["红色软接褶皱近景", "红色软接及法兰压条"]],
  ["19_洁净观察窗", ["彩钢板围护与观察窗", "四组低位回风格栅与观察窗"]],
];

const manifest = {};
for (const [category, keywords] of categories) {
  const dir = path.join(sourceRoot, category);
  const files = (await fs.readdir(dir)).filter((file) => /\.(jpe?g|png)$/i.test(file));
  const chosen = [];
  for (const keyword of keywords) {
    const match = files.find((file) => file.includes(keyword));
    if (match && !chosen.includes(match)) chosen.push(match);
  }
  for (const file of files) {
    if (chosen.length >= Math.max(2, keywords.length)) break;
    if (!chosen.includes(file)) chosen.push(file);
  }
  manifest[category] = [];
  for (let index = 0; index < chosen.length; index += 1) {
    const source = chosen[index];
    const stem = category.replace(/[\\/:*?"<>|]/g, "_");
    const out = path.join(outputDir, `${stem}_${String(index + 1).padStart(2, "0")}.jpg`);
    await sharp(path.join(dir, source))
      .rotate()
      .resize({ width: 1024, height: 1024, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 82, mozjpeg: true })
      .toFile(out);
    manifest[category].push({
      source,
      file: out,
    });
  }
}
await fs.writeFile(
  path.join(outputDir, "refs.json"),
  JSON.stringify(manifest, null, 2),
  "utf8"
);
console.log(`Prepared ${Object.values(manifest).flat().length} reference images.`);
