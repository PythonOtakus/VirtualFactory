"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useEditorStore } from "@/store/editor-store";

interface View3DProps {
  className?: string;
  /** camera = 跟随选中相机；orbit = 固定斜视总览 */
  variant?: "overview" | "camera";
}

export function View3D({ className, variant = "overview" }: View3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const doc = useEditorStore((s) => s.doc);
  const mode = useEditorStore((s) => s.mode);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const width = mount.clientWidth || 320;
    const height = mount.clientHeight || 200;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xdbe4ee);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    mount.appendChild(renderer.domElement);

    const camera = new THREE.PerspectiveCamera(45, width / height, 10, 200000);

    const ambient = new THREE.AmbientLight(0xffffff, 0.55);
    scene.add(ambient);
    const dir = new THREE.DirectionalLight(0xffffff, 0.85);
    dir.position.set(4000, 8000, 3000);
    dir.castShadow = true;
    dir.shadow.mapSize.set(1024, 1024);
    scene.add(dir);

    const root = new THREE.Group();
    scene.add(root);

    const rebuild = () => {
      while (root.children.length) {
        const child = root.children[0];
        root.remove(child);
        if (child instanceof THREE.Mesh) {
          child.geometry.dispose();
          if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
          else child.material.dispose();
        }
      }

      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(50000, 50000),
        new THREE.MeshStandardMaterial({ color: 0xeef2f7, roughness: 1 })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      root.add(ground);

      const wallMat = new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        roughness: 0.85,
      });
      const h = doc.meta.wallHeight;
      const t = doc.meta.wallThickness;

      for (const wall of doc.walls) {
        const a = doc.corners.find((c) => c.id === wall.startId);
        const b = doc.corners.find((c) => c.id === wall.endId);
        if (!a || !b) continue;
        const length = Math.hypot(b.x - a.x, b.y - a.y);
        if (length < 1) continue;
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(length, h, t), wallMat);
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
        const geo = new THREE.ShapeGeometry(shape);
        const floor = new THREE.Mesh(
          geo,
          new THREE.MeshStandardMaterial({
            color: 0xffffff,
            roughness: 0.95,
            side: THREE.DoubleSide,
          })
        );
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = 2;
        floor.receiveShadow = true;
        root.add(floor);
      }

      for (const item of doc.items) {
        const mesh = new THREE.Mesh(
          new THREE.BoxGeometry(item.width, item.height, item.depth),
          new THREE.MeshStandardMaterial({ color: item.color, roughness: 0.7 })
        );
        mesh.position.set(item.x, item.height / 2, item.y);
        mesh.rotation.y = -item.rotation;
        mesh.castShadow = true;
        root.add(mesh);
      }
    };

    rebuild();

    const useCamera =
      (variant === "camera" || mode === "camera") && doc.activeCameraId;
    const active = doc.cameras.find((c) => c.id === doc.activeCameraId);

    if (useCamera && active) {
      camera.fov = active.fov;
      camera.position.set(active.x, active.height, active.y);
      const lookX = active.x + Math.cos(active.yaw) * 1000;
      const lookZ = active.y + Math.sin(active.yaw) * 1000;
      camera.lookAt(lookX, active.height, lookZ);
      camera.updateProjectionMatrix();
    } else {
      // 固定斜视：看向内容中心
      let cx = 0;
      let cy = 0;
      if (doc.corners.length) {
        cx = doc.corners.reduce((s, c) => s + c.x, 0) / doc.corners.length;
        cy = doc.corners.reduce((s, c) => s + c.y, 0) / doc.corners.length;
      }
      camera.position.set(cx + 6000, 7000, cy + 6000);
      camera.lookAt(cx, 0, cy);
    }

    let frame = 0;
    const tick = () => {
      frame = requestAnimationFrame(tick);
      renderer.render(scene, camera);
    };
    tick();

    const onResize = () => {
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      camera.aspect = w / Math.max(h, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(mount);

    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      renderer.dispose();
      mount.removeChild(renderer.domElement);
    };
  }, [doc, mode, variant]);

  return <div ref={mountRef} className={className} />;
}
