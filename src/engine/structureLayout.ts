import * as THREE from "three";
import { pointInPolygon } from "@/engine/geometry";
import type { PreviewMaterials } from "@/engine/previewMaterials";
import type { ProjectDocument } from "@/types/project";

type Pt = { x: number; y: number };

const EDGE_INSET = 500;
const FLANGE_W = 260;
const FLANGE_T = 26;
const WEB_T = 16;
const COL_DEPTH = 260;
const BEAM_H = 320;
const ROOF_THICK = 36;
const LED_R = 200;
const LED_T = 24;
/** 真实点光上限：过多会拖垮每帧着色 */
const MAX_POINT_LIGHTS = 8;

const sharedRodMat = new THREE.MeshStandardMaterial({
  color: 0x9aa0a6,
  metalness: 0.5,
  roughness: 0.45,
});

function roomPolys(doc: ProjectDocument): Pt[][] {
  const out: Pt[][] = [];
  for (const room of doc.rooms) {
    const pts = room.cornerIds
      .map((id) => doc.corners.find((c) => c.id === id))
      .filter((c): c is NonNullable<typeof c> => !!c)
      .map((c) => ({ x: c.x, y: c.y }));
    if (pts.length >= 3) out.push(pts);
  }
  return out;
}

function inAnyRoom(polys: Pt[][], x: number, y: number, inset = 0): boolean {
  for (const pts of polys) {
    if (!pointInPolygon(x, y, pts)) continue;
    if (inset <= 0) return true;
    let ok = true;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len2 = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / len2));
      const px = a.x + t * dx;
      const py = a.y + t * dy;
      if (Math.hypot(x - px, y - py) < inset) {
        ok = false;
        break;
      }
    }
    if (ok) return true;
  }
  return false;
}

function sceneBbox(polys: Pt[][]) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const pts of polys) {
    for (const p of pts) {
      minX = Math.min(minX, p.x);
      minY = Math.min(minY, p.y);
      maxX = Math.max(maxX, p.x);
      maxY = Math.max(maxY, p.y);
    }
  }
  return { minX, minY, maxX, maxY, w: maxX - minX, h: maxY - minY };
}

/** 大户型拉开柱距，控制网格规模 */
function gridSpacing(box: { w: number; h: number }) {
  const span = Math.max(box.w, box.h);
  if (span > 45000) return { col: 12000, sub: 0 };
  if (span > 28000) return { col: 9000, sub: 4500 };
  return { col: 6000, sub: 3000 };
}

function axisLines(
  min: number,
  max: number,
  inset: number,
  step: number
): number[] {
  const a = min + inset;
  const b = max - inset;
  if (b <= a) return [(min + max) / 2];
  const out: number[] = [];
  for (let v = a; v <= b + 1; v += step) out.push(v);
  if (out[out.length - 1] < b - step * 0.25) out.push(b);
  else out[out.length - 1] = b;
  return out;
}

function addHColumn(
  group: THREE.Group,
  x: number,
  z: number,
  height: number,
  mat: THREE.Material
) {
  const g = new THREE.Group();
  const fl = new THREE.Mesh(
    new THREE.BoxGeometry(FLANGE_W, height, FLANGE_T),
    mat
  );
  fl.position.set(0, height / 2, COL_DEPTH / 2 - FLANGE_T / 2);
  const fr = fl.clone();
  fr.position.z = -(COL_DEPTH / 2 - FLANGE_T / 2);
  const web = new THREE.Mesh(
    new THREE.BoxGeometry(WEB_T, height, COL_DEPTH - 2 * FLANGE_T),
    mat
  );
  web.position.set(0, height / 2, 0);
  g.add(fl, fr, web);
  g.position.set(x, 0, z);
  for (const c of g.children) {
    if (c instanceof THREE.Mesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  }
  group.add(g);
}

function addHBeam(
  group: THREE.Group,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  yCenter: number,
  mat: THREE.Material
) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  if (len < 200) return;
  const g = new THREE.Group();
  const top = new THREE.Mesh(
    new THREE.BoxGeometry(len, FLANGE_T, FLANGE_W),
    mat
  );
  top.position.y = BEAM_H / 2 - FLANGE_T / 2;
  const bot = top.clone();
  bot.position.y = -(BEAM_H / 2 - FLANGE_T / 2);
  const web = new THREE.Mesh(
    new THREE.BoxGeometry(len, BEAM_H - 2 * FLANGE_T, WEB_T),
    mat
  );
  g.add(top, bot, web);
  g.position.set((x0 + x1) / 2, yCenter, (z0 + z1) / 2);
  g.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
  for (const c of g.children) {
    if (c instanceof THREE.Mesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  }
  group.add(g);
}

function addRoofStrip(
  group: THREE.Group,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  width: number,
  y: number,
  mat: THREE.Material
) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  if (len < 100 || width < 80) return;
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(len, ROOF_THICK, width),
    mat
  );
  mesh.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
  mesh.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  group.add(mesh);
}

function addPendant(
  group: THREE.Group,
  x: number,
  z: number,
  y: number,
  ledMat: THREE.Material,
  withLight: boolean
) {
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(LED_R, LED_R, LED_T, 16),
    ledMat
  );
  disc.position.set(x, y, z);
  disc.castShadow = false;
  group.add(disc);

  for (const ox of [-70, 70]) {
    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(3, 3, 260, 5),
      sharedRodMat
    );
    rod.position.set(x + ox, y + 130, z);
    group.add(rod);
  }

  if (withLight) {
    const light = new THREE.PointLight(0xfff4e8, 2.2, 14000, 1.4);
    light.position.set(x, y - 50, z);
    light.castShadow = false;
    group.add(light);
  }
}

/**
 * 程序化钢构 + 蓝屋面 + 吊灯（仅 3D 视觉，不写入工程文档）。
 */
export function buildStructureGroup(
  doc: ProjectDocument,
  mats: PreviewMaterials
): THREE.Group {
  const group = new THREE.Group();
  group.name = "structure-preview";

  const polys = roomPolys(doc);
  if (!polys.length) return group;

  const box = sceneBbox(polys);
  const { col: colSpacing, sub: subSpacing } = gridSpacing(box);
  const wallH = doc.meta.wallHeight;
  const beamY = wallH - 180;
  const roofY = beamY + BEAM_H / 2 + ROOF_THICK / 2 + 16;
  const ledY = beamY - BEAM_H / 2 - 280;

  const xs = axisLines(box.minX, box.maxX, EDGE_INSET, colSpacing);
  const zs = axisLines(box.minY, box.maxY, EDGE_INSET, colSpacing);

  for (const x of xs) {
    for (const z of zs) {
      if (!inAnyRoom(polys, x, z, EDGE_INSET * 0.35)) continue;
      addHColumn(group, x, z, Math.max(800, beamY - BEAM_H / 2), mats.steel);
    }
  }

  for (const z of zs) {
    for (let i = 0; i < xs.length - 1; i++) {
      const x0 = xs[i];
      const x1 = xs[i + 1];
      if (!inAnyRoom(polys, (x0 + x1) / 2, z, 80)) continue;
      addHBeam(group, x0, z, x1, z, beamY, mats.steel);
    }
  }

  for (const x of xs) {
    for (let j = 0; j < zs.length - 1; j++) {
      const z0 = zs[j];
      const z1 = zs[j + 1];
      if (!inAnyRoom(polys, x, (z0 + z1) / 2, 80)) continue;
      addHBeam(group, x, z0, x, z1, beamY, mats.steel);
    }
  }

  if (subSpacing > 0) {
    for (let zi = 0; zi < zs.length - 1; zi++) {
      const z0 = zs[zi];
      const z1 = zs[zi + 1];
      for (let z = z0 + subSpacing; z < z1 - 250; z += subSpacing) {
        for (let i = 0; i < xs.length - 1; i++) {
          const x0 = xs[i];
          const x1 = xs[i + 1];
          if (!inAnyRoom(polys, (x0 + x1) / 2, z, 80)) continue;
          addHBeam(group, x0, z, x1, z, beamY, mats.steel);
        }
      }
    }
  }

  for (let zi = 0; zi < zs.length - 1; zi++) {
    const z0 = zs[zi];
    const z1 = zs[zi + 1];
    const zw = z1 - z0;
    for (let i = 0; i < xs.length - 1; i++) {
      const x0 = xs[i];
      const x1 = xs[i + 1];
      const mx = (x0 + x1) / 2;
      const mz = (z0 + z1) / 2;
      if (!inAnyRoom(polys, mx, mz, 120)) continue;
      addRoofStrip(group, x0, mz, x1, mz, zw * 0.96, roofY, mats.roof);
    }
  }

  type Bay = { x: number; z: number; d: number };
  const bays: Bay[] = [];
  const cx = (box.minX + box.maxX) / 2;
  const cz = (box.minY + box.maxY) / 2;
  for (let zi = 0; zi < zs.length - 1; zi++) {
    for (let i = 0; i < xs.length - 1; i++) {
      const x = (xs[i] + xs[i + 1]) / 2;
      const z = (zs[zi] + zs[zi + 1]) / 2;
      if (!inAnyRoom(polys, x, z, 600)) continue;
      bays.push({ x, z, d: Math.hypot(x - cx, z - cz) });
    }
  }
  bays.sort((a, b) => a.d - b.d);

  // 均匀抽样：最多 MAX 个带点光，其余仅自发光盘
  const lightStride = Math.max(1, Math.ceil(bays.length / MAX_POINT_LIGHTS));
  const lightSet = new Set<number>();
  for (let i = 0; i < bays.length; i += lightStride) {
    if (lightSet.size >= MAX_POINT_LIGHTS) break;
    lightSet.add(i);
  }

  bays.forEach((bay, i) => {
    addPendant(group, bay.x, bay.z, ledY, mats.led, lightSet.has(i));
  });

  return group;
}
