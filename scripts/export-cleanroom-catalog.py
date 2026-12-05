"""
Export cleanroom catalog assemblies from the open cleanroom.blend
(or pass via blender -b models/cleanroom.blend --python scripts/export-cleanroom-catalog.py).

Outputs:
  public/catalog/<id>/model.glb
  public/catalog/<id>/thumb.png
  public/catalog/manifest.json
"""

from __future__ import annotations

import json
import math
import os
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

# Resolve repo root: .../VirtualFactory
HERE = Path(__file__).resolve().parent
REPO = HERE.parent
OUT_ROOT = REPO / "public" / "catalog"

# mm in editor; Blender file is meters → scale * 1000 on export helper object
M_TO_MM = 1000.0

ENTRIES = [
    {
        "id": "wall-panel",
        "name": "彩钢板",
        "category": "enclosure",
        "source": "WALL_CleanRoom_Panel_01",
        "color": "#F5F5F5",
        "anchor": "bottom",
    },
    {
        "id": "duct-main",
        "name": "矩形主管段",
        "category": "duct",
        "source": "DUCT_Main_01",
        "color": "#2B2B2B",
        "anchor": "center",
    },
    {
        "id": "duct-branch",
        "name": "矩形支管段",
        "category": "duct",
        "source": "DUCT_Branch_01",
        "color": "#333333",
        "anchor": "center",
    },
    {
        "id": "duct-elbow",
        "name": "风管弯头",
        "category": "duct",
        "source": "DUCT_Elbow_01",
        "color": "#3A3A3A",
        "anchor": "center",
    },
    {
        "id": "hepa-unit",
        "name": "HEPA高效过滤器",
        "category": "filter",
        "source": "FILTER_HEPA_Unit_01",
        "color": "#C0C0C0",
        "anchor": "center",
    },
    {
        "id": "led-fixture",
        "name": "LED工矿灯",
        "category": "lighting",
        "source": "LIGHT_LED_Fixture_01",
        "color": "#EEEEEE",
        "anchor": "center",
    },
    {
        "id": "hang-rod",
        "name": "吊杆",
        "category": "hang",
        "source": "HANG_Rod_A01_1",
        "color": "#A8A8A8",
        "anchor": "center",
    },
]


def collect_hierarchy(root: bpy.types.Object) -> list[bpy.types.Object]:
    out = [root]
    stack = list(root.children)
    while stack:
        obj = stack.pop()
        out.append(obj)
        stack.extend(list(obj.children))
    return out


def world_bbox(objects: list[bpy.types.Object]) -> tuple[Vector, Vector]:
    pts: list[Vector] = []
    for obj in objects:
        if obj.type != "MESH":
            continue
        for corner in obj.bound_box:
            pts.append(obj.matrix_world @ Vector(corner))
    if not pts:
        # fallback empty location
        loc = objects[0].matrix_world.translation
        return loc.copy(), loc.copy()
    xs = [p.x for p in pts]
    ys = [p.y for p in pts]
    zs = [p.z for p in pts]
    return Vector((min(xs), min(ys), min(zs))), Vector((max(xs), max(ys), max(zs)))


def clear_selection() -> None:
    bpy.ops.object.select_all(action="DESELECT")


def export_entry(entry: dict) -> dict | None:
    src_name = entry["source"]
    root = bpy.data.objects.get(src_name)
    if root is None:
        print(f"[skip] missing object: {src_name}")
        return None

    objs = collect_hierarchy(root)
    meshes = [o for o in objs if o.type == "MESH"]
    if not meshes and root.type == "MESH":
        meshes = [root]
    if not meshes:
        print(f"[skip] no meshes under: {src_name}")
        return None

    mn, mx = world_bbox(meshes)
    size_m = mx - mn
    center = (mn + mx) * 0.5
    if entry.get("anchor") == "bottom":
        origin = Vector((center.x, center.y, mn.z))
    else:
        origin = center.copy()

    # Duplicate meshes into a temporary collection under a new empty at origin
    temp_name = f"_EXPORT_{entry['id']}"
    # cleanup old
    old = bpy.data.objects.get(temp_name)
    if old:
        bpy.data.objects.remove(old, do_unlink=True)

    empty = bpy.data.objects.new(temp_name, None)
    bpy.context.scene.collection.objects.link(empty)
    empty.matrix_world = Matrix.Translation(origin)

    dupes: list[bpy.types.Object] = []
    for mesh_obj in meshes:
        dup = mesh_obj.copy()
        if mesh_obj.data:
            dup.data = mesh_obj.data.copy()
        bpy.context.scene.collection.objects.link(dup)
        # reparent keeping world transform relative to empty
        mw = mesh_obj.matrix_world.copy()
        dup.parent = empty
        dup.matrix_parent_inverse = empty.matrix_world.inverted()
        dup.matrix_world = mw
        dupes.append(dup)

    # Scale empty so exported GLB is in millimeters
    empty.scale = (M_TO_MM, M_TO_MM, M_TO_MM)
    bpy.context.view_layer.update()

    out_dir = OUT_ROOT / entry["id"]
    out_dir.mkdir(parents=True, exist_ok=True)
    glb_path = out_dir / "model.glb"

    clear_selection()
    empty.select_set(True)
    for d in dupes:
        d.select_set(True)
    bpy.context.view_layer.objects.active = empty

    bpy.ops.export_scene.gltf(
        filepath=str(glb_path),
        use_selection=True,
        export_format="GLB",
        export_apply=True,
        export_yup=True,
        export_extras=False,
    )

    # Thumbnail: simple top orthographic render of selection
    thumb_path = out_dir / "thumb.png"
    try:
        render_top_thumb(empty, dupes, thumb_path)
    except Exception as exc:  # noqa: BLE001
        print(f"[warn] thumb failed for {entry['id']}: {exc}")

    # Cleanup temps
    for d in dupes:
        data = d.data
        bpy.data.objects.remove(d, do_unlink=True)
        if data and data.users == 0:
            bpy.data.meshes.remove(data)
    bpy.data.objects.remove(empty, do_unlink=True)

    size_mm = [round(abs(size_m[i]) * M_TO_MM) for i in range(3)]
    # Map Blender XYZ (X right, Y depth, Z up) → catalog width/depth/height
    width, depth, height = size_mm[0], size_mm[1], size_mm[2]
    # Prefer longest horizontal as width for panels standing in Z
    if entry["id"] == "wall-panel":
        # panel: 1.2 x 0.05 x 3.0 → width 1200, depth 50, height 3000
        width, depth, height = size_mm[0], size_mm[1], size_mm[2]

    meta = {
        "id": entry["id"],
        "name": entry["name"],
        "category": entry["category"],
        "source": src_name,
        "color": entry["color"],
        "anchor": entry.get("anchor", "center"),
        "width": int(width),
        "depth": int(depth),
        "height": int(height),
        "glb": f"/catalog/{entry['id']}/model.glb",
        "thumb": f"/catalog/{entry['id']}/thumb.png",
    }
    print(f"[ok] {entry['id']} -> {glb_path} size_mm={meta['width']}x{meta['depth']}x{meta['height']}")
    return meta


def render_top_thumb(empty: bpy.types.Object, dupes: list[bpy.types.Object], path: Path) -> None:
    scene = bpy.context.scene
    # ensure camera
    cam_data = bpy.data.cameras.new("_thumb_cam")
    cam = bpy.data.objects.new("_thumb_cam_obj", cam_data)
    scene.collection.objects.link(cam)
    cam_data.type = "ORTHO"

    mn, mx = world_bbox(dupes)
    center = (mn + mx) * 0.5
    size = max((mx - mn).x, (mx - mn).y, 0.01) * M_TO_MM
    # After scale, world coords are scaled via empty — use empty matrix
    cam.location = empty.matrix_world @ Vector((0, 0, max(size, 1) * 0.002))
    # Actually dupes are parented & scaled; compute bbox after update
    bpy.context.view_layer.update()
    mn2, mx2 = world_bbox(dupes)
    c2 = (mn2 + mx2) * 0.5
    extent = max(mx2.x - mn2.x, mx2.y - mn2.y, 1.0)
    cam_data.ortho_scale = extent * 1.3
    cam.location = (c2.x, c2.y, mx2.z + extent)
    cam.rotation_euler = (0, 0, 0)

    # Look straight down: rotation X=0 in Blender default cam looks -Z; place above and rotate
    cam.rotation_euler = (0, 0, 0)
    # Standard top view: camera above looking down
    cam.location = (c2.x, c2.y - 0.001, c2.z + extent * 2)
    cam.rotation_euler = (0, 0, 0)
    # Use track-to constraint-free: set rotation to look at -Z from +Z
    cam.rotation_euler = (0, 0, 0)
    direction = Vector((c2.x, c2.y, c2.z)) - cam.location
    # simpler: ortho from +Z
    cam.location = (c2.x, c2.y, mx2.z + extent * 2)
    cam.rotation_euler = (0, 0, 0)
    # Blender camera looks down local -Z; rotate X by 0 keeps looking -Z if we... 
    # Default camera looks -Z. Position on +Z looking toward origin of bbox:
    cam.location = (c2.x, c2.y, mx2.z + extent * 2)

    prev_cam = scene.camera
    prev_res_x = scene.render.resolution_x
    prev_res_y = scene.render.resolution_y
    prev_path = scene.render.filepath
    prev_engine = scene.render.engine

    scene.camera = cam
    scene.render.resolution_x = 256
    scene.render.resolution_y = 256
    scene.render.filepath = str(path)
    scene.render.image_settings.file_format = "PNG"
    # hide non-selected
    hide_state = {}
    for obj in scene.objects:
        hide_state[obj.name] = obj.hide_render
        obj.hide_render = obj not in dupes and obj != empty

    try:
        bpy.ops.render.render(write_still=True)
    finally:
        for name, hidden in hide_state.items():
            obj = bpy.data.objects.get(name)
            if obj:
                obj.hide_render = hidden
        scene.camera = prev_cam
        scene.render.resolution_x = prev_res_x
        scene.render.resolution_y = prev_res_y
        scene.render.filepath = prev_path
        scene.render.engine = prev_engine
        bpy.data.objects.remove(cam, do_unlink=True)
        bpy.data.cameras.remove(cam_data)


def main() -> None:
    OUT_ROOT.mkdir(parents=True, exist_ok=True)
    manifest = []
    for entry in ENTRIES:
        meta = export_entry(entry)
        if meta:
            manifest.append(meta)
    # camera placeholder (no glb)
    manifest.append(
        {
            "id": "camera",
            "name": "相机",
            "category": "cameras",
            "source": None,
            "color": "#333333",
            "anchor": "center",
            "width": 200,
            "depth": 200,
            "height": 200,
            "glb": None,
            "thumb": None,
            "isCamera": True,
        }
    )
    path = OUT_ROOT / "manifest.json"
    path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[done] wrote {path} ({len(manifest)} entries)")


if __name__ == "__main__":
    main()
