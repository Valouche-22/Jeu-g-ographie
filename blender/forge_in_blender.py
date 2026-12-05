"""
TERRA BREAKER 3D — Blender 4.x Asset Bridge (bpy)
Run in headless Blender to customize or re-export studio PBR .glb models
directly into assets/models/ for automatic loading by Three.js GLTFLoader:

  blender --background --python blender/forge_in_blender.py
"""
import os
import math

try:
    import bpy
    import bmesh
except ImportError:
    raise SystemExit("Run this script inside Blender: blender --background --python blender/forge_in_blender.py")

OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "models")
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_pbr_mat(name, base_color, metallic=0.9, roughness=0.18, emission=(0, 0, 0), emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if emission_strength > 0 and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def export_glb(filename):
    path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        export_apply=True,
        export_normals=True,
        export_materials="EXPORT",
    )
    print(f"[Blender] Exported {path}")


def forge_asteroid():
    clear_scene()
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4, radius=1.0)
    obj = bpy.context.active_object
    obj.name = "AsteroidRock"
    tex = bpy.data.textures.new("RockNoise", type="STUCCI")
    tex.noise_scale = 0.55
    mod = obj.modifiers.new("Displace", type="DISPLACE")
    mod.texture = tex
    mod.strength = 0.34
    bpy.ops.object.shade_smooth()
    obj.data.materials.append(make_pbr_mat("AsteroidBasalt", (0.36, 0.38, 0.44), metallic=0.24, roughness=0.84))
    export_glb("asteroid-rock.glb")


if __name__ == "__main__":
    forge_asteroid()
    print("[Blender] Done. Re-run scripts/build.mjs if needed.")
