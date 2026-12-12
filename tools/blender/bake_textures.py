"""Bake HD procedural PBR texture sets with Blender (Cycles emission bakes).
Run: blender-env/bin/python bake_textures.py OUTDIR SIZE
Each material is a node graph that yields colour, roughness and height; each is baked to an image.
"""
import sys, os, math
import bpy

OUT = sys.argv[1] if len(sys.argv) > 1 else "raw"
SIZE = int(sys.argv[2]) if len(sys.argv) > 2 else 2048
ONLY = sys.argv[3].split(",") if len(sys.argv) > 3 else None
os.makedirs(OUT, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "CYCLES"
sc.cycles.device = "CPU"
sc.cycles.samples = 1
sc.render.bake.margin = 0
bpy.ops.mesh.primitive_plane_add(size=2)
plane = bpy.context.active_object


class G:
    """Tiny helper to build shader graphs."""
    def __init__(self, name):
        self.mat = bpy.data.materials.new(name)
        self.mat.use_nodes = True
        self.nt = self.mat.node_tree
        self.nt.nodes.clear()
        self.out = self.n("ShaderNodeOutputMaterial")
        self.em = self.n("ShaderNodeEmission")
        self.link(self.em, 0, self.out, 0)
        self.img = self.n("ShaderNodeTexImage")
        tc = self.n("ShaderNodeTexCoord")
        self.uv = tc.outputs["UV"]

    def n(self, t, **kw):
        node = self.nt.nodes.new(t)
        for k, v in kw.items():
            if k.startswith("i_"):
                node.inputs[k[2:].replace("_", " ")].default_value = v
            else:
                setattr(node, k, v)
        return node

    def link(self, a, ao, b, bi):
        sa = a.outputs[ao] if not hasattr(a, "is_linked") else a
        sb = b.inputs[bi]
        self.nt.links.new(sa, sb)

    def sock(self, x, i=0):
        return x if hasattr(x, "is_linked") else x.outputs[i]

    def connect(self, src, node, inp):
        self.nt.links.new(self.sock(src), node.inputs[inp])

    def mapping(self, scale=(1, 1, 1), rot=(0, 0, 0), loc=(0, 0, 0)):
        m = self.n("ShaderNodeMapping")
        m.inputs["Scale"].default_value = scale
        m.inputs["Rotation"].default_value = rot
        m.inputs["Location"].default_value = loc
        self.nt.links.new(self.uv, m.inputs["Vector"])
        return m.outputs[0]

    def noise(self, vec, scale=5, detail=8, rough=0.5, dist=0.0, out=0):
        nn = self.n("ShaderNodeTexNoise")
        nn.inputs["Scale"].default_value = scale
        nn.inputs["Detail"].default_value = detail
        nn.inputs["Roughness"].default_value = rough
        nn.inputs["Distortion"].default_value = dist
        self.nt.links.new(self.sock(vec), nn.inputs["Vector"])
        return nn.outputs[out]

    def wave(self, vec, scale=1, dist=8, detail=8, dscale=1.5, kind="BANDS", direction="X", profile="SIN"):
        w = self.n("ShaderNodeTexWave")
        w.wave_type = kind
        if kind == "BANDS":
            w.bands_direction = direction
        else:
            w.rings_direction = "SPHERICAL"
        w.wave_profile = profile
        w.inputs["Scale"].default_value = scale
        w.inputs["Distortion"].default_value = dist
        w.inputs["Detail"].default_value = detail
        w.inputs["Detail Scale"].default_value = dscale
        self.nt.links.new(self.sock(vec), w.inputs["Vector"])
        return w.outputs["Fac"]

    def voronoi(self, vec, scale=10, feature="F1", out="Distance", rand=1.0):
        v = self.n("ShaderNodeTexVoronoi")
        v.feature = feature
        v.inputs["Scale"].default_value = scale
        v.inputs["Randomness"].default_value = rand
        self.nt.links.new(self.sock(vec), v.inputs["Vector"])
        return v.outputs[out]

    def ramp(self, fac, stops):
        r = self.n("ShaderNodeValToRGB")
        el = r.color_ramp.elements
        while len(el) > 2:
            el.remove(el[-1])
        for i, (p, c) in enumerate(stops):
            e = el[i] if i < 2 else el.new(p)
            e.position = p
            e.color = c if len(c) == 4 else (*c, 1)
        self.nt.links.new(self.sock(fac), r.inputs["Fac"])
        return r.outputs["Color"]

    def math(self, op, a, b=0.0, clamp=False):
        m = self.n("ShaderNodeMath", operation=op, use_clamp=clamp)
        for i, v in enumerate((a, b)):
            if isinstance(v, (int, float)):
                m.inputs[i].default_value = v
            else:
                self.nt.links.new(self.sock(v), m.inputs[i])
        return m.outputs[0]

    def mixc(self, fac, a, b, blend="MIX"):
        m = self.n("ShaderNodeMix", data_type="RGBA", blend_type=blend)
        for slot, v in ((0, fac), (6, a), (7, b)):
            if isinstance(v, (int, float)):
                m.inputs[slot].default_value = v
            elif isinstance(v, tuple):
                m.inputs[slot].default_value = v if len(v) == 4 else (*v, 1)
            else:
                self.nt.links.new(self.sock(v), m.inputs[slot])
        return m.outputs[2]

    def bake(self, src, fname, size=SIZE, is_data=True):
        img = bpy.data.images.new(fname, size, size, float_buffer=False)
        img.colorspace_settings.name = "Non-Color"  # ramp values are authored as display colours
        self.img.image = img
        self.nt.nodes.active = self.img
        for l in list(self.em.inputs["Color"].links):
            self.nt.links.remove(l)
        self.nt.links.new(self.sock(src), self.em.inputs["Color"])
        plane.data.materials.clear()
        plane.data.materials.append(self.mat)
        bpy.context.view_layer.objects.active = plane
        plane.select_set(True)
        bpy.ops.object.bake(type="EMIT")
        img.filepath_raw = os.path.join(OUT, fname + ".png")
        img.file_format = "PNG"
        img.save()
        print("baked", fname, flush=True)


def want(name):
    return ONLY is None or name in ONLY


# ---------------- Makrana white marble ----------------
if want("marble"):
    g = G("marble")
    v = g.mapping(scale=(2.2, 2.2, 2.2))
    warp = g.noise(v, scale=2.2, detail=10, rough=0.55, dist=0.4, out=1)  # colour as vector warp
    v2 = g.mixc(0.35, v, warp)
    w1 = g.wave(v2, scale=0.9, dist=9, detail=12, dscale=1.6, direction="DIAGONAL", profile="SAW")
    w2 = g.wave(g.mapping(scale=(1.4, 1.4, 1.4), rot=(0, 0, 1.1)), scale=1.6, dist=14, detail=10, dscale=2.2, direction="X", profile="SIN")
    v1 = g.ramp(w1, [(0.0, (0.42, 0.40, 0.38)), (0.035, (0.92, 0.90, 0.86)), (1.0, (0.95, 0.93, 0.89))])
    v2c = g.ramp(w2, [(0.0, (0.62, 0.60, 0.57)), (0.02, (0.96, 0.94, 0.90)), (1.0, (0.96, 0.94, 0.90))])
    cloud = g.noise(g.mapping(scale=(3, 3, 3)), scale=3, detail=6, rough=0.6)
    tint = g.ramp(cloud, [(0.3, (0.93, 0.90, 0.85)), (0.75, (0.99, 0.97, 0.94))])
    base = g.mixc(1.0, tint, v1, blend="MULTIPLY")
    col = g.mixc(1.0, base, v2c, blend="MULTIPLY")
    g.bake(col, "marble_col", is_data=False)
    r = g.ramp(g.noise(g.mapping(scale=(6, 6, 6)), scale=6, detail=8), [(0.3, (0.10, 0.10, 0.10)), (0.8, (0.26, 0.26, 0.26))])
    g.bake(r, "marble_rough")
    h = g.ramp(w1, [(0.0, (0.35, 0.35, 0.35)), (0.05, (0.5, 0.5, 0.5)), (1, (0.5, 0.5, 0.5))])
    g.bake(h, "marble_h")

# ---------------- warm sandstone / ivory stone (base for carved relief) ----------------
if want("stone"):
    g = G("stone")
    v = g.mapping(scale=(4, 4, 4))
    n1 = g.noise(v, scale=4, detail=12, rough=0.62)
    n2 = g.noise(g.mapping(scale=(40, 40, 40)), scale=40, detail=4, rough=0.7)
    c1 = g.ramp(n1, [(0.3, (0.80, 0.70, 0.56)), (0.7, (0.93, 0.86, 0.74))])
    c2 = g.ramp(n2, [(0.35, (0.86, 0.84, 0.82)), (0.65, (1, 1, 1))])
    col = g.mixc(1.0, c1, c2, blend="MULTIPLY")
    g.bake(col, "stone_col", is_data=False)
    g.bake(g.ramp(n2, [(0.2, (0.6, 0.6, 0.6)), (0.8, (0.85, 0.85, 0.85))]), "stone_rough")
    g.bake(g.ramp(g.math("ADD", g.math("MULTIPLY", n1, 0.6), g.math("MULTIPLY", n2, 0.4)), [(0, (0, 0, 0)), (1, (1, 1, 1))]), "stone_h")

# ---------------- gold leaf ----------------
if want("gold"):
    g = G("gold")
    v = g.mapping(scale=(3, 3, 3))
    n = g.noise(v, scale=3, detail=8, rough=0.6)
    vor = g.voronoi(g.mapping(scale=(14, 14, 14)), scale=14, feature="F1", out="Distance")
    col = g.ramp(n, [(0.3, (0.78, 0.56, 0.22)), (0.7, (0.95, 0.74, 0.36))])
    g.bake(col, "gold_col", is_data=False)
    scratch = g.noise(g.mapping(scale=(80, 2, 2)), scale=8, detail=6, rough=0.7)
    r = g.ramp(g.math("ADD", g.math("MULTIPLY", scratch, 0.6), g.math("MULTIPLY", n, 0.4)), [(0.3, (0.16, 0.16, 0.16)), (0.7, (0.38, 0.38, 0.38))])
    g.bake(r, "gold_rough")
    g.bake(g.ramp(vor, [(0, (0.35, 0.35, 0.35)), (0.6, (0.55, 0.55, 0.55))]), "gold_h")

# ---------------- hammered brass ----------------
if want("brass"):
    g = G("brass")
    vor = g.voronoi(g.mapping(scale=(22, 22, 22)), scale=22, feature="SMOOTH_F1", out="Distance")
    n = g.noise(g.mapping(scale=(5, 5, 5)), scale=5, detail=8, rough=0.55)
    g.bake(g.ramp(n, [(0.25, (0.62, 0.42, 0.14)), (0.75, (0.86, 0.64, 0.28))]), "brass_col", is_data=False)
    g.bake(g.ramp(n, [(0.3, (0.18, 0.18, 0.18)), (0.8, (0.42, 0.42, 0.42))]), "brass_rough")
    g.bake(g.ramp(vor, [(0, (0.2, 0.2, 0.2)), (0.5, (0.6, 0.6, 0.6)), (1, (0.62, 0.62, 0.62))]), "brass_h")

# ---------------- velvet (deep kumkum red) ----------------
if want("velvet"):
    g = G("velvet")
    weave_u = g.wave(g.mapping(scale=(220, 220, 220)), scale=1, dist=0.3, detail=1, direction="X")
    weave_v = g.wave(g.mapping(scale=(220, 220, 220)), scale=1, dist=0.3, detail=1, direction="Y")
    weave = g.math("MULTIPLY", weave_u, weave_v)
    n = g.noise(g.mapping(scale=(3, 3, 3)), scale=3, detail=6, rough=0.5)
    crush = g.noise(g.mapping(scale=(9, 18, 9)), scale=6, detail=10, rough=0.65, dist=1.2)
    c = g.ramp(g.math("ADD", g.math("MULTIPLY", n, 0.5), g.math("MULTIPLY", crush, 0.5)), [(0.3, (0.32, 0.02, 0.06)), (0.7, (0.55, 0.05, 0.11))])
    g.bake(c, "velvet_col", is_data=False)
    g.bake(g.ramp(crush, [(0.2, (0.62, 0.62, 0.62)), (0.8, (0.9, 0.9, 0.9))]), "velvet_rough")
    g.bake(g.ramp(g.math("ADD", g.math("MULTIPLY", weave, 0.5), g.math("MULTIPLY", crush, 0.5)), [(0, (0, 0, 0)), (1, (1, 1, 1))]), "velvet_h")

# ---------------- terracotta clay ----------------
if want("clay"):
    g = G("clay")
    n = g.noise(g.mapping(scale=(4, 4, 4)), scale=4, detail=10, rough=0.6)
    grit = g.voronoi(g.mapping(scale=(120, 120, 120)), scale=120, feature="F1", out="Distance")
    g.bake(g.ramp(n, [(0.3, (0.55, 0.24, 0.11)), (0.7, (0.74, 0.37, 0.18))]), "clay_col", is_data=False)
    g.bake(g.ramp(n, [(0.2, (0.78, 0.78, 0.78)), (0.8, (0.95, 0.95, 0.95))]), "clay_rough")
    g.bake(g.ramp(g.math("ADD", g.math("MULTIPLY", grit, 0.5), g.math("MULTIPLY", n, 0.5)), [(0, (0, 0, 0)), (1, (1, 1, 1))]), "clay_h")

# ---------------- teak wood ----------------
if want("wood"):
    g = G("wood")
    v = g.mapping(scale=(1.2, 0.18, 1.2))
    grain = g.wave(v, scale=2.4, dist=2.5, detail=4, dscale=0.6, direction="X", profile="SIN")
    fine = g.noise(g.mapping(scale=(90, 2, 90)), scale=10, detail=8, rough=0.65)
    c = g.ramp(g.math("ADD", g.math("MULTIPLY", grain, 0.7), g.math("MULTIPLY", fine, 0.3)), [(0.0, (0.16, 0.07, 0.03)), (0.5, (0.33, 0.16, 0.07)), (1.0, (0.45, 0.24, 0.11))])
    g.bake(c, "wood_col", is_data=False)
    g.bake(g.ramp(fine, [(0.3, (0.45, 0.45, 0.45)), (0.7, (0.62, 0.62, 0.62))]), "wood_rough")
    g.bake(g.ramp(g.math("ADD", g.math("MULTIPLY", grain, 0.5), g.math("MULTIPLY", fine, 0.5)), [(0, (0, 0, 0)), (1, (1, 1, 1))]), "wood_h")

# ---------------- silk / paper fibre (for the kankotri card) ----------------
if want("paper"):
    g = G("paper")
    fib = g.noise(g.mapping(scale=(70, 70, 70)), scale=70, detail=10, rough=0.7, dist=0.8)
    n = g.noise(g.mapping(scale=(4, 4, 4)), scale=4, detail=6, rough=0.5)
    g.bake(g.ramp(g.math("ADD", g.math("MULTIPLY", fib, 0.4), g.math("MULTIPLY", n, 0.6)), [(0, (0, 0, 0)), (1, (1, 1, 1))]), "paper_h")

print("done", flush=True)
