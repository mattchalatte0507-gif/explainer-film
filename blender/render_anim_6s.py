#!/usr/bin/env python3
"""
Pure-code Blender 4.0 Cycles 6-Second 3-Shot Animation Reel (24 fps, 144 frames total).
  Shot A (frames 1..48, 0.0-2.0s): Mechanical 3D Solari Split-Flap Board flipping to 'KEM 10.000 Đ / LÃI 10.000TỶ'
  Shot B (frames 1..48, 2.0-4.0s): Interlocking Machined Brushed-Brass Gears rotating ('CHUỖI CUNG ỨNG')
  Shot C (frames 1..48, 4.0-6.0s): Crystal Glass Display Cloche descending onto Crimson Velvet & 'M / MIXUE'

Run:
  blender -b --python blender/render_anim_6s.py -- --shot A --bench
  blender -b --python blender/render_anim_6s.py -- --shot A
  blender -b --python blender/render_anim_6s.py -- --shot B
  blender -b --python blender/render_anim_6s.py -- --shot C
"""
import argparse
import math
import os
import sys
import time
from pathlib import Path

import bpy
import bmesh
from mathutils import Vector, Euler, Matrix

ROOT = Path(__file__).resolve().parent.parent
FONT_BOLD = str(ROOT / "assets/fonts/BeVietnamPro-ExtraBold.ttf")
ANIM_DIR = ROOT / "blender/anim"
ANIM_DIR.mkdir(parents=True, exist_ok=True)


def clamp(v, a, b):
    return max(a, min(b, v))


def ease_out_cubic(t):
    t = clamp(t, 0.0, 1.0)
    return 1.0 - (1.0 - t) ** 3


def ease_in_out_cubic(t):
    t = clamp(t, 0.0, 1.0)
    return 4 * t * t * t if t < 0.5 else 1 - ((-2 * t + 2) ** 3) / 2


# ---------------------------------------------------------------------------
# Scene & Fast-Clean Cycles Animation Setup
# ---------------------------------------------------------------------------
def reset_scene(samples=16, res_x=396, res_y=704, fps=20, motion_blur=True):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.032
    scene.cycles.use_denoising = False
    scene.cycles.max_bounces = 4
    scene.cycles.diffuse_bounces = 2
    scene.cycles.glossy_bounces = 2
    scene.cycles.transmission_bounces = 4
    scene.cycles.transparent_max_bounces = 6
    scene.cycles.caustics_reflective = False
    scene.cycles.caustics_refractive = False
    scene.cycles.sample_clamp_indirect = 6.0

    scene.render.resolution_x = res_x
    scene.render.resolution_y = res_y
    scene.render.resolution_percentage = 100
    scene.render.fps = fps
    scene.render.use_motion_blur = motion_blur
    scene.render.motion_blur_shutter = 0.45
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"

    try:
        scene.view_settings.view_transform = "AgX"
        scene.view_settings.look = "AgX - Medium High Contrast"
    except Exception:
        scene.view_settings.view_transform = "Filmic"
    scene.view_settings.exposure = 0.18

    world = bpy.data.worlds.new("MuseumWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.012, 0.008, 0.005, 1.0)
        bg.inputs[1].default_value = 0.65
    return scene


# ---------------------------------------------------------------------------
# Procedural PBR Shaders (Blender 4.0)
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
    ao.samples = 1
    ao.inputs["Distance"].default_value = ao_dist
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.25
    ramp.color_ramp.elements[0].color = (*dark_col, 1.0)
    ramp.color_ramp.elements[1].position = 0.95
    ramp.color_ramp.elements[1].color = (*base_col, 1.0)
    nt.links.new(ao.outputs["AO"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    set_in(bsdf, "Metallic", metal)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = bump_scale
    noise.inputs["Detail"].default_value = 6.0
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


def make_brushed_brass_mat(name="BrushedBrass", base=(0.86, 0.62, 0.24), dark=(0.20, 0.11, 0.03), rough=0.20):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao.samples = 1
    ao.inputs["Distance"].default_value = 0.20
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.18
    ramp.color_ramp.elements[0].color = (*dark, 1.0)
    ramp.color_ramp.elements[1].position = 0.88
    ramp.color_ramp.elements[1].color = (*base, 1.0)
    nt.links.new(ao.outputs["AO"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    set_in(bsdf, "Metallic", 0.96)
    set_in(bsdf, "Anisotropic", 0.45)

    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (24.0, 2.5, 24.0)
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 16.0
    noise.inputs["Detail"].default_value = 8.0
    nt.links.new(mp.outputs["Vector"], noise.inputs["Vector"])

    rm = nt.nodes.new("ShaderNodeMapRange")
    rm.inputs["To Min"].default_value = max(0.08, rough - 0.07)
    rm.inputs["To Max"].default_value = rough + 0.12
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
    fres.inputs["IOR"].default_value = 1.48

    transp = nt.nodes.new("ShaderNodeBsdfTransparent")
    transp.inputs["Color"].default_value = (0.98, 0.99, 1.0, 1.0)
    glossy = nt.nodes.new("ShaderNodeBsdfGlossy")
    glossy.inputs["Color"].default_value = (1.0, 0.98, 0.95, 1.0)
    glossy.inputs["Roughness"].default_value = 0.02

    mix_vis = nt.nodes.new("ShaderNodeMixShader")
    mul = nt.nodes.new("ShaderNodeMath")
    mul.operation = "MULTIPLY"
    mul.inputs[1].default_value = 0.72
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
    set_in(bsdf, "Base Color", (0.44, 0.045, 0.045, 1.0))
    set_in(bsdf, "Roughness", 0.85)
    set_in(bsdf, ["Sheen Weight", "Sheen"], 1.0)
    set_in(bsdf, "Sheen Roughness", 0.42)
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
# Geometry Helpers
# ---------------------------------------------------------------------------
def apply_machined_normals(obj, angle_deg=30.0):
    mesh = obj.data
    for p in mesh.polygons:
        p.use_smooth = True
    try:
        mesh.use_auto_smooth = True
        mesh.auto_smooth_angle = math.radians(angle_deg)
    except Exception:
        mod = obj.modifiers.new("EdgeSplit", "EDGE_SPLIT")
        mod.split_angle = math.radians(angle_deg)
        mod.use_edge_angle = True


def add_beveled_box(name, size, loc, mat, bevel=0.015, rot=(0, 0, 0), segs=2):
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


def add_cylinder(name, radius, depth, loc, mat, verts=48, bevel=0.0, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=verts, radius1=radius, radius2=radius, depth=depth)
    if bevel > 0:
        cap_edges = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-4]
        bmesh.ops.bevel(bm, geom=cap_edges, offset=bevel, segments=2, affect="EDGES", clamp_overlap=True)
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


def add_3d_text(name, body, loc, mat, size=0.4, extrude=0.04, bevel=0.006, rot=(math.pi / 2, 0, 0), align="CENTER"):
    curve = bpy.data.curves.new(name=name, type="FONT")
    curve.body = body
    curve.size = size
    curve.extrude = extrude
    curve.bevel_depth = bevel
    curve.bevel_resolution = 2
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


def add_spot(name, loc, target, energy, color=(1.0, 0.83, 0.60), spot_deg=42, blend=0.68, radius=0.38):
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


def create_camera(loc, target, lens=48, fstop=2.0):
    cd = bpy.data.cameras.new("Camera")
    cd.lens = lens
    cd.sensor_fit = "VERTICAL"
    cd.sensor_height = 36.0
    cd.dof.use_dof = True
    cd.dof.aperture_fstop = fstop
    cd.dof.aperture_blades = 7
    cd.dof.focus_distance = (Vector(target) - Vector(loc)).length
    co = bpy.data.objects.new("Camera", cd)
    co.location = loc
    co.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(co)
    bpy.context.scene.camera = co
    return co


def key_cam(cam, frame, loc, target, lens=None):
    cam.location = loc
    cam.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    cam.data.dof.focus_distance = (Vector(target) - Vector(loc)).length
    cam.keyframe_insert("location", frame=frame)
    cam.keyframe_insert("rotation_euler", frame=frame)
    cam.data.dof.keyframe_insert("focus_distance", frame=frame)
    if lens is not None:
        cam.data.lens = lens
        cam.data.keyframe_insert("lens", frame=frame)


# ---------------------------------------------------------------------------
# SHOT A: Animated Mechanical 3D Solari Split-Flap Board (48 frames, 0.0-2.0s)
# ---------------------------------------------------------------------------
def render_shot_A(bench=False):
    scene = reset_scene(samples=16, motion_blur=True)
    out_dir = ANIM_DIR / "shotA"
    out_dir.mkdir(parents=True, exist_ok=True)

    m_wall = make_ao_pbr_mat("DarkWall", (0.04, 0.028, 0.02), (0.012, 0.008, 0.005), rough=0.72, bump_str=0.02)
    m_table = make_ao_pbr_mat("GlossyTable", (0.038, 0.024, 0.015), (0.01, 0.006, 0.004), rough=0.14, bump_str=0.01, rough_var=0.05)
    m_brass = make_brushed_brass_mat()
    m_casing = make_ao_pbr_mat("ObsidianMetal", (0.032, 0.030, 0.032), (0.008, 0.008, 0.008), rough=0.34, metal=0.65, bump_str=0.015)
    m_tile = make_ao_pbr_mat("FlapPlastic", (0.048, 0.044, 0.042), (0.012, 0.010, 0.010), rough=0.30, metal=0.08, bump_str=0.008)
    m_pin = make_emission_mat("MapPin", (1.0, 0.78, 0.42), strength=14.0)
    m_txt_w = make_emission_mat("TxtWhite", (0.98, 0.95, 0.90), strength=1.65)
    m_txt_g = make_emission_mat("TxtGold", (1.0, 0.78, 0.36), strength=1.75)

    add_beveled_box("Floor", (12, 12, 0.2), (0, 0, -0.1), m_table, bevel=0.0)
    add_beveled_box("BackWall", (12, 0.3, 8), (0, 2.2, 3.8), m_wall, bevel=0.0)
    for x in range(-4, 5):
        add_beveled_box(f"WallRib_{x}", (0.06, 0.08, 7.5), (x * 1.15, 2.04, 3.7), m_brass, bevel=0.008)
    add_beveled_box("MapFrame", (3.2, 0.10, 4.4), (-1.1, 1.98, 2.55), m_brass, bevel=0.015)
    add_beveled_box("MapInner", (3.06, 0.12, 4.26), (-1.1, 1.96, 2.55), m_casing, bevel=0.005)
    for px, pz in [(-1.55, 3.55), (-1.20, 2.70), (-0.75, 1.85), (-1.05, 1.25)]:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=12, radius=0.065, location=(px, 1.88, pz))
        bpy.context.active_object.data.materials.append(m_pin)

    for sx in [-1.52, 1.52]:
        add_beveled_box(f"Leg_{sx}", (0.10, 0.10, 2.3), (sx, 0.0, 1.15), m_casing, bevel=0.01)
        add_beveled_box(f"LegTrim_{sx}", (0.12, 0.12, 0.04), (sx, 0.0, 0.04), m_brass, bevel=0.005)

    add_beveled_box("BoardCase", (3.65, 0.34, 1.38), (0, 0.0, 2.15), m_casing, bevel=0.025)
    add_beveled_box("BrassTop", (3.72, 0.38, 0.065), (0, -0.01, 2.86), m_brass, bevel=0.012)
    add_beveled_box("BrassBot", (3.72, 0.38, 0.065), (0, -0.01, 1.44), m_brass, bevel=0.012)

    row1 = "KEM 10.000 Đ"
    row2 = "LÃI 10.000TỶ"
    alphabet = "0123456789KMLÃIĐỶT."
    cell_w, cell_h, gap_x = 0.255, 0.48, 0.032

    cells = []
    for r_idx, text in enumerate([row1, row2]):
        z_c = 2.45 if r_idx == 0 else 1.85
        for c_idx in range(12):
            ch = text[c_idx]
            x_c = (c_idx - 5.5) * (cell_w + gap_x)
            add_beveled_box(f"Slot_{r_idx}_{c_idx}", (cell_w + 0.01, 0.06, cell_h + 0.02), (x_c, -0.15, z_c), m_casing, bevel=0.004)
            add_beveled_box(f"Top_{r_idx}_{c_idx}", (cell_w - 0.01, 0.018, cell_h * 0.485), (x_c, -0.185, z_c + cell_h * 0.252), m_tile, bevel=0.003)
            add_beveled_box(f"Bot_{r_idx}_{c_idx}", (cell_w - 0.01, 0.018, cell_h * 0.485), (x_c, -0.185, z_c - cell_h * 0.252), m_tile, bevel=0.003)
            for hx in [-cell_w * 0.48, cell_w * 0.48]:
                add_cylinder(f"Pin_{r_idx}_{c_idx}_{hx}", 0.008, 0.028, (x_c + hx, -0.185, z_c), m_brass, verts=8, rot=(0, math.pi / 2, 0))

            # Animated hinged falling flap pivoted exactly at center hinge (z_c)!
            pivot = bpy.data.objects.new(f"FlapPivot_{r_idx}_{c_idx}", None)
            pivot.location = (x_c, -0.194, z_c)
            bpy.context.collection.objects.link(pivot)
            flap = add_beveled_box(f"MoveFlap_{r_idx}_{c_idx}", (cell_w - 0.012, 0.012, cell_h * 0.475), (0, 0, cell_h * 0.24), m_tile, bevel=0.002)
            flap.parent = pivot

            t_obj = add_3d_text(f"Char_{r_idx}_{c_idx}", " ", (x_c, -0.200, z_c - 0.01), m_txt_w if r_idx == 0 else m_txt_g, size=0.22, extrude=0.003, bevel=0.001)
            start_f = 1 + r_idx * 7 + c_idx * 1.1
            lock_f = start_f + 9
            cells.append((r_idx, c_idx, ch, pivot, flap, t_obj, start_f, lock_f))

    add_spot("KeyBoard", (-1.8, -3.2, 5.2), (0.0, 0.0, 2.15), energy=980, color=(1.0, 0.84, 0.62), spot_deg=44, blend=0.72, radius=0.45)
    add_area("RimRight", (3.6, -1.2, 3.2), (0.0, 0.0, 2.15), energy=260, color=(1.0, 0.76, 0.44), size=1.8, size_y=2.2)

    cam = create_camera(loc=(0.85, -9.2, 2.18), target=(0.0, 0.0, 2.15), lens=42, fstop=2.0)

    frames = [26] if bench else list(range(1, 41))
    t0 = time.time()
    for f in frames:
        p = ease_out_cubic((f - 1) / 39.0)
        cx = 0.85 * (1 - p) + 0.12 * p
        cy = -9.15 * (1 - p) + (-7.65) * p
        cz = 2.18 * (1 - p) + 2.06 * p
        key_cam(cam, f, (cx, cy, cz), (0.0, 0.0, 2.14), lens=42 + p * 3.0)

        for r_idx, c_idx, ch, pivot, flap, t_obj, start_f, lock_f in cells:
            if f < start_f:
                t_obj.data.body = " "
                flap.hide_render = True
            elif f < lock_f:
                phase = ((f - start_f) % 3.0) / 3.0
                flap.hide_render = False
                pivot.rotation_euler = (-phase * math.pi, 0, 0)
                pivot.keyframe_insert("rotation_euler", frame=f)
                t_obj.data.body = alphabet[(f * 3 + c_idx * 5 + r_idx * 7) % len(alphabet)]
            else:
                flap.hide_render = True
                pivot.rotation_euler = (0, 0, 0)
                t_obj.data.body = ch

        scene.frame_set(f)
        scene.render.filepath = str(out_dir / f"frame_{f:04d}.png")
        bpy.ops.render.render(write_still=True)
        if bench:
            print(f"[BENCH Shot A] 1 frame rendered in {time.time() - t0:.2f}s -> {scene.render.filepath}", flush=True)
        elif f % 8 == 0 or f == 40:
            el = time.time() - t0
            print(f"[Shot A] {f}/40 frames ({el:.1f}s elapsed, {el/f:.2f}s/f)", flush=True)


# ---------------------------------------------------------------------------
# SHOT B: Rotating Interlocking Machined Brass Gears (48 frames, 2.0-4.0s)
# ---------------------------------------------------------------------------
def build_gear(name, outer_r, inner_r, teeth, thickness, mat_brass, mat_dark, loc):
    bm = bmesh.new()
    step = (math.pi * 2) / teeth
    r_root = outer_r - 0.13
    r_rim_in = outer_r * 0.62
    pts = []
    for i in range(teeth):
        a0 = i * step
        for da, r in [(0.0, r_root), (0.16, r_root), (0.30, outer_r), (0.60, outer_r), (0.74, r_root)]:
            a = a0 + da * step
            pts.append((math.cos(a) * r, math.sin(a) * r))
    n = len(pts)
    rf, rb, inf, inb = [], [], [], []
    for px, pz in pts:
        ang = math.atan2(pz, px)
        ix, iz = math.cos(ang) * r_rim_in, math.sin(ang) * r_rim_in
        rf.append(bm.verts.new((px, -thickness / 2, pz)))
        rb.append(bm.verts.new((px, thickness / 2, pz)))
        inf.append(bm.verts.new((ix, -thickness / 2, iz)))
        inb.append(bm.verts.new((ix, thickness / 2, iz)))
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((rf[i], rf[j], rb[j], rb[i]))
        bm.faces.new((inf[i], rf[i], rf[j], inf[j]))
        bm.faces.new((rb[i], inb[i], inb[j], rb[j]))
        bm.faces.new((inb[i], inf[i], inf[j], inb[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=0.011, segments=2, affect="EDGES", clamp_overlap=True)

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()

    parent = bpy.data.objects.new(f"{name}_Root", None)
    parent.location = loc
    bpy.context.collection.objects.link(parent)

    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat_brass)
    bpy.context.collection.objects.link(obj)
    apply_machined_normals(obj, 28.0)
    obj.parent = parent

    for s in range(5):
        a = (s / 5) * math.pi * 2
        sp = add_beveled_box(f"{name}_Spoke_{s}", (r_rim_in * 0.92, thickness * 0.62, 0.14), (math.cos(a) * r_rim_in * 0.48, 0, math.sin(a) * r_rim_in * 0.48), mat_brass, bevel=0.014, rot=(0, -a, 0))
        sp.parent = parent

    hub = add_cylinder(f"{name}_Hub", inner_r * 1.45, thickness * 1.18, (0, 0, 0), mat_brass, verts=36, bevel=0.014, rot=(math.pi / 2, 0, 0))
    hub.parent = parent
    bore = add_cylinder(f"{name}_Bore", inner_r * 0.65, thickness * 1.32, (0, 0, 0), mat_dark, verts=24, bevel=0.008, rot=(math.pi / 2, 0, 0))
    bore.parent = parent

    for b in range(6):
        a = (b / 6) * math.pi * 2
        bolt = add_cylinder(f"{name}_Bolt_{b}", 0.036, thickness * 1.28, (math.cos(a) * inner_r * 1.05, 0, math.sin(a) * inner_r * 1.05), mat_dark, verts=6, bevel=0.004, rot=(math.pi / 2, 0, 0))
        bolt.parent = parent
    return parent


def render_shot_B(bench=False):
    scene = reset_scene(samples=16, motion_blur=True)
    out_dir = ANIM_DIR / "shotB"
    out_dir.mkdir(parents=True, exist_ok=True)

    m_brass = make_brushed_brass_mat("HeroBrass", base=(0.88, 0.64, 0.25), dark=(0.18, 0.10, 0.03), rough=0.19)
    m_brass2 = make_brushed_brass_mat("WarmBrass", base=(0.76, 0.50, 0.18), dark=(0.14, 0.07, 0.02), rough=0.25)
    m_steel = make_ao_pbr_mat("DarkSteel", (0.04, 0.038, 0.035), (0.01, 0.01, 0.01), rough=0.28, metal=0.92, bump_str=0.012)
    m_engrave = make_ao_pbr_mat("Engrave", (0.045, 0.025, 0.008), (0.01, 0.005, 0.002), rough=0.45, metal=0.72, bump_str=0.01)
    m_wall = make_ao_pbr_mat("VaultWall", (0.025, 0.018, 0.012), (0.008, 0.005, 0.003), rough=0.75, bump_str=0.02)
    m_bulb = make_emission_mat("Bulb", (1.0, 0.72, 0.34), strength=26.0)

    add_beveled_box("VaultBack", (12, 0.3, 10), (0, 1.35, 0), m_wall, bevel=0.0)
    for sx in [-0.7, 0.65, 1.85]:
        add_cylinder(f"Shaft_{sx}", 0.09, 6.0, (sx, 0.65, 0.2), m_brass2, verts=24)

    g_hero = build_gear("HeroGear", 1.42, 0.34, 36, 0.22, m_brass, m_steel, (-0.18, 0.0, -0.15))
    g_right = build_gear("RightGear", 1.18, 0.28, 30, 0.20, m_brass2, m_steel, (2.30, 0.04, -0.30))

    # FIXED curved 3D engraved letters lying 100% FLAT on the gear face (Matrix rotation around Y then X!)
    label = "CHUỖI CUNG ỨNG"
    r_text = 1.08
    step_a = 0.145
    start_a = math.pi * 0.50 + ((len(label) - 1) * step_a) / 2
    for idx, ch in enumerate(label):
        if not ch.strip():
            continue
        ang = start_a - idx * step_a
        lx = math.cos(ang) * r_text
        lz = math.sin(ang) * r_text
        t_obj = add_3d_text(f"Eng_{idx}", ch, (lx, -0.116, lz), m_engrave, size=0.19, extrude=0.010, bevel=0.002)
        # Rotate upright into XZ plane first (Rx +90deg), then spin in-plane around Y by -(ang - 90deg)!
        rot_m = Matrix.Rotation(-(ang - math.pi / 2), 4, "Y") @ Matrix.Rotation(math.pi / 2, 4, "X")
        t_obj.rotation_euler = rot_m.to_euler()
        t_obj.parent = g_hero

    # Vintage brass hood lamp above
    add_cylinder("LampNeck", 0.08, 0.24, (0.35, 0.18, 1.56), m_brass, verts=24, bevel=0.01)
    add_cylinder("LampHood", 0.19, 0.34, (0.35, 0.18, 1.82), m_brass, verts=32, bevel=0.025)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=12, radius=0.085, location=(0.35, 0.06, 1.76))
    bpy.context.active_object.data.materials.append(m_bulb)

    add_spot("GearKey", (2.4, -2.8, 3.2), (-0.1, 0.0, 0.2), energy=920, color=(1.0, 0.78, 0.44), spot_deg=44, blend=0.68, radius=0.35)
    add_area("GearRim", (-3.2, -1.4, 1.2), (-0.2, 0.0, 0.0), energy=220, color=(1.0, 0.68, 0.32), size=1.4, size_y=2.2)

    cam = create_camera(loc=(-0.45, -6.5, 0.55), target=(0.0, 0.0, 0.25), lens=48, fstop=1.9)

    frames = [24] if bench else list(range(1, 41))
    t0 = time.time()
    # Pre-keyframe smooth continuous gear rotation so Blender shutter motion blur is 100% real!
    for f in range(0, 42):
        ang_h = -0.35 + (f / 40.0) * 0.78
        g_hero.rotation_euler = (0, ang_h, 0)
        g_hero.keyframe_insert("rotation_euler", frame=f)
        g_right.rotation_euler = (0, -ang_h * (36.0 / 30.0) + 0.12, 0)
        g_right.keyframe_insert("rotation_euler", frame=f)

        p = ease_in_out_cubic(clamp((f - 1) / 39.0, 0, 1))
        cx = -0.45 * (1 - p) + 0.58 * p
        cy = -6.50 * (1 - p) + (-5.35) * p
        cz = 0.55 * (1 - p) + 0.30 * p
        key_cam(cam, f, (cx, cy, cz), (0.05 * p, 0.0, 0.26), lens=48 + p * 5.0)

    for f in frames:
        scene.frame_set(f)
        scene.render.filepath = str(out_dir / f"frame_{f:04d}.png")
        bpy.ops.render.render(write_still=True)
        if bench:
            print(f"[BENCH Shot B] 1 frame rendered in {time.time() - t0:.2f}s -> {scene.render.filepath}", flush=True)
        elif f % 8 == 0 or f == 40:
            el = time.time() - t0
            print(f"[Shot B] {f}/40 frames ({el:.1f}s elapsed, {el/f:.2f}s/f)", flush=True)


# ---------------------------------------------------------------------------
# SHOT C: Crystal Glass Display Cloche Descending onto Velvet (48 frames, 4.0-6.0s)
# ---------------------------------------------------------------------------
def build_velvet_pillow(mat, loc=(0, 0, 0.29)):
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=14, y_segments=14, size=0.58)
    top_v = list(bm.verts)
    geom = bmesh.ops.extrude_face_region(bm, geom=list(bm.faces))
    bot_v = [e for e in geom["geom"] if isinstance(e, bmesh.types.BMVert)]
    for v in top_v:
        nx, ny = v.co.x / 0.58, v.co.y / 0.58
        edge = max(0.0, 1.0 - (nx * nx + ny * ny) * 0.48)
        v.co.z = 0.14 * edge - 0.032 * math.exp(-(nx * nx + ny * ny) * 4.5)
    for v in bot_v:
        nx, ny = v.co.x / 0.58, v.co.y / 0.58
        edge = max(0.0, 1.0 - (nx * nx + ny * ny) * 0.48)
        v.co.z = -0.06 * edge
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("VelvetPillow")
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    obj = bpy.data.objects.new("VelvetPillow", mesh)
    obj.location = loc
    obj.data.materials.append(mat)
    bpy.context.collection.objects.link(obj)
    sub = obj.modifiers.new("Subsurf", "SUBSURF")
    sub.levels = 2
    sub.render_levels = 2
    return obj


def build_cloche_assembly(mat_glass, mat_ebony, mat_red, mat_brass):
    root = bpy.data.objects.new("ClocheRoot", None)
    root.location = (0, 0, 0.23)
    bpy.context.collection.objects.link(root)

    bm = bmesh.new()
    r, h_cyl, rings, segs = 0.86, 0.92, 20, 56
    profile = [(r, (i / 5) * h_cyl) for i in range(6)]
    for i in range(1, rings + 1):
        ang = (i / rings) * (math.pi / 2)
        profile.append((max(0.015, math.cos(ang) * r), h_cyl + math.sin(ang) * r))
    prev = None
    for pr, pz in profile:
        ring = [bm.verts.new((math.cos((s / segs) * math.pi * 2) * pr, math.sin((s / segs) * math.pi * 2) * pr, pz)) for s in range(segs)]
        if prev:
            for s in range(segs):
                sn = (s + 1) % segs
                bm.faces.new((prev[s], prev[sn], ring[sn], ring[s]))
        prev = ring
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("GlassDome")
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    dome = bpy.data.objects.new("GlassDome", mesh)
    dome.data.materials.append(mat_glass)
    bpy.context.collection.objects.link(dome)
    dome.parent = root
    sol = dome.modifiers.new("Solidify", "SOLIDIFY")
    sol.thickness = 0.020

    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=14, radius=0.088, location=(0, 0, h_cyl + r + 0.07))
    knob = bpy.context.active_object
    knob.data.materials.append(mat_ebony)
    knob.parent = root

    # Silk cord + brass tag
    cd = bpy.data.curves.new("SilkCord", type="CURVE")
    cd.dimensions = "3D"
    cd.bevel_depth = 0.015
    cd.bevel_resolution = 3
    spl = cd.splines.new("NURBS")
    pts = [(0.0, 0.0, h_cyl + r + 0.02), (0.45, -0.18, h_cyl + r - 0.05), (0.84, -0.32, h_cyl + 0.35), (0.92, -0.36, 0.85)]
    spl.points.add(len(pts) - 1)
    for i, (px, py, pz) in enumerate(pts):
        spl.points[i].co = (px, py, pz, 1.0)
    spl.use_endpoint_u = True
    cord = bpy.data.objects.new("SilkCord", cd)
    cord.data.materials.append(mat_red)
    bpy.context.collection.objects.link(cord)
    cord.parent = root

    tag_pivot = bpy.data.objects.new("TagPivot", None)
    tag_pivot.location = (0.92, -0.36, 0.85)
    bpy.context.collection.objects.link(tag_pivot)
    tag_pivot.parent = root

    tag_box = add_beveled_box("PriceTag", (0.50, 0.032, 0.28), (0, 0, -0.17), mat_brass, bevel=0.008, rot=(0, 0, -0.36))
    tag_box.parent = tag_pivot
    m_ink = make_ao_pbr_mat("TagInk", (0.10, 0.05, 0.015), (0.03, 0.015, 0.005), rough=0.48, metal=0.6)
    t1 = add_3d_text("Tag98", "98%", (-0.01, -0.022, -0.15), m_ink, size=0.145, extrude=0.005, bevel=0.001, rot=(math.pi / 2, 0, -0.36))
    t2 = add_3d_text("TagSub", "NGUYÊN LIỆU", (-0.01, -0.022, -0.25), m_ink, size=0.048, extrude=0.003, bevel=0.0005, rot=(math.pi / 2, 0, -0.36))
    t1.parent = tag_pivot
    t2.parent = tag_pivot
    return root, tag_pivot


def render_shot_C(bench=False):
    scene = reset_scene(samples=18, motion_blur=True)
    out_dir = ANIM_DIR / "shotC"
    out_dir.mkdir(parents=True, exist_ok=True)

    m_table = make_ao_pbr_mat("WalnutTable", (0.068, 0.042, 0.020), (0.015, 0.008, 0.004), rough=0.15, metal=0.05, bump_str=0.012, rough_var=0.05)
    m_ebony = make_ao_pbr_mat("EbonyBase", (0.022, 0.018, 0.016), (0.005, 0.004, 0.004), rough=0.22, metal=0.15, bump_str=0.008)
    m_brass = make_brushed_brass_mat()
    m_velvet = make_velvet_mat()
    m_glass = make_glass_mat()
    m_ivory = make_ao_pbr_mat("IvoryEmblem", (0.96, 0.93, 0.88), (0.72, 0.68, 0.60), rough=0.22, metal=0.08, bump_str=0.005)
    m_red = make_ao_pbr_mat("RedCord", (0.68, 0.06, 0.04), (0.28, 0.02, 0.01), rough=0.45, bump_str=0.02)

    add_cylinder("MuseumTable", 4.5, 0.22, (0, 0, -0.11), m_table, verts=64, bevel=0.02)
    add_cylinder("PlinthBase1", 1.02, 0.14, (0, 0, 0.07), m_ebony, verts=64, bevel=0.018)
    add_cylinder("PlinthBrassRing", 0.96, 0.04, (0, 0, 0.15), m_brass, verts=64, bevel=0.008)
    add_cylinder("PlinthBase2", 0.92, 0.09, (0, 0, 0.20), m_ebony, verts=64, bevel=0.012)

    build_velvet_pillow(m_velvet, loc=(0, 0, 0.29))
    for sx in [-0.52, 0.52]:
        for sy in [-0.52, 0.52]:
            bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=10, radius=0.055, location=(sx, sy, 0.26))
            bpy.context.active_object.data.materials.append(m_red)

    for rx in [-0.26, 0.26]:
        add_cylinder(f"PinRod_{rx}", 0.014, 0.62, (rx, 0.0, 0.62), m_brass, verts=16)
    add_3d_text("HeroM", "M", (-0.06, 0.0, 1.15), m_ivory, size=0.72, extrude=0.07, bevel=0.012)
    add_beveled_box("HeroRedTag", (0.16, 0.065, 0.52), (0.39, 0.0, 1.15), m_red, bevel=0.008)
    add_3d_text("HeroMixue", "MIXUE", (0.39, -0.038, 1.15), m_ivory, size=0.095, extrude=0.005, bevel=0.001, rot=(math.pi / 2, math.pi / 2, 0))

    cloche_root, tag_pivot = build_cloche_assembly(m_glass, m_ebony, m_red, m_brass)

    add_spot("OverheadSpot", (0.0, -0.8, 5.4), (0.0, 0.0, 0.8), energy=780, color=(1.0, 0.80, 0.50), spot_deg=38, blend=0.80, radius=0.5)
    add_area("GlassStripL", (-3.2, -1.8, 2.2), (0.0, 0.0, 1.1), energy=220, color=(1.0, 0.88, 0.72), size=0.45, size_y=3.2)
    add_area("GlassStripR", (3.2, -1.6, 2.1), (0.0, 0.0, 1.1), energy=150, color=(1.0, 0.76, 0.48), size=0.45, size_y=2.8)

    cam = create_camera(loc=(0.40, -7.20, 1.78), target=(0.12, 0.0, 1.08), lens=50, fstop=2.2)

    # Pre-keyframe smooth glass cloche descent (lands right at frame 18 = t=4.75s!) + gentle tag pendulum swing!
    for f in range(0, 42):
        drop = ease_out_cubic(clamp(f / 15.0, 0, 1))
        cloche_root.location = (0, 0, 0.23 + (1.0 - drop) * 2.55)
        cloche_root.keyframe_insert("location", frame=f)

        # Tag swings gently after cloche settles at frame 18
        dt = max(0.0, (f - 15) / 20.0)
        swing = math.sin(dt * 9.5) * math.exp(-dt * 2.4) * 0.14 if f >= 15 else 0.08 * (1 - drop)
        tag_pivot.rotation_euler = (0, swing, 0)
        tag_pivot.keyframe_insert("rotation_euler", frame=f)

        p = ease_out_cubic(clamp((f - 1) / 39.0, 0, 1))
        cx = 0.40 * (1 - p) + (-0.08) * p
        cy = -7.20 * (1 - p) + (-6.15) * p
        cz = 1.78 * (1 - p) + 1.48 * p
        key_cam(cam, f, (cx, cy, cz), (0.14, 0.0, 1.08), lens=50 + p * 4.0)

    frames = [26] if bench else list(range(1, 41))
    t0 = time.time()
    for f in frames:
        scene.frame_set(f)
        scene.render.filepath = str(out_dir / f"frame_{f:04d}.png")
        bpy.ops.render.render(write_still=True)
        if bench:
            print(f"[BENCH Shot C] 1 frame rendered in {time.time() - t0:.2f}s -> {scene.render.filepath}", flush=True)
        elif f % 8 == 0 or f == 40:
            el = time.time() - t0
            print(f"[Shot C] {f}/40 frames ({el:.1f}s elapsed, {el/f:.2f}s/f)", flush=True)


def main():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--shot", choices=["A", "B", "C", "all"], required=True)
    ap.add_argument("--bench", action="store_true")
    args = ap.parse_args(argv)

    if args.shot in ("A", "all"):
        render_shot_A(bench=args.bench)
    if args.shot in ("B", "all"):
        render_shot_B(bench=args.bench)
    if args.shot in ("C", "all"):
        render_shot_C(bench=args.bench)


if __name__ == "__main__":
    main()
