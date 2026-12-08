import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { VfItem } from "@/lib/vf/types";
import {
  getDuctReducerSpec,
  isDuctReducerItem,
} from "@/lib/vf/ducts";

let linenMap: THREE.Texture | null = null;
function getLinenMap(): THREE.Texture {
  if (!linenMap) {
    linenMap = new THREE.TextureLoader().load("/textures/fabric-linen/color.jpg");
    linenMap.wrapS = THREE.RepeatWrapping;
    linenMap.wrapT = THREE.RepeatWrapping;
    linenMap.repeat.set(2, 2);
    linenMap.colorSpace = THREE.SRGBColorSpace;
  }
  return linenMap;
}

function makeMaterial(
  color: string,
  roughness: number,
  metalness = 0.02
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

/**
 * 参数化矩形风管变径。
 * 局部 X 为风管轴线，Y 为断面高度，Z 为断面宽度。
 */
export function createDuctReducerGroup(item: VfItem): THREE.Group {
  const group = new THREE.Group();
  group.position.set(item.x, 0.015 + (item.elevation ?? 0), item.y);
  group.rotation.y = item.rotation;
  group.userData.kind = "furniture";
  group.userData.itemId = item.id;
  group.userData.assetId = item.assetId;

  const spec = getDuctReducerSpec(item);
  const metal = makeMaterial(item.color || "#c9ccd1", 0.32, 0.86);
  metal.side = THREE.DoubleSide;
  const edge = makeMaterial(item.accent || "#6c737b", 0.4, 0.78);

  const addBox = (
    dx: number,
    dy: number,
    dz: number,
    x: number,
    y: number,
    z: number,
    material: THREE.Material
  ) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(dx, dy, dz), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  };

  const addQuad = (
    points: Array<[number, number, number]>,
    material: THREE.Material
  ) => {
    const positions = new Float32Array(points.flat());
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.BufferAttribute(positions, 3)
    );
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  };

  const x1 = -spec.length / 2;
  const x2 = spec.length / 2;
  const inletY = spec.heightShift;
  const inletZ = spec.widthShift;
  const outletY = spec.heightShift + spec.offsetHeight;
  const outletZ = spec.widthShift + spec.offsetWidth;
  const inH = spec.inletHeight / 2;
  const inW = spec.inletWidth / 2;
  const outH = spec.outletHeight / 2;
  const outW = spec.outletWidth / 2;

  const i00: [number, number, number] = [x1, inletY - inH, inletZ - inW];
  const i10: [number, number, number] = [x1, inletY - inH, inletZ + inW];
  const i11: [number, number, number] = [x1, inletY + inH, inletZ + inW];
  const i01: [number, number, number] = [x1, inletY + inH, inletZ - inW];
  const o00: [number, number, number] = [x2, outletY - outH, outletZ - outW];
  const o10: [number, number, number] = [x2, outletY - outH, outletZ + outW];
  const o11: [number, number, number] = [x2, outletY + outH, outletZ + outW];
  const o01: [number, number, number] = [x2, outletY + outH, outletZ - outW];

  // 四块梯形侧板；两端保持开口。
  addQuad([i00, o00, o10, i10], metal); // 底板
  addQuad([i01, i11, o11, o01], metal); // 顶板
  addQuad([i00, i01, o01, o00], metal); // 左板
  addQuad([i10, o10, o11, i11], metal); // 右板

  const addFlange = (
    x: number,
    width: number,
    height: number,
    centerZ: number,
    centerY: number
  ) => {
    const bar = Math.min(3, Math.max(1.4, Math.min(width, height) * 0.06));
    const depth = 2.2;
    addBox(depth, bar, width + bar, x, centerY + height / 2, centerZ, edge);
    addBox(depth, bar, width + bar, x, centerY - height / 2, centerZ, edge);
    addBox(depth, height, bar, x, centerY, centerZ + width / 2, edge);
    addBox(depth, height, bar, x, centerY, centerZ - width / 2, edge);
  };

  addFlange(x1, spec.inletWidth, spec.inletHeight, inletZ, inletY);
  addFlange(x2, spec.outletWidth, spec.outletHeight, outletZ, outletY);

  return group;
}

export function createFurnitureGroup(item: VfItem): THREE.Group {
  if (isDuctReducerItem(item)) {
    return createDuctReducerGroup(item);
  }

  const group = new THREE.Group();
  group.position.set(item.x, 0.015 + (item.elevation ?? 0), item.y);
  group.rotation.y = item.rotation;
  group.userData.kind = "furniture";
  group.userData.itemId = item.id;

  const { width: w, depth: d, height: h } = item;
  const body = makeMaterial(item.color, 0.86);
  const accent = makeMaterial(item.accent, 0.7);
  const dark = makeMaterial("#2c3037", 0.55, 0.35);
  const cushion = new THREE.MeshStandardMaterial({
    color: "#e8e2d7",
    roughness: 0.95,
    metalness: 0,
    map: getLinenMap(),
  });
  const metal = makeMaterial("#c9ccd1", 0.32, 0.85);

  const addBox = (
    bw: number,
    bh: number,
    bd: number,
    x: number,
    y: number,
    z: number,
    material: THREE.Material
  ) => {
    if (bw <= 0 || bh <= 0 || bd <= 0) return;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  };

  const addCylinder = (
    radius: number,
    height: number,
    x: number,
    y: number,
    z: number,
    material: THREE.Material
  ) => {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, height, 16),
      material
    );
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  };

  const addRoundedBox = (
    bw: number,
    bh: number,
    bd: number,
    x: number,
    y: number,
    z: number,
    material: THREE.Material,
    radius = 2,
    rotation?: [number, number, number]
  ) => {
    if (bw <= 0 || bh <= 0 || bd <= 0) return;
    const maxRadius = Math.max(
      0.05,
      Math.min(bw, bh, bd) / 2 - 0.01
    );
    const mesh = new THREE.Mesh(
      new RoundedBoxGeometry(bw, bh, bd, 3, Math.min(radius, maxRadius)),
      material
    );
    mesh.position.set(x, y, z);
    if (rotation) mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  };

  const addBar = (
    length: number,
    radius: number,
    x: number,
    y: number,
    z: number,
    material: THREE.Material,
    axis: "x" | "z"
  ) => {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, length, 16),
      material
    );
    mesh.rotation[axis === "x" ? "z" : "x"] = Math.PI / 2;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  };

  const addLegs = (legHeight: number, inset = 4, radius = 1.6) => {
    const lx = Math.max(1, w / 2 - inset);
    const lz = Math.max(1, d / 2 - inset);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        addCylinder(radius, legHeight, sx * lx, legHeight / 2, sz * lz, dark);
      }
    }
  };

  const addSphere = (
    radius: number,
    x: number,
    y: number,
    z: number,
    material: THREE.Material,
    scaleY = 1
  ) => {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 16, 12),
      material
    );
    mesh.position.set(x, y, z);
    mesh.scale.y = scaleY;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  };

  const addCabinetFronts = (options: {
    bottomY: number;
    height: number;
    frontZ: number;
    doors: number;
    drawers: number;
    width?: number;
  }) => {
    const frontWidth = options.width ?? w;
    const doorCount = Math.max(
      0,
      Math.min(6, Math.round(options.doors))
    );
    const drawerCount = Math.max(
      0,
      Math.min(4, Math.round(options.drawers))
    );
    const gap = 1.5;
    const drawerHeight =
      drawerCount > 0
        ? Math.max(5, Math.min(22, options.height * 0.3))
        : 0;
    const doorHeight = Math.max(
      4,
      options.height - drawerHeight - (drawerCount > 0 ? gap : 0)
    );
    if (doorCount > 0) {
      const doorWidth = Math.max(
        2,
        (frontWidth - (doorCount + 1) * gap) / doorCount
      );
      for (let index = 0; index < doorCount; index += 1) {
        const x =
          -frontWidth / 2 +
          gap +
          doorWidth / 2 +
          index * (doorWidth + gap);
        const y =
          options.bottomY +
          drawerHeight +
          (drawerCount > 0 ? gap : 0) +
          doorHeight / 2;
        addBox(doorWidth, doorHeight, 1.2, x, y, options.frontZ, accent);
        addBox(
          1.2,
          8,
          1.2,
          x + doorWidth / 2 - 2,
          y,
          options.frontZ + 0.9,
          metal
        );
      }
    }
    if (drawerCount > 0) {
      const drawerWidth = Math.max(
        2,
        (frontWidth - (drawerCount + 1) * gap) / drawerCount
      );
      for (let index = 0; index < drawerCount; index += 1) {
        const x =
          -frontWidth / 2 +
          gap +
          drawerWidth / 2 +
          index * (drawerWidth + gap);
        const y = options.bottomY + drawerHeight / 2;
        addBox(drawerWidth, drawerHeight, 1.2, x, y, options.frontZ, accent);
        addBox(
          Math.max(4, drawerWidth * 0.4),
          1.2,
          1.2,
          x,
          options.bottomY + drawerHeight - 3,
          options.frontZ + 0.9,
          metal
        );
      }
    }
  };

  switch (item.catalogId) {
    case "sofa":
    case "armchair": {
      const single = item.catalogId === "armchair";
      const legH = Math.min(8, Math.max(4, h * 0.08));
      const baseH = Math.max(12, h * 0.26);
      const armW = Math.min(13, Math.max(7, w * 0.085));
      const backD = Math.max(7, d * 0.2);
      const seatY = legH + baseH;
      const seatCount = single ? 1 : 3;
      const cushionH = Math.max(4, h * 0.14);
      const seatW = w - armW * 2 - 6;
      const cushionW = seatW / seatCount - 2;
      addBox(w, baseH, d, 0, legH + baseH / 2, 0, body);
      addBox(w, h - legH, backD, 0, (legH + h) / 2, -d / 2 + backD / 2, body);
      for (const sign of [-1, 1]) {
        addRoundedBox(
          armW,
          h * 0.58,
          d * 0.96,
          sign * (w / 2 - armW / 2),
          legH + (h * 0.58) / 2,
          0,
          body,
          3
        );
        addBar(
          d * 0.96,
          armW * 0.42,
          sign * (w / 2 - armW / 2),
          legH + h * 0.58,
          0,
          body,
          "z"
        );
      }
      for (let index = 0; index < seatCount; index += 1) {
        const x = -seatW / 2 + cushionW / 2 + 1 + index * (cushionW + 2);
        addRoundedBox(
          cushionW,
          cushionH,
          d - backD - 1,
          x,
          seatY + cushionH / 2,
          backD / 2 + 0.5,
          cushion,
          2.5
        );
        addRoundedBox(
          cushionW,
          Math.max(5, h * 0.3),
          5,
          x,
          seatY + cushionH + h * 0.13,
          -d / 2 + backD + 2.5,
          cushion,
          2
        );
      }
      const pillowW = single ? Math.min(26, w * 0.45) : 22;
      for (const sign of single ? [0] : [-1, 1]) {
        addRoundedBox(
          pillowW,
          22,
          7,
          sign * (w / 2 - armW - pillowW / 2 - 3),
          seatY + cushionH + 11,
          -d / 2 + backD + 10,
          accent,
          3
        );
      }
      addLegs(legH, 5, 1.7);
      break;
    }
    case "coffee-table":
    case "dining-table": {
      const isCoffee = item.catalogId === "coffee-table";
      const topThickness = Math.max(2, h * 0.1);
      addRoundedBox(w, topThickness, d, 0, h - topThickness / 2, 0, accent, 1.2);
      const legH = h - topThickness;
      const inset = isCoffee ? 6 : 5;
      const lx = Math.max(2, w / 2 - inset);
      const lz = Math.max(2, d / 2 - inset);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          addBox(3, legH, 3, sx * lx, legH / 2, sz * lz, accent);
        }
      }
      addBox(
        w - 10,
        Math.max(3, h * 0.08),
        d - 10,
        0,
        h - topThickness - Math.max(3, h * 0.08) / 2,
        0,
        accent
      );
      if (isCoffee) {
        addBox(w - 16, 2.5, d - 16, 0, h * 0.34, 0, body);
        addBox(20, 3, 14, -w * 0.16, h + 1.5, 0, dark);
        addBox(17, 2.5, 12, -w * 0.16, h + 4.2, 0, cushion);
        const bowl = new THREE.Mesh(
          new THREE.CylinderGeometry(6, 4.5, 3, 20),
          accent
        );
        bowl.position.set(w * 0.2, h + 1.5, 0);
        bowl.castShadow = true;
        bowl.receiveShadow = true;
        group.add(bowl);
      } else {
        addBox(26, 4, 14, 0, h + 2, 0, cushion);
        addBox(22, 2.5, 11, 0, h + 5.2, 0, dark);
      }
      break;
    }
    case "chair": {
      const seatH = h * 0.48;
      const backH = h - seatH;
      addBox(w, 4, d, 0, seatH, 0, body);
      addRoundedBox(w - 4, 3.5, d - 6, 0, seatH + 3.5, 0, cushion, 1.5);
      addBox(w, backH, 4, 0, seatH + backH / 2, -d / 2 + 2.5, body);
      addRoundedBox(
        w - 6,
        backH * 0.72,
        2.5,
        0,
        seatH + backH * 0.52,
        -d / 2 + 4.5,
        cushion,
        1.2
      );
      const legH = seatH - 2;
      const lx = Math.max(1.5, w / 2 - 3);
      const lz = Math.max(1.5, d / 2 - 3);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          addBox(2.2, legH, 2.2, sx * lx, legH / 2, sz * lz, dark);
        }
      }
      break;
    }
    case "cabinet": {
      addBox(w, h, d, 0, h / 2, 0, body);
      addBox(w - 6, 4, d - 4, 0, 2, 0, dark);
      addCabinetFronts({
        bottomY: 4,
        height: h - 8,
        frontZ: d / 2 + 0.7,
        doors: item.params?.doors ?? 2,
        drawers: item.params?.drawers ?? 0,
      });
      break;
    }
    case "bed": {
      const legH = Math.min(7, h * 0.06);
      const frameH = h * 0.22;
      const mattressH = h * 0.16;
      const mattressY = legH + frameH + mattressH / 2;
      addBox(w, frameH, d, 0, legH + frameH / 2, 0, accent);
      addLegs(legH, 8, 2);
      addRoundedBox(w - 8, mattressH, d - 10, 0, mattressY, 0, cushion, 4);
      const mattressTop = mattressY + mattressH / 2;
      const duvetH = Math.max(7, h * 0.075);
      addRoundedBox(
        w - 6,
        duvetH,
        d * 0.62,
        0,
        mattressTop + duvetH / 2,
        d * 0.12,
        body,
        4
      );
      addRoundedBox(
        w - 4,
        15,
        4,
        0,
        mattressTop - 1,
        d / 2 - 2,
        body,
        2
      );
      for (const sign of [-1, 1]) {
        addRoundedBox(
          4,
          16,
          d * 0.56,
          sign * (w / 2 - 3),
          mattressTop - 1,
          d * 0.12,
          body,
          2
        );
      }
      addRoundedBox(
        w - 10,
        3.5,
        20,
        0,
        mattressTop + duvetH + 1.5,
        -d / 2 + 44,
        cushion,
        1.5
      );
      addRoundedBox(
        w - 14,
        6,
        d * 0.2,
        0,
        mattressTop + duvetH + 3,
        d * 0.23,
        accent,
        2
      );
      addRoundedBox(w, h, 7, 0, h / 2, -d / 2 + 3.5, accent, 3);
      addRoundedBox(w - 8, h * 0.72, 3, 0, h * 0.5, -d / 2 + 7.5, body, 2);
      const pillowW = (w - 38) / 2;
      const pillowH = Math.max(18, h * 0.2);
      for (const sign of [-1, 1]) {
        addRoundedBox(
          pillowW,
          pillowH,
          16,
          sign * (pillowW / 2 + 8),
          mattressTop + pillowH / 2 + 2,
          -d / 2 + 23,
          cushion,
          4,
          [-0.16, 0, 0]
        );
        addRoundedBox(
          pillowW * 0.5,
          pillowH * 0.75,
          10,
          sign * (pillowW * 0.3 + 8),
          mattressTop + pillowH * 0.4,
          -d / 2 + 37,
          accent,
          3,
          [-0.2, 0, sign * 0.1]
        );
      }
      break;
    }
    case "wardrobe": {
      addBox(w, h, d, 0, h / 2, 0, body);
      addBox(w - 8, 5, d - 4, 0, 2.5, 0, dark);
      addCabinetFronts({
        bottomY: 5,
        height: h - 10,
        frontZ: d / 2 + 0.8,
        doors: item.params?.doors ?? 2,
        drawers: item.params?.drawers ?? 0,
      });
      addBox(w + 2, 3, d + 2, 0, h + 1.5, 0, accent);
      break;
    }
    case "tv-cabinet": {
      const cabinetH = Math.max(8, h * 0.72);
      const legH = Math.max(2, h - cabinetH);
      addBox(w, cabinetH, d, 0, legH + cabinetH / 2, 0, body);
      addBox(w + 2, 3, d + 2, 0, legH + cabinetH + 1.5, 0, accent);
      addCabinetFronts({
        bottomY: legH + 2,
        height: cabinetH - 4,
        frontZ: d / 2 + 0.7,
        doors: item.params?.doors ?? 2,
        drawers: item.params?.drawers ?? 1,
      });
      addLegs(legH, 5, 1.4);
      const tvW = Math.min(w * 0.72, 150);
      const tvH = Math.min(86, Math.max(48, tvW * 0.58));
      const top = legH + cabinetH + 3;
      const screen = makeMaterial("#0b0e12", 0.22, 0.15);
      addBox(18, 3, 12, 0, top + 1.5, 0, dark);
      addBox(4, 10, 4, 0, top + 8, 0, dark);
      addBox(tvW, tvH, 3, 0, top + 12 + tvH / 2, 0, dark);
      addBox(tvW - 3, tvH - 3, 1, 0, top + 12 + tvH / 2, 2, screen);
      addBox(tvW * 0.62, 2.5, 4, 0, top + 3, d / 2 - 4, dark);
      break;
    }
    case "sideboard": {
      const cabinetH = Math.max(8, h * 0.78);
      const legH = Math.max(2, h - cabinetH);
      addBox(w, cabinetH, d, 0, legH + cabinetH / 2, 0, body);
      addBox(w + 2, 3, d + 2, 0, legH + cabinetH + 1.5, 0, accent);
      addCabinetFronts({
        bottomY: legH + 2,
        height: cabinetH - 4,
        frontZ: d / 2 + 0.7,
        doors: item.params?.doors ?? 2,
        drawers: item.params?.drawers ?? 1,
      });
      addLegs(legH, 5, 1.5);
      addBox(18, 3, 10, -w * 0.18, h + 1.5, 0, dark);
      addBox(14, 10, 8, -w * 0.18, h + 7, 0, cushion);
      break;
    }
    case "desk": {
      const topThickness = Math.max(3, h * 0.06);
      addBox(w, topThickness, d, 0, h - topThickness / 2, 0, body);
      addBox(w - 8, 10, 1.4, 0, h - topThickness - 5, d / 2 - 2, accent);
      addBox(w * 0.32, Math.max(12, h * 0.24), d - 8, w * 0.28, h - topThickness - Math.max(12, h * 0.24) / 2, 0, body);
      for (let index = 0; index < 2; index += 1) {
        addBox(
          w * 0.26,
          Math.max(3, h * 0.055),
          1.2,
          w * 0.28,
          h - topThickness - 6 - index * Math.max(6, h * 0.08),
          d / 2 - 3.6,
          accent
        );
      }
      addLegs(h - topThickness, 5, 1.8);
      break;
    }
    case "rug": {
      const rugH = Math.max(0.8, h);
      addBox(w, rugH, d, 0, rugH / 2, 0, body);
      const border = Math.max(2, Math.min(w, d) * 0.04);
      for (const sign of [-1, 1]) {
        addBox(
          w,
          rugH + 0.2,
          border,
          0,
          rugH / 2 + 0.15,
          sign * (d / 2 - border / 2),
          accent
        );
        addBox(
          border,
          rugH + 0.2,
          d,
          sign * (w / 2 - border / 2),
          rugH / 2 + 0.15,
          0,
          accent
        );
      }
      break;
    }
    case "plant": {
      const potH = Math.max(7, h * 0.2);
      const potR = Math.max(4, w * 0.27);
      addCylinder(potR, potH, 0, potH / 2, 0, accent);
      addCylinder(potR * 1.06, 1.8, 0, potH - 0.4, 0, accent);
      addCylinder(potR * 0.82, 0.6, 0, potH - 2, 0, dark);
      addCylinder(1.1, h * 0.52, 0, potH + h * 0.23, 0, dark);
      const leafMaterial = makeMaterial(item.color, 0.86);
      const leafGeo = new THREE.SphereGeometry(1, 12, 8);
      const leaves = [
        [0, 0.93, 0, 0.34, 0.22, 0.12],
        [-0.3, 0.78, 0.12, 0.24, 0.3, 0.1],
        [0.3, 0.82, -0.1, 0.25, 0.28, 0.11],
        [-0.2, 0.62, -0.24, 0.2, 0.25, 0.09],
        [0.24, 0.6, 0.24, 0.23, 0.24, 0.1],
        [-0.34, 0.52, 0.2, 0.18, 0.22, 0.08],
        [0.34, 0.48, -0.2, 0.18, 0.2, 0.08],
      ];
      for (const [x, y, z, sx, sy, sz] of leaves) {
        const leaf = new THREE.Mesh(leafGeo, leafMaterial);
        leaf.position.set(x * w, potH + (h - potH) * y, z * d);
        leaf.scale.set(sx * w, sy * h * 0.25, sz * d);
        leaf.rotation.z = x * 0.5;
        leaf.rotation.x = z * 0.6;
        leaf.castShadow = true;
        leaf.receiveShadow = true;
        group.add(leaf);
      }
      break;
    }
    case "column": {
      addBox(w, h, d, 0, h / 2, 0, body);
      addBox(w + 2, 2, d + 2, 0, 1, 0, accent);
      addBox(w + 2, 2, d + 2, 0, h - 1, 0, accent);
      break;
    }
    case "beam": {
      addBox(w, h, d, 0, h / 2, 0, body);
      addBox(w, 2, d + 1, 0, 1, 0, accent);
      addBox(w, 2, d + 1, 0, h - 1, 0, accent);
      break;
    }
    case "stairs": {
      const steps = Math.max(3, Math.min(30, Math.round(item.params?.steps ?? 14)));
      const stepHeight = h / steps;
      const stepDepth = d / steps;
      for (let index = 0; index < steps; index += 1) {
        const height = stepHeight * (index + 1);
        addBox(
          w,
          height,
          stepDepth,
          0,
          height / 2,
          -d / 2 + stepDepth * (index + 0.5),
          body
        );
      }
      for (const side of [-1, 1]) {
        addBox(2, h * 0.9, 2, side * (w / 2 - 2), h * 0.45, -d / 2 + 6, metal);
        addBox(2, 2, d * 0.85, side * (w / 2 - 2), h * 0.9, 0, metal);
      }
      break;
    }
    case "screen": {
      const holeW = Math.max(
        0,
        Math.min(w - 2, item.params?.holeWidth ?? 80)
      );
      const holeH = Math.max(
        0,
        Math.min(h - 2, item.params?.holeHeight ?? 120)
      );
      const offset = Math.max(
        0,
        Math.min(h - 2, item.params?.holeOffset ?? 50)
      );
      const hasHole =
        holeW > 2 && holeH > 2 && offset + holeH < h - 2;
      if (!hasHole) {
        addBox(w, h, d, 0, h / 2, 0, body);
        break;
      }
      const sideWidth = Math.max(1, (w - holeW) / 2);
      const bottomHeight = offset;
      const topHeight = Math.max(0, h - offset - holeH);
      addBox(sideWidth, h, d, -(holeW / 2 + sideWidth / 2), h / 2, 0, body);
      addBox(sideWidth, h, d, holeW / 2 + sideWidth / 2, h / 2, 0, body);
      if (bottomHeight > 0) {
        addBox(holeW, bottomHeight, d, 0, bottomHeight / 2, 0, body);
      }
      if (topHeight > 0) {
        addBox(
          holeW,
          topHeight,
          d,
          0,
          offset + holeH + topHeight / 2,
          0,
          body
        );
      }
      addBox(holeW + 4, 2, d + 2, 0, offset, 0, accent);
      addBox(holeW + 4, 2, d + 2, 0, offset + holeH, 0, accent);
      addBox(2, holeH, d + 2, -holeW / 2, offset + holeH / 2, 0, accent);
      addBox(2, holeH, d + 2, holeW / 2, offset + holeH / 2, 0, accent);
      break;
    }
    case "floor-lamp": {
      addCylinder(Math.max(5, w * 0.22), 3, 0, 1.5, 0, dark);
      addCylinder(1.2, h - 22, 0, 3 + (h - 22) / 2, 0, metal);
      const shade = new THREE.Mesh(
        new THREE.CylinderGeometry(
          Math.max(5, w * 0.22),
          Math.max(8, w * 0.32),
          20,
          20,
          1,
          true
        ),
        new THREE.MeshStandardMaterial({
          color: item.color,
          roughness: 0.88,
          metalness: 0,
          map: getLinenMap(),
          emissive: new THREE.Color(item.accent),
          emissiveIntensity: 0.22,
          side: THREE.DoubleSide,
        })
      );
      shade.position.set(0, h - 10, 0);
      shade.castShadow = true;
      group.add(shade);
      break;
    }
    default: {
      addBox(w, h, d, 0, h / 2, 0, body);
      break;
    }
  }

  return group;
}
