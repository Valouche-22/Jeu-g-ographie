#!/usr/bin/env python3
"""
TERRA BREAKER 3D v9.0 — Studio glTF 2.0 (.glb) 3D Asset Forge
Generates 100% spec-compliant binary glTF 2.0 (.glb) PBR meshes compatible with
both Blender 4.x (Import/Export glTF 2.0) and Three.js GLTFLoader:
  - assets/models/championship-trophy.glb
  - assets/models/asteroid-rock.glb
  - assets/models/portal-crystal.glb
"""
import json
import math
import os
import struct
import numpy as np

OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "models")
os.makedirs(OUT_DIR, exist_ok=True)


def compute_smooth_normals(verts: np.ndarray, indices: np.ndarray) -> np.ndarray:
    v = verts.astype(np.float64)
    tris = indices.reshape(-1, 3)
    v0 = v[tris[:, 0]]
    v1 = v[tris[:, 1]]
    v2 = v[tris[:, 2]]
    fn = np.cross(v1 - v0, v2 - v0)
    norms = np.zeros_like(v)
    np.add.at(norms, tris[:, 0], fn)
    np.add.at(norms, tris[:, 1], fn)
    np.add.at(norms, tris[:, 2], fn)
    lens = np.linalg.norm(norms, axis=1, keepdims=True)
    lens = np.where(lens < 1e-10, 1.0, lens)
    return (norms / lens).astype(np.float32)


def compute_flat_mesh(verts: np.ndarray, indices: np.ndarray):
    """Unshare vertices per triangle for crisp faceted crystal/bevel shading."""
    tris = indices.reshape(-1, 3)
    v_flat = verts[tris].reshape(-1, 3).astype(np.float32)
    v0 = v_flat[0::3]
    v1 = v_flat[1::3]
    v2 = v_flat[2::3]
    fn = np.cross(v1 - v0, v2 - v0)
    lens = np.linalg.norm(fn, axis=1, keepdims=True)
    lens = np.where(lens < 1e-10, 1.0, lens)
    fn = (fn / lens).astype(np.float32)
    n_flat = np.repeat(fn, 3, axis=0)
    i_flat = np.arange(len(v_flat), dtype=np.uint32)
    return v_flat, n_flat, i_flat


def make_lathe(profile_rz, segments=48):
    """Revolve a list of (radius, y) points around the Y axis."""
    verts = []
    indices = []
    n_prof = len(profile_rz)
    for i, (r, y) in enumerate(profile_rz):
        for s in range(segments):
            ang = (s / segments) * 2.0 * math.pi
            verts.append([r * math.cos(ang), y, r * math.sin(ang)])
    for i in range(n_prof - 1):
        for s in range(segments):
            sn = (s + 1) % segments
            a = i * segments + s
            b = i * segments + sn
            c = (i + 1) * segments + s
            d = (i + 1) * segments + sn
            indices.extend([a, c, b, b, c, d])
    v = np.array(verts, dtype=np.float32)
    idx = np.array(indices, dtype=np.uint32)
    return v, compute_smooth_normals(v, idx), idx


def make_torus(R=1.0, r=0.08, seg_u=48, seg_v=18, tilt_x=0.0, tilt_z=0.0, y_off=0.0):
    verts = []
    indices = []
    cx, sx = math.cos(tilt_x), math.sin(tilt_x)
    cz, sz = math.cos(tilt_z), math.sin(tilt_z)
    for i in range(seg_u):
        u = (i / seg_u) * 2.0 * math.pi
        cu, su = math.cos(u), math.sin(u)
        for j in range(seg_v):
            v_ang = (j / seg_v) * 2.0 * math.pi
            cv, sv = math.cos(v_ang), math.sin(v_ang)
            x = (R + r * cv) * cu
            y = r * sv
            z = (R + r * cv) * su
            # Apply tilt_x then tilt_z
            y1 = y * cx - z * sx
            z1 = y * sx + z * cx
            x2 = x * cz - y1 * sz
            y2 = x * sz + y1 * cz + y_off
            verts.append([x2, y2, z1])
    for i in range(seg_u):
        ni = (i + 1) % seg_u
        for j in range(seg_v):
            nj = (j + 1) % seg_v
            a = i * seg_v + j
            b = ni * seg_v + j
            c = i * seg_v + nj
            d = ni * seg_v + nj
            indices.extend([a, b, c, b, d, c])
    v = np.array(verts, dtype=np.float32)
    idx = np.array(indices, dtype=np.uint32)
    return v, compute_smooth_normals(v, idx), idx


def make_bipyramid(sides=8, radius=1.0, top_y=1.8, bot_y=-1.8, center=(0, 0, 0), rot_y=0.0, tilt_z=0.0):
    verts = [[0.0, top_y, 0.0], [0.0, bot_y, 0.0]]
    for i in range(sides):
        a = (i / sides) * 2.0 * math.pi
        verts.append([radius * math.cos(a), 0.0, radius * math.sin(a)])
    indices = []
    for i in range(sides):
        ni = (i + 1) % sides
        # Upper cone
        indices.extend([0, 2 + ni, 2 + i])
        # Lower cone
        indices.extend([1, 2 + i, 2 + ni])
    v = np.array(verts, dtype=np.float32)
    # Apply tilt_z, rot_y, translation
    cz, sz = math.cos(tilt_z), math.sin(tilt_z)
    cy, sy = math.cos(rot_y), math.sin(rot_y)
    x1 = v[:, 0] * cz - v[:, 1] * sz
    y1 = v[:, 0] * sz + v[:, 1] * cz
    z1 = v[:, 2]
    x2 = x1 * cy + z1 * sy + center[0]
    y2 = y1 + center[1]
    z2 = -x1 * sy + z1 * cy + center[2]
    v_out = np.stack([x2, y2, z2], axis=1).astype(np.float32)
    return compute_flat_mesh(v_out, np.array(indices, dtype=np.uint32))


def make_swept_ribbon_wing(side=1.0):
    """Sculpted aerodynamic swept wing curving gracefully around the championship cup."""
    steps = 28
    ring_pts = 10
    verts = []
    indices = []
    for i in range(steps + 1):
        t = i / steps
        # Sweeping helical rise
        ang = (0.15 + t * 0.72) * side
        r_base = 0.42 + math.sin(t * math.pi * 0.85) * 0.78 + t * 0.16
        y_base = 0.55 + t * 1.95
        cx = side * r_base * math.cos(ang * 0.45)
        cz = r_base * math.sin(ang * 0.45)
        # Taper airfoil cross-section
        chord = 0.19 * (1.0 - 0.58 * abs(t - 0.35)) * (1.0 - 0.65 * (t ** 3))
        thick = 0.055 * (1.0 - 0.65 * t)
        for j in range(ring_pts):
            a = (j / ring_pts) * 2.0 * math.pi
            lx = math.cos(a) * thick
            ly = math.sin(a) * chord * 0.35
            lz = math.sin(a) * chord
            verts.append([cx + lx * side, y_base + ly, cz + lz])
    for i in range(steps):
        for j in range(ring_pts):
            jn = (j + 1) % ring_pts
            a = i * ring_pts + j
            b = i * ring_pts + jn
            c = (i + 1) * ring_pts + j
            d = (i + 1) * ring_pts + jn
            indices.extend([a, c, b, b, c, d])
    v = np.array(verts, dtype=np.float32)
    idx = np.array(indices, dtype=np.uint32)
    return v, compute_smooth_normals(v, idx), idx


def make_icosphere(subdivisions=3):
    t = (1.0 + math.sqrt(5.0)) / 2.0
    verts = [
        [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0],
        [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t],
        [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]
    ]
    verts = [np.array(p, dtype=np.float64) / np.linalg.norm(p) for p in verts]
    tris = [
        (0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11),
        (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8),
        (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9),
        (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)
    ]
    for _ in range(subdivisions):
        cache = {}
        new_tris = []

        def mid(i1, i2):
            key = (min(i1, i2), max(i1, i2))
            if key in cache:
                return cache[key]
            m = (verts[i1] + verts[i2]) * 0.5
            m /= np.linalg.norm(m)
            idx = len(verts)
            verts.append(m)
            cache[key] = idx
            return idx

        for a, b, c in tris:
            ab = mid(a, b)
            bc = mid(b, c)
            ca = mid(c, a)
            new_tris.extend([(a, ab, ca), (b, bc, ab), (c, ca, bc), (ab, bc, ca)])
        tris = new_tris
    return np.array(verts, dtype=np.float32), np.array(tris, dtype=np.uint32).reshape(-1)


def merge_parts(parts):
    """Merge multiple (verts, normals, indices) tuples into a single primitive."""
    all_v, all_n, all_i = [], [], []
    offset = 0
    for v, n, idx in parts:
        all_v.append(v.astype(np.float32))
        all_n.append(n.astype(np.float32))
        all_i.append((idx.astype(np.uint32) + offset))
        offset += len(v)
    return np.vstack(all_v), np.vstack(all_n), np.concatenate(all_i)


def write_glb(filepath: str, primitives_spec: list, materials_spec: list, node_name: str):
    """
    Write a valid binary glTF 2.0 (.glb) file.
    primitives_spec: list of dicts { "verts": Nx3 f32, "normals": Nx3 f32, "indices": M u32, "material": int }
    """
    bin_chunks = []
    buffer_views = []
    accessors = []
    primitives = []
    byte_offset = 0

    def append_bytes(raw: bytes, target=None):
        nonlocal byte_offset
        pad = (4 - (len(raw) % 4)) % 4
        padded = raw + (b"\x00" * pad)
        bv = {
            "buffer": 0,
            "byteOffset": byte_offset,
            "byteLength": len(raw),
        }
        if target is not None:
            bv["target"] = target
        bv_idx = len(buffer_views)
        buffer_views.append(bv)
        bin_chunks.append(padded)
        byte_offset += len(padded)
        return bv_idx

    for spec in primitives_spec:
        v = np.ascontiguousarray(spec["verts"], dtype=np.float32)
        n = np.ascontiguousarray(spec["normals"], dtype=np.float32)
        idx = np.ascontiguousarray(spec["indices"], dtype=np.uint32)

        bv_v = append_bytes(v.tobytes(), target=34962)  # ARRAY_BUFFER
        acc_v = len(accessors)
        accessors.append({
            "bufferView": bv_v,
            "componentType": 5126,  # FLOAT
            "count": int(len(v)),
            "type": "VEC3",
            "min": [float(x) for x in v.min(axis=0)],
            "max": [float(x) for x in v.max(axis=0)],
        })

        bv_n = append_bytes(n.tobytes(), target=34962)
        acc_n = len(accessors)
        accessors.append({
            "bufferView": bv_n,
            "componentType": 5126,
            "count": int(len(n)),
            "type": "VEC3",
        })

        bv_i = append_bytes(idx.tobytes(), target=34963)  # ELEMENT_ARRAY_BUFFER
        acc_i = len(accessors)
        accessors.append({
            "bufferView": bv_i,
            "componentType": 5125,  # UNSIGNED_INT
            "count": int(len(idx)),
            "type": "SCALAR",
        })

        primitives.append({
            "attributes": {"POSITION": acc_v, "NORMAL": acc_n},
            "indices": acc_i,
            "material": spec["material"],
        })

    bin_blob = b"".join(bin_chunks)

    gltf = {
        "asset": {"version": "2.0", "generator": "TERRA BREAKER 3D Studio glTF Forge (Blender-Compatible)"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"name": node_name, "mesh": 0}],
        "meshes": [{"name": f"{node_name}_Mesh", "primitives": primitives}],
        "materials": materials_spec,
        "buffers": [{"byteLength": len(bin_blob)}],
        "bufferViews": buffer_views,
        "accessors": accessors,
    }

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    json_pad = (4 - (len(json_bytes) % 4)) % 4
    json_bytes += b" " * json_pad

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_blob)
    header = struct.pack("<III", 0x46546C67, 2, total_len)
    chunk_json = struct.pack("<II", len(json_bytes), 0x4E4F534A) + json_bytes
    chunk_bin = struct.pack("<II", len(bin_blob), 0x004E4942) + bin_blob

    with open(filepath, "wb") as f:
        f.write(header + chunk_json + chunk_bin)

    tri_count = sum(len(s["indices"]) // 3 for s in primitives_spec)
    print(f"  ✓ {os.path.basename(filepath)} ({total_len / 1024:.1f} KB, {tri_count} triangles)")


# =============================================================================
# 1. CHAMPIONSHIP TROPHY & FLOATING CROWN (championship-trophy.glb)
# =============================================================================
def build_championship_trophy():
    # Polished Gold Chalice + Beveled Stem + Crown Ring + 8 Spires + Aero Wings
    chalice_profile = [
        (0.001, 0.20),
        (0.76, 0.20),
        (0.72, 0.34),
        (0.50, 0.44),
        (0.32, 0.62),
        (0.24, 0.92),
        (0.28, 1.15),
        (0.58, 1.48),
        (0.86, 1.92),
        (0.96, 2.28),
        (0.90, 2.34),
        (0.82, 2.24),
        (0.62, 1.72),
        (0.32, 1.38),
        (0.001, 1.32),
    ]
    gold_parts = [
        make_lathe(chalice_profile, segments=48),
        make_swept_ribbon_wing(1.0),
        make_swept_ribbon_wing(-1.0),
        make_torus(R=1.08, r=0.065, seg_u=48, seg_v=16, y_off=2.62),
        make_torus(R=1.34, r=0.032, seg_u=56, seg_v=12, tilt_x=0.42, tilt_z=0.18, y_off=1.78),
        make_torus(R=1.34, r=0.032, seg_u=56, seg_v=12, tilt_x=-0.42, tilt_z=-0.18, y_off=1.78),
    ]
    # 8 sculpted royal crown spires on top halo
    for i in range(8):
        a = (i / 8.0) * 2.0 * math.pi
        cx, cz = math.cos(a) * 1.08, math.sin(a) * 1.08
        gold_parts.append(make_bipyramid(sides=4, radius=0.14, top_y=0.58, bot_y=-0.12, center=(cx, 2.86, cz), rot_y=-a))

    # Obsidian Titanium Base Plinth
    base_profile = [
        (0.001, 0.0),
        (0.96, 0.0),
        (0.96, 0.14),
        (0.86, 0.22),
        (0.76, 0.22),
        (0.001, 0.22),
    ]
    obsidian_parts = [make_lathe(base_profile, segments=8)]

    # Glowing Sapphire/Cyan Energy Core + Accent Collar Rings
    glow_parts = [
        make_torus(R=0.84, r=0.035, seg_u=48, seg_v=12, y_off=0.22),
        make_torus(R=0.33, r=0.032, seg_u=36, seg_v=12, y_off=0.95),
        make_bipyramid(sides=8, radius=0.42, top_y=0.72, bot_y=-0.52, center=(0.0, 2.05, 0.0)),
    ]

    v_g, n_g, i_g = merge_parts(gold_parts)
    v_o, n_o, i_o = merge_parts(obsidian_parts)
    v_e, n_e, i_e = merge_parts(glow_parts)

    materials = [
        {
            "name": "ChampionshipGold",
            "pbrMetallicRoughness": {"baseColorFactor": [1.0, 0.80, 0.30, 1.0], "metallicFactor": 0.96, "roughnessFactor": 0.14},
            "emissiveFactor": [0.16, 0.10, 0.02],
        },
        {
            "name": "ObsidianTitanium",
            "pbrMetallicRoughness": {"baseColorFactor": [0.09, 0.13, 0.22, 1.0], "metallicFactor": 0.88, "roughnessFactor": 0.24},
        },
        {
            "name": "SapphireEnergyCore",
            "pbrMetallicRoughness": {"baseColorFactor": [0.22, 0.78, 1.0, 1.0], "metallicFactor": 0.2, "roughnessFactor": 0.1},
            "emissiveFactor": [0.35, 0.85, 1.0],
        },
    ]

    write_glb(
        os.path.join(OUT_DIR, "championship-trophy.glb"),
        [
            {"verts": v_g, "normals": n_g, "indices": i_g, "material": 0},
            {"verts": v_o, "normals": n_o, "indices": i_o, "material": 1},
            {"verts": v_e, "normals": n_e, "indices": i_e, "material": 2},
        ],
        materials,
        "ChampionshipTrophy",
    )


# =============================================================================
# 2. HIGH-POLY CRATERED SPACE ASTEROID (asteroid-rock.glb)
# =============================================================================
def build_asteroid_rock():
    rng = np.random.default_rng(22590)
    v, idx = make_icosphere(subdivisions=3)  # 642 verts, 1280 tris
    dirs = v.astype(np.float64)

    # Organic irregular ellipsoid stretch
    radii = np.ones(len(dirs), dtype=np.float64)
    # Multi-octave 3D trigonometric FBM rocky ridges
    freqs = [1.8, 3.7, 7.1, 12.5]
    amps = [0.20, 0.10, 0.048, 0.022]
    for f, a in zip(freqs, amps):
        ph = rng.uniform(0, 6.28, size=3)
        nval = (
            np.sin(dirs[:, 0] * f + ph[0]) * np.cos(dirs[:, 1] * f * 1.13 + ph[1])
            + np.sin(dirs[:, 2] * f * 0.91 + ph[2]) * 0.65
        )
        radii += nval * a

    # Sculpt 14 realistic bowl-shaped impact craters with raised rims
    for _ in range(14):
        c_dir = rng.normal(size=3)
        c_dir /= np.linalg.norm(c_dir)
        c_rad = rng.uniform(0.24, 0.52)
        c_depth = rng.uniform(0.08, 0.16)
        dist = np.arccos(np.clip(dirs @ c_dir, -1.0, 1.0))
        u = dist / c_rad
        bowl = np.where(u < 1.0, -c_depth * (1.0 - u * u), 0.0)
        rim = np.where((u >= 0.78) & (u < 1.35), c_depth * 0.36 * np.exp(-((u - 1.02) / 0.16) ** 2), 0.0)
        radii += bowl + rim

    v_disp = (dirs * radii[:, None]).astype(np.float32)
    v_disp[:, 0] *= 1.18
    v_disp[:, 1] *= 0.86
    v_disp[:, 2] *= 1.04
    n_disp = compute_smooth_normals(v_disp, idx)

    # Embedded glowing volcanic mineral crystal veins protruding from crevices
    vein_parts = []
    for k in range(5):
        ang = (k / 5.0) * 2.0 * math.pi + 0.4
        elev = rng.uniform(-0.45, 0.45)
        cx = math.cos(ang) * math.cos(elev) * 0.92
        cy = math.sin(elev) * 0.76
        cz = math.sin(ang) * math.cos(elev) * 0.88
        vein_parts.append(
            make_bipyramid(sides=5, radius=0.14, top_y=0.34, bot_y=-0.18, center=(cx, cy, cz), rot_y=ang, tilt_z=0.55)
        )
    v_c, n_c, i_c = merge_parts(vein_parts)

    materials = [
        {
            "name": "AsteroidBasalt",
            "pbrMetallicRoughness": {"baseColorFactor": [0.36, 0.38, 0.44, 1.0], "metallicFactor": 0.24, "roughnessFactor": 0.84},
        },
        {
            "name": "MoltenMineralVein",
            "pbrMetallicRoughness": {"baseColorFactor": [1.0, 0.56, 0.18, 1.0], "metallicFactor": 0.35, "roughnessFactor": 0.22},
            "emissiveFactor": [0.72, 0.28, 0.06],
        },
    ]

    write_glb(
        os.path.join(OUT_DIR, "asteroid-rock.glb"),
        [
            {"verts": v_disp, "normals": n_disp, "indices": idx, "material": 0},
            {"verts": v_c, "normals": n_c, "indices": i_c, "material": 1},
        ],
        materials,
        "AsteroidRock",
    )


# =============================================================================
# 3. COLOSSAL DROP #1 HYPERSPACE CRYSTAL PORTAL (portal-crystal.glb)
# =============================================================================
def build_portal_crystal():
    core_parts = [
        make_bipyramid(sides=8, radius=1.55, top_y=2.85, bot_y=-2.85, center=(0, 0, 0)),
    ]
    # 6 satellite crystal spires bursting outward
    for i in range(6):
        a = (i / 6.0) * 2.0 * math.pi
        core_parts.append(
            make_bipyramid(
                sides=6,
                radius=0.52,
                top_y=1.35,
                bot_y=-0.95,
                center=(math.cos(a) * 1.42, (i % 2 - 0.5) * 0.6, math.sin(a) * 1.42),
                rot_y=-a,
                tilt_z=0.52,
            )
        )
    v_c, n_c, i_c = merge_parts(core_parts)

    ring_parts = [
        make_torus(R=2.55, r=0.14, seg_u=64, seg_v=18, tilt_x=0.35, tilt_z=0.12),
        make_torus(R=3.15, r=0.09, seg_u=64, seg_v=14, tilt_x=-0.55, tilt_z=-0.28),
    ]
    v_r, n_r, i_r = merge_parts(ring_parts)

    materials = [
        {
            "name": "PortalSapphireCrystal",
            "pbrMetallicRoughness": {"baseColorFactor": [0.22, 0.78, 1.0, 1.0], "metallicFactor": 0.45, "roughnessFactor": 0.12},
            "emissiveFactor": [0.26, 0.72, 1.0],
        },
        {
            "name": "PortalGoldContainment",
            "pbrMetallicRoughness": {"baseColorFactor": [1.0, 0.80, 0.34, 1.0], "metallicFactor": 0.96, "roughnessFactor": 0.16},
            "emissiveFactor": [0.28, 0.18, 0.04],
        },
    ]

    write_glb(
        os.path.join(OUT_DIR, "portal-crystal.glb"),
        [
            {"verts": v_c, "normals": n_c, "indices": i_c, "material": 0},
            {"verts": v_r, "normals": n_r, "indices": i_r, "material": 1},
        ],
        materials,
        "PortalCrystal",
    )


if __name__ == "__main__":
    print(f"Forging Studio glTF 2.0 (.glb) assets into {OUT_DIR} ...")
    build_championship_trophy()
    build_asteroid_rock()
    build_portal_crystal()
    print("All .glb assets forged successfully!")
