"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { CATALOG } from "@/catalog/items";
import { loadCatalogModel } from "@/engine/modelLoader";
import {
  resolvePreviewEnv,
  warmthColors,
} from "@/engine/previewEnv";
import {
  boostLedEmissive,
  darkenDuctMaterials,
  loadPreviewMaterials,
} from "@/engine/previewMaterials";
import { buildStructureGroup } from "@/engine/structureLayout";
import type { ProjectDocument } from "@/types/project";
import { useEditorStore } from "@/store/editor-store";

interface View3DProps {
  className?: string;
  variant?: "overview" | "camera";
}

/** 几何相关指纹；不含 previewEnv，避免调光时整场景重建 */
function sceneFingerprint(doc: ProjectDocument): string {
  return JSON.stringify({
    wallHeight: doc.meta.wallHeight,
    wallThickness: doc.meta.wallThickness,
    corners: doc.corners,
    walls: doc.walls,
    rooms: doc.rooms.map((r) => ({
      id: r.id,
      cornerIds: r.cornerIds,
    })),
    items: doc.items,
    cameraIds: doc.cameras.map((c) => c.id),
  });
}

function applyViewCamera(
  camera: THREE.PerspectiveCamera,
  doc: ProjectDocument,
  variant: "overview" | "camera"
) {
  // 仅浮层「相机视角」用第一人称；全页 3D 始终鸟瞰，避免贴墙看起来像空画面
  const useCamera = variant === "camera" && !!doc.activeCameraId;
  const active = doc.cameras.find((c) => c.id === doc.activeCameraId);

  if (useCamera && active) {
    if (camera.fov !== active.fov) {
      camera.fov = active.fov;
      camera.updateProjectionMatrix();
    }
    camera.position.set(active.x, active.height, active.y);
    const lookX = active.x + Math.cos(active.yaw) * 2000;
    const lookZ = active.y - Math.sin(active.yaw) * 2000;
    // 略俯视，便于看见地面/墙根，避免「只有灰条」
    camera.lookAt(lookX, active.height * 0.55, lookZ);
    return;
  }

  let cx = 0;
  let cy = 0;
  if (doc.corners.length) {
    cx = doc.corners.reduce((s, c) => s + c.x, 0) / doc.corners.length;
    cy = doc.corners.reduce((s, c) => s + c.y, 0) / doc.corners.length;
  }
  camera.position.set(
    cx + 5500,
    Math.max(4200, doc.meta.wallHeight * 1.4),
    cy + 5500
  );
  camera.lookAt(cx, doc.meta.wallHeight * 0.45, cy);
}

const DUCT_IDS = new Set([
  "duct-main",
  "duct-branch",
  "duct-elbow",
  "duct-cap",
  "duct-return",
]);

export function View3D({ className, variant = "overview" }: View3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const variantRef = useRef(variant);
  variantRef.current = variant;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let disposed = false;
    let rebuildGen = 0;
    let lastFp = "";
    let catalogLedLights = 0;

    // 浮层初次可能为 0：用保底尺寸，随后 ResizeObserver 校正
    const width = Math.max(2, mount.clientWidth || 320);
    const height = Math.max(2, mount.clientHeight || 200);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x2c3540);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    mount.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.5;

    // near 过小 + far 过大时深度精度差；相机预览会「看不见墙」
    const camera = new THREE.PerspectiveCamera(45, width / height, 50, 500000);

    const hemi = new THREE.HemisphereLight(0xe8eef5, 0x4a5560, 0.55);
    scene.add(hemi);
    const ambient = new THREE.AmbientLight(0xd0d8e0, 0.35);
    scene.add(ambient);
    const dir = new THREE.DirectionalLight(0xfff2e0, 0.7);
    dir.position.set(6000, 14000, 5000);
    dir.castShadow = true;
    dir.shadow.mapSize.set(1024, 1024);
    dir.shadow.radius = 4;
    dir.shadow.bias = -0.0002;
    dir.shadow.camera.near = 200;
    dir.shadow.camera.far = 50000;
    dir.shadow.camera.left = -20000;
    dir.shadow.camera.right = 20000;
    dir.shadow.camera.top = 20000;
    dir.shadow.camera.bottom = -20000;
    scene.add(dir);

    const root = new THREE.Group();
    scene.add(root);

    const composer = new EffectComposer(renderer);
    composer.setPixelRatio(1);
    const renderPass = new RenderPass(scene, camera);
    composer.addPass(renderPass);

    // 不用 SSAO：毫米尺度 + 大 far 下深度 AO 易整屏发黑
    const bloomW = Math.max(1, Math.floor(width / 2));
    const bloomH = Math.max(1, Math.floor(height / 2));
    const bloom = new UnrealBloomPass(
      new THREE.Vector2(bloomW, bloomH),
      0.28,
      0.55,
      0.88
    );
    composer.addPass(bloom);

    const applyEnvFromDoc = (doc: ProjectDocument) => {
      const env = resolvePreviewEnv(doc.meta);
      const colors = warmthColors(env.warmth);
      renderer.toneMappingExposure = env.exposure;
      hemi.intensity = env.ambient * 0.9;
      hemi.color.setHex(colors.hemiSky);
      hemi.groundColor.setHex(colors.hemiGround);
      ambient.intensity = env.ambient * 0.55;
      ambient.color.setHex(colors.ambient);
      dir.intensity = env.sun;
      dir.color.setHex(colors.sun);
      scene.environmentIntensity = 0.35 + env.ambient * 0.35;
      bloom.enabled = env.bloom;
      bloom.strength = env.bloom ? 0.28 : 0;
    };

    const clearRoot = () => {
      while (root.children.length) {
        const child = root.children[0];
        root.remove(child);
        child.traverse((obj) => {
          if (obj instanceof THREE.Mesh) obj.geometry?.dispose();
        });
      }
      catalogLedLights = 0;
    };

    const rebuild = async (doc: ProjectDocument) => {
      const gen = ++rebuildGen;
      clearRoot();

      const mats = await loadPreviewMaterials();
      if (disposed || gen !== rebuildGen) return;

      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (const c of doc.corners) {
        minX = Math.min(minX, c.x);
        minY = Math.min(minY, c.y);
        maxX = Math.max(maxX, c.x);
        maxY = Math.max(maxY, c.y);
      }
      const hasBounds = Number.isFinite(minX);
      const span = hasBounds
        ? Math.max(maxX - minX, maxY - minY, 10000)
        : 80000;
      const groundSize = Math.max(120000, span * 3);

      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(groundSize, groundSize),
        new THREE.MeshStandardMaterial({
          color: 0x3a424c,
          roughness: 1,
          metalness: 0,
        })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.position.set(
        hasBounds ? (minX + maxX) / 2 : 0,
        -1,
        hasBounds ? (minY + maxY) / 2 : 0
      );
      ground.receiveShadow = true;
      root.add(ground);

      const h = doc.meta.wallHeight;
      const t = doc.meta.wallThickness;

      for (const wall of doc.walls) {
        const a = doc.corners.find((c) => c.id === wall.startId);
        const b = doc.corners.find((c) => c.id === wall.endId);
        if (!a || !b) continue;
        const length = Math.hypot(b.x - a.x, b.y - a.y);
        if (length < 1) continue;
        const mesh = new THREE.Mesh(
          new THREE.BoxGeometry(length, h, t),
          mats.wall
        );
        mesh.position.set((a.x + b.x) / 2, h / 2, (a.y + b.y) / 2);
        mesh.rotation.y = -Math.atan2(b.y - a.y, b.x - a.x);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        root.add(mesh);
      }

      for (const room of doc.rooms) {
        const pts = room.cornerIds
          .map((id) => doc.corners.find((c) => c.id === id))
          .filter((c): c is NonNullable<typeof c> => !!c);
        if (pts.length < 3) continue;
        const shape = new THREE.Shape();
        pts.forEach((p, i) => {
          if (i === 0) shape.moveTo(p.x, -p.y);
          else shape.lineTo(p.x, -p.y);
        });
        shape.closePath();
        const floor = new THREE.Mesh(
          new THREE.ShapeGeometry(shape),
          mats.floor
        );
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = 2;
        floor.receiveShadow = true;
        root.add(floor);
      }

      // CAD 未成环时没有房间：用墙包围盒铺地，避免相机预览只剩灰空
      if (!doc.rooms.length && hasBounds) {
        const pad = 400;
        const fw = maxX - minX + pad * 2;
        const fd = maxY - minY + pad * 2;
        const floor = new THREE.Mesh(
          new THREE.PlaneGeometry(fw, fd),
          mats.floor
        );
        floor.rotation.x = -Math.PI / 2;
        floor.position.set((minX + maxX) / 2, 2, (minY + maxY) / 2);
        floor.receiveShadow = true;
        root.add(floor);
      }

      root.add(buildStructureGroup(doc, mats));

      for (const item of doc.items) {
        if (disposed || gen !== rebuildGen) return;
        const cat = CATALOG.find((c) => c.id === item.catalogId);
        const elev = item.elevation ?? 0;
        const sx = item.scaleX ?? 1;
        const anchor = cat?.anchor ?? "bottom";
        const yPos =
          anchor === "center"
            ? elev + (item.height * sx) / 2
            : elev + item.height / 2;

        if (cat?.glb) {
          try {
            const model = await loadCatalogModel(cat.glb);
            if (disposed || gen !== rebuildGen) return;
            model.position.set(item.x, elev, item.y);
            const sH = cat.height > 0 ? item.height / cat.height : 1;
            const sD = cat.depth > 0 ? item.depth / cat.depth : 1;
            model.scale.set(sx, sH, sD);
            model.rotation.y = -item.rotation + (cat.glbYawOffset ?? 0);
            if (anchor === "center") {
              model.position.y = elev;
            }
            if (DUCT_IDS.has(item.catalogId)) {
              darkenDuctMaterials(model);
            }
            if (item.catalogId === "duct-return") {
              model.traverse((obj) => {
                if (obj instanceof THREE.Mesh && obj.material) {
                  if (Array.isArray(obj.material)) {
                    obj.material = obj.material.map((m) => m.clone());
                    for (const m of obj.material) {
                      if (m instanceof THREE.MeshStandardMaterial) {
                        m.color.set(item.color);
                        m.color.multiplyScalar(0.55);
                      }
                    }
                  } else {
                    obj.material = obj.material.clone();
                    if (obj.material instanceof THREE.MeshStandardMaterial) {
                      obj.material.color.set(item.color);
                      obj.material.color.multiplyScalar(0.55);
                    }
                  }
                }
              });
            }
            if (item.catalogId === "led-fixture") {
              boostLedEmissive(model);
              if (catalogLedLights < 4) {
                catalogLedLights++;
                const pl = new THREE.PointLight(0xfff5e6, 1.5, 9000, 1.5);
                pl.position.set(0, -item.height * 0.2, 0);
                model.add(pl);
              }
            }
            root.add(model);
            continue;
          } catch {
            // fallback box
          }
        }

        const mesh = new THREE.Mesh(
          new THREE.BoxGeometry(item.width * sx, item.height, item.depth),
          new THREE.MeshStandardMaterial({ color: item.color, roughness: 0.7 })
        );
        mesh.position.set(item.x, yPos, item.y);
        mesh.rotation.y = -item.rotation;
        mesh.castShadow = true;
        root.add(mesh);
      }

      applyEnvFromDoc(doc);
      renderer.shadowMap.needsUpdate = true;
    };

    const syncScene = (doc: ProjectDocument) => {
      const fp = sceneFingerprint(doc);
      if (fp === lastFp) {
        applyEnvFromDoc(doc);
        return;
      }
      lastFp = fp;
      void rebuild(doc);
    };

    syncScene(useEditorStore.getState().doc);

    const unsub = useEditorStore.subscribe((state) => {
      syncScene(state.doc);
    });

    let frame = 0;
    const tick = () => {
      frame = requestAnimationFrame(tick);
      if (disposed) return;
      const { doc } = useEditorStore.getState();
      applyViewCamera(camera, doc, variantRef.current);
      composer.render();
    };
    tick();

    const onResize = () => {
      const w = Math.max(2, mount.clientWidth);
      const h = Math.max(2, mount.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer.setSize(w, h);
      bloom.setSize(
        Math.max(1, Math.floor(w / 2)),
        Math.max(1, Math.floor(h / 2))
      );
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(mount);
    requestAnimationFrame(onResize);

    return () => {
      disposed = true;
      rebuildGen++;
      cancelAnimationFrame(frame);
      unsub();
      ro.disconnect();
      clearRoot();
      composer.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={mountRef} className={className} />;
}
