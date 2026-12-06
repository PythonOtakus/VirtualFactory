import bpy
import json
import math
import os
from mathutils import Matrix, Vector

ROOT = r"E:\Projects\VirtualFactory"
SOURCE = os.path.join(ROOT, "local-assets", "polyhaven")
OUT_MODELS = os.path.join(ROOT, "public", "assets", "realistic", "models")
OUT_THUMBS = os.path.join(ROOT, "public", "assets", "realistic", "thumbnails")
TEXTURES = os.path.join(ROOT, "public", "textures")
os.makedirs(OUT_MODELS, exist_ok=True)
os.makedirs(OUT_THUMBS, exist_ok=True)

MODEL_META = [
    {
        "id": "modern-sofa",
        "source": "sofa_02",
        "name": "黑色真皮双人沙发",
        "author": "Kirill Sannikov",
        "source_url": "https://polyhaven.com/a/sofa_02",
        "license": "CC0-1.0",
        "style": "modern",
        "scale": 1.25,
    },
    {
        "id": "realistic-armchair",
        "source": "modern_arm_chair_01",
        "name": "橡木黑皮单人椅",
        "author": "Vibrant Nordic",
        "source_url": "https://polyhaven.com/a/modern_arm_chair_01",
        "license": "CC0-1.0",
    },
    {
        "id": "realistic-coffee-table",
        "source": "modern_coffee_table_01",
        "name": "石面橡木茶几",
        "author": "Amin",
        "source_url": "https://polyhaven.com/a/modern_coffee_table_01",
        "license": "CC0-1.0",
    },
    {
        "id": "realistic-dining-chair",
        "source": "dining_chair_02",
        "name": "棕色皮餐椅",
        "author": "James Ray Cock",
        "source_url": "https://polyhaven.com/a/dining_chair_02",
        "license": "CC0-1.0",
    },
    {
        "id": "realistic-plant",
        "source": "potted_plant_02",
        "name": "陶盆绿植",
        "author": "Rico Cilliers",
        "source_url": "https://polyhaven.com/a/potted_plant_02",
        "license": "CC0-1.0",
    },
    {
        "id": "realistic-plant-small",
        "source": "potted_plant_02",
        "name": "小型陶盆绿植",
        "author": "Rico Cilliers",
        "source_url": "https://polyhaven.com/a/potted_plant_02",
        "license": "CC0-1.0",
        "scale": 0.5,
        "texture_size": 256,
        "style": "modern-villa",
    },
]

TEXTURES_META = [
    ("oak-floor", "自然橡木地板", "https://ambientcg.com/a/WoodFloor051", "ambientCG"),
    ("walnut-wood", "深胡桃木", "https://ambientcg.com/a/Wood051", "ambientCG"),
    ("carpet-wool", "灰色羊毛地毯", "https://ambientcg.com/a/Carpet001", "ambientCG"),
    ("fabric-tweed", "灰色粗花呢", "https://ambientcg.com/a/Fabric083", "ambientCG"),
    ("fabric-oatmeal", "燕麦色织物", "https://ambientcg.com/a/Fabric028", "ambientCG"),
    ("fabric-linen", "米白亚麻", "https://ambientcg.com/a/Fabric019", "ambientCG"),
    ("travertine", "浅色洞石", "https://ambientcg.com/a/Travertine009", "ambientCG"),
]


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 512
    scene.render.resolution_y = 512
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.view_settings.look = "AgX - Medium High Contrast"


def mesh_bounds():
    mins = [1e9, 1e9, 1e9]
    maxs = [-1e9, -1e9, -1e9]
    for obj in bpy.context.scene.objects:
        if obj.type != "MESH":
            continue
        for corner in obj.bound_box:
            world = obj.matrix_world @ Vector(corner)
            mins = [min(mins[i], world[i]) for i in range(3)]
            maxs = [max(maxs[i], world[i]) for i in range(3)]
    return mins, maxs


def normalize_model():
    for obj in list(bpy.context.scene.objects):
        if obj.type != "MESH":
            bpy.data.objects.remove(obj, do_unlink=True)
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    mins, maxs = mesh_bounds()
    dx = -(mins[0] + maxs[0]) / 2
    dy = -(mins[1] + maxs[1]) / 2
    dz = -mins[2]
    for obj in bpy.context.scene.objects:
        if obj.type == "MESH":
            obj.location.x += dx
            obj.location.y += dy
            obj.location.z += dz
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return mesh_bounds()


def export_glb(model_id):
    path = os.path.join(OUT_MODELS, f"{model_id}.glb")
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        export_apply=True,
        export_yup=True,
        export_image_format="AUTO",
    )
    return path


def setup_thumbnail():
    scene = bpy.context.scene
    mins, maxs = mesh_bounds()
    center = Vector(((mins[0] + maxs[0]) / 2, (mins[1] + maxs[1]) / 2, (mins[2] + maxs[2]) / 2))
    size = Vector((maxs[0] - mins[0], maxs[1] - mins[1], maxs[2] - mins[2]))
    radius = max(size.length / 2, 0.3)

    camera_data = bpy.data.cameras.new("PreviewCamera")
    camera = bpy.data.objects.new("PreviewCamera", camera_data)
    bpy.context.scene.collection.objects.link(camera)
    camera.data.lens = 52
    direction = Vector((1.25, -1.65, 0.95)).normalized()
    camera.location = center + direction * radius * 4.2
    camera.rotation_euler = (center - camera.location).to_track_quat("-Z", "Y").to_euler()
    scene.camera = camera

    world = bpy.data.worlds.new("PreviewWorld")
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs[0].default_value = (0.035, 0.042, 0.055, 1)
    bg.inputs[1].default_value = 0.7
    scene.world = world

    def area(name, location, energy, size_value, color):
        data = bpy.data.lights.new(name, type="AREA")
        data.energy = energy
        data.shape = "DISK"
        data.size = size_value
        data.color = color
        obj = bpy.data.objects.new(name, data)
        bpy.context.scene.collection.objects.link(obj)
        obj.location = location
        obj.rotation_euler = (center - obj.location).to_track_quat("-Z", "Y").to_euler()
        return obj

    area("Key", center + Vector((2.4, -3.0, 3.4)), 550, 3.2, (1.0, 0.91, 0.80))
    area("Fill", center + Vector((-3.0, -1.4, 2.1)), 220, 3.0, (0.72, 0.82, 1.0))
    area("Rim", center + Vector((0.8, 3.0, 2.4)), 300, 2.4, (1.0, 0.86, 0.68))


def render_thumbnail(model_id):
    setup_thumbnail()
    bpy.context.scene.render.filepath = os.path.join(OUT_THUMBS, f"{model_id}.png")
    bpy.ops.render.render(write_still=True)


def image(path, noncolor=False):
    image = bpy.data.images.load(path, check_existing=True)
    if noncolor:
        image.colorspace_settings.name = "Non-Color"
    return image


def pbr_material(name, color_path, normal_path=None, roughness_path=None, base_color=None, metallic=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    bsdf = nodes.get("Principled BSDF")
    bsdf.inputs["Metallic"].default_value = metallic
    if base_color:
        bsdf.inputs["Base Color"].default_value = (*base_color, 1)
    if color_path:
        tex = nodes.new("ShaderNodeTexImage")
        tex.image = image(color_path)
        links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    if roughness_path:
        tex = nodes.new("ShaderNodeTexImage")
        tex.image = image(roughness_path, True)
        links.new(tex.outputs["Color"], bsdf.inputs["Roughness"])
    if normal_path:
        tex = nodes.new("ShaderNodeTexImage")
        tex.image = image(normal_path, True)
        normal = nodes.new("ShaderNodeNormalMap")
        normal.inputs["Strength"].default_value = 0.8
        links.new(tex.outputs["Color"], normal.inputs["Color"])
        links.new(normal.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def uv_cube(obj, cube_size):
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.cube_project(cube_size=cube_size)
    bpy.ops.object.mode_set(mode="OBJECT")
    obj.select_set(False)


def box(name, size, location, material, bevel=0.012, cube_size=1.0, segments=2, rotation=None):
    bpy.ops.mesh.primitive_cube_add(
        size=1,
        location=location,
        rotation=rotation or (0, 0, 0),
    )
    obj = bpy.context.object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel > 0:
        modifier = obj.modifiers.new("SoftEdges", "BEVEL")
        modifier.width = bevel
        modifier.segments = segments
        bpy.ops.object.modifier_apply(modifier=modifier.name)
    uv_cube(obj, cube_size)
    obj.data.materials.append(material)
    return obj


def cylinder(
    name,
    radius,
    depth,
    location,
    material,
    vertices=24,
    cone_radius=None,
    end_fill_type="NGON",
):
    if cone_radius is None:
        bpy.ops.mesh.primitive_cylinder_add(
            vertices=vertices,
            radius=radius,
            depth=depth,
            location=location,
            end_fill_type=end_fill_type,
        )
    else:
        bpy.ops.mesh.primitive_cone_add(
            vertices=vertices,
            radius1=radius,
            radius2=cone_radius,
            depth=depth,
            location=location,
            end_fill_type=end_fill_type,
        )
    obj = bpy.context.object
    obj.name = name
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(material)
    return obj


def shrink_textures(max_size=512):
    for image in bpy.data.images:
        if image.size[0] > max_size or image.size[1] > max_size:
            image.scale(min(max_size, image.size[0]), min(max_size, image.size[1]))


def finish_custom(
    model_id,
    name,
    source_url="",
    author="VirtualFactory original",
    style="modern",
):
    normalize_model()
    shrink_textures()
    export_glb(model_id)
    render_thumbnail(model_id)
    mins, maxs = mesh_bounds()
    return {
        "id": model_id,
        "name": name,
        "file": f"models/{model_id}.glb",
        "thumbnail": f"thumbnails/{model_id}.png",
        "widthMm": round((maxs[0] - mins[0]) * 1000),
        "depthMm": round((maxs[1] - mins[1]) * 1000),
        "heightMm": round((maxs[2] - mins[2]) * 1000),
        "license": "CC0-1.0",
        "author": author,
        "source_url": source_url,
        "style": style,
    }


def modern_materials():
    fabric = pbr_material(
        "LinenFabric",
        os.path.join(TEXTURES, "fabric-linen", "color.jpg"),
        os.path.join(TEXTURES, "fabric-linen", "normal.jpg"),
        os.path.join(TEXTURES, "fabric-linen", "roughness.jpg"),
    )
    walnut = pbr_material(
        "ModernWalnut",
        os.path.join(TEXTURES, "walnut-wood", "color.jpg"),
        os.path.join(TEXTURES, "walnut-wood", "normal.jpg"),
        os.path.join(TEXTURES, "walnut-wood", "roughness.jpg"),
    )
    travertine = pbr_material(
        "ModernTravertine",
        os.path.join(TEXTURES, "travertine", "color.jpg"),
        os.path.join(TEXTURES, "travertine", "normal.jpg"),
        os.path.join(TEXTURES, "travertine", "roughness.jpg"),
    )
    travertine_matte = pbr_material(
        "ModernTravertineMatte",
        os.path.join(TEXTURES, "travertine", "color.jpg"),
        os.path.join(TEXTURES, "travertine", "normal.jpg"),
    )
    travertine_matte.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.66
    black_metal = pbr_material("ModernBlackMetal", None, base_color=(0.025, 0.028, 0.032), metallic=0.8)
    ivory = pbr_material("ModernIvory", None, base_color=(0.8, 0.76, 0.67))
    accent = pbr_material("ModernAccentFabric", None, base_color=(0.5, 0.26, 0.17))
    accent.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.92
    olive = pbr_material("ModernOlive", None, base_color=(0.16, 0.19, 0.11))
    olive.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.9
    ceramic = pbr_material("ModernCeramic", None, base_color=(0.93, 0.94, 0.92))
    ceramic.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.18
    mirror = pbr_material("ModernMirror", None, base_color=(0.72, 0.78, 0.8), metallic=1.0)
    mirror.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.05
    return {
        "fabric": fabric,
        "walnut": walnut,
        "travertine": travertine,
        "travertine_matte": travertine_matte,
        "black_metal": black_metal,
        "ivory": ivory,
        "accent": accent,
        "olive": olive,
        "ceramic": ceramic,
        "mirror": mirror,
    }


def build_dining_table(results, model_id, name, width, depth, style="modern"):
    reset_scene()
    m = modern_materials()
    travertine, walnut = m["travertine_matte"], m["walnut"]
    top_thickness = 0.045
    table_height = 0.75
    leg_height = table_height - top_thickness
    leg_x = width / 2 - 0.13
    leg_y = depth / 2 - 0.11
    box(
        "TableTop",
        (width, depth, top_thickness),
        (0, 0, table_height - top_thickness / 2),
        travertine,
        0.012,
        1.4,
        3,
    )
    for x in (-leg_x, leg_x):
        for y in (-leg_y, leg_y):
            box(
                "TableLeg",
                (0.075, 0.075, leg_height),
                (x, y, leg_height / 2),
                walnut,
                0.01,
                0.7,
            )
    for y in (-leg_y, leg_y):
        box(
            "TableApronLong",
            (width - 2 * leg_x + 0.06, 0.075, 0.09),
            (0, y, 0.66),
            walnut,
            0.01,
            1.0,
        )
    for x in (-leg_x, leg_x):
        box(
            "TableApronShort",
            (0.075, 2 * leg_y - 0.06, 0.09),
            (x, 0, 0.66),
            walnut,
            0.01,
            1.0,
        )
    results.append(finish_custom(model_id, name, style=style))


def build_bed(results, model_id, name, width, depth, headboard_top, style="modern"):
    reset_scene()
    m = modern_materials()
    fabric, walnut, ivory = m["fabric"], m["walnut"], m["ivory"]
    headboard_h = headboard_top - 0.11
    box("BedPlinth", (width, depth, 0.16), (0, 0, 0.08), walnut, 0.02, 1.0, 3)
    box("BedFrame", (width, depth, 0.22), (0, 0, 0.27), walnut, 0.03, 1.0, 4)
    box(
        "Mattress",
        (width - 0.1, depth - 0.1, 0.26),
        (0, 0, 0.51),
        ivory,
        0.06,
        1.0,
        5,
    )
    box(
        "Duvet",
        (width - 0.1, depth * 0.69, 0.14),
        (0, -depth * 0.095, 0.7),
        fabric,
        0.06,
        1.2,
        5,
    )
    box(
        "Throw",
        (width - 0.1, depth * 0.22, 0.04),
        (0, -depth * 0.37, 0.78),
        m["accent"],
        0.02,
        1.0,
        3,
    )
    pillow_x = width / 2 - 0.51
    pillow_positions = (-pillow_x, pillow_x) if width >= 1.5 else (0,)
    for x in pillow_positions:
        box(
            "Pillow",
            (min(0.64, width * (0.36 if width >= 1.5 else 0.62)), 0.28, 0.18),
            (x, depth * 0.35, 0.73),
            ivory,
            0.08,
            0.7,
            5,
            (-0.1, 0, 0),
        )
        box(
            "AccentPillow",
            (min(0.32, width * 0.18), 0.17, 0.26),
            (x, depth * 0.28, 0.78),
            m["accent"],
            0.07,
            0.6,
            5,
            (-0.12, 0, 0),
        )
    box(
        "Headboard",
        (width, 0.12, headboard_h),
        (0, depth / 2 - 0.03, 0.11 + headboard_h / 2),
        fabric,
        0.07,
        1.0,
        5,
    )
    results.append(finish_custom(model_id, name, style=style))


def build_wardrobe(results, model_id, name, width, depth, style="modern"):
    reset_scene()
    m = modern_materials()
    walnut, black_metal = m["walnut"], m["black_metal"]
    height = 2.3
    doors = 4 if width >= 1.9 else 3
    gap = 0.03
    door_width = (width - (doors + 1) * gap) / doors
    body_height = height - 0.02
    box(
        "WardrobeBody",
        (width, depth, body_height),
        (0, 0, body_height / 2),
        walnut,
        0.02,
    )
    box(
        "WardrobePlinth",
        (width - 0.1, depth - 0.06, 0.1),
        (0, 0.01, 0.05),
        black_metal,
        0.01,
    )
    for index in range(doors):
        x = -width / 2 + gap + door_width / 2 + index * (door_width + gap)
        box(
            f"Door{index}",
            (door_width - 0.01, 0.028, body_height - 0.22),
            (x, -depth / 2 + 0.014, body_height / 2 + 0.11),
            walnut,
            0.01,
            1.0,
        )
        box(
            f"Handle{index}",
            (0.018, 0.04, 0.28),
            (x + door_width / 2 - 0.05, -depth / 2 - 0.016, 1.25),
            black_metal,
            0.004,
            0.3,
        )
    box(
        "WardrobeTop",
        (width + 0.04, depth + 0.04, 0.04),
        (0, 0, height + 0.02),
        walnut,
        0.008,
    )
    results.append(finish_custom(model_id, name, style=style))


def build_sideboard(results, model_id, name, width, depth, style="modern"):
    reset_scene()
    m = modern_materials()
    walnut, travertine, black_metal, ceramic = (
        m["walnut"],
        m["travertine_matte"],
        m["black_metal"],
        m["ceramic"],
    )
    doors = 4 if width >= 1.5 else 3
    gap = 0.035
    door_width = (width - (doors + 1) * gap) / doors
    height = 0.88
    body_height = 0.64
    body_bottom = 0.11
    top_z = 0.77
    box(
        "SideboardPlinth",
        (width - 0.06, depth - 0.05, 0.1),
        (0, 0, 0.05),
        black_metal,
        0.008,
    )
    box(
        "SideboardBody",
        (width, depth, body_height),
        (0, 0, body_bottom + body_height / 2),
        walnut,
        0.018,
    )
    box(
        "SideboardTop",
        (width + 0.06, depth + 0.04, 0.04),
        (0, 0, top_z),
        travertine,
        0.008,
    )
    for index in range(doors):
        x = -width / 2 + gap + door_width / 2 + index * (door_width + gap)
        box(
            f"SideboardDoor{index}",
            (door_width - 0.01, 0.024, 0.56),
            (x, -depth / 2 + 0.012, 0.43),
            walnut,
            0.008,
        )
        for flute in range(3):
            box(
                f"SideboardFlute{index}_{flute}",
                (0.016, 0.012, 0.5),
                (x - door_width * 0.3 + flute * door_width * 0.3, -depth / 2 - 0.006, 0.43),
                walnut,
                0.003,
                0.4,
            )
        box(
            f"SideboardHandle{index}",
            (min(0.16, door_width * 0.45), 0.018, 0.018),
            (x, -depth / 2 - 0.012, 0.63),
            black_metal,
            0.003,
        )
    cylinder(
        "SideboardBowl",
        0.09,
        0.09,
        (width * 0.27, 0, 0.835),
        ceramic,
        32,
        0.07,
    )
    box(
        "SideboardBookA",
        (0.22, 0.16, 0.035),
        (-width * 0.21, -0.02, 0.8075),
        m["ivory"],
        0.004,
        0.4,
    )
    box(
        "SideboardBookB",
        (0.2, 0.14, 0.03),
        (-width * 0.2, -0.02, 0.84),
        m["fabric"],
        0.004,
        0.4,
    )
    results.append(finish_custom(model_id, name, style=style))


def build_scanned_bed(
    results,
    model_id,
    name,
    width,
    depth,
    headboard_height=1.1,
    style="modern-villa",
):
    """Use the scanned duvet/pillows from Poly Haven GothicBed and a modern frame."""
    reset_scene()
    source = os.path.join(SOURCE, "GothicBed_01", "GothicBed_01.gltf")
    bpy.ops.import_scene.gltf(filepath=source)
    mesh_obj = next(o for o in bpy.context.scene.objects if o.type == "MESH")
    bpy.context.view_layer.objects.active = mesh_obj
    mesh_obj.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.separate(type="LOOSE")
    bpy.ops.object.mode_set(mode="OBJECT")

    kept = []
    pillows = []
    for part in list(bpy.context.scene.objects):
        if part.type != "MESH":
            continue
        corners = [part.matrix_world @ Vector(c) for c in part.bound_box]
        mins = [min(c[j] for c in corners) for j in range(3)]
        maxs = [max(c[j] for c in corners) for j in range(3)]
        count = len(part.data.vertices)
        is_bedding = count >= 900 and maxs[2] < 0.7
        is_pillow = 100 <= count <= 200 and maxs[2] < 0.7 and mins[1] > 0.65
        if is_bedding or is_pillow:
            kept.append(part)
            if is_pillow:
                pillows.append(part)
        else:
            bpy.data.objects.remove(part, do_unlink=True)

    if not kept:
        raise RuntimeError("GothicBed bedding parts not found")

    corners = []
    for part in kept:
        corners.extend(part.matrix_world @ Vector(c) for c in part.bound_box)
    mins = [min(c[i] for c in corners) for i in range(3)]
    maxs = [max(c[i] for c in corners) for i in range(3)]
    center_x = (mins[0] + maxs[0]) / 2
    center_y = (mins[1] + maxs[1]) / 2
    scale_x = width / (maxs[0] - mins[0])
    scale_y = depth / (maxs[1] - mins[1])
    transform = (
        Matrix.Translation(Vector((-center_x, -center_y, 0)))
        @ Matrix.Diagonal((scale_x, scale_y, 1.0, 1.0))
        @ Matrix.Translation(Vector((center_x, center_y, 0)))
    )
    for part in kept:
        part.matrix_world = transform @ part.matrix_world

    corners = []
    for part in kept:
        corners.extend(part.matrix_world @ Vector(c) for c in part.bound_box)
    min_z = min(c[2] for c in corners)
    lift = 0.2 - min_z
    for part in kept:
        part.matrix_world.translation.z += lift

    # Lift the scanned pillows above the duvet so they read as pillows.
    for pillow in pillows:
        pillow.matrix_world.translation.z += 0.16
        pillow.matrix_world.translation.y -= 0.04

    m = modern_materials()
    walnut, fabric, ivory = m["walnut"], m["fabric"], m["ivory"]

    # Fill the scanned duvet and pillow shells so they never look hollow.
    # Keep the infill dark and inset; the scanned duvet remains the outer surface.
    box(
        "BedBaseFill",
        (width - 0.16, depth - 0.2, 0.3),
        (0, 0, 0.33),
        walnut,
        0.04,
        1.0,
        4,
    )
    for index, pillow in enumerate(pillows):
        corners = [pillow.matrix_world @ Vector(c) for c in pillow.bound_box]
        mins = [min(c[i] for c in corners) for i in range(3)]
        maxs = [max(c[i] for c in corners) for i in range(3)]
        center = [(mins[i] + maxs[i]) / 2 for i in range(3)]
        size = [maxs[i] - mins[i] for i in range(3)]
        box(
            f"PillowFill{index}",
            (size[0] * 0.88, size[1] * 0.88, size[2] * 0.88),
            tuple(center),
            fabric,
            0.04,
            1.0,
            4,
        )

    box(
        "BedPlinth",
        (width + 0.08, depth + 0.06, 0.18),
        (0, 0, 0.09),
        walnut,
        0.02,
        1.0,
        4,
    )
    for x in (-(width / 2 - 0.08), width / 2 - 0.08):
        for y in (-(depth / 2 - 0.12), depth / 2 - 0.12):
            box(
                "BedLeg",
                (0.07, 0.07, 0.14),
                (x, y, 0.07),
                walnut,
                0.01,
                0.4,
            )
    box(
        "BedHeadboard",
        (width + 0.06, 0.12, headboard_height),
        (0, depth / 2 - 0.04, 0.11 + headboard_height / 2),
        fabric,
        0.07,
        1.0,
        5,
    )
    for side in (-1, 1):
        box(
            "BedRail",
            (0.06, depth, 0.14),
            (side * (width / 2 + 0.01), 0, 0.12),
            walnut,
            0.015,
            1.0,
            3,
        )
    results.append(
        finish_custom(
            model_id,
            name,
            source_url="https://polyhaven.com/a/GothicBed_01",
            author="Kirill Sannikov (bedding) + VirtualFactory original (frame)",
            style=style,
        )
    )


def modern_models():
    results = []

    # Modern dining tables: 1800 x 900 x 750 and a compact 1200 x 800 x 750.
    build_dining_table(results, "modern-dining-table", "洞石橡木餐桌", 1.8, 0.9)
    build_dining_table(
        results,
        "modern-dining-table-compact",
        "洞石橡木餐桌（1.2m）",
        1.2,
        0.8,
        style="modern-villa",
    )

    # Scanned bedding from Poly Haven GothicBed with a modern frame.
    build_scanned_bed(results, "modern-bed", "米白软包双人床", 1.82, 2.05, 1.1, "modern")
    build_scanned_bed(
        results,
        "modern-bed-160",
        "米白软包双人床（1.6m）",
        1.52,
        1.95,
        0.98,
        "modern-villa",
    )
    build_scanned_bed(
        results,
        "modern-bed-120",
        "米白软包双人床（1.2m）",
        1.12,
        1.75,
        0.98,
        "modern-villa",
    )

    # Slatted walnut wardrobes: 2.0 m and 1.6 m.
    build_wardrobe(results, "modern-wardrobe", "胡桃木格栅衣柜", 2.0, 0.62)

    # Walnut sideboards: 1.6 m and 1.2 m.
    build_sideboard(results, "modern-sideboard", "胡桃木餐边柜", 1.6, 0.45)
    build_sideboard(
        results,
        "modern-sideboard-compact",
        "胡桃木餐边柜（1.2m）",
        1.2,
        0.45,
        style="modern-villa",
    )

    # Bedside table with a small linen lamp, 520 x 420 x 880 mm.
    reset_scene()
    m = modern_materials()
    walnut, travertine, black_metal, fabric = (
        m["walnut"], m["travertine"], m["black_metal"], m["fabric"]
    )
    for x in (-0.21, 0.21):
        for y in (-0.16, 0.16):
            box("NightstandLeg", (0.035, 0.035, 0.14), (x, y, 0.07), black_metal, 0.006)
    box("NightstandBody", (0.5, 0.4, 0.36), (0, 0, 0.32), walnut, 0.012)
    box("NightstandTop", (0.52, 0.42, 0.03), (0, 0, 0.515), travertine, 0.006)
    box("NightstandDrawer", (0.44, 0.02, 0.25), (0, -0.211, 0.32), walnut, 0.006)
    box("NightstandHandle", (0.16, 0.016, 0.016), (0, -0.226, 0.4), black_metal, 0.003)
    cylinder("NightstandLampBase", 0.065, 0.018, (0, 0, 0.539), black_metal, 24)
    cylinder("NightstandLampStem", 0.008, 0.24, (0, 0, 0.668), black_metal, 16)
    cylinder("NightstandLampShade", 0.11, 0.17, (0, 0, 0.81), fabric, 32, 0.075)
    results.append(finish_custom("modern-nightstand", "胡桃木床头柜"))

    # Walnut bookshelf with black steel frame, 1200 x 350 x 2000 mm.
    reset_scene()
    m = modern_materials()
    walnut, black_metal, travertine = m["walnut"], m["black_metal"], m["travertine"]
    for x in (-0.585, 0.585):
        for y in (-0.16, 0.16):
            box("ShelfPost", (0.03, 0.03, 2.0), (x, y, 1.0), black_metal, 0.004)
    for index, z in enumerate((0.03, 0.43, 0.83, 1.23, 1.63, 1.98)):
        box(f"Shelf{index}", (1.17, 0.35, 0.035), (0, 0, z + 0.0175), walnut, 0.006)
    colors = [m["ivory"], m["accent"], m["olive"], black_metal, m["walnut"], travertine]
    for row, shelf_top in enumerate((0.065, 0.465, 0.865, 1.265)):
        x = -0.5
        for index in range(6):
            width = 0.035 + (index % 3) * 0.012
            height = 0.2 + ((index + row) % 4) * 0.022
            box(
                f"Book{row}_{index}",
                (width, 0.16, height),
                (x + width / 2, -0.07, shelf_top + height / 2),
                colors[(index + row) % len(colors)],
                0.002,
                0.4,
            )
            x += width + 0.012
    cylinder("ShelfVase", 0.075, 0.24, (0.4, 0, 1.795), m["ceramic"], 32, 0.055)
    box("ShelfBookFlat", (0.24, 0.17, 0.035), (-0.32, 0, 1.675), m["ivory"], 0.003, 0.4)
    results.append(finish_custom("modern-bookshelf", "胡桃木书架"))

    # Oval freestanding bathtub with floor-mounted filler, 1700 x 800 x 900 mm.
    reset_scene()
    m = modern_materials()
    ceramic, black_metal = m["ceramic"], m["black_metal"]
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=0.5, depth=0.58, location=(0, 0, 0.29))
    tub = bpy.context.object
    tub.name = "BathtubOuter"
    tub.scale = (1.7, 0.8, 1.0)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=0.5, depth=0.62, location=(0, 0, 0.42))
    cavity = bpy.context.object
    cavity.name = "BathtubCavity"
    cavity.scale = (1.56, 0.66, 1.0)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    boolean = tub.modifiers.new("BathtubBasin", "BOOLEAN")
    boolean.operation = "DIFFERENCE"
    boolean.object = cavity
    boolean.solver = "EXACT"
    bpy.context.view_layer.objects.active = tub
    bpy.ops.object.modifier_apply(modifier=boolean.name)
    bpy.data.objects.remove(cavity, do_unlink=True)
    bevel = tub.modifiers.new("BathtubSoftEdge", "BEVEL")
    bevel.width = 0.012
    bevel.segments = 2
    bpy.ops.object.modifier_apply(modifier=bevel.name)
    bpy.ops.object.shade_smooth()
    tub.data.materials.append(ceramic)
    cylinder("BathtubDrain", 0.035, 0.006, (0, 0, 0.114), black_metal, 24)
    cylinder("BathtubFiller", 0.012, 0.9, (0.68, 0, 0.45), black_metal, 16)
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=16, radius=0.012, depth=0.2, location=(0.58, 0, 0.88), rotation=(0, math.pi / 2, 0)
    )
    spout = bpy.context.object
    spout.name = "BathtubSpout"
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    spout.data.materials.append(black_metal)
    results.append(finish_custom("modern-bathtub", "独立椭圆浴缸"))

    # Wall-hung travertine vanity with mirror, 1240 x 540 x 1850 mm.
    reset_scene()
    m = modern_materials()
    walnut, travertine, black_metal, ceramic, mirror = (
        m["walnut"], m["travertine_matte"], m["black_metal"], m["ceramic"], m["mirror"]
    )
    for x in (-0.52, 0.52):
        for y in (-0.2, 0.2):
            box("VanityLeg", (0.035, 0.035, 0.35), (x, y, 0.175), black_metal, 0.006)
    box("VanityBody", (1.2, 0.5, 0.5), (0, 0, 0.6), walnut, 0.014)
    box("VanityTop", (1.24, 0.54, 0.04), (0, 0, 0.87), travertine, 0.006)
    box("VanityBasin", (0.6, 0.38, 0.12), (0, -0.02, 0.95), ceramic, 0.02)
    box("VanityBasinInset", (0.5, 0.28, 0.008), (0, -0.02, 1.012), black_metal, 0.002)
    box("VanityDoorLeft", (0.56, 0.02, 0.44), (-0.3, -0.261, 0.6), walnut, 0.006)
    box("VanityDoorRight", (0.56, 0.02, 0.44), (0.3, -0.261, 0.6), walnut, 0.006)
    box("VanityHandleLeft", (0.012, 0.016, 0.2), (-0.06, -0.274, 0.6), black_metal, 0.002)
    box("VanityHandleRight", (0.012, 0.016, 0.2), (0.06, -0.274, 0.6), black_metal, 0.002)
    cylinder("VanityFaucet", 0.012, 0.3, (0, 0.16, 1.04), black_metal, 16)
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=16, radius=0.012, depth=0.18, location=(0, 0.08, 1.18), rotation=(math.pi / 2, 0, 0)
    )
    vanity_spout = bpy.context.object
    vanity_spout.name = "VanitySpout"
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    vanity_spout.data.materials.append(black_metal)
    box("VanityMirrorFrame", (1.06, 0.04, 0.96), (0, 0.23, 1.37), black_metal, 0.008)
    box("VanityMirror", (1.0, 0.012, 0.9), (0, 0.208, 1.37), mirror, 0.002)
    results.append(finish_custom("modern-vanity", "洞石浴室柜"))

    # Modern toilet, 380 x 660 x 750 mm.
    reset_scene()
    m = modern_materials()
    ceramic, black_metal = m["ceramic"], m["black_metal"]
    box("ToiletBase", (0.32, 0.38, 0.34), (0, -0.06, 0.19), ceramic, 0.02)
    bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=0.5, depth=0.16, location=(0, -0.08, 0.42))
    bowl = bpy.context.object
    bowl.name = "ToiletBowl"
    bowl.scale = (0.38, 0.46, 1.0)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bowl.data.materials.append(ceramic)
    bpy.ops.mesh.primitive_torus_add(
        major_radius=0.16, minor_radius=0.026, major_segments=40, minor_segments=10, location=(0, -0.08, 0.51)
    )
    seat = bpy.context.object
    seat.name = "ToiletSeat"
    seat.scale = (1.1, 1.3, 1.0)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    seat.data.materials.append(ceramic)
    box("ToiletTank", (0.38, 0.18, 0.34), (0, 0.2, 0.57), ceramic, 0.02)
    box("ToiletLid", (0.36, 0.4, 0.04), (0, -0.06, 0.54), ceramic, 0.014)
    cylinder("ToiletFlush", 0.028, 0.008, (0, 0.2, 0.744), black_metal, 20)
    results.append(finish_custom("modern-toilet", "白色坐便器"))

    # Travertine kitchen island with fluted walnut base, 1800 x 900 x 1120 mm.
    reset_scene()
    m = modern_materials()
    walnut, travertine, black_metal, ceramic = (
        m["walnut"], m["travertine_matte"], m["black_metal"], m["ceramic"]
    )
    box("IslandToeKick", (1.6, 0.7, 0.08), (0, 0, 0.04), black_metal, 0.006)
    box("IslandBase", (1.7, 0.78, 0.7), (0, 0, 0.43), walnut, 0.016)
    box("IslandTop", (1.8, 0.9, 0.06), (0, 0, 0.81), travertine, 0.008)
    for index in range(18):
        x = -0.765 + index * 0.09
        box(f"IslandFlute{index}", (0.07, 0.014, 0.62), (x, -0.397, 0.43), walnut, 0.003, 0.5)
    box("IslandSink", (0.55, 0.38, 0.014), (-0.45, 0, 0.847), black_metal, 0.003)
    cylinder("IslandFaucet", 0.012, 0.3, (-0.45, 0.3, 0.99), black_metal, 16)
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=16, radius=0.012, depth=0.2, location=(-0.45, 0.21, 1.13), rotation=(math.pi / 2, 0, 0)
    )
    island_spout = bpy.context.object
    island_spout.name = "IslandSpout"
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    island_spout.data.materials.append(black_metal)
    cylinder("IslandBowl", 0.1, 0.06, (0.4, 0, 0.87), ceramic, 32, 0.075)
    for index, (x, y) in enumerate(((0.34, -0.02), (0.44, -0.03), (0.39, 0.05))):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=0.035, location=(x, y, 0.905))
        fruit = bpy.context.object
        fruit.name = f"IslandFruit{index}"
        fruit.data.materials.append(m["ivory"] if index == 2 else m["travertine"])
    results.append(finish_custom("modern-kitchen-island", "洞石中岛台"))

    return results


def custom_models():
    results = []

    # Media console with wall-like TV on top.
    reset_scene()
    walnut = pbr_material(
        "Walnut",
        os.path.join(TEXTURES, "walnut-wood", "color.jpg"),
        os.path.join(TEXTURES, "walnut-wood", "normal.jpg"),
        os.path.join(TEXTURES, "walnut-wood", "roughness.jpg"),
    )
    black_metal = pbr_material("BlackMetal", None, base_color=(0.025, 0.028, 0.032), metallic=0.85)
    screen = pbr_material("Screen", None, base_color=(0.015, 0.018, 0.022), metallic=0.1)
    screen.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.18

    box("ConsolePlinth", (1.86, 0.39, 0.08), (0, 0, 0.04), walnut, 0.006)
    box("ConsoleBody", (2.0, 0.42, 0.42), (0, 0, 0.31), walnut, 0.015)
    for i in range(9):
        box(f"Slat{i}", (0.17, 0.018, 0.34), (-0.82 + i * 0.205, -0.226, 0.31), black_metal, 0.004, 0.5)
    box("TVFrame", (1.64, 0.055, 0.92), (0, -0.02, 1.02), black_metal, 0.012)
    box("TVScreen", (1.52, 0.012, 0.8), (0, -0.053, 1.02), screen, 0.003)
    box("TVFoot", (0.42, 0.22, 0.035), (0, -0.02, 0.545), black_metal, 0.004)
    normalize_model()
    shrink_textures()
    export_glb("realistic-media-console")
    render_thumbnail("realistic-media-console")
    mins, maxs = mesh_bounds()
    results.append({
        "id": "realistic-media-console",
        "name": "胡桃木电视柜",
        "file": "models/realistic-media-console.glb",
        "thumbnail": "thumbnails/realistic-media-console.png",
        "widthMm": round((maxs[0] - mins[0]) * 1000),
        "depthMm": round((maxs[1] - mins[1]) * 1000),
        "heightMm": round((maxs[2] - mins[2]) * 1000),
        "license": "CC0-1.0",
        "author": "VirtualFactory original",
        "source_url": "",
    })

    # Wool rug.
    reset_scene()
    carpet = pbr_material(
        "Carpet",
        os.path.join(ROOT, "local-assets", "textures", "carpet-rug-color.jpg"),
        os.path.join(TEXTURES, "carpet-wool", "normal.jpg"),
        os.path.join(TEXTURES, "carpet-wool", "roughness.jpg"),
    )
    border = pbr_material("RugBorder", None, base_color=(0.19, 0.14, 0.11))
    box("RugBorder", (3.0, 2.0, 0.018), (0, 0, 0.009), border, 0.006, 2.0)
    box("RugField", (2.8, 1.8, 0.021), (0, 0, 0.014), carpet, 0.008, 1.5)
    normalize_model()
    shrink_textures()
    export_glb("realistic-rug")
    render_thumbnail("realistic-rug")
    mins, maxs = mesh_bounds()
    results.append({
        "id": "realistic-rug",
        "name": "灰色羊毛地毯",
        "file": "models/realistic-rug.glb",
        "thumbnail": "thumbnails/realistic-rug.png",
        "widthMm": round((maxs[0] - mins[0]) * 1000),
        "depthMm": round((maxs[1] - mins[1]) * 1000),
        "heightMm": round((maxs[2] - mins[2]) * 1000),
        "license": "CC0-1.0",
        "author": "VirtualFactory original",
        "source_url": "https://ambientcg.com/a/Carpet001",
    })

    # Floor lamp.
    reset_scene()
    fabric = pbr_material(
        "LampFabric",
        os.path.join(TEXTURES, "fabric-linen", "color.jpg"),
        os.path.join(TEXTURES, "fabric-linen", "normal.jpg"),
        os.path.join(TEXTURES, "fabric-linen", "roughness.jpg"),
    )
    metal = pbr_material("LampMetal", None, base_color=(0.08, 0.075, 0.065), metallic=0.9)
    bulb = pbr_material("LampBulb", None, base_color=(1.0, 0.83, 0.58))
    bulb.node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = (1.0, 0.78, 0.48, 1)
    bulb.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 4.0
    cylinder("LampBase", 0.18, 0.025, (0, 0, 0.0125), metal)
    cylinder("LampStem", 0.014, 1.34, (0, 0, 0.7), metal)
    cylinder(
        "LampShade",
        0.24,
        0.34,
        (0, 0, 1.45),
        fabric,
        32,
        0.15,
        "NOTHING",
    )
    cylinder("LampBulb", 0.045, 0.09, (0, 0, 1.32), bulb, 16)
    normalize_model()
    shrink_textures()
    export_glb("realistic-floor-lamp")
    render_thumbnail("realistic-floor-lamp")
    mins, maxs = mesh_bounds()
    results.append({
        "id": "realistic-floor-lamp",
        "name": "亚麻罩落地灯",
        "file": "models/realistic-floor-lamp.glb",
        "thumbnail": "thumbnails/realistic-floor-lamp.png",
        "widthMm": round((maxs[0] - mins[0]) * 1000),
        "depthMm": round((maxs[1] - mins[1]) * 1000),
        "heightMm": round((maxs[2] - mins[2]) * 1000),
        "license": "CC0-1.0",
        "author": "VirtualFactory original",
        "source_url": "https://ambientcg.com/a/Fabric083",
    })

    return results


downloaded = []
for meta in MODEL_META:
    reset_scene()
    bpy.ops.import_scene.gltf(filepath=os.path.join(SOURCE, meta["source"], f"{meta['source']}.gltf"))
    for marker in meta.get("remove", []):
        for obj in list(bpy.context.scene.objects):
            if marker in obj.name.lower():
                bpy.data.objects.remove(obj, do_unlink=True)
    scale = meta.get("scale", 1.0)
    if scale != 1.0:
        transform = Matrix.Scale(scale, 4)
        for obj in bpy.context.scene.objects:
            if obj.type == "MESH":
                obj.matrix_world = transform @ obj.matrix_world
    mins, maxs = normalize_model()
    if meta.get("texture_size"):
        shrink_textures(meta["texture_size"])
    export_glb(meta["id"])
    render_thumbnail(meta["id"])
    mins, maxs = mesh_bounds()
    downloaded.append({
        "id": meta["id"],
        "name": meta["name"],
        "file": f"models/{meta['id']}.glb",
        "thumbnail": f"thumbnails/{meta['id']}.png",
        "widthMm": round((maxs[0] - mins[0]) * 1000),
        "depthMm": round((maxs[1] - mins[1]) * 1000),
        "heightMm": round((maxs[2] - mins[2]) * 1000),
        "license": meta["license"],
        "author": meta["author"],
        "source_url": meta["source_url"],
        "style": meta.get("style", "modern"),
    })

custom = custom_models()
modern = modern_models()
all_assets = downloaded + custom + modern
for asset in all_assets:
    asset.setdefault("style", "modern")
manifest = {
    "name": "VirtualFactory 真实室内素材包",
    "version": 3,
    "generatedAt": "2026-12-06",
    "assets": all_assets,
    "materials": [
        {"id": mid, "name": name, "source_url": source, "author": author, "license": "CC0-1.0"}
        for mid, name, source, author in TEXTURES_META
    ],
}
with open(os.path.join(ROOT, "public", "assets", "realistic", "manifest.json"), "w", encoding="utf-8") as handle:
    json.dump(manifest, handle, ensure_ascii=False, indent=2)

with open(os.path.join(ROOT, "public", "assets", "realistic", "CREDITS.md"), "w", encoding="utf-8") as handle:
    handle.write("# Realistic asset credits\n\n")
    handle.write("All assets are CC0. Source links are kept for provenance.\n\n")
    for asset in manifest["assets"]:
        handle.write(f"- **{asset['name']}** — {asset['author']} — {asset['source_url'] or 'VirtualFactory original'}\n")
    for material in manifest["materials"]:
        handle.write(f"- **{material['name']}** — {material['author']} — {material['source_url']}\n")
    handle.write("- **门胡桃木纹** — ambientCG Wood051（旋转、提亮作为门贴图） — https://ambientcg.com/a/Wood051\n")
    handle.write("- **窗景天空/远景** — VirtualFactory original — VirtualFactory original\n")

print("ASSET_REPORT")
print(json.dumps(manifest, ensure_ascii=False, indent=2))
print("ASSET_REPORT_END")
