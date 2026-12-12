"""Model marigold, rose and jasmine flowers procedurally in Blender and export low-poly GLBs
with vertex colours, ready for GPU instancing in three.js."""
import bpy, bmesh, math, random, sys, os
from mathutils import Vector, Matrix, noise

OUT = sys.argv[1] if len(sys.argv) > 1 else "glb"
os.makedirs(OUT, exist_ok=True)
random.seed(7)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def petal_bm(bm, length, width, cup, ruffle, segs_u=4, segs_v=3, mat=None):
    """Add one petal (grid bent into a cup with a ruffled edge). Returns its verts."""
    verts = []
    grid = []
    for j in range(segs_v + 1):
        row = []
        t = j / segs_v
        for i in range(segs_u + 1):
            s = i / segs_u - 0.5
            w = width * math.sin(math.pi * (0.15 + 0.85 * t)) * (1.0 if t < 0.92 else 0.7)
            x = s * w
            y = t * length
            z = (s * s) * cup * width + t * t * cup * 0.6 * length
            z += math.sin(s * 9 + j) * ruffle * t
            row.append(bm.verts.new((x, y, z)))
        grid.append(row)
    for j in range(segs_v):
        for i in range(segs_u):
            bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
    return [v for r in grid for v in r]

def colorize(obj, fn):
    me = obj.data
    if not me.color_attributes:
        me.color_attributes.new("Col", "BYTE_COLOR", "CORNER")
    ca = me.color_attributes[0]
    me.color_attributes.active_color = ca
    me.color_attributes.render_color_index = 0
    for poly in me.polygons:
        for li in poly.loop_indices:
            v = me.vertices[me.loops[li].vertex_index].co
            ca.data[li].color = (*fn(v), 1)

def finish(name, colfn, decimate=None):
    obj = bpy.context.active_object
    if decimate:
        m = obj.modifiers.new("d", "DECIMATE"); m.ratio = decimate
        bpy.ops.object.modifier_apply(modifier="d")
    bpy.ops.object.shade_smooth()
    colorize(obj, colfn)
    obj.name = name
    print(name, "tris", sum(len(p.vertices) - 2 for p in obj.data.polygons), flush=True)
    bpy.ops.export_scene.gltf(filepath=f"{OUT}/{name}.glb", export_format="GLB", use_selection=True, export_apply=True,
                              export_vertex_color="ACTIVE", export_all_vertex_colors=True, export_active_vertex_color_when_no_material=True, export_normals=True, export_materials="NONE", export_texcoords=False)

def place(bm, vs, mat):
    bmesh.ops.transform(bm, matrix=mat, verts=vs)

# ---------- marigold (genda): ruffled pom-pom, hi + lo versions for instancing ----------
def marigold(name, sub):
    reset()
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=0.5)
    obj = bpy.context.active_object
    for v in obj.data.vertices:
        d = v.co.normalized()
        ruf = noise.noise(d * 9.0) * 0.6 + noise.noise(d * 21.0) * 0.5
        lat = math.acos(max(-1, min(1, d.z)))
        layers = abs(math.sin(lat * 7.0 + noise.noise(d * 5) * 2)) * 0.18
        r = 0.5 * (1 + ruf * 0.28 + layers)
        v.co = d * r
        if v.co.z < -0.12: v.co.z = -0.12 + (v.co.z + 0.12) * 0.3
    s = 1.0 / max(obj.dimensions); obj.scale = (s, s, s); bpy.ops.object.transform_apply(scale=True)
    def mg_col(v):
        n = noise.noise(v * 16) * 0.5 + 0.5; lat = v.z
        return (1.0, 0.30 + 0.36 * n + 0.08 * lat, 0.0 + 0.05 * n)
    finish(name, mg_col)
    bpy.ops.object.shade_flat() if sub < 4 else None
marigold("marigold", 4)
marigold("marigold_lo", 3)

# ---------- rose: spiral of cupped petals ----------
reset()
me = bpy.data.meshes.new("rose"); obj = bpy.data.objects.new("rose", me); bpy.context.collection.objects.link(obj)
bm = bmesh.new()
for k in range(22):
    t = k / 21
    L = 0.10 + t * 0.14; W = 0.10 + t * 0.16
    vs = petal_bm(bm, L, W, 1.4 - t * 0.8, 0.004, segs_u=5, segs_v=4)
    tilt = 0.15 + t * 1.15
    place(bm, vs, Matrix.Rotation(k * 2.4, 4, "Z") @ Matrix.Rotation(math.pi / 2, 4, "X") @ Matrix.Rotation(-tilt, 4, "X") @ Matrix.Translation((0, 0, -0.02 * t)))
bm.to_mesh(me); bm.free()
bpy.context.view_layer.objects.active = obj; obj.select_set(True)
bpy.ops.object.origin_set(type="ORIGIN_GEOMETRY", center="BOUNDS"); obj.location = (0, 0, 0)
s = 1.0 / max(obj.dimensions); obj.scale = (s, s, s); bpy.ops.object.transform_apply(scale=True)
finish("rose", lambda v: (0.93, 0.36 + 0.25 * max(0, v.z + 0.3), 0.5 + 0.2 * max(0, v.z + 0.3)), decimate=0.5)

# ---------- jasmine (mogra) bud: five-lobed elongated bud ----------
reset()
bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=8, radius=0.5)
obj = bpy.context.active_object
for v in obj.data.vertices:
    ang = math.atan2(v.co.y, v.co.x)
    lobe = 1 + 0.12 * math.cos(ang * 5)
    v.co.x *= lobe * 0.55; v.co.y *= lobe * 0.55
    v.co.z *= 1.15
    if v.co.z > 0: v.co.x *= 1 - v.co.z * 0.5; v.co.y *= 1 - v.co.z * 0.5
s = 1.0 / max(obj.dimensions); obj.scale = (s, s, s); bpy.ops.object.transform_apply(scale=True)
finish("jasmine", lambda v: (1.0, 0.99, 0.94 - 0.15 * max(0, -v.z)))
print("flowers done", flush=True)
