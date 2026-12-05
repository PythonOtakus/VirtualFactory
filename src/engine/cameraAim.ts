import type { CameraPoint, ProjectDocument } from "@/types/project";

/** yaw：与 View3D / View2D 一致，0 朝 +X，atan2(-dy, dx) */
export function yawToward(fromX: number, fromY: number, toX: number, toY: number) {
  return Math.atan2(-(toY - fromY), toX - fromX);
}

/**
 * 对准最近、尽量正对的墙段中点，避免相机沿墙缝望去「像没画面」。
 * facing：视线与墙法线夹角余弦，1=正对，0=沿缝。
 */
export function aimCameraAtNearestWall(
  doc: ProjectDocument,
  cam: Pick<CameraPoint, "x" | "y" | "yaw">
): number {
  let bestScore = Infinity;
  let bestYaw = cam.yaw;
  let found = false;

  for (const wall of doc.walls) {
    const a = doc.corners.find((c) => c.id === wall.startId);
    const b = doc.corners.find((c) => c.id === wall.endId);
    if (!a || !b) continue;
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const dist = Math.hypot(mx - cam.x, my - cam.y);
    // 太近会贴墙；太远无意义
    if (dist < 600 || dist > 40000) continue;

    const wdx = b.x - a.x;
    const wdy = b.y - a.y;
    const wlen = Math.hypot(wdx, wdy) || 1;
    if (wlen < 400) continue;
    const nx = -wdy / wlen;
    const ny = wdx / wlen;
    const vx = cam.x - mx;
    const vy = cam.y - my;
    const vlen = Math.hypot(vx, vy) || 1;
    const facing = Math.abs((vx * nx + vy * ny) / vlen);
    // 丢弃沿缝目标（水平墙却朝 ±X 看等）
    if (facing < 0.45) continue;

    // 偏好 1.5–8m 的正对墙
    const distPenalty = dist < 1500 ? (1500 - dist) * 0.5 : 0;
    const score = dist / (facing * facing) + distPenalty;
    if (score < bestScore) {
      bestScore = score;
      bestYaw = yawToward(cam.x, cam.y, mx, my);
      found = true;
    }
  }

  return found ? bestYaw : cam.yaw;
}
