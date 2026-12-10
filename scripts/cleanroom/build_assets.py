"""
桃瑶洁净室 — 洁净室部件参数化 Blender 资产生成器。

用 E:\\Blender\\blender.exe --background --python scripts/cleanroom/build_assets.py 运行。
参考图只用于结构、比例和安装关系；文件名“尺寸未标”的照片不作为实测毫米依据。
"""

import bpy
import bmesh
import json
import math
import os
import sys
from datetime import datetime, timezone
from pathlib import Path
from mathutils import Vector

PROJECT_ROOT = Path(__file__).resolve().parents[2]
REF_ROOT = PROJECT_ROOT / "local-assets" / "cleanroom" / "refs"
BLEND_DIR = PROJECT_ROOT / "local-assets" / "cleanroom" / "blends"
MODEL_DIR = PROJECT_ROOT / "public" / "assets" / "cleanroom" / "models"
THUMB_DIR = PROJECT_ROOT / "public" / "assets" / "cleanroom" / "thumbnails"
for directory in (BLEND_DIR, MODEL_DIR, THUMB_DIR):
    directory.mkdir(parents=True, exist_ok=True)

REFS = {}
refs_path = REF_ROOT / "refs.json"
if refs_path.exists():
    REFS = json.loads(refs_path.read_text(encoding="utf-8"))

ASSETS = []
COLLECTIONS = {}
CURRENT_PREFIX = ""
CURRENT_ROOT = None
CURRENT_KEY = ""
CURRENT_LABEL = ""
CURRENT_CATEGORY = ""
SCENE = None
CAMERA = None
FLOOR = None
LIGHTS = []
MATS = {}
TEXTURE_CACHE = {}


# ---------------------------------------------------------------------------
# Scene, material and mesh helpers
# ---------------------------------------------------------------------------


def srgb_channel(value):
    value = value / 255.0
    return value / 12.92 if value <= 0.04045 else ((value + 0.055) / 1.055) ** 2.4


def color(hex_value):
    hex_value = hex_value.lstrip("#")
    return (
        srgb_channel(int(hex_value[0:2], 16)),
        srgb_channel(int(hex_value[2:4], 16)),
        srgb_channel(int(hex_value[4:6], 16)),
        1.0,
    )


def material(
    name,
    hex_value,
    metallic=0.0,
    roughness=0.5,
    alpha=1.0,
    color_map=None,
    normal_map=None,
    normal_strength=0.45,
):
    if name in MATS:
        return MATS[name]
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = color(hex_value)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Alpha"].default_value = alpha
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links

    if color_map:
        image = texture_image(color_map, non_color=False)
        if image:
            tex = nodes.new("ShaderNodeTexImage")
            tex.image = image
            tex.extension = "REPEAT"
            tex.interpolation = "Linear"
            tex.location = (-620, 260)
            links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])

    if normal_map:
        image = texture_image(normal_map, non_color=True)
        if image:
            tex = nodes.new("ShaderNodeTexImage")
            tex.image = image
            tex.extension = "REPEAT"
            tex.interpolation = "Linear"
            tex.location = (-620, -80)
            normal = nodes.new("ShaderNodeNormalMap")
            normal.inputs["Strength"].default_value = normal_strength
            normal.location = (-300, -80)
            links.new(tex.outputs["Color"], normal.inputs["Color"])
            links.new(normal.outputs["Normal"], bsdf.inputs["Normal"])

    if alpha < 1.0:
        try:
            mat.surface_render_method = "DITHERED"
        except Exception:
            pass
        try:
            mat.blend_method = "BLEND"
        except Exception:
            pass
    MATS[name] = mat
    return mat


def texture_image(filename, non_color=False):
    if filename in TEXTURE_CACHE:
        return TEXTURE_CACHE[filename]
    path = PROJECT_ROOT / "public" / "textures" / "cleanroom" / filename
    if not path.exists():
        print(f"WARNING: missing cleanroom texture {path}")
        TEXTURE_CACHE[filename] = None
        return None
    image = bpy.data.images.load(str(path), check_existing=True)
    image.colorspace_settings.name = "Non-Color" if non_color else "sRGB"
    TEXTURE_CACHE[filename] = image
    return image


def steel():
    return material(
        "镀锌钢",
        "#aeb4ba",
        metallic=0.82,
        roughness=0.42,
        color_map="metal-color.jpg",
        normal_map="metal-normal.jpg",
        normal_strength=0.12,
    )


def stainless():
    return material(
        "不锈钢",
        "#c9ced4",
        metallic=0.95,
        roughness=0.22,
        color_map="stainless-color.jpg",
        normal_map="metal-normal.jpg",
        normal_strength=0.1,
    )


def aluminum():
    return material(
        "铝型材",
        "#c4c9cf",
        metallic=0.8,
        roughness=0.3,
        color_map="aluminum-color.jpg",
        normal_map="metal-normal.jpg",
        normal_strength=0.08,
    )


def white_paint():
    return material(
        "白色喷塑板",
        "#eef1f3",
        metallic=0.02,
        roughness=0.42,
        color_map="paint-color.jpg",
        normal_map="paint-normal.jpg",
        normal_strength=0.32,
    )


def gray_paint():
    return material(
        "浅灰喷塑板",
        "#aab1b8",
        metallic=0.05,
        roughness=0.48,
        normal_map="paint-normal.jpg",
        normal_strength=0.3,
    )


def satin_silver():
    return material(
        "银色五金",
        "#d7dce0",
        metallic=0.35,
        roughness=0.3,
    )


def dark_metal():
    return material(
        "深灰金属",
        "#3b4048",
        metallic=0.8,
        roughness=0.32,
        normal_map="metal-normal.jpg",
        normal_strength=0.12,
    )


def black_rubber():
    return material("黑色密封条", "#15181b", metallic=0.0, roughness=0.9)


def red_fabric():
    return material(
        "红色软接布",
        "#b52a20",
        metallic=0.0,
        roughness=0.82,
        normal_map="fabric-normal.jpg",
        normal_strength=0.3,
    )


def blue_curtain():
    return material(
        "蓝色卷帘布",
        "#2365a8",
        metallic=0.0,
        roughness=0.62,
        normal_map="fabric-normal.jpg",
        normal_strength=0.28,
    )


def glass():
    return material(
        "洁净玻璃",
        "#cfe8f0",
        metallic=0.0,
        roughness=0.04,
        alpha=0.26,
    )


def copper():
    return material(
        "紫铜管",
        "#b87333",
        metallic=1.0,
        roughness=0.28,
        normal_map="metal-normal.jpg",
        normal_strength=0.12,
    )


def foam():
    return material("岩棉/保温芯材", "#c9bda8", metallic=0.0, roughness=0.95)


def screen():
    return material("黑色显示屏", "#111820", metallic=0.4, roughness=0.08)


def red_button():
    return material("红色急停/手轮", "#d22b1e", metallic=0.0, roughness=0.45)


def blue_button():
    return material("蓝色按钮", "#2d6cdf", metallic=0.0, roughness=0.45)


def green_button():
    return material("绿色指示灯", "#37b26b", metallic=0.0, roughness=0.4)


def setup_scene(category):
    global SCENE, CAMERA, FLOOR, LIGHTS, MATS, TEXTURE_CACHE
    bpy.ops.wm.read_factory_settings(use_empty=True)
    SCENE = bpy.context.scene
    LIGHTS = []
    TEXTURE_CACHE = {}
    SCENE.unit_settings.system = "METRIC"
    SCENE.unit_settings.scale_length = 1.0
    SCENE.render.engine = "BLENDER_EEVEE"
    SCENE.render.resolution_x = 512
    SCENE.render.resolution_y = 512
    SCENE.render.resolution_percentage = 100
    SCENE.render.image_settings.file_format = "PNG"
    SCENE.render.image_settings.color_mode = "RGBA"
    SCENE.render.film_transparent = True
    SCENE.world = bpy.data.worlds.new("Studio World")
    SCENE.world.use_nodes = True
    bg = SCENE.world.node_tree.nodes.get("Background")
    bg.inputs[0].default_value = (0.055, 0.065, 0.08, 1.0)
    bg.inputs[1].default_value = 0.65
    MATS = {}
    COLLECTIONS.clear()
    for name in (
        "00_参数",
        "01_主体",
        "02_连接件",
        "03_材质细节",
        "90_参考图",
        "99_展示",
    ):
        coll = bpy.data.collections.new(name)
        SCENE.collection.children.link(coll)
        COLLECTIONS[name] = coll
    COLLECTIONS["90_参考图"].hide_render = True
    add_references(category)
    setup_render_rig()


def add_references(category):
    records = REFS.get(category, [])
    for index, record in enumerate(records):
        path = record.get("file")
        if not path or not Path(path).exists():
            continue
        try:
            image = bpy.data.images.load(path, check_existing=False)
            image.pack()
            empty = bpy.data.objects.new(f"参考图_{index + 1:02d}", None)
            empty.empty_display_type = "IMAGE"
            empty.empty_display_size = 1.1
            try:
                empty.data = image
            except Exception:
                pass
            empty.location = (0, 2.2 + index * 1.35, 1.25)
            empty.hide_render = True
            COLLECTIONS["90_参考图"].objects.link(empty)
            empty.hide_set(True)
        except Exception as exc:
            print(f"reference image failed: {path}: {exc}")


def setup_render_rig():
    global CAMERA, FLOOR, LIGHTS
    for name, direction, energy, size in (
        ("主光", (1.8, -2.2, 2.6), 700.0, 3.0),
        ("补光", (-2.0, -1.4, 1.6), 320.0, 2.8),
        ("轮廓光", (0.0, 2.0, 2.2), 450.0, 2.2),
    ):
        data = bpy.data.lights.new(name, "AREA")
        data.energy = energy
        data.shape = "DISK"
        data.size = size
        light = bpy.data.objects.new(name, data)
        light.location = direction
        COLLECTIONS["99_展示"].objects.link(light)
        LIGHTS.append(light)
    camera_data = bpy.data.cameras.new("展示相机")
    camera_data.type = "ORTHO"
    camera_data.ortho_scale = 3.0
    CAMERA = bpy.data.objects.new("展示相机", camera_data)
    COLLECTIONS["99_展示"].objects.link(CAMERA)
    SCENE.camera = CAMERA
    bpy.ops.mesh.primitive_plane_add(size=20, location=(0, 0, -0.005))
    FLOOR = bpy.context.object
    FLOOR.name = "展示地面"
    FLOOR.data.materials.append(material("展示地面", "#d7dbe0", roughness=0.8))
    move_to_collection(FLOOR, COLLECTIONS["99_展示"])


def move_to_collection(obj, collection):
    for existing in list(obj.users_collection):
        existing.objects.unlink(obj)
    collection.objects.link(obj)


def assign_material(obj, mat):
    if mat is None:
        return
    obj.data.materials.clear()
    obj.data.materials.append(mat)


def add_box(name, size, loc=(0, 0, 0), mat=None, group="01_主体", rot=(0, 0, 0), bevel=0.0015):
    sx, sy, sz = size
    if min(abs(sx), abs(sy), abs(sz)) < 1e-6:
        return None
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    obj = bpy.context.object
    obj.name = CURRENT_PREFIX + name
    obj.scale = (sx, sy, sz)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.rotation_euler = rot
    assign_material(obj, mat)
    move_to_collection(obj, COLLECTIONS[group])
    if bevel > 0:
        width = min(bevel, min(abs(sx), abs(sy), abs(sz)) * 0.22)
        if width > 0.0002:
            modifier = obj.modifiers.new("倒角", "BEVEL")
            modifier.width = width
            modifier.segments = 2
            modifier.limit_method = "ANGLE"
    if CURRENT_ROOT is not None:
        obj.parent = CURRENT_ROOT
    return obj


def add_cylinder(
    name,
    radius,
    depth,
    loc=(0, 0, 0),
    mat=None,
    group="01_主体",
    axis="Z",
    vertices=32,
    bevel=0.001,
):
    rotation = (0, 0, 0)
    if axis == "X":
        rotation = (0, math.pi / 2, 0)
    elif axis == "Y":
        rotation = (math.pi / 2, 0, 0)
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=vertices,
        radius=radius,
        depth=depth,
        end_fill_type="NGON",
        location=loc,
        rotation=rotation,
    )
    obj = bpy.context.object
    obj.name = CURRENT_PREFIX + name
    assign_material(obj, mat)
    move_to_collection(obj, COLLECTIONS[group])
    if bevel > 0:
        modifier = obj.modifiers.new("倒角", "BEVEL")
        modifier.width = min(bevel, radius * 0.2)
        modifier.segments = 2
        modifier.limit_method = "ANGLE"
    if CURRENT_ROOT is not None:
        obj.parent = CURRENT_ROOT
    return obj


def add_torus(name, major, minor, loc=(0, 0, 0), mat=None, group="01_主体", rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(
        major_radius=major,
        minor_radius=minor,
        major_segments=32,
        minor_segments=8,
        location=loc,
        rotation=rot,
    )
    obj = bpy.context.object
    obj.name = CURRENT_PREFIX + name
    assign_material(obj, mat)
    move_to_collection(obj, COLLECTIONS[group])
    if CURRENT_ROOT is not None:
        obj.parent = CURRENT_ROOT
    return obj


def add_sphere(
    name,
    radius,
    loc=(0, 0, 0),
    mat=None,
    group="01_主体",
    segments=32,
    ring_count=16,
):
    bpy.ops.mesh.primitive_uv_sphere_add(
        segments=segments,
        ring_count=ring_count,
        radius=radius,
        location=loc,
    )
    obj = bpy.context.object
    obj.name = CURRENT_PREFIX + name
    assign_material(obj, mat)
    move_to_collection(obj, COLLECTIONS[group])
    bpy.ops.object.shade_smooth()
    if CURRENT_ROOT is not None:
        obj.parent = CURRENT_ROOT
    return obj


def add_mesh(name, verts, faces, mat=None, group="01_主体", solidify=0.0):
    mesh = bpy.data.meshes.new(CURRENT_PREFIX + name)
    mesh.from_pydata(verts, [], faces)
    mesh.validate()
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(CURRENT_PREFIX + name, mesh)
    assign_material(obj, mat)
    COLLECTIONS[group].objects.link(obj)
    if solidify > 0:
        modifier = obj.modifiers.new("板厚", "SOLIDIFY")
        modifier.thickness = solidify
        modifier.offset = -1.0
        modifier.use_rim = True
    if CURRENT_ROOT is not None:
        obj.parent = CURRENT_ROOT
    return obj


def add_quad_panel(name, corners, mat, group="01_主体", thickness=0.0015):
    return add_mesh(name, corners, [(0, 1, 2, 3)], mat=mat, group=group, solidify=thickness)


def add_frame(
    name,
    width,
    height,
    bar,
    depth,
    loc,
    mat,
    group="02_连接件",
    rot_z=0.0,
    bolts=0,
):
    cos_a = math.cos(rot_z)
    sin_a = math.sin(rot_z)

    def world(local_x, local_y, local_z):
        return (
            loc[0] + cos_a * local_x - sin_a * local_y,
            loc[1] + sin_a * local_x + cos_a * local_y,
            loc[2] + local_z,
        )

    for label, z in (("上", height / 2 - bar / 2), ("下", -height / 2 + bar / 2)):
        p = world(0, 0, z)
        add_box(
            f"{name}_{label}",
            (depth, width, bar),
            p,
            mat,
            group=group,
            rot=(0, 0, rot_z),
            bevel=0.0008,
        )
    for label, y in (("左", width / 2 - bar / 2), ("右", -width / 2 + bar / 2)):
        p = world(0, y, 0)
        add_box(
            f"{name}_{label}",
            (depth, bar, height),
            p,
            mat,
            group=group,
            rot=(0, 0, rot_z),
            bevel=0.0008,
        )
    if bolts > 0:
        points = []
        for index in range(max(2, bolts // 2)):
            t = (index + 0.5) / max(2, bolts // 2)
            points.append((width * (t - 0.5), height / 2 - bar / 2, 0))
            points.append((width * (t - 0.5), -height / 2 + bar / 2, 0))
        for index in range(2):
            t = (index + 0.5) / 2
            points.append((width / 2 - bar / 2, height * (t - 0.5), 0))
            points.append((-width / 2 + bar / 2, height * (t - 0.5), 0))
        for index, (local_y, local_z, _) in enumerate(points):
            p = world(depth * 0.55, local_y, local_z)
            add_cylinder(
                f"{name}_螺栓{index + 1}",
                0.006,
                0.012,
                p,
                steel(),
                group="02_连接件",
                axis="X",
                vertices=6,
                bevel=0.0004,
            )
            p2 = world(depth * 0.55, local_y, local_z)
            add_cylinder(
                f"{name}_垫圈{index + 1}",
                0.011,
                0.002,
                p2,
                steel(),
                group="02_连接件",
                axis="X",
                vertices=20,
                bevel=0.0002,
            )


def add_duct_straight(name, length, width, height, thickness, loc, mat, flanges=True):
    cx, cy, cz = loc
    add_box(f"{name}_顶板", (length, width, thickness), (cx, cy, cz + height / 2 - thickness / 2), mat)
    add_box(f"{name}_底板", (length, width, thickness), (cx, cy, cz - height / 2 + thickness / 2), mat)
    add_box(f"{name}_左板", (length, thickness, height - 2 * thickness), (cx, cy + width / 2 - thickness / 2, cz), mat)
    add_box(f"{name}_右板", (length, thickness, height - 2 * thickness), (cx, cy - width / 2 + thickness / 2, cz), mat)
    add_box(f"{name}_咬口", (length - 0.02, 0.006, 0.004), (cx, cy + width / 2 + 0.001, cz), stainless(), bevel=0.0004)
    if flanges:
        add_frame(f"{name}_法兰A", width, height, 0.024, 0.024, (cx - length / 2, cy, cz), steel(), bolts=8)
        add_frame(f"{name}_法兰B", width, height, 0.024, 0.024, (cx + length / 2, cy, cz), steel(), bolts=8)


def add_reducer_variant(name, big, small, length, thickness, offset_z, mat):
    w1, h1 = big
    w2, h2 = small
    x1 = -length / 2
    x2 = length / 2
    z1 = 0.0
    z2 = offset_z
    # Four trapezoidal panels, each independently solidified.
    add_quad_panel(
        f"{name}_顶板",
        [
            (x1, -w1 / 2, z1 + h1 / 2),
            (x1, w1 / 2, z1 + h1 / 2),
            (x2, w2 / 2, z2 + h2 / 2),
            (x2, -w2 / 2, z2 + h2 / 2),
        ],
        mat,
        thickness=thickness,
    )
    add_quad_panel(
        f"{name}_底板",
        [
            (x1, -w1 / 2, z1 - h1 / 2),
            (x2, -w2 / 2, z2 - h2 / 2),
            (x2, w2 / 2, z2 - h2 / 2),
            (x1, w1 / 2, z1 - h1 / 2),
        ],
        mat,
        thickness=thickness,
    )
    add_quad_panel(
        f"{name}_左板",
        [
            (x1, w1 / 2, z1 - h1 / 2),
            (x1, w1 / 2, z1 + h1 / 2),
            (x2, w2 / 2, z2 + h2 / 2),
            (x2, w2 / 2, z2 - h2 / 2),
        ],
        mat,
        thickness=thickness,
    )
    add_quad_panel(
        f"{name}_右板",
        [
            (x1, -w1 / 2, z1 + h1 / 2),
            (x1, -w1 / 2, z1 - h1 / 2),
            (x2, -w2 / 2, z2 - h2 / 2),
            (x2, -w2 / 2, z2 + h2 / 2),
        ],
        mat,
        thickness=thickness,
    )
    add_frame(f"{name}_法兰大", w1, h1, 0.026, 0.026, (x1, 0, z1), steel(), bolts=8)
    add_frame(f"{name}_法兰小", w2, h2, 0.022, 0.022, (x2, 0, z2), steel(), bolts=6)


def add_elbow(name, width, height, radius, thickness, angle_deg=90, segments=18):
    angle = math.radians(angle_deg)
    rings = []
    for index in range(segments + 1):
        a = angle * index / segments
        point = Vector((radius * math.sin(a), radius * (1 - math.cos(a)), 0))
        radial = Vector((math.sin(a), -math.cos(a), 0))
        inner = point - radial * (height / 2)
        outer = point + radial * (height / 2)
        ring = [
            (inner.x, inner.y, -width / 2),
            (outer.x, outer.y, -width / 2),
            (outer.x, outer.y, width / 2),
            (inner.x, inner.y, width / 2),
        ]
        rings.append(ring)
    verts = [v for ring in rings for v in ring]
    faces = []
    for index in range(segments):
        base = index * 4
        nxt = (index + 1) * 4
        faces.extend(
            [
                (base, base + 1, nxt + 1, nxt),
                (base + 1, base + 2, nxt + 2, nxt + 1),
                (base + 2, base + 3, nxt + 3, nxt + 2),
                (base + 3, base, nxt, nxt + 3),
            ]
        )
    add_mesh(name, verts, faces, mat=steel(), solidify=thickness)
    start = rings[0]
    end_ring = rings[-1]
    start_center = tuple(sum(v[i] for v in start) / 4 for i in range(3))
    end_center = tuple(sum(v[i] for v in end_ring) / 4 for i in range(3))
    add_frame(f"{name}_法兰起", height, width, 0.026, 0.026, start_center, steel(), bolts=8, rot_z=0)
    add_frame(f"{name}_法兰终", height, width, 0.026, 0.026, end_center, steel(), bolts=8, rot_z=angle)
    # A few guide vanes, kept thin and optional-looking.
    for vane_index, factor in enumerate((0.28, 0.5, 0.72)):
        vane_points = []
        for index in range(segments + 1):
            a = angle * index / segments
            point = Vector((radius * math.sin(a), radius * (1 - math.cos(a)), 0))
            radial = Vector((math.sin(a), -math.cos(a), 0))
            point = point + radial * (height * (factor - 0.5))
            vane_points.append((point.x, point.y, 0.0))
        verts2 = [(p[0], p[1], -0.0008) for p in vane_points] + [
            (p[0], p[1], 0.0008) for p in vane_points
        ]
        faces2 = []
        for index in range(segments):
            faces2.append((index, index + 1, segments + 1 + index + 1, segments + 1 + index))
        add_mesh(f"{name}_导流片{vane_index + 1}", verts2, faces2, mat=steel(), solidify=0.0012)


def add_louver_grille(name, width, height, depth, loc, frame_mat, slat_mat):
    x, y, z = loc
    add_frame(name, width, height, 0.028, depth, (x, y, z), frame_mat, bolts=4, rot_z=math.pi / 2)
    count = 9
    for index in range(count):
        zz = z - height / 2 + (index + 0.5) * height / count
        add_box(
            f"{name}_百叶{index + 1}",
            (width - 0.05, 0.006, height / count * 0.72),
            (x, y, zz),
            slat_mat,
            rot=(math.radians(28), 0, 0),
            bevel=0.0005,
        )
    add_box(f"{name}_滤网", (width - 0.06, 0.028, height - 0.06), (x, y + 0.055, z), dark_metal(), bevel=0.0005)


def add_glass(name, size, loc, rot=(0, 0, 0)):
    return add_box(name, size, loc, glass(), group="03_材质细节", rot=rot, bevel=0.0008)


def add_handle(name, x, y, z, length=0.18, axis="Z"):
    if axis == "Z":
        add_cylinder(name, 0.008, length, (x, y, z), stainless(), group="02_连接件", vertices=16, bevel=0.0004)
        add_cylinder(name + "_座A", 0.012, 0.02, (x, y, z + length / 2 - 0.01), stainless(), group="02_连接件", vertices=16, bevel=0.0003)
        add_cylinder(name + "_座B", 0.012, 0.02, (x, y, z - length / 2 + 0.01), stainless(), group="02_连接件", vertices=16, bevel=0.0003)
    else:
        add_cylinder(name, 0.008, length, (x, y, z), stainless(), group="02_连接件", axis="X", vertices=16, bevel=0.0004)


def add_pull_handle(name, x, door_y, z, outward, length=0.42):
    """竖向长条拉手：握杆 + 两个支脚 + 门面安装底板。"""
    grip_y = door_y + outward * 0.075
    add_box(
        f"{name}_握杆",
        (0.04, 0.05, length),
        (x, grip_y, z),
        satin_silver(),
        group="02_连接件",
        bevel=0.008,
    )
    for label, dz in (("上", length * 0.32), ("下", -length * 0.32)):
        add_box(
            f"{name}_底板{label}",
            (0.055, 0.008, 0.075),
            (x, door_y + outward * 0.004, z + dz),
            satin_silver(),
            group="02_连接件",
            bevel=0.0015,
        )
        add_cylinder(
            f"{name}_支脚{label}",
            0.012,
            0.06,
            (x, door_y + outward * 0.037, z + dz),
            satin_silver(),
            group="02_连接件",
            axis="Y",
            vertices=16,
            bevel=0.001,
        )
        add_cylinder(
            f"{name}_螺栓{label}",
            0.006,
            0.008,
            (x, door_y + outward * 0.010, z + dz),
            dark_metal(),
            group="02_连接件",
            axis="Y",
            vertices=12,
            bevel=0,
        )


def add_door_closer(name, door_y, z, outward):
    """门头表面闭门器：机身 + 端盖 + 转轴 + 摇臂 + 安装鞋板。"""
    face_y = door_y + outward * 0.045
    add_box(
        f"{name}_机身",
        (0.26, 0.06, 0.075),
        (-0.10, face_y, z),
        satin_silver(),
        group="02_连接件",
        bevel=0.008,
    )
    for label, x in (("左", -0.235), ("右", 0.035)):
        add_box(
            f"{name}_端盖{label}",
            (0.03, 0.062, 0.077),
            (x, face_y, z),
            dark_metal(),
            group="02_连接件",
            bevel=0.004,
        )
    add_box(
        f"{name}_铭牌",
        (0.08, 0.002, 0.03),
        (-0.10, face_y + outward * 0.032, z),
        aluminum(),
        group="02_连接件",
        bevel=0.001,
    )
    add_cylinder(
        f"{name}_转轴",
        0.012,
        0.08,
        (0.04, face_y + outward * 0.012, z),
        satin_silver(),
        group="02_连接件",
        axis="Y",
        vertices=16,
        bevel=0.001,
    )
    add_box(
        f"{name}_摇臂",
        (0.22, 0.018, 0.022),
        (0.14, face_y + outward * 0.036, z + 0.04),
        satin_silver(),
        group="02_连接件",
        rot=(0, math.radians(-8), 0),
        bevel=0.002,
    )
    add_box(
        f"{name}_鞋板",
        (0.055, 0.02, 0.045),
        (0.25, face_y + outward * 0.036, z + 0.055),
        satin_silver(),
        group="02_连接件",
        bevel=0.002,
    )
    for label, x in (("A", -0.18), ("B", -0.02)):
        add_cylinder(
            f"{name}_螺栓{label}",
            0.007,
            0.01,
            (x, face_y + outward * 0.033, z),
            dark_metal(),
            group="02_连接件",
            axis="Y",
            vertices=12,
            bevel=0,
        )


# ---------------------------------------------------------------------------
# Variant lifecycle
# ---------------------------------------------------------------------------


def begin_variant(category, key, label):
    global CURRENT_PREFIX, CURRENT_ROOT, CURRENT_KEY, CURRENT_LABEL, CURRENT_CATEGORY
    CURRENT_CATEGORY = category
    CURRENT_KEY = key
    CURRENT_LABEL = label
    CURRENT_PREFIX = f"{category.split('_', 1)[0]}_{key}_"
    CURRENT_ROOT = bpy.data.objects.new(CURRENT_PREFIX + "根", None)
    COLLECTIONS["01_主体"].objects.link(CURRENT_ROOT)
    CURRENT_ROOT["asset_id"] = f"cleanroom-{category.split('_', 1)[0]}-{key}"
    CURRENT_ROOT["category"] = category
    CURRENT_ROOT["variant"] = key
    CURRENT_ROOT["label"] = label
    params = bpy.data.objects.new(CURRENT_PREFIX + "参数", None)
    COLLECTIONS["00_参数"].objects.link(params)
    params["category"] = category
    params["variant"] = key
    params["units"] = "meters"
    params["dimension_source"] = "参考图仅用于结构/比例；尺寸未标处采用通用设计参数"


def bbox_for_prefix(prefix):
    depsgraph = bpy.context.evaluated_depsgraph_get()
    points = []
    for obj in SCENE.objects:
        if not obj.name.startswith(prefix) or obj.type != "MESH":
            continue
        evaluated = obj.evaluated_get(depsgraph)
        for corner in evaluated.bound_box:
            points.append(obj.matrix_world @ Vector(corner))
    if not points:
        return Vector((0, 0, 0)), Vector((0, 0, 0)), Vector((0, 0, 0))
    min_v = Vector((min(p.x for p in points), min(p.y for p in points), min(p.z for p in points)))
    max_v = Vector((max(p.x for p in points), max(p.y for p in points), max(p.z for p in points)))
    return min_v, max_v, (min_v + max_v) / 2


def finish_variant():
    global CURRENT_ROOT, CURRENT_PREFIX
    if CURRENT_ROOT is None:
        return
    min_v, max_v, center = bbox_for_prefix(CURRENT_PREFIX)
    size = max_v - min_v
    dimensions = {
        "widthMm": int(round(size.x * 1000)),
        "depthMm": int(round(size.y * 1000)),
        "heightMm": int(round(size.z * 1000)),
    }
    CURRENT_ROOT["dimensions_mm"] = dimensions
    params = bpy.data.objects.get(CURRENT_PREFIX + "参数")
    if params:
        params["dimensions_mm"] = dimensions
    asset_id = f"cleanroom-{CURRENT_CATEGORY.split('_', 1)[0]}-{CURRENT_KEY}"
    safe_label = "".join(
        "_" if char in '\\/:*?"<>|' else char for char in CURRENT_LABEL
    )
    filename = f"{CURRENT_CATEGORY.split('_', 1)[0]}_{safe_label}.glb"
    thumbname = f"{asset_id}.png"
    export_variant(CURRENT_PREFIX, MODEL_DIR / filename)
    render_variant(CURRENT_PREFIX, center, max(size.x, size.y, size.z), THUMB_DIR / thumbname)
    ASSETS.append(
        {
            "id": asset_id,
            "category": CURRENT_CATEGORY,
            "name": CURRENT_LABEL,
            "variant": CURRENT_KEY,
            "file": f"models/{filename}",
            "thumbnail": f"thumbnails/{thumbname}",
            **dimensions,
            "license": "Original procedural model",
            "sourceRefs": [entry.get("source") for entry in REFS.get(CURRENT_CATEGORY, [])],
            "notes": "参数化初版；参考图标为尺寸未标，具体工程尺寸需按图纸确认。",
        }
    )
    CURRENT_ROOT = None
    CURRENT_PREFIX = ""


def ensure_box_uvs(obj, scale=1.0):
    """为无 UV 的网格补盒式投影 UV；纹理坐标按米重复。"""
    if obj.type != "MESH":
        return
    mesh = obj.data
    if len(mesh.polygons) == 0:
        return
    if not mesh.uv_layers:
        mesh.uv_layers.new(name="UVMap")
    uv_layer = mesh.uv_layers.active
    if uv_layer is None:
        return
    for polygon in mesh.polygons:
        normal = polygon.normal
        ax, ay, az = abs(normal.x), abs(normal.y), abs(normal.z)
        for loop_index in polygon.loop_indices:
            vertex = mesh.vertices[mesh.loops[loop_index].vertex_index]
            co = vertex.co
            if ax >= ay and ax >= az:
                u, v = co.y * scale, co.z * scale
            elif ay >= ax and ay >= az:
                u, v = co.x * scale, co.z * scale
            else:
                u, v = co.x * scale, co.y * scale
            uv_layer.data[loop_index].uv = (u, v)


def export_variant(prefix, path):
    for obj in SCENE.objects:
        if obj.name.startswith(prefix) and obj.type == "MESH":
            ensure_box_uvs(obj, 3.0)
    selected = []
    for obj in SCENE.objects:
        if obj.name.startswith(prefix):
            obj.hide_viewport = False
            obj.select_set(True)
            selected.append(obj)
        else:
            obj.select_set(False)
    if selected:
        bpy.context.view_layer.objects.active = selected[0]
        bpy.ops.export_scene.gltf(
            filepath=str(path),
            export_format="GLB",
            use_selection=True,
            export_apply=True,
            export_extras=True,
            export_yup=True,
            export_cameras=False,
            export_lights=False,
            export_texcoords=True,
            export_normals=True,
        )


def render_variant(prefix, center, max_dim, path):
    global FLOOR
    max_dim = max(max_dim, 0.3)
    FLOOR.hide_render = True
    for obj in SCENE.objects:
        if obj.name.startswith(prefix):
            obj.hide_render = False
    for obj in SCENE.objects:
        if obj.users_collection and obj.users_collection[0] in (
            COLLECTIONS["01_主体"],
            COLLECTIONS["02_连接件"],
            COLLECTIONS["03_材质细节"],
        ) and not obj.name.startswith(prefix):
            obj.hide_render = True
    direction = Vector((1.2, -1.8, 1.35)).normalized()
    if CURRENT_CATEGORY.startswith("07"):
        direction = Vector((-1.6, -1.8, 1.25)).normalized()
    elif CURRENT_CATEGORY.startswith("09"):
        direction = Vector((1.3, 2.2, 1.1)).normalized()
    elif CURRENT_CATEGORY.startswith("12"):
        direction = Vector((0.9, -2.4, 1.0)).normalized()
    camera_distance = max_dim * 2.4
    CAMERA.location = center + direction * camera_distance
    CAMERA.rotation_euler = (-direction).to_track_quat("-Z", "Y").to_euler()
    CAMERA.data.ortho_scale = max_dim * 1.35
    for index, light in enumerate(LIGHTS):
        offsets = [
            (1.5, -2.0, 2.1),
            (-1.8, -1.2, 1.35),
            (0.0, 2.0, 2.0),
        ][index]
        light.location = center + Vector(offsets) * max_dim
        light.data.energy = [520, 260, 380][index] * max(max_dim, 0.8)
        light.data.size = max_dim * 1.8
    SCENE.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)


def save_category_blend(category):
    path = BLEND_DIR / f"{category}.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(path))
    return path


# ---------------------------------------------------------------------------
# Component builders
# ---------------------------------------------------------------------------


def build_01_screw_hanger():
    begin_variant("01_丝杆与吊装", "screw-hanger", "丝杆吊装总成")
    # Beam clamp at top
    add_box("梁夹_左板", (0.08, 0.012, 0.14), (0, -0.045, 1.42), dark_metal())
    add_box("梁夹_右板", (0.08, 0.012, 0.14), (0, 0.045, 1.42), dark_metal())
    add_box("梁夹_顶板", (0.09, 0.11, 0.012), (0, 0, 1.495), dark_metal())
    add_cylinder("梁夹_锁紧螺栓", 0.008, 0.12, (0.05, 0, 1.42), stainless(), axis="Y", vertices=16)
    add_cylinder("梁夹_螺母", 0.014, 0.014, (0.065, 0, 1.42), steel(), axis="Y", vertices=6)
    # Threaded rod
    rod_top = 1.36
    rod_bottom = 0.22
    rod_length = rod_top - rod_bottom
    add_cylinder("丝杆_芯", 0.0105, rod_length, (0, 0, (rod_top + rod_bottom) / 2), steel(), vertices=24, bevel=0.0004)
    points = []
    turns = 32
    steps = turns * 18
    for index in range(steps + 1):
        t = index / steps
        angle = t * turns * math.tau
        points.append((0.0108 * math.cos(angle), 0.0108 * math.sin(angle), rod_bottom + t * rod_length))
    curve = bpy.data.curves.new(CURRENT_PREFIX + "丝杆_螺纹曲线", "CURVE")
    curve.dimensions = "3D"
    spline = curve.splines.new("POLY")
    spline.points.add(len(points) - 1)
    for point, co in zip(spline.points, points):
        point.co = (*co, 1)
    curve.bevel_depth = 0.0013
    curve.bevel_resolution = 1
    thread = bpy.data.objects.new(CURRENT_PREFIX + "丝杆_螺纹", curve)
    assign_material(thread, stainless())
    COLLECTIONS["01_主体"].objects.link(thread)
    thread.parent = CURRENT_ROOT
    # Convert the thread to mesh so glTF exports it.
    bpy.context.view_layer.objects.active = thread
    thread.select_set(True)
    bpy.ops.object.convert(target="MESH")
    thread.select_set(False)
    # Nuts and washers
    for index, z in enumerate((1.30, 1.24, 0.42, 0.34)):
        add_cylinder(f"螺母{index + 1}", 0.02, 0.018, (0, 0, z), steel(), vertices=6)
        add_cylinder(f"垫圈{index + 1}", 0.028, 0.003, (0, 0, z + 0.012), steel(), vertices=24, bevel=0.0002)
    # C-channel crossbar
    add_box("槽钢_腹板", (0.8, 0.006, 0.08), (0, -0.019, 0.28), steel())
    add_box("槽钢_上翼缘", (0.8, 0.045, 0.006), (0, -0.001, 0.318), steel())
    add_box("槽钢_下翼缘", (0.8, 0.045, 0.006), (0, -0.001, 0.242), steel())
    for index in range(5):
        x = -0.32 + index * 0.16
        add_cylinder(f"槽钢_冲孔{index + 1}", 0.014, 0.01, (x, -0.019, 0.28), dark_metal(), axis="Y", vertices=16)
    # Hanger brackets and crossbar
    for x in (-0.26, 0.26):
        add_box(f"吊架_立板{x}", (0.012, 0.05, 0.18), (x, 0.0, 0.17), steel())
        add_box(f"吊架_底托{x}", (0.04, 0.12, 0.012), (x, 0.0, 0.075), steel())
        add_cylinder(f"吊架_连接螺栓{x}", 0.006, 0.055, (x, 0.0, 0.28), steel(), axis="Y")
    add_box("风管承重横担", (0.7, 0.04, 0.03), (0, 0.0, 0.10), dark_metal())
    add_box("承重横担_垫板", (0.7, 0.08, 0.006), (0, 0.0, 0.12), black_rubber())
    finish_variant()


def build_02_aluminum_frame():
    begin_variant("02_铝型材", "aluminum-frame", "铝型材框架")
    length = 1.2
    section = 0.045

    def profile(name, profile_length, loc, axis):
        if axis == "X":
            size = (profile_length, section, section)
            rot = (0, 0, 0)
        else:
            size = (section, profile_length, section)
            rot = (0, 0, 0)
        add_box(name + "_主体", size, loc, aluminum(), bevel=0.0012)
        # Dark T-slot lines on visible faces
        if axis == "X":
            for side_y in (-section / 2 - 0.0002, section / 2 + 0.0002):
                add_box(name + "_槽", (profile_length - 0.03, 0.003, 0.012), (loc[0], loc[1] + side_y, loc[2]), dark_metal(), bevel=0.0003)
            add_box(name + "_顶槽", (profile_length - 0.03, 0.012, 0.003), (loc[0], loc[1], loc[2] + section / 2 + 0.0002), dark_metal(), bevel=0.0003)
        else:
            for side_x in (-section / 2 - 0.0002, section / 2 + 0.0002):
                add_box(name + "_槽", (0.003, profile_length - 0.03, 0.012), (loc[0] + side_x, loc[1], loc[2]), dark_metal(), bevel=0.0003)
            add_box(name + "_顶槽", (0.012, profile_length - 0.03, 0.003), (loc[0], loc[1], loc[2] + section / 2 + 0.0002), dark_metal(), bevel=0.0003)

    z = section / 2
    profile("前梁", length, (0, -length / 2, z), "X")
    profile("后梁", length, (0, length / 2, z), "X")
    profile("左梁", length, (-length / 2, 0, z), "Y")
    profile("右梁", length, (length / 2, 0, z), "Y")
    profile("中梁", length, (0, 0, z), "Y")
    for x in (-length / 2, length / 2):
        for y in (-length / 2, length / 2):
            add_box(f"角码_{x}_{y}", (0.07, 0.07, 0.035), (x, y, z), dark_metal(), bevel=0.001)
            add_cylinder(f"角码螺栓_{x}_{y}", 0.005, 0.012, (x, y, z + 0.023), steel(), vertices=6)
    # Wall/ceiling edge trim
    add_box("收边型材_外", (length + 0.04, 0.02, 0.06), (0, -length / 2 - 0.012, z + section / 2), white_paint(), bevel=0.001)
    add_box("收边型材_内", (length + 0.04, 0.012, 0.03), (0, -length / 2 + 0.004, z + section / 2 + 0.025), gray_paint(), bevel=0.001)
    finish_variant()


def build_03_cleanroom_panel():
    begin_variant("03_彩钢板", "cleanroom-panel", "机制彩钢夹芯板")
    width, thickness, height = 1.2, 0.05, 2.4
    add_box("面板_外皮", (width, 0.001, height), (0, thickness / 2, height / 2), white_paint(), bevel=0.0004)
    add_box("面板_内皮", (width, 0.001, height), (0, -thickness / 2, height / 2), white_paint(), bevel=0.0004)
    add_box("面板_芯材", (width - 0.01, thickness - 0.002, height - 0.01), (0, 0, height / 2), foam(), bevel=0.0003)
    add_box("面板_企口凸", (width, 0.008, height - 0.02), (0, thickness / 2 + 0.004, height / 2), white_paint(), bevel=0.0003)
    add_box("面板_企口槽", (width, 0.008, height - 0.02), (0, -thickness / 2 - 0.004, height / 2), gray_paint(), bevel=0.0003)
    add_box("面板_上收边", (width, thickness + 0.02, 0.018), (0, 0, height - 0.009), aluminum(), bevel=0.0005)
    add_box("面板_下收边", (width, thickness + 0.02, 0.018), (0, 0, 0.009), aluminum(), bevel=0.0005)
    add_box("面板_竖向接缝", (0.004, thickness + 0.004, height - 0.04), (width / 2 - 0.002, 0, height / 2), gray_paint(), bevel=0.0002)
    finish_variant()


def build_04_rect_duct():
    begin_variant("04_矩形风管直管", "rect-duct", "矩形风管直管")
    add_duct_straight("风管", 1.5, 0.6, 0.4, 0.0012, (0, 0, 0.4), steel())
    add_box("风管_加固筋A", (0.018, 0.61, 0.008), (-0.35, 0, 0.601), steel(), bevel=0.0004)
    add_box("风管_加固筋B", (0.018, 0.61, 0.008), (0.35, 0, 0.601), steel(), bevel=0.0004)
    add_box("风管_加固筋C", (0.018, 0.61, 0.008), (0, 0, 0.199), steel(), bevel=0.0004)
    for y in (-0.18, 0.18):
        add_box(f"风管_吊耳{y}", (0.05, 0.02, 0.06), (0, y, 0.625), steel(), bevel=0.001)
    finish_variant()


def build_05_reducer():
    begin_variant("05_风管变径", "reducer-concentric", "风管变径（同心）")
    add_reducer_variant("变径", (0.8, 0.5), (0.4, 0.25), 0.65, 0.0012, 0.0, steel())
    finish_variant()
    begin_variant("05_风管变径", "reducer-eccentric", "风管变径（偏心）")
    add_reducer_variant("变径", (0.8, 0.5), (0.4, 0.25), 0.65, 0.0012, -0.125, steel())
    finish_variant()


def build_06_flange():
    begin_variant("06_风管法兰与螺栓", "duct-flange", "风管法兰与螺栓")
    width, height = 0.8, 0.5
    add_frame("法兰A", width, height, 0.04, 0.025, (0, -0.016, 0.25), steel(), bolts=10, rot_z=math.pi / 2)
    add_frame("法兰B", width, height, 0.04, 0.025, (0, 0.016, 0.25), steel(), bolts=10, rot_z=math.pi / 2)
    add_box("密封垫", (width - 0.02, 0.005, height - 0.02), (0, 0, 0.25), black_rubber(), bevel=0.0004)
    for side, y in (("前", -0.031), ("后", 0.031)):
        for index, x in enumerate((-0.3, -0.1, 0.1, 0.3)):
            for z in (0.04, 0.46):
                add_cylinder(f"{side}螺栓上{index}_{z}", 0.009, 0.018, (x, y, z), steel(), axis="Y", vertices=6)
                add_cylinder(f"{side}垫圈上{index}_{z}", 0.016, 0.003, (x, y, z), steel(), axis="Y", vertices=20)
        for index, z in enumerate((0.15, 0.35)):
            for x in (-0.365, 0.365):
                add_cylinder(f"{side}螺栓侧{index}_{x}", 0.009, 0.018, (x, y, z), steel(), axis="Y", vertices=6)
                add_cylinder(f"{side}垫圈侧{index}_{x}", 0.016, 0.003, (x, y, z), steel(), axis="Y", vertices=20)
    finish_variant()


def add_rect_flange_xy(
    name,
    width,
    depth,
    bar,
    thickness,
    z,
    center,
    mat,
    bolts=0,
):
    """水平矩形法兰/加强框（XY 平面，厚度沿 Z）。"""
    cx, cy = center
    add_box(
        f"{name}_前",
        (width, bar, thickness),
        (cx, cy - depth / 2 + bar / 2, z + thickness / 2),
        mat,
        bevel=0.0008,
    )
    add_box(
        f"{name}_后",
        (width, bar, thickness),
        (cx, cy + depth / 2 - bar / 2, z + thickness / 2),
        mat,
        bevel=0.0008,
    )
    add_box(
        f"{name}_左",
        (bar, depth, thickness),
        (cx - width / 2 + bar / 2, cy, z + thickness / 2),
        mat,
        bevel=0.0008,
    )
    add_box(
        f"{name}_右",
        (bar, depth, thickness),
        (cx + width / 2 - bar / 2, cy, z + thickness / 2),
        mat,
        bevel=0.0008,
    )
    if bolts <= 0:
        return
    points = []
    for x in (-width / 2 + bar * 2.0, 0, width / 2 - bar * 2.0):
        points.append((cx + x, cy - depth / 2 + bar / 2))
        points.append((cx + x, cy + depth / 2 - bar / 2))
    for y in (-depth / 4, depth / 4):
        points.append((cx - width / 2 + bar / 2, cy + y))
        points.append((cx + width / 2 - bar / 2, cy + y))
    for index, (bx, by) in enumerate(points[:bolts]):
        add_cylinder(
            f"{name}_垫圈{index + 1}",
            0.0105,
            0.003,
            (bx, by, z + thickness + 0.0015),
            stainless(),
            vertices=12,
            bevel=0.0002,
        )
        add_cylinder(
            f"{name}_螺栓{index + 1}",
            0.0062,
            0.014,
            (bx, by, z + thickness + 0.008),
            steel(),
            vertices=6,
            bevel=0.0002,
        )


def add_rect_ring_xy(name, width, depth, bar, thickness, z, center, mat):
    """无螺栓的水平矩形加强筋。"""
    add_rect_flange_xy(name, width, depth, bar, thickness, z, center, mat, bolts=0)


def add_oriented_rect_flange(
    name,
    center,
    width_y,
    height_u,
    bar,
    thickness,
    angle,
    mat,
    bolts=0,
):
    """与 XY 平面成 angle 角的矩形法兰；局部 u 在 XZ 平面内。"""
    c = Vector(center)
    u = Vector((math.cos(angle), 0, -math.sin(angle)))
    d = Vector((math.sin(angle), 0, math.cos(angle)))
    rot = (0, angle, 0)
    for sign in (-1, 1):
        p = c + u * (sign * (height_u / 2 + bar / 2))
        add_box(
            f"{name}_横{sign}",
            (bar, width_y + 2 * bar, thickness),
            tuple(p),
            mat,
            rot=rot,
            bevel=0.0008,
        )
    for sign in (-1, 1):
        p = c + Vector((0, sign * (width_y / 2 + bar / 2), 0))
        add_box(
            f"{name}_纵{sign}",
            (height_u, bar, thickness),
            tuple(p),
            mat,
            rot=rot,
            bevel=0.0008,
        )
    if bolts <= 0:
        return
    points = []
    for sign in (-1, 1):
        for y in (-width_y / 2, 0, width_y / 2):
            points.append(u * (sign * height_u / 2) + Vector((0, y, 0)))
    for sign in (-1, 1):
        for uu in (-height_u / 4, height_u / 4):
            points.append(u * uu + Vector((0, sign * width_y / 2, 0)))
    for index, offset in enumerate(points[:bolts]):
        washer = add_cylinder(
            f"{name}_垫圈{index + 1}",
            0.0105,
            0.003,
            tuple(c + d * (thickness / 2 + 0.0015) + offset),
            stainless(),
            vertices=12,
            bevel=0.0002,
        )
        washer.rotation_euler = rot
        bolt = add_cylinder(
            f"{name}_螺栓{index + 1}",
            0.0062,
            0.014,
            tuple(c + d * (thickness / 2 + 0.008) + offset),
            steel(),
            vertices=6,
            bevel=0.0002,
        )
        bolt.rotation_euler = rot


def add_saddle_body_90(
    base_w,
    base_d,
    top_w,
    top_d,
    top_x,
    body_bottom,
    body_top,
    collar_len,
    flange_t,
    base_bar,
    top_bar,
):
    zb = body_bottom
    zt = body_top
    bw, bd = base_w / 2, base_d / 2
    tw, td = top_w / 2, top_d / 2
    base = [
        (-bw, -bd, zb),
        (bw, -bd, zb),
        (bw, bd, zb),
        (-bw, bd, zb),
    ]
    top = [
        (top_x - tw, -td, zt),
        (top_x + tw, -td, zt),
        (top_x + tw, td, zt),
        (top_x - tw, td, zt),
    ]
    add_quad_panel("马蹄口_前板", [base[0], base[1], top[1], top[0]], steel(), thickness=0.0015)
    add_quad_panel("马蹄口_后板", [base[3], base[2], top[2], top[3]], steel(), thickness=0.0015)
    add_quad_panel("马蹄口_左板", [base[0], base[3], top[3], top[0]], steel(), thickness=0.0015)
    add_quad_panel("马蹄口_右板", [base[1], base[2], top[2], top[1]], steel(), thickness=0.0015)
    # 中部加强筋
    mid_z = zb + (zt - zb) * 0.5
    add_rect_ring_xy(
        "马蹄口_中部加强筋",
        (base_w + top_w) / 2,
        (base_d + top_d) / 2,
        0.012,
        0.006,
        mid_z,
        (top_x / 2, 0),
        steel(),
    )
    # 支管短直段
    collar_top = zt + collar_len
    add_box("马蹄口_短颈前", (top_w, 0.0015, collar_len), (top_x, -td, zt + collar_len / 2), steel(), bevel=0.0004)
    add_box("马蹄口_短颈后", (top_w, 0.0015, collar_len), (top_x, td, zt + collar_len / 2), steel(), bevel=0.0004)
    add_box("马蹄口_短颈左", (0.0015, top_d, collar_len), (top_x - tw, 0, zt + collar_len / 2), steel(), bevel=0.0004)
    add_box("马蹄口_短颈右", (0.0015, top_d, collar_len), (top_x + tw, 0, zt + collar_len / 2), steel(), bevel=0.0004)
    # 大端法兰 + 支管法兰
    add_rect_flange_xy(
        "马蹄口_大端法兰",
        base_w + 2 * base_bar,
        base_d + 2 * base_bar,
        base_bar,
        0.025,
        0.0,
        (0, 0),
        steel(),
        bolts=10,
    )
    add_rect_flange_xy(
        "马蹄口_支管法兰",
        top_w + 2 * top_bar,
        top_d + 2 * top_bar,
        top_bar,
        flange_t,
        collar_top,
        (top_x, 0),
        steel(),
        bolts=8,
    )
    # 大端内侧密封条
    add_rect_ring_xy(
        "马蹄口_大端密封条",
        base_w - 0.02,
        base_d - 0.02,
        0.012,
        0.006,
        0.028,
        (0, 0),
        black_rubber(),
    )
    return collar_top + flange_t


def add_saddle_body_45(
    base_w,
    base_d,
    top_w,
    top_h,
    base_x,
    body_bottom,
    branch_len,
    collar_len,
    flange_t,
    base_bar,
    top_bar,
):
    """45° 斜接偏移：两端开口保持水平，筒身一侧斜收。"""
    body_top = body_bottom + branch_len * 0.72
    top_x = base_x + branch_len * 0.72
    return add_saddle_body_90(
        base_w=base_w,
        base_d=base_d,
        top_w=top_w,
        top_d=top_h,
        top_x=top_x,
        body_bottom=body_bottom,
        body_top=body_top,
        collar_len=collar_len,
        flange_t=flange_t,
        base_bar=base_bar,
        top_bar=top_bar,
    )

def add_vertical_frame_x(
    name,
    x,
    width_y,
    height_z,
    center_y,
    center_z,
    bar,
    thickness,
    mat,
    bolts=0,
    bolt_side=1,
):
    """YZ 平面内的竖直法兰，厚度沿 X；用于水平风管两端。"""
    add_box(
        f"{name}_上",
        (thickness, width_y + 2 * bar, bar),
        (x, center_y, center_z + height_z / 2 + bar / 2),
        mat,
        bevel=0.0008,
    )
    add_box(
        f"{name}_下",
        (thickness, width_y + 2 * bar, bar),
        (x, center_y, center_z - height_z / 2 - bar / 2),
        mat,
        bevel=0.0008,
    )
    add_box(
        f"{name}_左",
        (thickness, bar, height_z),
        (x, center_y - width_y / 2 - bar / 2, center_z),
        mat,
        bevel=0.0008,
    )
    add_box(
        f"{name}_右",
        (thickness, bar, height_z),
        (x, center_y + width_y / 2 + bar / 2, center_z),
        mat,
        bevel=0.0008,
    )
    if bolts <= 0:
        return
    points = []
    for yy in (-width_y / 2, 0, width_y / 2):
        points.append((yy, height_z / 2))
        points.append((yy, -height_z / 2))
    for zz in (-height_z / 4, height_z / 4):
        points.append((-width_y / 2, zz))
        points.append((width_y / 2, zz))
    for index, (yy, zz) in enumerate(points[:bolts]):
        add_cylinder(
            f"{name}_垫圈{index + 1}",
            0.0105,
            0.003,
            (x + bolt_side * (thickness / 2 + 0.0015), center_y + yy, center_z + zz),
            stainless(),
            axis="X",
            vertices=12,
            bevel=0.0002,
        )
        add_cylinder(
            f"{name}_螺栓{index + 1}",
            0.0062,
            0.014,
            (x + bolt_side * (thickness / 2 + 0.008), center_y + yy, center_z + zz),
            steel(),
            axis="X",
            vertices=6,
            bevel=0.0002,
        )


def add_vertical_ring_x(
    name,
    x,
    width_y,
    height_z,
    center_y,
    center_z,
    bar,
    thickness,
    mat,
):
    add_vertical_frame_x(
        name,
        x,
        width_y,
        height_z,
        center_y,
        center_z,
        bar,
        thickness,
        mat,
        bolts=0,
    )


def add_saddle_horizontal(
    length,
    large_w,
    large_h,
    small_w,
    small_h,
    offset_y,
    offset_z,
    large_bar,
    small_bar,
    flange_t,
    mat,
):
    """水平轴向马蹄口：大端朝左（-X），小端朝右（+X）。"""
    x1 = -length / 2
    x2 = length / 2
    large_y = 0.0
    large_z = large_h / 2
    small_y = offset_y
    small_z = large_h / 2 + offset_z
    lw, lh = large_w / 2, large_h / 2
    sw, sh = small_w / 2, small_h / 2

    large = [
        (x1, large_y - lw, large_z - lh),
        (x1, large_y + lw, large_z - lh),
        (x1, large_y + lw, large_z + lh),
        (x1, large_y - lw, large_z + lh),
    ]
    small = [
        (x2, small_y - sw, small_z - sh),
        (x2, small_y + sw, small_z - sh),
        (x2, small_y + sw, small_z + sh),
        (x2, small_y - sw, small_z + sh),
    ]

    add_quad_panel("马蹄口_底板", [large[0], large[1], small[1], small[0]], mat, thickness=0.0015)
    add_quad_panel("马蹄口_顶板", [large[3], large[2], small[2], small[3]], mat, thickness=0.0015)
    add_quad_panel("马蹄口_左板", [large[0], large[3], small[3], small[0]], mat, thickness=0.0015)
    add_quad_panel("马蹄口_右板", [large[1], large[2], small[2], small[1]], mat, thickness=0.0015)

    # 中部加强框
    mid_y = (large_y + small_y) / 2
    mid_z = (large_z + small_z) / 2
    add_vertical_ring_x(
        "马蹄口_中部加强框",
        0.0,
        (large_w + small_w) / 2,
        (large_h + small_h) / 2,
        mid_y,
        mid_z,
        0.012,
        0.006,
        steel(),
    )

    add_vertical_frame_x(
        "马蹄口_大端法兰",
        x1,
        large_w,
        large_h,
        large_y,
        large_z,
        large_bar,
        flange_t,
        steel(),
        bolts=10,
        bolt_side=-1,
    )
    add_vertical_frame_x(
        "马蹄口_小端法兰",
        x2,
        small_w,
        small_h,
        small_y,
        small_z,
        small_bar,
        flange_t,
        steel(),
        bolts=6,
    )
    add_vertical_ring_x(
        "马蹄口_大端密封条",
        x1 + 0.025,
        large_w - 0.02,
        large_h - 0.02,
        large_y,
        large_z,
        0.012,
        0.006,
        black_rubber(),
    )


def build_07_saddle():
    # 水平轴向：大端朝左、小端朝右；90° 端部对齐，45° 端部斜偏移。
    begin_variant("07_风管马蹄口", "saddle-90", "风管马蹄口（90°）")
    add_saddle_horizontal(
        length=0.60,
        large_w=1.08,
        large_h=0.62,
        small_w=0.62,
        small_h=0.32,
        offset_y=0.23,
        offset_z=0.15,
        large_bar=0.056,
        small_bar=0.03,
        flange_t=0.025,
        mat=steel(),
    )
    finish_variant()

    begin_variant("07_风管马蹄口", "saddle-45", "风管马蹄口（45°）")
    add_saddle_horizontal(
        length=0.55,
        large_w=1.0,
        large_h=0.62,
        small_w=0.60,
        small_h=0.32,
        offset_y=0.10,
        offset_z=0.0,
        large_bar=0.05,
        small_bar=0.03,
        flange_t=0.025,
        mat=steel(),
    )
    finish_variant()

def build_08_damper():
    begin_variant("08_风阀", "damper", "手动多叶风量调节阀")
    width, height, length = 0.6, 0.4, 0.25
    add_frame("阀体框A", width, height, 0.035, 0.028, (-length / 2, 0, height / 2), steel(), bolts=6)
    add_frame("阀体框B", width, height, 0.035, 0.028, (length / 2, 0, height / 2), steel(), bolts=6)
    # Side and top/bottom plates make the short valve body.
    for y in (-width / 2, width / 2):
        add_box(f"阀体侧板{y}", (length, 0.004, height), (0, y, height / 2), steel(), bevel=0.0004)
    for z in (0.0, height):
        add_box(f"阀体上下板{z}", (length, width, 0.004), (0, 0, z), steel(), bevel=0.0004)
    blades = 3
    for index in range(blades):
        z = (index + 0.5) * height / blades
        add_box(
            f"叶片{index + 1}",
            (0.008, width - 0.02, height / blades * 0.86),
            (0, 0, z),
            gray_paint(),
            rot=(0, math.radians(28), 0),
            bevel=0.0008,
        )
        add_cylinder(f"叶片轴{index + 1}", 0.008, width + 0.05, (0, 0, z), stainless(), axis="Y", vertices=16)
    add_box("连杆", (0.012, 0.018, height - 0.06), (-length / 2 - 0.035, width / 2 + 0.025, height / 2), dark_metal(), bevel=0.0005)
    add_cylinder("手轮轴", 0.01, 0.08, (-length / 2 - 0.06, width / 2 + 0.055, height / 2), stainless(), axis="X", vertices=16)
    add_torus("红色手轮", 0.055, 0.012, (-length / 2 - 0.11, width / 2 + 0.055, height / 2), red_button(), rot=(0, math.pi / 2, 0))
    add_box("开度刻度", (0.002, 0.06, 0.012), (-length / 2 - 0.04, width / 2 + 0.01, height / 2 - 0.06), screen(), bevel=0.0002)
    # Present the damper with its flow axis along X for placement in the library.
    CURRENT_ROOT.rotation_euler[2] = math.pi / 2
    finish_variant()


def build_09_elbow():
    begin_variant("09_风管弯头", "elbow-90", "矩形圆弧弯头")
    add_elbow("弯头", 0.4, 0.6, 0.55, 0.0012, 90, 20)
    finish_variant()


def build_10_ffu():
    begin_variant("10_高效过滤器", "ffu", "高效送风口")
    width = depth = 0.62
    body_h = 0.28
    z0 = 0.78
    add_box("静压箱_顶板", (width, depth, 0.02), (0, 0, z0 + body_h), white_paint(), bevel=0.001)
    for x in (-width / 2, width / 2):
        add_box(f"静压箱_侧板{x}", (0.02, depth, body_h), (x, 0, z0 + body_h / 2), white_paint(), bevel=0.001)
    for y in (-depth / 2, depth / 2):
        add_box(f"静压箱_端板{y}", (width, 0.02, body_h), (0, y, z0 + body_h / 2), white_paint(), bevel=0.001)
    add_box("过滤器_边框", (width - 0.06, depth - 0.06, 0.08), (0, 0, z0 - 0.04), aluminum(), bevel=0.001)
    add_box("过滤器_滤芯", (width - 0.12, depth - 0.12, 0.05), (0, 0, z0 - 0.11), gray_paint(), bevel=0.0005)
    for index in range(11):
        add_box(f"滤芯_褶{index + 1}", (0.004, depth - 0.14, 0.045), (-width / 2 + 0.08 + index * (width - 0.16) / 10, 0, z0 - 0.11), dark_metal(), bevel=0.0002)
    add_box("散流板", (width, depth, 0.012), (0, 0, z0 - 0.16), white_paint(), bevel=0.0008)
    for ix in range(7):
        for iy in range(7):
            if (ix + iy) % 2:
                continue
            add_box(
                f"散流孔_{ix}_{iy}",
                (0.026, 0.026, 0.003),
                (-width / 2 + 0.08 + ix * 0.075, -depth / 2 + 0.08 + iy * 0.075, z0 - 0.167),
                dark_metal(),
                bevel=0.0002,
            )
    add_box("顶部接口", (0.28, 0.28, 0.12), (0, 0, z0 + body_h + 0.06), steel(), bevel=0.001)
    add_box("顶部接口法兰", (0.34, 0.34, 0.02), (0, 0, z0 + body_h + 0.13), steel(), bevel=0.001)
    for x in (-0.13, 0.13):
        for y in (-0.13, 0.13):
            add_cylinder(f"接口法兰螺栓{x}_{y}", 0.006, 0.018, (x, y, z0 + body_h + 0.15), stainless(), vertices=6)
    for x in (-0.24, 0.24):
        for y in (-0.24, 0.24):
            add_cylinder(f"吊杆{x}_{y}", 0.005, 0.55, (x, y, z0 + body_h + 0.28), steel(), vertices=12)
            add_cylinder(f"吊杆螺母{x}_{y}", 0.012, 0.012, (x, y, z0 + body_h + 0.54), steel(), vertices=6)
            add_box(f"吊耳{x}_{y}", (0.035, 0.02, 0.05), (x, y, z0 + body_h + 0.005), steel(), bevel=0.0005)
    add_box("控制盒", (0.16, 0.06, 0.10), (0.22, -0.34, z0 + body_h * 0.55), white_paint(), bevel=0.001)
    add_box("控制盒屏", (0.07, 0.002, 0.04), (0.22, -0.372, z0 + body_h * 0.58), screen(), bevel=0.0002)
    finish_variant()


def build_11_pass_box():
    begin_variant("11_传递窗", "pass-box", "嵌入式洁净传递窗")
    width, depth, height = 0.9, 0.6, 0.7
    t = 0.04
    z0 = 1.0
    add_box("箱体_顶", (width, depth, t), (0, 0, z0 + height - t / 2), white_paint(), bevel=0.001)
    add_box("箱体_底", (width, depth, t), (0, 0, z0 + t / 2), white_paint(), bevel=0.001)
    for x in (-width / 2 + t / 2, width / 2 - t / 2):
        add_box(f"箱体_侧{x}", (t, depth, height), (x, 0, z0 + height / 2), white_paint(), bevel=0.001)
    for y in (-depth / 2 + t / 2, depth / 2 - t / 2):
        add_box(f"箱体_端{y}", (width, t, height), (0, y, z0 + height / 2), white_paint(), bevel=0.001)
    # Both end faces get a glass door framed with stainless steel.
    for side, y in (("前", -depth / 2 - 0.012), ("后", depth / 2 + 0.012)):
        add_frame(f"{side}门框", width - 0.1, height - 0.1, 0.035, 0.025, (0, y, z0 + height / 2), stainless(), bolts=4, rot_z=math.pi / 2)
        add_glass(f"{side}观察玻璃", (0.62, 0.008, 0.46), (0, y - 0.015 * (-1 if side == "前" else 1), z0 + height / 2))
        add_handle(f"{side}拉手", 0.28 if side == "前" else -0.28, y - 0.04, z0 + height / 2, 0.18)
        add_box(f"{side}铰链A", (0.03, 0.03, 0.08), (-0.38, y - 0.02, z0 + height / 2 + 0.2), stainless(), bevel=0.0005)
        add_box(f"{side}铰链B", (0.03, 0.03, 0.08), (-0.38, y - 0.02, z0 + height / 2 - 0.2), stainless(), bevel=0.0005)
    add_box("互锁控制面板", (0.18, 0.03, 0.24), (0.29, -depth / 2 - 0.04, z0 + height * 0.65), white_paint(), bevel=0.001)
    add_box("互锁屏", (0.09, 0.002, 0.05), (0.29, -depth / 2 - 0.057, z0 + height * 0.7), screen(), bevel=0.0002)
    add_cylinder("互锁按钮绿", 0.012, 0.014, (0.24, -depth / 2 - 0.06, z0 + height * 0.58), green_button(), axis="Y", vertices=20)
    add_cylinder("互锁按钮红", 0.012, 0.014, (0.34, -depth / 2 - 0.06, z0 + height * 0.58), red_button(), axis="Y", vertices=20)
    add_cylinder("紫外灯", 0.012, 0.55, (0, 0, z0 + height - 0.09), screen(), axis="X", vertices=16)
    add_box("内胆_圆角衬板", (width - 2 * t - 0.02, depth - 2 * t - 0.02, 0.01), (0, 0, z0 + t + 0.01), aluminum(), bevel=0.002)
    finish_variant()


def build_12_air_shower():
    begin_variant("12_风淋室", "air-shower", "单人风淋室")
    width, depth, height = 1.2, 1.2, 2.2
    t = 0.05
    z0 = 0.05
    # Side walls and top/bottom; front/back are glass doors.
    side_walls = {}
    for side, x in (("左", -width / 2 + t / 2), ("右", width / 2 - t / 2)):
        side_walls[side] = add_box(
            f"箱体_侧墙{side}",
            (t, depth, height),
            (x, 0, z0 + height / 2),
            white_paint(),
            bevel=0.001,
        )
    add_box("箱体_顶", (width, depth, t), (0, 0, z0 + height - t / 2), white_paint(), bevel=0.001)
    add_box("箱体_底", (width, depth, t), (0, 0, z0 + t / 2), white_paint(), bevel=0.001)
    for side, y in (("前", -depth / 2 + 0.002), ("后", depth / 2 - 0.002)):
        add_frame(f"{side}门框", width - 0.08, height - 0.08, 0.04, 0.04, (0, y, z0 + height / 2), stainless(), bolts=6, rot_z=math.pi / 2)
        add_glass(f"{side}门玻璃", (width - 0.2, 0.01, height - 0.34), (0, y - 0.025 * (-1 if side == "前" else 1), z0 + height / 2))
        outward = -1 if side == "前" else 1
        handle_x = 0.53 if side == "前" else -0.53
        add_pull_handle(
            f"{side}门拉手",
            handle_x,
            y,
            z0 + height / 2,
            outward,
            0.42,
        )
        add_door_closer(f"{side}门闭门器", y, z0 + height - 0.13, outward)
        add_box(f"{side}门铰链A", (0.035, 0.03, 0.1), (-width / 2 + 0.09, y - 0.04, z0 + height / 2 + 0.55), stainless(), bevel=0.0005)
        add_box(f"{side}门铰链B", (0.035, 0.03, 0.1), (-width / 2 + 0.09, y - 0.04, z0 + height / 2 - 0.55), stainless(), bevel=0.0005)
    # Nozzle arrays on both inner side walls, facing the passage.
    # Reference photo: round adjustable nozzles, 5 rows x 2 columns per side,
    # recessed into the wall with a flush stainless bezel and matte-black cavity.
    for side, wall_x in (("左", -width / 2 + t / 2), ("右", width / 2 - t / 2)):
        into = 1 if side == "左" else -1
        inner_x = wall_x + into * (t / 2)
        cutters = []
        for row in range(5):
            for col in range(2):
                y = -0.28 + col * 0.56
                z = z0 + 0.60 + row * 0.26
                # Black gasket ring covers the cut edge; thin stainless ring
                # sits flush inside the round opening.
                gasket = add_torus(
                    f"{side}喷嘴_密封边_{row}_{col}",
                    0.053,
                    0.002,
                    (inner_x + into * 0.0003, y, z),
                    black_rubber(),
                    group="02_连接件",
                    rot=(0, math.pi / 2, 0),
                )
                ring = add_torus(
                    f"{side}喷嘴_外圈_{row}_{col}",
                    0.049,
                    0.0025,
                    (inner_x + into * 0.0002, y, z),
                    stainless(),
                    group="02_连接件",
                    rot=(0, math.pi / 2, 0),
                )
                socket = add_torus(
                    f"{side}喷嘴_凹座内圈_{row}_{col}",
                    0.046,
                    0.0028,
                    (inner_x - into * 0.017, y, z),
                    dark_metal(),
                    group="02_连接件",
                    rot=(0, math.pi / 2, 0),
                )
                # Dark back plate makes the shallow socket read as a recess.
                add_cylinder(
                    f"{side}喷嘴_凹座底板_{row}_{col}",
                    0.0495,
                    0.003,
                    (inner_x - into * 0.0245, y, z),
                    black_rubber(),
                    group="03_材质细节",
                    axis="X",
                    vertices=32,
                    bevel=0,
                )
                # Spherical adjustable nozzle: center sits inside the blind
                # cavity, front ball protrudes about 24 mm into the chamber.
                ball_center = inner_x - into * 0.003
                ball = add_sphere(
                    f"{side}喷嘴_球头_{row}_{col}",
                    0.027,
                    (ball_center, y, z),
                    stainless(),
                    group="03_材质细节",
                    segments=32,
                    ring_count=20,
                )
                # Small black outlet on the front face of the ball.
                outlet_x = ball_center + into * 0.0265
                add_cylinder(
                    f"{side}喷嘴_出风孔_{row}_{col}",
                    0.0105,
                    0.004,
                    (outlet_x - into * 0.001, y, z),
                    black_rubber(),
                    group="03_材质细节",
                    axis="X",
                    vertices=24,
                    bevel=0,
                )
                # Blind cutter: 2 mm into the chamber, 30 mm into the 50 mm wall.
                cutter = add_cylinder(
                    f"{side}喷嘴_开孔刀_{row}_{col}",
                    0.050,
                    0.032,
                    (inner_x - into * 0.014, y, z),
                    None,
                    group="01_主体",
                    axis="X",
                    vertices=32,
                    bevel=0,
                )
                cutters.append(cutter)
        # Apply the wall bevel first, then cut the through-holes. The cutter
        # objects are temporary and are deleted after the boolean operation.
        wall = side_walls[side]
        bpy.ops.object.select_all(action="DESELECT")
        wall.select_set(True)
        bpy.context.view_layer.objects.active = wall
        for modifier in list(wall.modifiers):
            bpy.ops.object.modifier_apply(modifier=modifier.name)
        for cutter in cutters:
            boolean = wall.modifiers.new("风口开孔", "BOOLEAN")
            boolean.operation = "DIFFERENCE"
            boolean.solver = "EXACT"
            boolean.object = cutter
            bpy.context.view_layer.objects.active = wall
            bpy.ops.object.modifier_apply(modifier=boolean.name)
        for cutter in cutters:
            bpy.data.objects.remove(cutter, do_unlink=True)
    # Top plenum/filter, bottom return grille.
    add_box("顶部静压箱", (width - 0.12, depth - 0.12, 0.16), (0, 0, z0 + height - 0.12), gray_paint(), bevel=0.001)
    add_box("顶部过滤器", (width - 0.24, depth - 0.24, 0.06), (0, 0, z0 + height - 0.23), dark_metal(), bevel=0.0005)
    add_box("底部回风格栅", (width - 0.2, depth - 0.2, 0.02), (0, 0, z0 + 0.12), aluminum(), bevel=0.0005)
    for index in range(6):
        add_box(
            f"底部回风槽{index + 1}",
            (width - 0.26, 0.035, 0.003),
            (0, -depth / 2 + 0.15 + index * (depth - 0.3) / 5, z0 + 0.131),
            dark_metal(),
            bevel=0.0002,
        )
    add_box("控制面板", (0.2, 0.04, 0.3), (width / 2 + 0.02, -0.1, z0 + 1.35), white_paint(), bevel=0.001)
    add_box("控制面板屏", (0.12, 0.002, 0.08), (width / 2 + 0.041, -0.1, z0 + 1.4), screen(), bevel=0.0002)
    add_cylinder("控制按钮绿", 0.015, 0.018, (width / 2 + 0.045, -0.18, z0 + 1.3), green_button(), axis="X", vertices=20)
    add_cylinder("控制按钮红", 0.02, 0.02, (width / 2 + 0.045, -0.02, z0 + 1.3), red_button(), axis="X", vertices=20)
    add_box("顶部照明", (0.5, 0.08, 0.03), (0, 0, z0 + height - 0.28), white_paint(), bevel=0.0005)
    finish_variant()


def build_13_cargo_shower():
    begin_variant("13_货淋室", "cargo-shower", "货淋室")
    width, depth, height = 2.2, 3.0, 2.4
    t = 0.06
    z0 = 0.05
    for x in (-width / 2 + t / 2, width / 2 - t / 2):
        add_box(f"箱体_侧墙{x}", (t, depth, height), (x, 0, z0 + height / 2), white_paint(), bevel=0.001)
    add_box("箱体_顶", (width, depth, t), (0, 0, z0 + height - t / 2), white_paint(), bevel=0.001)
    add_box("箱体_底", (width, depth, t), (0, 0, z0 + t / 2), white_paint(), bevel=0.001)
    # Blue roller doors at both ends, with guide rails and top roller boxes.
    for side, y in (("前", -depth / 2), ("后", depth / 2)):
        add_frame(f"{side}门洞框", width - 0.16, height - 0.16, 0.06, 0.08, (0, y, z0 + height / 2), stainless(), bolts=8, rot_z=math.pi / 2)
        add_box(f"{side}卷帘箱", (width, 0.28, 0.36), (0, y - 0.05 * (-1 if side == "前" else 1), z0 + height + 0.12), white_paint(), bevel=0.001)
        for index in range(12):
            z = z0 + 0.22 + index * 0.16
            add_box(
                f"{side}卷帘片{index + 1}",
                (width - 0.28, 0.012, 0.145),
                (0, y - 0.10 * (-1 if side == "前" else 1), z),
                blue_curtain(),
                rot=(math.radians(1.6) * math.sin(index * 1.7), 0, 0),
                bevel=0.0008,
            )
        add_box(f"{side}卷帘底梁", (width - 0.24, 0.05, 0.06), (0, y - 0.1 * (-1 if side == "前" else 1), z0 + 0.12), dark_metal(), bevel=0.001)
        for x in (-width / 2 + 0.1, width / 2 - 0.1):
            add_box(f"{side}导轨{x}", (0.05, 0.06, height - 0.3), (x, y - 0.12 * (-1 if side == "前" else 1), z0 + height / 2), stainless(), bevel=0.001)
        add_box(f"{side}安全感应器", (0.12, 0.04, 0.08), (width / 2 - 0.18, y - 0.2 * (-1 if side == "前" else 1), z0 + 1.4), dark_metal(), bevel=0.0005)
    for side, x in (("左", -width / 2 + t + 0.03), ("右", width / 2 - t - 0.03)):
        for row in range(3):
            for col in range(4):
                y = -1.05 + col * 0.7
                z = z0 + 0.65 + row * 0.38
                add_cylinder(f"{side}喷嘴_{row}_{col}", 0.06, 0.12, (x, y, z), stainless(), axis="X", vertices=24, bevel=0.001)
                add_cylinder(f"{side}喷嘴口_{row}_{col}", 0.028, 0.125, (x + (0.06 if side == "左" else -0.06), y, z), screen(), axis="X", vertices=20, bevel=0.0005)
    add_box("顶部静压箱", (width - 0.2, depth - 0.2, 0.22), (0, 0, z0 + height - 0.15), gray_paint(), bevel=0.001)
    add_box("顶部过滤器", (width - 0.36, depth - 0.36, 0.08), (0, 0, z0 + height - 0.28), dark_metal(), bevel=0.0005)
    add_box("控制柜", (0.4, 0.2, 0.9), (width / 2 + 0.08, 0.3, z0 + 1.2), white_paint(), bevel=0.001)
    add_box("控制柜屏", (0.25, 0.002, 0.12), (width / 2 + 0.19, 0.3, z0 + 1.4), screen(), bevel=0.0002)
    add_cylinder("控制柜急停", 0.025, 0.025, (width / 2 + 0.19, 0.18, z0 + 1.05), red_button(), axis="X", vertices=20)
    finish_variant()


def build_14_electrical_cabinet():
    begin_variant("14_配电柜", "electrical-cabinet", "落地式配电控制柜")
    width, depth, height = 0.8, 0.4, 1.8
    z0 = 0.1
    add_box("底座", (width, depth, z0), (0, 0, z0 / 2), dark_metal(), bevel=0.001)
    add_box("柜体", (width, depth, height), (0, 0, z0 + height / 2), gray_paint(), bevel=0.0015)
    add_box("柜体_背板", (width - 0.04, 0.01, height - 0.04), (0, depth / 2 - 0.01, z0 + height / 2), dark_metal(), bevel=0.0005)
    # Two front doors with a central seam.
    for side, x in (("左", -width / 4), ("右", width / 4)):
        add_box(f"{side}门板", (width / 2 - 0.01, 0.012, height - 0.04), (x, -depth / 2 - 0.006, z0 + height / 2), white_paint(), bevel=0.001)
        add_cylinder(f"{side}门锁", 0.012, 0.018, (x + (-0.04 if side == "左" else 0.04), -depth / 2 - 0.02, z0 + height / 2), stainless(), axis="Y", vertices=16)
        for z in (z0 + 0.3, z0 + height - 0.3):
            add_box(f"{side}铰链{z}", (0.025, 0.02, 0.08), (-width / 2 + 0.02 if side == "左" else width / 2 - 0.02, -depth / 2 - 0.01, z), stainless(), bevel=0.0005)
    add_box("触摸屏", (0.22, 0.012, 0.13), (-0.2, -depth / 2 - 0.016, z0 + height * 0.72), screen(), bevel=0.0005)
    for index, (x, color, label) in enumerate(((-0.28, green_button(), "绿"), (-0.2, red_button(), "红"), (-0.12, blue_button(), "蓝"))):
        add_cylinder(f"按钮{label}", 0.014, 0.016, (x, -depth / 2 - 0.026, z0 + height * 0.56), color, axis="Y", vertices=20)
    add_box("下部通风百叶", (width - 0.12, 0.012, 0.16), (0, -depth / 2 - 0.017, z0 + 0.18), dark_metal(), bevel=0.0005)
    for index in range(6):
        add_box(f"通风百叶{index + 1}", (width - 0.16, 0.006, 0.008), (0, -depth / 2 - 0.025, z0 + 0.11 + index * 0.024), steel(), bevel=0.0002)
    add_box("内部背板", (width - 0.08, 0.012, height - 0.2), (0, depth / 2 - 0.03, z0 + height / 2), dark_metal(), bevel=0.0005)
    for row in range(3):
        z = z0 + 0.45 + row * 0.25
        for col in range(5):
            x = -width / 2 + 0.14 + col * 0.13
            add_box(f"断路器_{row}_{col}", (0.07, 0.06, 0.12), (x, depth / 2 - 0.07, z), dark_metal(), bevel=0.0005)
            add_box(f"断路器手柄_{row}_{col}", (0.02, 0.02, 0.04), (x, depth / 2 - 0.11, z), red_button(), bevel=0.0003)
    add_box("顶部电缆入口", (0.2, 0.08, 0.03), (0.2, 0, z0 + height + 0.015), dark_metal(), bevel=0.0005)
    add_cylinder("电缆入口A", 0.035, 0.08, (0.16, 0, z0 + height + 0.06), steel(), vertices=20)
    add_cylinder("电缆入口B", 0.035, 0.08, (0.25, 0, z0 + height + 0.06), steel(), vertices=20)
    finish_variant()


def build_15_doors():
    # Sliding cleanroom door
    begin_variant("15_电动门", "sliding-door", "双扇电动平移洁净门")
    width, height = 1.6, 2.2
    z0 = 0.02
    add_frame("门洞框", width + 0.12, height + 0.1, 0.07, 0.16, (0, 0, z0 + height / 2), white_paint(), bolts=8, rot_z=math.pi / 2)
    add_box("顶部导轨", (width + 0.3, 0.12, 0.08), (0, -0.06, z0 + height + 0.08), aluminum(), bevel=0.001)
    add_box("驱动电机", (0.22, 0.16, 0.16), (width / 2 + 0.02, -0.12, z0 + height + 0.1), dark_metal(), bevel=0.002)
    for side, x in (("左", -width / 4 - 0.02), ("右", width / 4 + 0.02)):
        add_box(f"{side}门扇框", (width / 2 - 0.02, 0.04, height - 0.06), (x, -0.02, z0 + height / 2), aluminum(), bevel=0.001)
        add_glass(f"{side}门玻璃", (width / 2 - 0.14, 0.01, height - 0.3), (x, -0.045, z0 + height / 2))
        add_handle(f"{side}拉手", x + (-0.3 if side == "左" else 0.3), -0.08, z0 + height / 2, 0.32)
        add_box(f"{side}门底封", (width / 2 - 0.02, 0.06, 0.04), (x, -0.02, z0 + 0.05), black_rubber(), bevel=0.0005)
    add_box("感应器A", (0.12, 0.04, 0.06), (-0.35, -0.16, z0 + height + 0.02), dark_metal(), bevel=0.0005)
    add_box("感应器B", (0.12, 0.04, 0.06), (0.35, -0.16, z0 + height + 0.02), dark_metal(), bevel=0.0005)
    finish_variant()
    # Roller door
    begin_variant("15_电动门", "roller-door", "蓝色电动快速卷帘门")
    width, height = 2.0, 2.5
    z0 = 0.02
    add_frame("门洞框", width, height, 0.08, 0.12, (0, 0, z0 + height / 2), white_paint(), bolts=8, rot_z=math.pi / 2)
    add_box("卷帘箱", (width + 0.16, 0.3, 0.4), (0, -0.04, z0 + height + 0.16), white_paint(), bevel=0.001)
    for side, x in (("左", -width / 2 + 0.1), ("右", width / 2 - 0.1)):
        add_box(f"{side}导轨", (0.06, 0.08, height - 0.2), (x, -0.12, z0 + height / 2), aluminum(), bevel=0.001)
    for index in range(17):
        z = z0 + 0.14 + index * 0.135
        add_box(
            f"卷帘片{index + 1}",
            (width - 0.28, 0.012, 0.125),
            (0, -0.12, z),
            blue_curtain(),
            rot=(math.radians(1.8) * math.sin(index * 1.5), 0, 0),
            bevel=0.0008,
        )
    add_box("卷帘底梁", (width - 0.26, 0.05, 0.07), (0, -0.12, z0 + 0.09), dark_metal(), bevel=0.001)
    add_box("电机", (0.28, 0.2, 0.22), (width / 2 + 0.05, -0.06, z0 + height + 0.2), dark_metal(), bevel=0.002)
    add_box("控制箱", (0.3, 0.16, 0.4), (width / 2 + 0.05, -0.24, z0 + 1.3), gray_paint(), bevel=0.001)
    add_box("控制屏", (0.16, 0.002, 0.09), (width / 2 + 0.05, -0.325, z0 + 1.4), screen(), bevel=0.0002)
    add_cylinder("急停", 0.022, 0.02, (width / 2 + 0.05, -0.33, z0 + 1.22), red_button(), axis="Y", vertices=20)
    add_box("安全光幕A", (0.06, 0.04, 1.0), (-width / 2 + 0.17, -0.17, z0 + 0.6), dark_metal(), bevel=0.0005)
    add_box("安全光幕B", (0.06, 0.04, 1.0), (width / 2 - 0.17, -0.17, z0 + 0.6), dark_metal(), bevel=0.0005)
    finish_variant()


def build_16_return_grille():
    begin_variant("16_回风过滤", "return-grille", "低位回风格栅与滤网")
    width, height = 0.65, 0.65
    z0 = 0.35
    add_louver_grille("回风格栅", width, height, 0.08, (0, 0, z0), white_paint(), aluminum())
    add_box("回风腔体", (width + 0.1, 0.22, height + 0.1), (0, 0.14, z0), gray_paint(), bevel=0.001)
    add_box("滤网框架", (width - 0.04, 0.03, height - 0.04), (0, 0.04, z0), steel(), bevel=0.0005)
    for index in range(12):
        add_box(
            f"滤网褶{index + 1}",
            (width - 0.08, 0.018, 0.008),
            (0, 0.06, z0 - height / 2 + 0.04 + index * (height - 0.08) / 11),
            dark_metal(),
            bevel=0.0002,
        )
    add_frame("墙面收边", width + 0.16, height + 0.16, 0.03, 0.05, (0, -0.04, z0), white_paint(), bolts=4, rot_z=math.pi / 2)
    finish_variant()


def build_17_ahu():
    begin_variant("17_MAU与AHU", "ahu", "模块化空调箱（功能段待确认）")
    width, depth, height = 2.4, 1.4, 2.0
    z0 = 0.14
    add_box("底座", (width + 0.1, depth + 0.1, z0), (0, 0, z0 / 2), dark_metal(), bevel=0.001)
    add_box("箱体", (width, depth, height), (0, 0, z0 + height / 2), white_paint(), bevel=0.0015)
    # Section seams and frame edges.
    for x in (-width / 2 + width / 3, -width / 2 + 2 * width / 3):
        add_box(f"功能段接缝{x}", (0.018, depth + 0.02, height), (x, 0, z0 + height / 2), aluminum(), bevel=0.0005)
    for x in (-width / 2 + 0.02, width / 2 - 0.02):
        add_box(f"箱体立框{x}", (0.04, depth + 0.04, height), (x, 0, z0 + height / 2), aluminum(), bevel=0.0005)
    # Access doors on the front face.
    for index, x in enumerate((-0.82, 0.0, 0.82)):
        add_box(f"检修门{index + 1}", (0.68, 0.025, 1.1), (x, -depth / 2 - 0.012, z0 + 1.05), white_paint(), bevel=0.001)
        add_handle(f"检修门把手{index + 1}", x + 0.24, -depth / 2 - 0.04, z0 + 1.1, 0.18)
        for z in (z0 + 0.55, z0 + 1.55):
            add_box(f"检修门铰链{index + 1}_{z}", (0.04, 0.02, 0.1), (x - 0.3, -depth / 2 - 0.02, z), stainless(), bevel=0.0005)
    # Filter/coil/fan indications.
    add_box("过滤段检修窗", (0.45, 0.02, 0.35), (-0.82, -depth / 2 - 0.027, z0 + 1.55), dark_metal(), bevel=0.0005)
    for index in range(6):
        add_box(f"过滤段百叶{index + 1}", (0.36, 0.01, 0.018), (-0.82, -depth / 2 - 0.04, z0 + 1.44 + index * 0.035), aluminum(), bevel=0.0002)
    add_cylinder("盘管接管A", 0.045, 0.3, (width / 2 + 0.12, -0.3, z0 + 0.7), copper(), axis="X", vertices=24)
    add_cylinder("盘管接管B", 0.035, 0.3, (width / 2 + 0.12, 0.05, z0 + 0.55), copper(), axis="X", vertices=24)
    add_box("控制箱", (0.38, 0.22, 0.55), (width / 2 + 0.12, 0.45, z0 + 1.5), gray_paint(), bevel=0.001)
    add_box("控制箱屏", (0.2, 0.002, 0.1), (width / 2 + 0.31, 0.45, z0 + 1.62), screen(), bevel=0.0002)
    add_box("顶部送风口", (0.7, 0.6, 0.12), (-0.45, 0, z0 + height + 0.06), steel(), bevel=0.001)
    add_box("顶部送风口法兰", (0.78, 0.68, 0.02), (-0.45, 0, z0 + height + 0.13), steel(), bevel=0.001)
    for x in (-0.78, -0.12):
        for y in (-0.28, 0.28):
            add_cylinder(f"送风口法兰螺栓{x}_{y}", 0.007, 0.018, (x, y, z0 + height + 0.15), stainless(), vertices=6)
    add_box("检修平台", (width + 0.2, 0.5, 0.04), (0, -depth / 2 - 0.28, z0 + 0.02), gray_paint(), bevel=0.001)
    finish_variant()
    # Outdoor condenser
    begin_variant("17_MAU与AHU", "outdoor-condenser", "风冷冷凝设备（室外）")
    width, depth, height = 2.0, 1.0, 1.2
    z0 = 0.15
    add_box("设备底座", (width, depth, z0), (0, 0, z0 / 2), dark_metal(), bevel=0.001)
    add_box("冷凝器壳体", (width, depth, height), (0, 0, z0 + height / 2), gray_paint(), bevel=0.0015)
    for side, y in (("前", -depth / 2 - 0.01), ("后", depth / 2 + 0.01)):
        for index in range(14):
            x = -width / 2 + 0.1 + index * (width - 0.2) / 13
            add_box(f"{side}盘管翅片{index + 1}", (0.008, 0.03, height - 0.2), (x, y, z0 + height / 2), aluminum(), bevel=0.0002)
    for index, x in enumerate((-0.45, 0.45)):
        add_torus(f"顶部风机环{index + 1}", 0.30, 0.025, (x, 0, z0 + height + 0.02), dark_metal(), rot=(0, 0, 0))
        add_cylinder(f"风机轮毂{index + 1}", 0.08, 0.08, (x, 0, z0 + height + 0.04), dark_metal(), vertices=24)
        for blade in range(4):
            add_box(
                f"风机叶片{index + 1}_{blade + 1}",
                (0.26, 0.10, 0.012),
                (x + 0.13 * math.cos(blade * math.pi / 2), 0.13 * math.sin(blade * math.pi / 2), z0 + height + 0.05),
                dark_metal(),
                rot=(0, 0, blade * math.pi / 2 + math.radians(18)),
                bevel=0.001,
            )
        for bar in range(5):
            add_box(f"风机格栅{index + 1}_{bar}", (0.58, 0.012, 0.006), (x, -0.28 + bar * 0.14, z0 + height + 0.10), steel(), bevel=0.0002)
    add_box("电控箱", (0.35, 0.22, 0.45), (width / 2 + 0.03, 0.28, z0 + 0.55), gray_paint(), bevel=0.001)
    add_box("电控箱屏", (0.18, 0.002, 0.09), (width / 2 + 0.21, 0.28, z0 + 0.68), screen(), bevel=0.0002)
    add_cylinder("冷媒管A", 0.028, 0.5, (-width / 2 - 0.1, -0.2, z0 + 0.35), copper(), axis="X", vertices=20)
    add_cylinder("冷媒管B", 0.022, 0.5, (-width / 2 - 0.1, 0.0, z0 + 0.25), copper(), axis="X", vertices=20)
    add_box("钢平台", (width + 0.4, depth + 0.4, 0.05), (0, 0, 0.025), dark_metal(), bevel=0.001)
    for x in (-width / 2 - 0.15, width / 2 + 0.15):
        for y in (-depth / 2 - 0.15, depth / 2 + 0.15):
            add_box(f"平台支腿{x}_{y}", (0.05, 0.05, z0), (x, y, z0 / 2), dark_metal(), bevel=0.0005)
    finish_variant()


def build_18_flex():
    for key, label, bent in (
        ("flex-straight", "矩形风管软连接（平直）", False),
        ("flex-bent", "矩形风管软连接（弯曲）", True),
    ):
        begin_variant("18_风管软连接", key, label)
        width, height, length = 0.6, 0.4, 0.35
        rings = 14
        centers = []
        for index in range(rings + 1):
            t = index / rings
            y = 0.12 * math.sin(math.pi * t) if bent else 0.0
            centers.append(((-length / 2 + t * length), y, 0))
        verts = []
        for index, (x, y, z) in enumerate(centers):
            wobble = 0.045 if index not in (0, rings) else 0.0
            ring_scale = 1.0 + (wobble if index % 2 == 0 else -wobble)
            half_w = width / 2 * ring_scale
            half_h = height / 2 * ring_scale
            verts.extend(
                [
                    (x, y - half_w, z - half_h),
                    (x, y + half_w, z - half_h),
                    (x, y + half_w, z + half_h),
                    (x, y - half_w, z + half_h),
                ]
            )
        faces = []
        for index in range(rings):
            base = index * 4
            nxt = (index + 1) * 4
            faces.extend(
                [
                    (base, base + 1, nxt + 1, nxt),
                    (base + 1, base + 2, nxt + 2, nxt + 1),
                    (base + 2, base + 3, nxt + 3, nxt + 2),
                    (base + 3, base, nxt, nxt + 3),
                ]
            )
        add_mesh("软接布", verts, faces, mat=red_fabric(), solidify=0.002)
        for side, x in (("A", -length / 2 - 0.015), ("B", length / 2 + 0.015)):
            add_frame(f"端部法兰{side}", width + 0.05, height + 0.05, 0.025, 0.025, (x, 0, 0), steel(), bolts=6)
            add_box(f"压条{side}", (0.02, width + 0.08, 0.02), (x, 0, height / 2 + 0.025), steel(), bevel=0.0005)
            add_box(f"压条下{side}", (0.02, width + 0.08, 0.02), (x, 0, -height / 2 - 0.025), steel(), bevel=0.0005)
        finish_variant()


def build_19_window():
    begin_variant("19_洁净观察窗", "cleanroom-window", "彩钢板嵌入式洁净观察窗")
    width, height, wall_t = 0.9, 0.7, 0.12
    z0 = 1.05
    # Wall cut-out surround, four white panels.
    frame_w = 0.08
    add_box("墙板收边_上", (width + 2 * frame_w, wall_t, frame_w), (0, 0, z0 + height / 2 + frame_w / 2), white_paint(), bevel=0.001)
    add_box("墙板收边_下", (width + 2 * frame_w, wall_t, frame_w), (0, 0, z0 - height / 2 - frame_w / 2), white_paint(), bevel=0.001)
    add_box("墙板收边_左", (frame_w, wall_t, height), (-width / 2 - frame_w / 2, 0, z0), white_paint(), bevel=0.001)
    add_box("墙板收边_右", (frame_w, wall_t, height), (width / 2 + frame_w / 2, 0, z0), white_paint(), bevel=0.001)
    # Black/metal frame and double glazing.
    add_frame("窗框", width, height, 0.035, 0.08, (0, 0, z0), dark_metal(), bolts=8, rot_z=math.pi / 2)
    add_glass("内玻璃", (width - 0.09, 0.008, height - 0.09), (0, -0.018, z0))
    add_glass("外玻璃", (width - 0.09, 0.008, height - 0.09), (0, 0.018, z0))
    add_box("内压条上", (width - 0.05, 0.02, 0.022), (0, -0.045, z0 + height / 2 - 0.035), aluminum(), bevel=0.0005)
    add_box("内压条下", (width - 0.05, 0.02, 0.022), (0, -0.045, z0 - height / 2 + 0.035), aluminum(), bevel=0.0005)
    add_box("内压条左", (0.022, 0.02, height - 0.05), (-width / 2 + 0.035, -0.045, z0), aluminum(), bevel=0.0005)
    add_box("内压条右", (0.022, 0.02, height - 0.05), (width / 2 - 0.035, -0.045, z0), aluminum(), bevel=0.0005)
    for z in (z0 - height / 2 + 0.04, z0 + height / 2 - 0.04):
        add_box(f"密封胶条{z}", (width - 0.05, 0.012, 0.012), (0, 0.038, z), black_rubber(), bevel=0.0004)
    finish_variant()


BUILDERS = [
    ("01_丝杆与吊装", build_01_screw_hanger),
    ("02_铝型材", build_02_aluminum_frame),
    ("03_彩钢板", build_03_cleanroom_panel),
    ("04_矩形风管直管", build_04_rect_duct),
    ("05_风管变径", build_05_reducer),
    ("06_风管法兰与螺栓", build_06_flange),
    ("07_风管马蹄口", build_07_saddle),
    ("08_风阀", build_08_damper),
    ("09_风管弯头", build_09_elbow),
    ("10_高效过滤器", build_10_ffu),
    ("11_传递窗", build_11_pass_box),
    ("12_风淋室", build_12_air_shower),
    ("13_货淋室", build_13_cargo_shower),
    ("14_配电柜", build_14_electrical_cabinet),
    ("15_电动门", build_15_doors),
    ("16_回风过滤", build_16_return_grille),
    ("17_MAU与AHU", build_17_ahu),
    ("18_风管软连接", build_18_flex),
    ("19_洁净观察窗", build_19_window),
]


def main():
    for category, builder in BUILDERS:
        print(f"\n=== {category} ===")
        setup_scene(category)
        builder()
        save_category_blend(category)
    manifest = {
        "name": "桃瑶洁净室 部件库",
        "version": 1,
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "unit": "meters in Blender / millimetres in metadata",
        "generator": "Blender 5.2.2 LTS + scripts/cleanroom/build_assets.py",
        "referenceSource": "E:/洁净室图片",
        "preview": "preview.jpg",
        "notes": "参考照片仅用于结构、比例、材质和安装关系；尺寸未标处采用通用设计参数，不作为制造尺寸。",
        "assets": ASSETS,
    }
    (PROJECT_ROOT / "public" / "assets" / "cleanroom" / "manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    print(f"\nGenerated {len(ASSETS)} assets.")


if __name__ == "__main__":
    main()
