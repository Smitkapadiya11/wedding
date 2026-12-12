"""Turn Blender bakes into game-ready PBR sets: seamless tiling, normal maps from height,
cavity shading, and hand-composed Indian patterns (pietra dura floor, carved relief, door panels).
Writes WebP at 2K (hd) and 1K (sd)."""
import os, math, sys
import numpy as np
import cv2
from PIL import Image, ImageDraw, ImageFilter

RAW = "raw"; OUT = sys.argv[1] if len(sys.argv) > 1 else "out"
for q in ("hd", "sd"): os.makedirs(f"{OUT}/{q}", exist_ok=True)
N = 2048

def load(name, gray=False):
    im = cv2.imread(f"{RAW}/{name}.png", cv2.IMREAD_GRAYSCALE if gray else cv2.IMREAD_COLOR)
    return im.astype(np.float32) / 255.0

def seamless(a):
    h, w = a.shape[:2]
    y = np.sin(np.linspace(0, np.pi, h))[:, None]; x = np.sin(np.linspace(0, np.pi, w))[None, :]
    m = np.clip((y * x) * 1.6, 0, 1) ** 0.7
    if a.ndim == 3: m = m[..., None]
    r = np.roll(np.roll(a, h // 2, 0), w // 2, 1)
    return (a * m + r * (1 - m)).astype(np.float32)

def normal_from_height(h, strength):
    h = np.ascontiguousarray(h, dtype=np.float32)
    hp = np.pad(h, 1, mode="wrap")
    gx = cv2.Sobel(hp, cv2.CV_32F, 1, 0, ksize=3)[1:-1, 1:-1]
    gy = cv2.Sobel(hp, cv2.CV_32F, 0, 1, ksize=3)[1:-1, 1:-1]
    nx, ny, nz = -gx * strength, gy * strength, np.ones_like(h)
    l = np.sqrt(nx * nx + ny * ny + nz * nz)
    n = np.stack([nz / l, ny / l, nx / l], -1)  # BGR order for cv2 (R=x, G=y, B=z)
    return (n * 0.5 + 0.5)

def cavity(h, r=9):
    h = np.ascontiguousarray(h, dtype=np.float32)
    return np.clip(0.5 + (h - cv2.GaussianBlur(h, (0, 0), r)) * 3.0, 0, 1)

def save(name, img, kind="col", q=88):
    a = np.clip(img, 0, 1)
    a8 = (a * 255).astype(np.uint8)
    if a8.ndim == 3 and a8.shape[2] == 3: pil = Image.fromarray(cv2.cvtColor(a8, cv2.COLOR_BGR2RGB))
    elif a8.ndim == 3 and a8.shape[2] == 4: pil = Image.fromarray(cv2.cvtColor(a8, cv2.COLOR_BGRA2RGBA))
    else: pil = Image.fromarray(a8)
    big = name in ("floor", "relief", "marble", "door") and kind in ("col", "nrm")
    hd = pil if big else pil.resize((pil.width // 2, pil.height // 2), Image.LANCZOS)
    hd.save(f"{OUT}/hd/{name}_{kind}.webp", quality=q, method=5)
    hd.resize((hd.width // 2, hd.height // 2), Image.LANCZOS).save(f"{OUT}/sd/{name}_{kind}.webp", quality=q - 4, method=5)
    print("saved", name, kind, flush=True)

def mask_from(draw_fn, size=N, blur=0):
    im = Image.new("L", (size, size), 0); d = ImageDraw.Draw(im); draw_fn(d, size)
    if blur: im = im.filter(ImageFilter.GaussianBlur(blur))
    return np.asarray(im).astype(np.float32) / 255.0

def tint(mask, col):
    return mask[..., None] * np.array(col[::-1], np.float32)[None, None, :] / 255.0

# ---------- simple sets ----------
def simple(name, nstrength, rough_scale=1.0, col_fix=None):
    c = seamless(load(f"{name}_col")); r = seamless(load(f"{name}_rough", True)); h = seamless(load(f"{name}_h", True))
    if col_fix: c = col_fix(c)
    c = c * (0.85 + 0.15 * cavity(h)[..., None])
    save(name, c, "col"); save(name, np.clip(r * rough_scale, 0, 1), "rgh"); save(name, normal_from_height(h, nstrength), "nrm")
    return c, r, h

simple("gold", 3.0)
simple("brass", 5.0)
simple("velvet", 2.5)
simple("clay", 4.0)
_, _, paper_h = None, None, seamless(load("paper_h", True))
save("paper", normal_from_height(paper_h, 1.6), "nrm")

# ---------- Makrana marble (walls) ----------
mc = seamless(load("marble_col")); mc = np.clip((mc - 0.05) * 1.18, 0, 1)
mr = seamless(load("marble_rough", True)); mh = seamless(load("marble_h", True))
save("marble", mc, "col"); save("marble", mr, "rgh"); save("marble", normal_from_height(mh, 2.0), "nrm")

# ---------- pietra dura inlay floor: white marble, black & red stone stars, brass lines ----------
def star_pts(cx, cy, r1, r2, n=8, rot=0):
    return [(cx + (r1 if i % 2 == 0 else r2) * math.cos(rot + i * math.pi / n), cy + (r1 if i % 2 == 0 else r2) * math.sin(rot + i * math.pi / n)) for i in range(2 * n)]
T = N // 2  # 2x2 tiles per texture
def floor_black(d, s):
    for ty in range(2):
        for tx in range(2):
            cx, cy = tx * T + T / 2, ty * T + T / 2
            d.polygon(star_pts(cx, cy, T * 0.40, T * 0.30), fill=255)
    for k in range(3):  # border bands at tile edges
        p = k * T
        d.rectangle([p - 14, 0, p + 14, s], fill=255); d.rectangle([0, p - 14, s, p + 14], fill=255)
def floor_red(d, s):
    for ty in range(2):
        for tx in range(2):
            cx, cy = tx * T + T / 2, ty * T + T / 2
            d.polygon(star_pts(cx, cy, T * 0.34, T * 0.25), fill=255)
    for ty in range(3):
        for tx in range(3):
            d.regular_polygon((tx * T, ty * T, 70), 4, rotation=45, fill=255)
def floor_white2(d, s):
    for ty in range(2):
        for tx in range(2):
            cx, cy = tx * T + T / 2, ty * T + T / 2
            d.polygon(star_pts(cx, cy, T * 0.27, T * 0.20, rot=math.pi / 8), fill=255)
            d.ellipse([cx - 60, cy - 60, cx + 60, cy + 60], fill=0)
def floor_gold(d, s):
    for ty in range(2):
        for tx in range(2):
            cx, cy = tx * T + T / 2, ty * T + T / 2
            for (a, b) in [(0.40, 0.30), (0.34, 0.25), (0.27, 0.20)]:
                pts = star_pts(cx, cy, T * a, T * b, rot=(math.pi / 8 if a == 0.27 else 0)); d.line(pts + [pts[0]], fill=255, width=6)
            d.ellipse([cx - 60, cy - 60, cx + 60, cy + 60], outline=255, width=7)
            for k in range(8):  # lotus petals in the centre
                ang = k * math.pi / 4; px, py = cx + math.cos(ang) * 34, cy + math.sin(ang) * 34
                d.ellipse([px - 16, py - 16, px + 16, py + 16], outline=255, width=4)
    for k in range(3):
        p = k * T
        for o in (-20, 20): d.line([(p + o, 0), (p + o, s)], fill=255, width=5); d.line([(0, p + o), (s, p + o)], fill=255, width=5)
blk = mask_from(floor_black); red = mask_from(floor_red); wh2 = mask_from(floor_white2); gld = mask_from(floor_gold)
nero = np.clip(cv2.resize(load("marble_col"), (N, N)) * 0.18 + 0.02, 0, 1)
jasper = cv2.resize(load("clay_col"), (N, N)) * np.array([0.55, 0.45, 1.0], np.float32)
green = cv2.resize(load("velvet_col"), (N, N))[..., [2, 1, 0]] * np.array([0.25, 0.55, 0.2], np.float32)
fc = mc.copy()
fc = fc * (1 - blk[..., None]) + nero * blk[..., None]
fc = fc * (1 - red[..., None]) + jasper * red[..., None]
fc = fc * (1 - wh2[..., None]) + mc * wh2[..., None]
center = mask_from(lambda d, s: [d.ellipse([tx * T + T / 2 - 55, ty * T + T / 2 - 55, tx * T + T / 2 + 55, ty * T + T / 2 + 55], fill=255) for ty in range(2) for tx in range(2)])
fc = fc * (1 - center[..., None]) + green * center[..., None]
goldc = np.array([0.30, 0.62, 0.86], np.float32)
fc = fc * (1 - gld[..., None]) + goldc * gld[..., None]
fr = mr * (1 - gld) + 0.25 * gld
fh = mh * 0.3 + 0.5 - gld * 0.25 - (cv2.GaussianBlur(np.abs(cv2.Laplacian(blk + red, cv2.CV_32F)), (0, 0), 2) * 0.4)
save("floor", fc, "col"); save("floor", np.clip(fr, 0, 1), "rgh"); save("floor", normal_from_height(fh, 4.0), "nrm")
fm = gld * 0.95  # brass lines are metal
save("floor", fm, "mtl")

# ---------- carved stone relief: Mughal trellis with lotus flowers ----------
def relief(d, s):
    cell = s / 4
    for j in range(5):
        for i in range(5):
            cx, cy = i * cell, j * cell
            d.ellipse([cx - cell * 0.5, cy - cell * 0.5, cx + cell * 0.5, cy + cell * 0.5], outline=255, width=26)
    for j in range(4):
        for i in range(4):
            cx, cy = i * cell + cell / 2, j * cell + cell / 2
            for k in range(8):
                ang = k * math.pi / 4
                px, py = cx + math.cos(ang) * cell * 0.17, cy + math.sin(ang) * cell * 0.17
                d.ellipse([px - cell * 0.09, py - cell * 0.09, px + cell * 0.09, py + cell * 0.09], fill=200)
            d.ellipse([cx - cell * 0.08, cy - cell * 0.08, cx + cell * 0.08, cy + cell * 0.08], fill=255)
            for k in range(4):
                ang = k * math.pi / 2 + math.pi / 4
                px, py = cx + math.cos(ang) * cell * 0.36, cy + math.sin(ang) * cell * 0.36
                d.ellipse([px - cell * 0.05, py - cell * 0.05, px + cell * 0.05, py + cell * 0.05], fill=230)
rel = mask_from(relief, blur=6)
rel = cv2.GaussianBlur(rel, (0, 0), 3) * 0.6 + cv2.GaussianBlur(rel, (0, 0), 12) * 0.4
sc = seamless(load("stone_col")); sh = seamless(load("stone_h", True)); sr = seamless(load("stone_rough", True))
sc = np.clip(sc * np.array([1.02, 1.12, 1.24], np.float32) + 0.16, 0, 1)
rh = rel + sh * 0.08
ao = np.clip(0.72 + (rh - cv2.GaussianBlur(rh, (0, 0), 24)) * 2.0, 0.45, 1.08)
save("relief", np.clip(sc * ao[..., None], 0, 1), "col"); save("relief", sr * 0.9, "rgh"); save("relief", normal_from_height(rh, 9.0), "nrm")
save("stone", sc, "col"); save("stone", sr, "rgh"); save("stone", normal_from_height(sh, 2.0), "nrm")

# ---------- carved teak door with brass studs ----------
def door(d, s):
    m = 90
    d.rectangle([m, m, s - m, s - m], outline=255, width=40)
    for (y0, y1) in [(220, 900), (1150, 1830)]:
        d.rectangle([260, y0, s - 260, y1], outline=230, width=30)
        cx, cy, R = s / 2, (y0 + y1) / 2, (y1 - y0) * 0.36
        for k in range(16):
            ang = k * math.pi / 8
            px, py = cx + math.cos(ang) * R * 0.62, cy + math.sin(ang) * R * 0.62
            d.ellipse([px - R * 0.28, py - R * 0.28, px + R * 0.28, py + R * 0.28], outline=210, width=16)
        d.ellipse([cx - R * 0.3, cy - R * 0.3, cx + R * 0.3, cy + R * 0.3], fill=255)
def studs(d, s):
    for y in range(160, s - 100, 140):
        for x in (150, s - 150): d.ellipse([x - 26, y - 26, x + 26, y + 26], fill=255)
dm = mask_from(door, blur=5); st = mask_from(studs, blur=2)
wc = load("wood_col"); wr = load("wood_rough", True); wh = load("wood_h", True)
dh = dm * 0.8 + wh * 0.15 + st * 0.9
dao = np.clip(0.6 + (dh - cv2.GaussianBlur(dh, (0, 0), 20)) * 2.0, 0.35, 1.1)
dc = wc * dao[..., None]
dc = dc * (1 - st[..., None]) + np.array([0.25, 0.6, 0.85], np.float32) * st[..., None]
save("door", dc, "col"); save("door", np.clip(wr * (1 - st) + 0.25 * st, 0, 1), "rgh"); save("door", normal_from_height(dh, 7.0), "nrm"); save("door", st, "mtl")

# ---------- mango leaf with alpha ----------
L = 1024
leaf = Image.new("RGBA", (L, L), (0, 0, 0, 0)); d = ImageDraw.Draw(leaf)
pts = [(L / 2 + math.sin(t * math.pi) * L * 0.2 * (1 - 0.3 * t) * s_, L * 0.04 + t * L * 0.92) for s_ in (1, -1) for t in np.linspace(0, 1, 60)]
pts = pts[:60] + pts[60:][::-1]
d.polygon(pts, fill=(52, 120, 34, 255))
lf = np.asarray(leaf).astype(np.float32) / 255
vein = mask_from(lambda dd, s: ([dd.line([(s / 2, s * 0.05), (s / 2, s * 0.96)], fill=255, width=10)] + [dd.line([(s / 2, s * (0.12 + k * 0.07)), (s / 2 + sgn * s * 0.17 * (1 - k * 0.08), s * (0.08 + k * 0.07))], fill=200, width=5) for k in range(12) for sgn in (1, -1)]), L, blur=1.5)
noise = cv2.GaussianBlur(np.random.rand(L, L).astype(np.float32), (0, 0), 6)
col = lf[..., :3][..., ::-1] * (0.8 + 0.4 * noise[..., None]) + vein[..., None] * np.array([0.08, 0.16, 0.10], np.float32)
alpha = lf[..., 3:4]
cv2.imwrite(f"{OUT}/hd/leaf_col.webp", np.dstack([np.clip(col, 0, 1) * 255, alpha * 255]).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88])
cv2.imwrite(f"{OUT}/sd/leaf_col.webp", cv2.resize(np.dstack([np.clip(col, 0, 1) * 255, alpha * 255]).astype(np.uint8), (512, 512)), [cv2.IMWRITE_WEBP_QUALITY, 84])
save("leaf", normal_from_height(vein * 0.6 + noise * 0.2, 4.0), "nrm")
print("all done")
