import * as THREE from "three";

const cv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; };
const tex = (c, srgb = true, rep) => {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); }
  return t;
};

export function mandala(k, cx, cy, R, lw = 2) {
  k.save(); k.translate(cx, cy); k.lineWidth = lw;
  for (let ring = 0; ring < 5; ring++) {
    const r = R * (0.2 + ring * 0.17), n = 8 + ring * 4;
    k.beginPath(); k.arc(0, 0, r, 0, 7); k.stroke();
    for (let i = 0; i < n; i++) {
      k.save(); k.rotate((i / n) * Math.PI * 2);
      k.beginPath(); k.moveTo(r, 0);
      k.quadraticCurveTo(r + R * 0.08, R * 0.055, r + R * 0.15, 0);
      k.quadraticCurveTo(r + R * 0.08, -R * 0.055, r, 0); k.stroke();
      k.beginPath(); k.arc(r + R * 0.17, 0, lw + ring * 0.5, 0, 7); k.fill();
      k.restore();
    }
  }
  k.beginPath(); k.arc(0, 0, R * 0.09, 0, 7); k.fill(); k.restore();
}

function scallopBorder(k, W, H, m) {
  k.lineWidth = 9; k.strokeRect(m, m, W - 2 * m, H - 2 * m);
  k.lineWidth = 3; k.strokeRect(m + 20, m + 20, W - 2 * m - 40, H - 2 * m - 40);
  k.lineWidth = 2.5; const o = m + 20, s = 34;
  for (let x = o + 30; x < W - o - 20; x += s) { k.beginPath(); k.arc(x, o, 12, 0, Math.PI); k.stroke(); k.beginPath(); k.arc(x, H - o, 12, Math.PI, 2 * Math.PI); k.stroke(); }
  for (let y = o + 30; y < H - o - 20; y += s) { k.beginPath(); k.arc(o, y, 12, -Math.PI / 2, Math.PI / 2); k.stroke(); k.beginPath(); k.arc(W - o, y, 12, Math.PI / 2, Math.PI * 1.5); k.stroke(); }
  [[o, o], [W - o, o], [o, H - o], [W - o, H - o]].forEach(([a, b]) => mandala(k, a, b, 60, 2));
}

// Invitation card: cream paper with hot-foil gold. Returns colour, metalness and roughness maps.
export function cardTextures() {
  const W = 1400, H = 920;
  const [c, x] = cv(W, H), [m, mx] = cv(W, H), [r, rx] = cv(W, H);
  const g = x.createRadialGradient(W / 2, H / 2, 80, W / 2, H / 2, 900);
  g.addColorStop(0, "#fffaf0"); g.addColorStop(1, "#efdcb6"); x.fillStyle = g; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 14000; i++) { x.fillStyle = `rgba(110,70,20,${Math.random() * 0.05})`; x.fillRect(Math.random() * W, Math.random() * H, 1.6, 1.6); }
  mx.fillStyle = "#000"; mx.fillRect(0, 0, W, H);
  rx.fillStyle = "#d8d8d8"; rx.fillRect(0, 0, W, H);
  const gold = (fn) => {
    [[x, "#c39433"], [mx, "#ffffff"], [rx, "#3a3a3a"]].forEach(([k, col]) => { k.save(); k.strokeStyle = k.fillStyle = col; fn(k); k.restore(); });
  };
  gold((k) => {
    scallopBorder(k, W, H, 34);
    k.globalAlpha = 0.35; mandala(k, W / 2, H / 2, 380, 2); k.globalAlpha = 1;
    mandala(k, W / 2, 132, 42, 2);
    k.lineWidth = 2; [[W / 2 - 330, W / 2 - 70], [W / 2 + 70, W / 2 + 330]].forEach(([a, b]) => { k.beginPath(); k.moveTo(a, 628); k.lineTo(b, 628); k.stroke(); });
    k.beginPath(); k.arc(W / 2, 628, 6, 0, 7); k.fill();
  });
  return { map: tex(c), metal: tex(m, false), rough: tex(r, false) };
}

// Velvet envelope with a gold filigree border.
export function velvetTexture() {
  const [c, x] = cv(1024, 700);
  x.fillStyle = "#5e0b1f"; x.fillRect(0, 0, 1024, 700);
  for (let i = 0; i < 20000; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? "0,0,0" : "255,120,150"},${Math.random() * 0.06})`; x.fillRect(Math.random() * 1024, Math.random() * 700, 2, 2); }
  x.strokeStyle = x.fillStyle = "#d6a64a"; scallopBorder(x, 1024, 700, 26);
  return tex(c);
}

// Carved wooden palace door with gold inlay and a Devanagari word (browser shaping handles the matras).
export function doorTexture(word) {
  const [c, x] = cv(512, 840);
  const g = x.createLinearGradient(0, 0, 512, 0); g.addColorStop(0, "#3d1708"); g.addColorStop(0.5, "#6a2e12"); g.addColorStop(1, "#3d1708");
  x.fillStyle = g; x.fillRect(0, 0, 512, 840);
  for (let i = 0; i < 260; i++) { x.strokeStyle = `rgba(20,6,0,${Math.random() * 0.25})`; x.beginPath(); const y0 = Math.random() * 840; x.moveTo(0, y0); x.bezierCurveTo(170, y0 + 10, 340, y0 - 10, 512, y0 + 4); x.stroke(); }
  x.strokeStyle = x.fillStyle = "#e0b45a";
  x.lineWidth = 8; x.strokeRect(24, 24, 464, 792); x.lineWidth = 3; x.strokeRect(46, 46, 420, 748);
  [[256, 230], [256, 560]].forEach(([a, b]) => mandala(x, a, b, 150, 2.4));
  for (let y = 70; y < 800; y += 60) { x.beginPath(); x.arc(46, y, 7, 0, 7); x.fill(); x.beginPath(); x.arc(466, y, 7, 0, 7); x.fill(); }
  x.font = "600 84px Mukta, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
  x.fillStyle = "#3d1708"; x.fillRect(120, 360, 272, 110);
  x.fillStyle = "#f6d58e"; x.fillText(word, 256, 412);
  return tex(c);
}

// Jali (pierced stone lattice): white = stone, black = hole. Used as alphaMap.
export function jaliTexture() {
  const [c, x] = cv(512, 512);
  x.fillStyle = "#fff"; x.fillRect(0, 0, 512, 512); x.fillStyle = "#000";
  const s = 64;
  for (let gy = 0; gy < 512; gy += s) for (let gx = 0; gx < 512; gx += s) {
    const cx = gx + s / 2, cy = gy + s / 2;
    x.beginPath();
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, rr = i % 2 ? 13 : 26; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
    x.closePath(); x.fill();
    x.beginPath(); x.arc(gx, gy, 6, 0, 7); x.fill();
  }
  return tex(c, false, [7, 1.6]);
}

// Floor rangoli: transparent canvas with coloured petals and dots.
export function rangoliTexture(seed = 0) {
  const [c, x] = cv(1024, 1024), cx = 512;
  const pal = [["#e0115f", "#ff8a00", "#ffd000", "#1aa36a", "#2a5bd7", "#ffffff"], ["#7b2cbf", "#ff5d8f", "#ffb703", "#06d6a0", "#ef476f", "#ffffff"]][seed % 2];
  for (let ring = 7; ring >= 0; ring--) {
    const r = 60 + ring * 58, n = 8 + ring * 2, col = pal[ring % pal.length];
    x.fillStyle = col;
    for (let i = 0; i < n; i++) {
      x.save(); x.translate(cx, cx); x.rotate((i / n) * Math.PI * 2 + ring * 0.2);
      x.beginPath(); x.moveTo(r - 50, 0); x.quadraticCurveTo(r, 34, r + 30, 0); x.quadraticCurveTo(r, -34, r - 50, 0); x.fill();
      x.fillStyle = "#fff"; x.beginPath(); x.arc(r + 40, 0, 6, 0, 7); x.fill(); x.fillStyle = col;
      x.restore();
    }
  }
  x.fillStyle = "#ffd000"; x.beginPath(); x.arc(cx, cx, 50, 0, 7); x.fill();
  x.fillStyle = "#e0115f"; x.beginPath(); x.arc(cx, cx, 26, 0, 7); x.fill();
  return tex(c);
}

export function glowTexture() {
  const [c, x] = cv(128, 128);
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.25, "rgba(255,255,255,.7)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return tex(c);
}

// Polished marble floor.
export function marbleTexture() {
  const [c, x] = cv(1024, 1024);
  x.fillStyle = "#2a0d12"; x.fillRect(0, 0, 1024, 1024);
  x.strokeStyle = "rgba(214,166,74,.55)"; x.lineWidth = 3;
  for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 256, 0); x.lineTo(i * 256, 1024); x.stroke(); x.beginPath(); x.moveTo(0, i * 256); x.lineTo(1024, i * 256); x.stroke(); }
  for (let i = 0; i < 40; i++) {
    x.strokeStyle = `rgba(255,220,200,${0.03 + Math.random() * 0.05})`; x.lineWidth = 1 + Math.random() * 2;
    x.beginPath(); let px = Math.random() * 1024, py = 0; x.moveTo(px, py);
    while (py < 1024) { px += (Math.random() - 0.5) * 60; py += 30 + Math.random() * 40; x.lineTo(px, py); }
    x.stroke();
  }
  for (let gx = 0; gx < 4; gx++) for (let gy = 0; gy < 4; gy++) {
    x.save(); x.translate(gx * 256 + 128, gy * 256 + 128); x.rotate(Math.PI / 4); x.strokeStyle = "rgba(214,166,74,.35)"; x.lineWidth = 2; x.strokeRect(-40, -40, 80, 80); x.restore();
  }
  return tex(c, true, [3, 18]);
}
