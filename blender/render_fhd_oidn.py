#!/usr/bin/env python3
"""
Full HD 1080x1920 Pure-Code Blender 4.2 LTS Cycles + Intel OpenImageDenoise (OIDN) Look-Dev.
Produces 2 zero-noise, cinema-museum grade vertical frames:
  1. blender/out_fhd/fhd_01_cloche_1080x1920.png
  2. blender/out_fhd/fhd_02_splitflap_1080x1920.png
"""
import math
import os
import time
from pathlib import Path

import bpy
import bmesh
from mathutils import Vector

ROOT = Path(__file__).resolve().parent.parent
FONT_BOLD = str(ROOT / "assets/fonts/BeVietnamPro-ExtraBold.ttf")
OUT_DIR = ROOT / "blender/out_fhd"
OUT_DIR.mkdir(parents=True, exist_ok=True)


def reset_scene(samples=72, res_x=1080, res_y=1920):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.015

    # Official Blender 4.2 LTS Intel OpenImageDenoise (OIDN) — glass-smooth, zero fireflies!
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
    scene.cycles.denoising_input_passes = "RGB_ALBEDO_NORMAL"
    try:
        scene.cycles.denoising_prefilter = "ACCURATE"
    except Exception:
        pass

    scene.cycles.max_bounces = 8
    scene.cycles.diffuse_bounces = 4
    scene.cycles.glossy_bounces = 4
    scene.cycles.transmission_bounces = 8
    scene.cycles.transparent_max_bounces = 8
    scene.cycles.caustics_reflective = False
    scene.cycles.caustics_refractive = False
    scene.cycles.sample_clamp_indirect = 8.0

    scene.render.resolution_x = res_x
    scene.render.resolution_y = res_y
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"

    try:
        scene.view_settings.view_transform = "AgX"
        scene.view_settings.look = "AgX - Medium High Contrast"
    except Exception:
        scene.view_settings.view_transform = "Filmic"
    scene.view_settings.exposure = 0.22

    world = bpy.data.worlds.new("MuseumWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.012, 0.008, 0.005, 1.0)
        bg.inputs[1].default_value = 0.70
    return scene


# ---------------------------------------------------------------------------
# Procedural PBR Shaders (Blender 4.2 Principled BSDF)
# ---------------------------------------------------------------------------
def set_in(bsdf, names, val):
    if isinstance(names, str):
        names = [names]
    for n in names:
        if n in bsdf.inputs:
            bsdf.inputs[n].default_value = val
            return


def make_ao_pbr_mat(name, base_col, dark_col, rough=0.45, metal=0.0, bump_scale=35.0, bump_str=0.03, ao_dist=0.18, rough_var=0.08):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao.samples = 8
    ao.inputs["Distance"].default_value = ao_dist
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.22
    ramp.color_ramp.elements[0].color = (*dark_col, 1.0)
    ramp.color_ramp.elements[1].position = 0.94
    ramp.color_ramp.elements[1].color = (*base_col, 1.0)
    nt.links.new(ao.outputs["AO"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    set_in(bsdf, "Metallic", metal)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = bump_scale
    noise.inputs["Detail"].default_value = 10.0
    noise.inputs["Roughness"].default_value = 0.62
    nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])

    rm = nt.nodes.new("ShaderNodeMapRange")
    rm.inputs["From Min"].default_value = 0.25
    rm.inputs["From Max"].default_value = 0.75
    rm.inputs["To Min"].default_value = max(0.03, rough - rough_var)
    rm.inputs["To Max"].default_value = min(0.98, rough + rough_var)
    nt.links.new(noise.outputs["Fac"], rm.inputs["Value"])
    nt.links.new(rm.outputs["Result"], bsdf.inputs["Roughness"])

    if bump_str > 0:
        bump = nt.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = bump_str
        bump.inputs["Distance"].default_value = 0.004
        nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_walnut_table_mat(name="WalnutTable"):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (1.5, 14.0, 2.0)
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 5.5
    noise.inputs["Detail"].default_value = 10.0
    noise.inputs["Distortion"].default_value = 0.4
    nt.links.new(mp.outputs["Vector"], noise.inputs["Vector"])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.25
    ramp.color_ramp.elements[0].color = (0.022, 0.011, 0.005, 1.0)
    ramp.color_ramp.elements[1].position = 0.80
    ramp.color_ramp.elements[1].color = (0.078, 0.042, 0.018, 1.0)
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    rm = nt.nodes.new("ShaderNodeMapRange")
    rm.inputs["From Min"].default_value = 0.2
    rm.inputs["From Max"].default_value = 0.8
    rm.inputs["To Min"].default_value = 0.10
    rm.inputs["To Max"].default_value = 0.22
    nt.links.new(noise.outputs["Fac"], rm.inputs["Value"])
    nt.links.new(rm.outputs["Result"], bsdf.inputs["Roughness"])
    set_in(bsdf, ["Coat Weight", "Clearcoat"], 0.45)
    set_in(bsdf, "Coat Roughness", 0.06)

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.014
    bump.inputs["Distance"].default_value = 0.002
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_brushed_brass_mat(name="BrushedBrass", base=(0.86, 0.62, 0.24), dark=(0.20, 0.11, 0.03), rough=0.20):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao.samples = 10
    ao.inputs["Distance"].default_value = 0.20
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.18
    ramp.color_ramp.elements[0].color = (*dark, 1.0)
    ramp.color_ramp.elements[1].position = 0.88
    ramp.color_ramp.elements[1].color = (*base, 1.0)
    nt.links.new(ao.outputs["AO"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    set_in(bsdf, "Metallic", 0.96)
    set_in(bsdf, "Anisotropic", 0.50)

    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (30.0, 2.5, 30.0)
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 20.0
    noise.inputs["Detail"].default_value = 10.0
    nt.links.new(mp.outputs["Vector"], noise.inputs["Vector"])

    rm = nt.nodes.new("ShaderNodeMapRange")
    rm.inputs["To Min"].default_value = max(0.08, rough - 0.08)
    rm.inputs["To Max"].default_value = rough + 0.13
    nt.links.new(noise.outputs["Fac"], rm.inputs["Value"])
    nt.links.new(rm.outputs["Result"], bsdf.inputs["Roughness"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.022
    bump.inputs["Distance"].default_value = 0.002
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_glass_mat(name="ArchGlass"):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    lp = nt.nodes.new("ShaderNodeLightPath")
    fres = nt.nodes.new("ShaderNodeFresnel")
    fres.inputs["IOR"].default_value = 1.49

    transp = nt.nodes.new("ShaderNodeBsdfTransparent")
    transp.inputs["Color"].default_value = (0.985, 0.992, 1.0, 1.0)
    glossy = nt.nodes.new("ShaderNodeBsdfGlossy")
    glossy.inputs["Color"].default_value = (1.0, 0.98, 0.94, 1.0)
    glossy.inputs["Roughness"].default_value = 0.015

    mix_vis = nt.nodes.new("ShaderNodeMixShader")
    mul = nt.nodes.new("ShaderNodeMath")
    mul.operation = "MULTIPLY"
    mul.inputs[1].default_value = 0.78
    nt.links.new(fres.outputs["Fac"], mul.inputs[0])
    nt.links.new(mul.outputs["Value"], mix_vis.inputs["Fac"])
    nt.links.new(transp.outputs["BSDF"], mix_vis.inputs[1])
    nt.links.new(glossy.outputs["BSDF"], mix_vis.inputs[2])

    mix_sh = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(lp.outputs["Is Shadow Ray"], mix_sh.inputs["Fac"])
    nt.links.new(mix_vis.outputs["Shader"], mix_sh.inputs[1])
    nt.links.new(transp.outputs["BSDF"], mix_sh.inputs[2])
    nt.links.new(mix_sh.outputs["Shader"], out.inputs["Surface"])
    return mat


def make_velvet_mat(name="CrimsonVelvet"):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao.samples = 8
    ao.inputs["Distance"].default_value = 0.25
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.2
    ramp.color_ramp.elements[0].color = (0.14, 0.012, 0.012, 1.0)
    ramp.color_ramp.elements[1].position = 0.92
    ramp.color_ramp.elements[1].color = (0.48, 0.048, 0.048, 1.0)
    nt.links.new(ao.outputs["AO"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    set_in(bsdf, "Roughness", 0.86)
    set_in(bsdf, ["Sheen Weight", "Sheen"], 1.0)
    set_in(bsdf, "Sheen Roughness", 0.38)
    set_in(bsdf, "Sheen Tint", (0.95, 0.55, 0.50, 1.0))

    tc = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 220.0
    noise.inputs["Detail"].default_value = 10.0
    nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.065
    bump.inputs["Distance"].default_value = 0.002
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_emission_mat(name, color=(1.0, 0.72, 0.38), strength=10.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = (*color, 1.0)
    em.inputs["Strength"].default_value = strength
    nt.links.new(em.outputs["Emission"], out.inputs["Surface"])
    return mat


# ---------------------------------------------------------------------------
# Geometry Helpers (Blender 4.2 compatible EdgeSplit machined normals!)
# ---------------------------------------------------------------------------
def apply_machined_normals(obj, angle_deg=30.0):
    for p in obj.data.polygons:
        p.use_smooth = True
    mod = obj.modifiers.new("EdgeSplit", "EDGE_SPLIT")
    mod.split_angle = math.radians(angle_deg)
    mod.use_edge_angle = True


def add_beveled_box(name, size, loc, mat, bevel=0.015, rot=(0, 0, 0), segs=3):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=segs, affect="EDGES", clamp_overlap=True)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = loc
    obj.rotation_euler = rot
    obj.data.materials.append(mat)
    bpy.context.collection.objects.link(obj)
    apply_machined_normals(obj, 30.0)
    return obj


def add_cylinder(name, radius, depth, loc, mat, verts=64, bevel=0.0, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=verts, radius1=radius, radius2=radius, depth=depth)
    if bevel > 0:
        cap_edges = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-4]
        bmesh.ops.bevel(bm, geom=cap_edges, offset=bevel, segments=3, affect="EDGES", clamp_overlap=True)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = loc
    obj.rotation_euler = rot
    obj.data.materials.append(mat)
    bpy.context.collection.objects.link(obj)
    apply_machined_normals(obj, 32.0)
    return obj


def add_3d_text(name, body, loc, mat, size=0.4, extrude=0.04, bevel=0.008, rot=(math.pi / 2, 0, 0), align="CENTER"):
    curve = bpy.data.curves.new(name=name, type="FONT")
    curve.body = body
    curve.size = size
    curve.extrude = extrude
    curve.bevel_depth = bevel
    curve.bevel_resolution = 4
    curve.align_x = align
    curve.align_y = "CENTER"
    if os.path.exists(FONT_BOLD):
        curve.font = bpy.data.fonts.load(FONT_BOLD, check_existing=True)
    obj = bpy.data.objects.new(name, curve)
    obj.location = loc
    obj.rotation_euler = rot
    obj.data.materials.append(mat)
    bpy.context.collection.objects.link(obj)
    return obj


def add_spot(name, loc, target, energy, color=(1.0, 0.83, 0.60), spot_deg=42, blend=0.68, radius=0.42):
    ld = bpy.data.lights.new(name, type="SPOT")
    ld.energy = energy
    ld.color = color
    ld.spot_size = math.radians(spot_deg)
    ld.spot_blend = blend
    ld.shadow_soft_size = radius
    lo = bpy.data.objects.new(name, ld)
    lo.location = loc
    lo.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(lo)
    return lo


def add_area(name, loc, target, energy, color=(1.0, 0.86, 0.68), size=2.0, size_y=None):
    ld = bpy.data.lights.new(name, type="AREA")
    ld.energy = energy
    ld.color = color
    ld.shape = "RECTANGLE" if size_y else "SQUARE"
    ld.size = size
    if size_y:
        ld.size_y = size_y
    lo = bpy.data.objects.new(name, ld)
    lo.location = loc
    lo.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(lo)
    return lo


def setup_camera(loc, target, lens=52, fstop=2.2, focus_dist=None):
    cd = bpy.data.cameras.new("Camera")
    cd.lens = lens
    cd.sensor_fit = "VERTICAL"
    cd.sensor_height = 36.0
    cd.dof.use_dof = True
    cd.dof.aperture_fstop = fstop
    cd.dof.aperture_blades = 9
    cd.dof.focus_distance = focus_dist if focus_dist else (Vector(target) - Vector(loc)).length
    co = bpy.data.objects.new("Camera", cd)
    co.location = loc
    co.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(co)
    bpy.context.scene.camera = co
    return co


# ---------------------------------------------------------------------------
# FULL HD HERO 1: Museum Crystal Glass Display Cloche (1080x1920, OIDN)
# ---------------------------------------------------------------------------
def render_fhd_cloche():
    t0 = time.time()
    scene = reset_scene(samples=72, res_x=1080, res_y=1920)

    m_table = make_walnut_table_mat()
    m_wall = make_ao_pbr_mat("GalleryWall", (0.032, 0.022, 0.015), (0.01, 0.006, 0.004), rough=0.75, bump_str=0.02)
    m_ebony = make_ao_pbr_mat("EbonyBase", (0.020, 0.016, 0.014), (0.005, 0.004, 0.004), rough=0.20, metal=0.18, bump_str=0.006)
    m_brass = make_brushed_brass_mat()
    m_velvet = make_velvet_mat()
    m_glass = make_glass_mat()
    m_ivory = make_ao_pbr_mat("IvoryEmblem", (0.96, 0.93, 0.88), (0.72, 0.68, 0.60), rough=0.20, metal=0.08, bump_str=0.004)
    m_red = make_ao_pbr_mat("RedSilk", (0.68, 0.06, 0.04), (0.26, 0.02, 0.01), rough=0.40, bump_str=0.018)
    m_bokeh_glow = make_emission_mat("BokehLamp", (1.0, 0.72, 0.36), strength=5.0)

    # Glossy walnut exhibition table + distant museum wall with warm bokeh sconces
    add_cylinder("MuseumTable", 4.8, 0.24, (0, 0, -0.12), m_table, verts=96, bevel=0.025)
    add_beveled_box("FarWall", (18, 0.4, 12), (0, 6.2, 4.0), m_wall, bevel=0.0)
    for bx, bz in [(-2.6, 2.2), (2.8, 2.5)]:
        add_beveled_box(f"FarPil_{bx}", (0.10, 0.14, 10.0), (bx, 5.95, 3.8), m_brass, bevel=0.01)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=12, radius=0.12, location=(bx, 5.82, bz))
        bpy.context.active_object.data.materials.append(m_bokeh_glow)

    # Stepped ebony & brushed-brass circular plinth
    add_cylinder("PlinthBase1", 1.04, 0.14, (0, 0, 0.07), m_ebony, verts=96, bevel=0.020)
    add_cylinder("PlinthBrassRing", 0.97, 0.042, (0, 0, 0.155), m_brass, verts=96, bevel=0.008)
    add_cylinder("PlinthBase2", 0.93, 0.095, (0, 0, 0.21), m_ebony, verts=96, bevel=0.014)

    # Plush sculpted crimson velvet pillow (Subsurf level 3 + corner tassels with gold collars)
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=18, y_segments=18, size=0.58)
    top_v = list(bm.verts)
    geom = bmesh.ops.extrude_face_region(bm, geom=list(bm.faces))
    bot_v = [e for e in geom["geom"] if isinstance(e, bmesh.types.BMVert)]
    for v in top_v:
        nx, ny = v.co.x / 0.58, v.co.y / 0.58
        edge = max(0.0, 1.0 - (nx * nx + ny * ny) * 0.46)
        dimple = 0.036 * math.exp(-(nx * nx + ny * ny) * 4.5)
        v.co.z = 0.15 * edge - dimple
    for v in bot_v:
        nx, ny = v.co.x / 0.58, v.co.y / 0.58
        edge = max(0.0, 1.0 - (nx * nx + ny * ny) * 0.46)
        v.co.z = -0.06 * edge
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("VelvetPillow")
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    pillow = bpy.data.objects.new("VelvetPillow", mesh)
    pillow.location = (0, 0, 0.30)
    pillow.data.materials.append(m_velvet)
    bpy.context.collection.objects.link(pillow)
    sub = pillow.modifiers.new("Subsurf", "SUBSURF")
    sub.levels = 3
    sub.render_levels = 3

    for sx in [-0.52, 0.52]:
        for sy in [-0.52, 0.52]:
            bpy.ops.mesh.primitive_uv_sphere_add(segments=18, ring_count=12, radius=0.056, location=(sx, sy, 0.27))
            bpy.context.active_object.data.materials.append(m_red)
            add_cylinder(f"TasselCollar_{sx}_{sy}", 0.032, 0.025, (sx * 0.92, sy * 0.92, 0.28), m_brass, verts=16)

    # Sculpted 3D Ivory 'M' + Crimson vertical 'MIXUE' tag on twin brushed-brass rods
    for rx in [-0.26, 0.26]:
        add_cylinder(f"PinRod_{rx}", 0.015, 0.64, (rx, 0.0, 0.63), m_brass, verts=24)
        add_cylinder(f"PinCollar_{rx}", 0.032, 0.022, (rx, 0.0, 0.35), m_brass, verts=24, bevel=0.004)
    add_3d_text("HeroM", "M", (-0.06, 0.0, 1.16), m_ivory, size=0.73, extrude=0.072, bevel=0.014)
    add_beveled_box("HeroRedTag", (0.165, 0.068, 0.53), (0.395, 0.0, 1.16), m_red, bevel=0.010, segs=4)
    add_3d_text("HeroMixue", "MIXUE", (0.395, -0.040, 1.16), m_ivory, size=0.095, extrude=0.006, bevel=0.001, rot=(math.pi / 2, math.pi / 2, 0))

    # Ultra-smooth 96-segment Crystal Glass Bell Dome
    bm = bmesh.new()
    r, h_cyl, rings, segs = 0.87, 0.93, 32, 96
    profile = [(r, (i / 6) * h_cyl) for i in range(7)]
    for i in range(1, rings + 1):
        ang = (i / rings) * (math.pi / 2)
        profile.append((max(0.012, math.cos(ang) * r), h_cyl + math.sin(ang) * r))
    prev = None
    for pr, pz in profile:
        ring = [bm.verts.new((math.cos((s / segs) * math.pi * 2) * pr, math.sin((s / segs) * math.pi * 2) * pr, pz)) for s in range(segs)]
        if prev:
            for s in range(segs):
                sn = (s + 1) % segs
                bm.faces.new((prev[s], prev[sn], ring[sn], ring[s]))
        prev = ring
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    gmesh = bpy.data.meshes.new("GlassDome")
    bm.to_mesh(gmesh)
    bm.free()
    for p in gmesh.polygons:
        p.use_smooth = True
    dome = bpy.data.objects.new("GlassDome", gmesh)
    dome.location = (0, 0, 0.24)
    dome.data.materials.append(m_glass)
    bpy.context.collection.objects.link(dome)
    sol = dome.modifiers.new("Solidify", "SOLIDIFY")
    sol.thickness = 0.022

    # Ebony top knob finial with subtle brass neck collar
    add_cylinder("KnobNeck", 0.052, 0.045, (0, 0, 0.24 + h_cyl + r + 0.01), m_brass, verts=32, bevel=0.006)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=20, radius=0.088, location=(0, 0, 0.24 + h_cyl + r + 0.08))
    bpy.context.active_object.data.materials.append(m_ebony)

    # Draped crimson silk cord + brushed-brass hanging price tag "98% / NGUYÊN LIỆU"
    cd = bpy.data.curves.new("SilkCord", type="CURVE")
    cd.dimensions = "3D"
    cd.bevel_depth = 0.016
    cd.bevel_resolution = 6
    spl = cd.splines.new("NURBS")
    pts = [(0.0, 0.0, 0.24 + h_cyl + r + 0.02), (0.45, -0.18, 0.24 + h_cyl + r - 0.04), (0.85, -0.32, 0.24 + h_cyl + 0.35), (0.93, -0.36, 0.24 + 0.85)]
    spl.points.add(len(pts) - 1)
    for i, (px, py, pz) in enumerate(pts):
        spl.points[i].co = (px, py, pz, 1.0)
    spl.use_endpoint_u = True
    cord = bpy.data.objects.new("SilkCord", cd)
    cord.data.materials.append(m_red)
    bpy.context.collection.objects.link(cord)

    tag_loc = (0.93, -0.36, 0.24 + 0.68)
    add_beveled_box("PriceTag", (0.50, 0.034, 0.29), tag_loc, m_brass, bevel=0.009, rot=(0, 0, -0.36), segs=4)
    m_ink = make_ao_pbr_mat("TagInk", (0.09, 0.045, 0.014), (0.025, 0.012, 0.004), rough=0.46, metal=0.65)
    add_3d_text("Tag98", "98%", (0.92, -0.384, 0.24 + 0.71), m_ink, size=0.148, extrude=0.005, bevel=0.001, rot=(math.pi / 2, 0, -0.36))
    add_3d_text("TagSub", "NGUYÊN LIỆU", (0.92, -0.384, 0.24 + 0.60), m_ink, size=0.048, extrude=0.003, bevel=0.0005, rot=(math.pi / 2, 0, -0.36))

    # Museum Spotlight + Twin Curved Softbox Strips
    add_spot("OverheadSpot", (0.0, -0.8, 5.4), (0.0, 0.0, 0.8), energy=820, color=(1.0, 0.80, 0.50), spot_deg=38, blend=0.80, radius=0.52)
    add_area("GlassStripL", (-3.2, -1.8, 2.2), (0.0, 0.0, 1.1), energy=240, color=(1.0, 0.88, 0.72), size=0.42, size_y=3.2)
    add_area("GlassStripR", (3.2, -1.6, 2.1), (0.0, 0.0, 1.1), energy=160, color=(1.0, 0.76, 0.48), size=0.42, size_y=2.8)

    setup_camera(loc=(0.06, -6.55, 1.52), target=(0.14, 0.0, 1.12), lens=52, fstop=2.2, focus_dist=6.45)

    out_path = str(OUT_DIR / "fhd_01_cloche_1080x1920.png")
    scene.render.filepath = out_path
    bpy.ops.render.render(write_still=True)
    print(f"FHD Cloche done in {time.time() - t0:.1f}s -> {out_path}", flush=True)


# ---------------------------------------------------------------------------
# FULL HD HERO 2: Mechanical Solari Airport Split-Flap Board (1080x1920, OIDN)
# ---------------------------------------------------------------------------
def render_fhd_splitflap():
    t0 = time.time()
    scene = reset_scene(samples=72, res_x=1080, res_y=1920)

    m_wall = make_ao_pbr_mat("DarkWall", (0.042, 0.030, 0.022), (0.012, 0.008, 0.005), rough=0.72, bump_str=0.022)
    m_table = make_walnut_table_mat("FloorWalnut")
    m_brass = make_brushed_brass_mat()
    m_casing = make_ao_pbr_mat("ObsidianMetal", (0.030, 0.028, 0.030), (0.008, 0.008, 0.008), rough=0.32, metal=0.68, bump_str=0.014)
    m_tile = make_ao_pbr_mat("FlapPlastic", (0.046, 0.043, 0.041), (0.012, 0.010, 0.010), rough=0.28, metal=0.08, bump_str=0.007)
    m_pin = make_emission_mat("MapPin", (1.0, 0.78, 0.42), strength=15.0)
    m_txt_w = make_emission_mat("TxtWhite", (0.98, 0.95, 0.90), strength=1.65)
    m_txt_g = make_emission_mat("TxtGold", (1.0, 0.78, 0.36), strength=1.75)

    add_beveled_box("Floor", (14, 14, 0.2), (0, 0, -0.1), m_table, bevel=0.0)
    add_beveled_box("BackWall", (14, 0.3, 9), (0, 2.4, 4.0), m_wall, bevel=0.0)
    for x in range(-4, 5):
        add_beveled_box(f"WallRib_{x}", (0.06, 0.08, 8.0), (x * 1.15, 2.24, 3.8), m_brass, bevel=0.008)

    # Framed dark-amber relief map panel behind (in creamy f/2.0 bokeh)
    add_beveled_box("MapFrame", (3.2, 0.10, 4.5), (-1.05, 2.18, 2.60), m_brass, bevel=0.016)
    add_beveled_box("MapInner", (3.06, 0.12, 4.36), (-1.05, 2.16, 2.60), m_casing, bevel=0.006)
    for px, pz in [(-1.55, 3.65), (-1.20, 2.75), (-0.75, 1.90), (-1.05, 1.25)]:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=14, radius=0.068, location=(px, 2.08, pz))
        bpy.context.active_object.data.materials.append(m_pin)

    # Twin stanchion legs + brass collars
    for sx in [-1.52, 1.52]:
        add_beveled_box(f"Leg_{sx}", (0.10, 0.10, 2.3), (sx, 0.0, 1.15), m_casing, bevel=0.012)
        add_beveled_box(f"LegTrim_{sx}", (0.13, 0.13, 0.05), (sx, 0.0, 0.04), m_brass, bevel=0.006)

    # Solari Split-Flap Housing + Thick Brushed Brass Bezel + Corner Hex Bolts
    add_beveled_box("BoardCase", (3.68, 0.36, 1.40), (0, 0.0, 2.15), m_casing, bevel=0.026, segs=4)
    add_beveled_box("BrassTop", (3.76, 0.40, 0.070), (0, -0.01, 2.87), m_brass, bevel=0.014, segs=4)
    add_beveled_box("BrassBot", (3.76, 0.40, 0.070), (0, -0.01, 1.43), m_brass, bevel=0.014, segs=4)
    for bx in [-1.76, 1.76]:
        for bz in [1.54, 2.76]:
            add_cylinder(f"Bolt_{bx}_{bz}", 0.022, 0.04, (bx, -0.18, bz), m_brass, verts=6, bevel=0.004, rot=(math.pi / 2, 0, 0))

    row1 = "KEM 10.000 Đ"
    row2 = "LÃI 10.000TỶ"
    cell_w, cell_h, gap_x = 0.255, 0.48, 0.032

    for r_idx, text in enumerate([row1, row2]):
        z_c = 2.45 if r_idx == 0 else 1.85
        for c_idx in range(12):
            ch = text[c_idx]
            x_c = (c_idx - 5.5) * (cell_w + gap_x)
            add_beveled_box(f"Slot_{r_idx}_{c_idx}", (cell_w + 0.01, 0.06, cell_h + 0.02), (x_c, -0.155, z_c), m_casing, bevel=0.004)
            add_beveled_box(f"Top_{r_idx}_{c_idx}", (cell_w - 0.01, 0.018, cell_h * 0.485), (x_c, -0.190, z_c + cell_h * 0.252), m_tile, bevel=0.003)
            add_beveled_box(f"Bot_{r_idx}_{c_idx}", (cell_w - 0.01, 0.018, cell_h * 0.485), (x_c, -0.190, z_c - cell_h * 0.252), m_tile, bevel=0.003)
            for hx in [-cell_w * 0.48, cell_w * 0.48]:
                add_cylinder(f"Pin_{r_idx}_{c_idx}_{hx}", 0.009, 0.030, (x_c + hx, -0.190, z_c), m_brass, verts=12, rot=(0, math.pi / 2, 0))

            # Catch two flaps mid-flip for kinetic tactile realism!
            if r_idx == 1 and c_idx in (7, 8):
                ang = 0.58 if c_idx == 7 else 1.08
                dy = -math.sin(ang) * (cell_h * 0.25)
                dz = math.cos(ang) * (cell_h * 0.25)
                add_beveled_box(
                    f"MidFlap_{r_idx}_{c_idx}",
                    (cell_w - 0.012, 0.014, cell_h * 0.48),
                    (x_c, -0.200 + dy, z_c + dz),
                    m_tile,
                    bevel=0.003,
                    rot=(-ang, 0, 0),
                )

            if ch.strip():
                add_3d_text(f"Char_{r_idx}_{c_idx}", ch, (x_c, -0.204, z_c - 0.01), m_txt_w if r_idx == 0 else m_txt_g, size=0.22, extrude=0.003, bevel=0.001)

    add_spot("KeyBoard", (-1.8, -3.2, 5.2), (0.0, 0.0, 2.15), energy=1020, color=(1.0, 0.84, 0.62), spot_deg=44, blend=0.72, radius=0.45)
    add_area("RimRight", (3.6, -1.2, 3.2), (0.0, 0.0, 2.15), energy=280, color=(1.0, 0.76, 0.44), size=1.8, size_y=2.2)

    setup_camera(loc=(0.50, -8.30, 2.05), target=(0.0, 0.0, 2.15), lens=42, fstop=2.0, focus_dist=8.15)

    out_path = str(OUT_DIR / "fhd_02_splitflap_1080x1920.png")
    scene.render.filepath = out_path
    bpy.ops.render.render(write_still=True)
    print(f"FHD Split-Flap done in {time.time() - t0:.1f}s -> {out_path}", flush=True)


if __name__ == "__main__":
    render_fhd_cloche()
    render_fhd_splitflap()
    print("FULL HD 1080x1920 OIDN LOOK-DEV COMPLETE!")
