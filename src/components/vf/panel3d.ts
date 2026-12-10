import * as THREE from "three";
import type { VfItem } from "@/lib/vf/types";
import {
  isInsideOpening,
  openingGridBounds,
  type PanelOpening,
} from "@/lib/vf/panelOpenings";

/**
 * 将彩钢板拆成若干块，真实留出观察窗/传递窗洞口。
 * 只用于 3D 渲染；项目数据仍保留整块彩钢板与窗/传递窗两个 Item。
 */
export function createPanelWithOpenings(
  item: VfItem,
  openings: PanelOpening[]
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(item.x, 0.04 + (item.elevation ?? 0), item.y);
  group.rotation.y = item.rotation;
  group.userData.kind = "furniture";
  group.userData.assetId = item.assetId;
  group.userData.itemId = item.id;

  const width = Math.max(1, item.width);
  const height = Math.max(1, item.height);
  const depth = Math.max(1, item.depth);
  const panelMaterial = new THREE.MeshStandardMaterial({
    color: "#eef1f3",
    roughness: 0.42,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const edgeMaterial = new THREE.MeshStandardMaterial({
    color: "#c7cdd3",
    roughness: 0.34,
    metalness: 0.5,
  });
  const { xs, zs } = openingGridBounds(width, height, openings);

  const addPanelBox = (
    boxWidth: number,
    boxHeight: number,
    x: number,
    z: number,
    material: THREE.Material,
    boxDepth = depth
  ) => {
    if (boxWidth <= 0.05 || boxHeight <= 0.05) return;
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(boxWidth, boxHeight, boxDepth),
      material
    );
    mesh.position.set(x, z, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.itemId = item.id;
    mesh.userData.assetId = item.assetId;
    group.add(mesh);
  };

  for (let xi = 0; xi < xs.length - 1; xi += 1) {
    for (let zi = 0; zi < zs.length - 1; zi += 1) {
      const x0 = xs[xi];
      const x1 = xs[xi + 1];
      const z0 = zs[zi];
      const z1 = zs[zi + 1];
      const cx = (x0 + x1) / 2;
      const cz = (z0 + z1) / 2;
      if (openings.some((opening) => isInsideOpening(opening, cx, cz))) {
        continue;
      }
      addPanelBox(x1 - x0, z1 - z0, cx, cz, panelMaterial);
    }
  }

  // 洞边铝收边，模拟彩钢板开洞后的包边。
  const trim = 0.012;
  for (const opening of openings) {
    const holeWidth = opening.x1 - opening.x0;
    const holeHeight = opening.z1 - opening.z0;
    const midX = (opening.x0 + opening.x1) / 2;
    const midZ = (opening.z0 + opening.z1) / 2;
    addPanelBox(holeWidth + trim * 2, trim, midX, opening.z0, edgeMaterial, depth + 0.006);
    addPanelBox(holeWidth + trim * 2, trim, midX, opening.z1, edgeMaterial, depth + 0.006);
    addPanelBox(trim, holeHeight, opening.x0, midZ, edgeMaterial, depth + 0.006);
    addPanelBox(trim, holeHeight, opening.x1, midZ, edgeMaterial, depth + 0.006);
  }

  // 外轮廓收边，保持与原彩钢板相近的视觉。
  addPanelBox(width + 0.02, 0.018, 0, height - 0.009, edgeMaterial, depth + 0.02);
  addPanelBox(width + 0.02, 0.018, 0, 0.009, edgeMaterial, depth + 0.02);
  addPanelBox(0.006, height, width / 2 - 0.003, height / 2, edgeMaterial, depth + 0.004);

  return group;
}
