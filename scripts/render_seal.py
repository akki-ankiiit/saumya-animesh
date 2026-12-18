"""Blender (Cycles) render of a blank wax seal with transparent background and a real contact shadow.

Run through scripts/make_stationery.py, or directly:
  /Applications/Blender.app/Contents/MacOS/Blender -b -P scripts/render_seal.py -- <out.png> [samples]

The seal is a procedural heightfield (irregular poured perimeter, rounded lip, beaded border, fine engraved
ring, recessed plate, bubbles, tool marks) turned into a mesh, shaded with subsurface wax and a clear coat,
lit by a soft key light and photographed top-down. The monogram is NOT baked: it is live text in the page.
"""
import math
import sys

import bpy
import numpy as np

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = argv[0] if argv else "/tmp/seal.png"
SAMPLES = int(argv[1]) if len(argv) > 1 else 128
N = 560
EXT = 1.40  # half extent of the heightfield domain
rng = np.random.default_rng(7)


def blur(a, r):
    rad = max(1, int(r * 3))
    x = np.arange(-rad, rad + 1, dtype=np.float32)
    k = np.exp(-(x ** 2) / (2 * r * r)); k /= k.sum()
    for ax in (0, 1):
        p = np.pad(a, [(rad, rad) if i == ax else (0, 0) for i in range(2)], mode="edge")
        o = np.zeros_like(a)
        for i, w in enumerate(k):
            o += w * (p[i:i + a.shape[0], :] if ax == 0 else p[:, i:i + a.shape[1]])
        a = o
    return a


def fbm(scale_list, seed):
    r = np.random.default_rng(seed)
    t = np.zeros((N, N), np.float32)
    for s, amp in scale_list:
        g = r.random((max(2, N // s), max(2, N // s))).astype(np.float32)
        from_im = bpy.data.images.new("tmp", g.shape[1], g.shape[0])
        bpy.data.images.remove(from_im)
        yy = np.linspace(0, g.shape[0] - 1, N); xx = np.linspace(0, g.shape[1] - 1, N)
        y0 = np.floor(yy).astype(int).clip(0, g.shape[0] - 2); x0 = np.floor(xx).astype(int).clip(0, g.shape[1] - 2)
        fy = (yy - y0)[:, None]; fx = (xx - x0)[None, :]
        fy = fy * fy * (3 - 2 * fy); fx = fx * fx * (3 - 2 * fx)
        a = g[y0][:, x0]; b = g[y0][:, x0 + 1]; c = g[y0 + 1][:, x0]; d = g[y0 + 1][:, x0 + 1]
        t += amp * (a * (1 - fx) * (1 - fy) + b * fx * (1 - fy) + c * (1 - fx) * fy + d * fx * fy)
    return t - t.mean()


lin = np.linspace(-EXT, EXT, N, dtype=np.float32)
X, Y = np.meshgrid(lin, -lin)
R = np.hypot(X, Y)
TH = np.arctan2(Y, X)

# --- perimeter: poured, slightly irregular, with two overflow lobes
edge = np.ones_like(R)
for k in range(2, 9):
    edge += rng.uniform(-1, 1) * (0.030 / k ** 0.75) * np.cos(k * TH + rng.uniform(0, 6.28))
for ang, amp, wid in ((2.3, 0.055, 0.28), (-0.7, 0.04, 0.22), (4.4, 0.03, 0.3)):
    d = np.angle(np.exp(1j * (TH - ang)))
    edge += amp * np.exp(-(d / wid) ** 2)
edge *= 0.93
d_in = edge - R  # >0 inside the wax

# --- thickness profile
LIP = 0.13
t = np.clip(d_in / LIP, 0, 1)
body = 0.115 * np.sqrt(np.clip(1 - (1 - t) ** 2, 0, 1))
body *= 1 + 0.10 * np.clip(1 - R, 0, 1)  # gentle dome
rr = R / edge
ridge = 0.032 * np.exp(-((rr - 0.875) / 0.050) ** 2)  # raised border band
beads = np.zeros_like(R)
nb = 76
for i in range(nb):
    a = i / nb * math.tau
    cx, cy = 0.875 * math.cos(a), -0.875 * math.sin(a)
    beads += 0.026 * np.exp(-(((X - cx * 0.93) ** 2 + (Y - cy * 0.93) ** 2) / 0.020 ** 2))
groove_outer = -0.014 * np.exp(-((rr - 0.795) / 0.011) ** 2)
groove_fine = -0.009 * np.exp(-((rr - 0.685) / 0.007) ** 2)
plate = -0.050 * (1 / (1 + np.exp(np.clip((rr - 0.640) / 0.014, -30, 30))))  # recessed field with soft wall
plate_floor = 0.004 * np.cos(rr * 30) * (rr < 0.6)  # faint turned texture
h = body + (ridge + beads + groove_outer + groove_fine + plate + plate_floor) * (d_in > 0.02)

# --- imperfections: undulation, bubbles, tool marks
h += fbm([(40, 0.004), (14, 0.0025), (5, 0.0012)], 3) * (d_in > 0)
for _ in range(14):
    cx, cy = rng.uniform(-0.8, 0.8, 2)
    if math.hypot(cx, cy) < 0.62:  # keep the plate clean for the monogram
        continue
    h -= rng.uniform(0.004, 0.012) * np.exp(-(((X - cx) ** 2 + (Y - cy) ** 2) / rng.uniform(0.012, 0.03) ** 2))
streak = np.sin(TH * 220 + fbm([(30, 6)], 5) * 9) * np.exp(-(np.clip(d_in, 0, None) / 0.07) ** 2)
h += 0.0012 * streak * (d_in > 0)
h = np.where(d_in > 0, h, 0).astype(np.float32)

# --- mesh from the heightfield (only where wax exists)
inside = d_in > 0.0015
verts = np.stack([X, Y, h], axis=-1).reshape(-1, 3)
idx = np.arange(N * N).reshape(N, N)
quads = np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], axis=-1)
keep = inside[:-1, :-1] | inside[:-1, 1:] | inside[1:, 1:] | inside[1:, :-1]
quads = quads[keep].reshape(-1, 4)

bpy.ops.wm.read_factory_settings(use_empty=True)
mesh = bpy.data.meshes.new("wax")
mesh.vertices.add(len(verts)); mesh.vertices.foreach_set("co", verts.astype(np.float32).ravel())
mesh.loops.add(len(quads) * 4); mesh.loops.foreach_set("vertex_index", quads.astype(np.int32).ravel())
mesh.polygons.add(len(quads))
mesh.polygons.foreach_set("loop_start", np.arange(0, len(quads) * 4, 4, dtype=np.int32))
mesh.polygons.foreach_set("loop_total", np.full(len(quads), 4, np.int32))
mesh.update(); mesh.validate()
obj = bpy.data.objects.new("wax", mesh)
bpy.context.scene.collection.objects.link(obj)
for p in mesh.polygons:
    p.use_smooth = True

# --- wax material
mat = bpy.data.materials.new("wax"); mat.use_nodes = True
nt = mat.node_tree; nt.nodes.clear()
out = nt.nodes.new("ShaderNodeOutputMaterial")
bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
bsdf.inputs["Base Color"].default_value = (0.16, 0.008, 0.025, 1)
bsdf.inputs["Roughness"].default_value = 0.30
for name, val in (("Subsurface Weight", 0.10), ("Coat Weight", 0.55), ("Coat Roughness", 0.10), ("Specular IOR Level", 0.55)):
    if name in bsdf.inputs:
        bsdf.inputs[name].default_value = val
if "Subsurface Radius" in bsdf.inputs:
    bsdf.inputs["Subsurface Radius"].default_value = (0.9, 0.12, 0.12)
if "Subsurface Scale" in bsdf.inputs:
    bsdf.inputs["Subsurface Scale"].default_value = 0.06
noise = nt.nodes.new("ShaderNodeTexNoise"); noise.inputs["Scale"].default_value = 4; noise.inputs["Detail"].default_value = 3
ramp = nt.nodes.new("ShaderNodeValToRGB")
ramp.color_ramp.elements[0].color = (0.12, 0.006, 0.02, 1); ramp.color_ramp.elements[1].color = (0.21, 0.012, 0.034, 1)
ramp.color_ramp.elements[0].position = 0.38; ramp.color_ramp.elements[1].position = 0.62
tc = nt.nodes.new("ShaderNodeTexCoord")
nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])
nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
rough = nt.nodes.new("ShaderNodeTexNoise"); rough.inputs["Scale"].default_value = 34; rough.inputs["Detail"].default_value = 6
rmap = nt.nodes.new("ShaderNodeMapRange"); rmap.inputs["To Min"].default_value = 0.16; rmap.inputs["To Max"].default_value = 0.34
nt.links.new(tc.outputs["Object"], rough.inputs["Vector"])
nt.links.new(rough.outputs["Fac"], rmap.inputs["Value"])
nt.links.new(rmap.outputs["Result"], bsdf.inputs["Roughness"])
bump = nt.nodes.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = 0.12; bump.inputs["Distance"].default_value = 0.01
bn = nt.nodes.new("ShaderNodeTexNoise"); bn.inputs["Scale"].default_value = 160; bn.inputs["Detail"].default_value = 3
nt.links.new(tc.outputs["Object"], bn.inputs["Vector"]); nt.links.new(bn.outputs["Fac"], bump.inputs["Height"])
nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
obj.data.materials.append(mat)

# --- shadow catcher ground
bpy.ops.mesh.primitive_plane_add(size=12, location=(0, 0, -0.0005))
ground = bpy.context.active_object
ground.is_shadow_catcher = True

# --- lights: soft key from upper-left, weak warm fill, softbox for the specular glint
def area(name, loc, size, energy, color=(1, 1, 1)):
    ld = bpy.data.lights.new(name, "AREA"); ld.energy = energy; ld.size = size; ld.color = color
    o = bpy.data.objects.new(name, ld); bpy.context.scene.collection.objects.link(o); o.location = loc
    direction = -np.array(loc, dtype=float)
    o.rotation_euler = bpy.context.scene.camera.rotation_euler if bpy.context.scene.camera else (0, 0, 0)
    q = __import__("mathutils").Vector(direction).to_track_quat("-Z", "Y"); o.rotation_euler = q.to_euler()
    return o

area("key", (-3.2, 3.6, 4.2), 3.4, 420)
area("fill", (3.6, -1.6, 3.0), 5.0, 60, (1.0, 0.86, 0.78))
area("rim", (2.4, 3.4, 1.4), 2.0, 90, (1.0, 0.92, 0.9))
world = bpy.data.worlds.new("w"); world.use_nodes = True
bg = world.node_tree.nodes["Background"]; bg.inputs["Color"].default_value = (0.78, 0.74, 0.70, 1); bg.inputs["Strength"].default_value = 0.16
bpy.context.scene.world = world

# --- camera: top-down
cam_d = bpy.data.cameras.new("cam"); cam_d.lens = 110; cam_d.sensor_width = 36
cam = bpy.data.objects.new("cam", cam_d); bpy.context.scene.collection.objects.link(cam)
cam.location = (0, 0, 9.5); cam.rotation_euler = (0, 0, 0)
bpy.context.scene.camera = cam

sc = bpy.context.scene
sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = SAMPLES
try:
    sc.cycles.use_denoising = True
except Exception:
    pass
sc.render.film_transparent = True
sc.render.resolution_x = 1024; sc.render.resolution_y = 1024
sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGBA"; sc.render.image_settings.color_depth = "16"
sc.view_settings.view_transform = "Standard"; sc.view_settings.look = "None"
sc.render.filepath = OUT
bpy.ops.render.render(write_still=True)
print("SEAL RENDERED", OUT)
