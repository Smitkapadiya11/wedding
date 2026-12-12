import * as THREE from "three";
import { W, faith, tr, fmtDate, fmtEvDate, fmtTime } from "./config";
import { STR } from "./i18n";

const cv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; };
const tex = (c, srgb = true, rep) => {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); }
  return t;
};
export const FG = {
  disp: (s) => `${s}px Shrikhand, "Hind Vadodara", sans-serif`,
  body: (s) => `500 ${s}px "Hind Vadodara", sans-serif`,
  bodyB: (s) => `600 ${s}px "Hind Vadodara", sans-serif`,
  serif: (s) => `700 ${s}px Rasa, Georgia, serif`,
  script: (s) => `${s}px "Great Vibes", cursive`,
};
function txt(k, text, x, y, font, size, maxW, color, opt = {}) {
  let s = size; k.font = font(s);
  while (k.measureText(text).width > maxW && s > 10) { s -= 2; k.font = font(s); }
  k.fillStyle = color; k.textAlign = "center"; k.textBaseline = "middle";
  if (opt.shadow) { k.shadowColor = opt.shadow; k.shadowBlur = opt.blur || 0; }
  k.fillText(text, x, y); k.shadowBlur = 0;
}

/* ---------- motifs ---------- */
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
// Sathiya — the auspicious mark drawn in kumkum on every Gujarati kankotri.
export function sathiya(k, cx, cy, s, col) {
  k.save(); k.translate(cx, cy); k.strokeStyle = k.fillStyle = col; k.lineWidth = s * 0.17; k.lineCap = "round"; k.lineJoin = "round";
  k.beginPath();
  k.moveTo(s * 0.8, -s); k.lineTo(0, -s); k.lineTo(0, s); k.lineTo(-s * 0.8, s);
  k.moveTo(-s, -s * 0.8); k.lineTo(-s, 0); k.lineTo(s, 0); k.lineTo(s, s * 0.8);
  k.stroke();
  [[0.5, -0.5], [0.5, 0.5], [-0.5, 0.5], [-0.5, -0.5]].forEach(([a, b]) => { k.beginPath(); k.arc(a * s, b * s, s * 0.12, 0, 7); k.fill(); });
  k.restore();
}
// Mangal kalash with mango leaves and coconut.
function kalash(k, cx, cy, s) {
  k.save(); k.translate(cx, cy);
  k.fillStyle = "#2f7d1f";
  for (let i = -2; i <= 2; i++) { k.save(); k.rotate(i * 0.38); k.beginPath(); k.moveTo(0, -s * 0.5); k.quadraticCurveTo(s * 0.2, -s * 0.9, 0, -s * 1.3); k.quadraticCurveTo(-s * 0.2, -s * 0.9, 0, -s * 0.5); k.fill(); k.restore(); }
  k.fillStyle = "#7a4a22"; k.beginPath(); k.ellipse(0, -s * 0.72, s * 0.25, s * 0.31, 0, 0, 7); k.fill();
  const g = k.createLinearGradient(-s * 0.6, 0, s * 0.6, 0); g.addColorStop(0, "#8a5a14"); g.addColorStop(0.5, "#f6cc62"); g.addColorStop(1, "#8a5a14");
  k.fillStyle = g; k.beginPath();
  k.moveTo(-s * 0.28, -s * 0.48); k.lineTo(s * 0.28, -s * 0.48); k.quadraticCurveTo(s * 0.2, -s * 0.36, s * 0.55, -s * 0.05);
  k.quadraticCurveTo(s * 0.72, s * 0.36, s * 0.25, s * 0.55); k.lineTo(-s * 0.25, s * 0.55); k.quadraticCurveTo(-s * 0.72, s * 0.36, -s * 0.55, -s * 0.05);
  k.quadraticCurveTo(-s * 0.2, -s * 0.36, -s * 0.28, -s * 0.48); k.fill();
  k.fillStyle = "#b3001b"; k.fillRect(-s * 0.5, -s * 0.12, s, s * 0.06);
  if (faith().sathiya) sathiya(k, 0, s * 0.18, s * 0.15, "#b3001b");
  k.restore();
}
// Keri (mango / paisley) motif.
function keri(k, x, y, s, rot) {
  k.save(); k.translate(x, y); k.rotate(rot);
  k.beginPath(); k.moveTo(0, s); k.bezierCurveTo(s * 1.1, s * 0.9, s * 0.9, -s * 0.6, 0, -s * 0.7);
  k.bezierCurveTo(-s * 0.5, -s * 0.75, -s * 0.45, -s * 0.2, -s * 0.1, -s * 0.25); k.bezierCurveTo(-s * 0.9, 0, -s * 0.6, s * 0.95, 0, s); k.stroke();
  k.beginPath(); k.arc(s * 0.1, s * 0.15, s * 0.25, 0, 7); k.stroke();
  k.restore();
}
function scallopBorder(k, Wd, H, m) {
  k.lineWidth = 9; k.strokeRect(m, m, Wd - 2 * m, H - 2 * m);
  k.lineWidth = 3; k.strokeRect(m + 20, m + 20, Wd - 2 * m - 40, H - 2 * m - 40);
  k.lineWidth = 2.5; const o = m + 20, s = 34;
  for (let x = o + 30; x < Wd - o - 20; x += s) { k.beginPath(); k.arc(x, o, 12, 0, Math.PI); k.stroke(); k.beginPath(); k.arc(x, H - o, 12, Math.PI, 2 * Math.PI); k.stroke(); }
  for (let y = o + 30; y < H - o - 20; y += s) { k.beginPath(); k.arc(o, y, 12, -Math.PI / 2, Math.PI / 2); k.stroke(); k.beginPath(); k.arc(Wd - o, y, 12, Math.PI / 2, Math.PI * 1.5); k.stroke(); }
  [[o, o], [Wd - o, o], [o, H - o], [Wd - o, H - o]].forEach(([a, b]) => mandala(k, a, b, 56, 2));
}
// Bandhani tie-dye dots.
function bandhani(k, Wd, H, step, cols) {
  for (let y = step / 2, row = 0; y < H; y += step, row++) for (let x = (row % 2) * step / 2; x < Wd; x += step) {
    const d = Math.abs(((x / step + y / step) % 8) - 4) < 1.2;
    k.fillStyle = d ? cols[1] : cols[0];
    for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; k.beginPath(); k.arc(x + Math.cos(a) * 3.2, y + Math.sin(a) * 3.2, 1.6, 0, 7); k.fill(); }
    k.beginPath(); k.arc(x, y, 1.4, 0, 7); k.fill();
  }
}

/* ---------- the kankotri card (after the family's printed cover) ---------- */
function flowerBorder(k, Wd, H) {
  const pal = ["#f48fb1", "#ffffff", "#f06292", "#ffd54f", "#ffffff"];
  const dot = (x, y, i) => { k.fillStyle = pal[i % pal.length]; k.beginPath(); k.arc(x, y, 9, 0, 7); k.fill(); k.fillStyle = "#e0a400"; k.beginPath(); k.arc(x, y, 3, 0, 7); k.fill(); };
  let i = 0;
  for (let x = 60; x < Wd - 50; x += 26) { dot(x, 44, i++); dot(x, H - 44, i++); }
  for (let y = 70; y < H - 60; y += 26) { dot(44, y, i++); dot(Wd - 44, y, i++); }
  k.fillStyle = "#3d8b2f";
  for (let x = 73; x < Wd - 50; x += 52) [[x, 62], [x, H - 62]].forEach(([a, b]) => { k.beginPath(); k.ellipse(a, b, 9, 4, 0.5, 0, 7); k.fill(); });
}
export function cardTextures(lang, guest) {
  const Wd = 1400, H = 1000, s = STR[lang];
  const [c, x] = cv(Wd, H), [m, mx] = cv(Wd, H), [r, rx] = cv(Wd, H);
  const g = x.createRadialGradient(Wd / 2, H / 2, 80, Wd / 2, H / 2, 950);
  g.addColorStop(0, "#fffbf0"); g.addColorStop(1, "#f5e3bf"); x.fillStyle = g; x.fillRect(0, 0, Wd, H);
  for (let i = 0; i < 14000; i++) { x.fillStyle = `rgba(120,80,20,${Math.random() * 0.04})`; x.fillRect(Math.random() * Wd, Math.random() * H, 1.6, 1.6); }
  mx.fillStyle = "#000"; mx.fillRect(0, 0, Wd, H); rx.fillStyle = "#d4d4d4"; rx.fillRect(0, 0, Wd, H);
  const gold = (fn) => [[x, "#bf8a2a"], [mx, "#fff"], [rx, "#383838"]].forEach(([k, col]) => { k.save(); k.strokeStyle = k.fillStyle = col; fn(k); k.restore(); });
  gold((k) => {
    k.lineWidth = 6; k.strokeRect(78, 78, Wd - 156, H - 156); k.lineWidth = 2; k.strokeRect(92, 92, Wd - 184, H - 184);
    [[140, 140, 0.8], [Wd - 140, 140, 2.4], [140, H - 140, -0.8], [Wd - 140, H - 140, 3.9]].forEach(([a, b, ro]) => { k.lineWidth = 3; keri(k, a, b, 32, ro); });
    k.globalAlpha = 0.12; mandala(k, Wd / 2, H * 0.6, 420, 2); k.globalAlpha = 1;
    k.lineWidth = 3; [[Wd / 2 - 300, Wd / 2 - 110], [Wd / 2 + 110, Wd / 2 + 300]].forEach(([a, b]) => { k.beginPath(); k.moveTo(a, 622); k.lineTo(b, 622); k.stroke(); });
  });
  flowerBorder(x, Wd, H);
  const inv = tr(W.invocations, lang);
  txt(x, inv[0], Wd / 2, 128, FG.bodyB, 26, 700, "#8a1020");
  txt(x, tr(W.title, lang), Wd / 2, 205, lang === "gu" ? FG.disp : FG.script, lang === "gu" ? 84 : 104, 900, "#7a1022");
  if (guest) txt(x, lang === "gu" ? `શ્રી ${guest} સહકુટુંબ` : `For ${guest} & family`, Wd / 2, 272, FG.bodyB, 28, 900, "#1f5a2a");
  const nf = lang === "gu" ? FG.disp : FG.script, ns = lang === "gu" ? 82 : 100;
  txt(x, `${tr(W.prefix.groom, lang)} ${tr(W.groom, lang)}`, Wd / 2 - 330, 380, nf, ns, 460, "#7a1022");
  txt(x, `${tr(W.prefix.bride, lang)} ${tr(W.bride, lang)}`, Wd / 2 + 330, 380, nf, ns, 460, "#7a1022");
  kalash(x, Wd / 2, 392, 70);
  x.fillStyle = "#b3001b"; x.beginPath(); x.arc(Wd / 2, 420, 24, 0, 7); x.fill();
  txt(x, s.sang, Wd / 2, 421, FG.bodyB, 20, 44, "#ffe9a8");
  txt(x, fmtDate(W.weddingDate, lang), Wd / 2, 505, FG.bodyB, 40, 1000, "#1d4f8a");
  txt(x, tr(W.tithi, lang), Wd / 2, 552, FG.body, 28, 1000, "#6b3a12");
  txt(x, s.nimantrak, Wd / 2, 622, FG.bodyB, 34, 220, "#7a1022");
  tr(W.nimantrak, lang).forEach((n, i) => txt(x, n, Wd / 2, 672 + i * 42, FG.bodyB, 29, 900, "#1f5a2a"));
  const hy = 672 + tr(W.nimantrak, lang).length * 42 + 14;
  x.fillStyle = "#6b0f1a"; const hn = tr(W.home.name, lang); x.font = FG.bodyB(26); const hw = x.measureText(hn).width + 40;
  x.beginPath(); x.roundRect(Wd / 2 - hw / 2, hy - 20, hw, 40, 8); x.fill();
  txt(x, hn, Wd / 2, hy + 1, FG.bodyB, 26, 400, "#ffffff");
  txt(x, tr(W.home.addr, lang), Wd / 2, hy + 44, FG.body, 24, 1000, "#3a2a10");
  txt(x, `Mo. ${W.home.phones.join(", ")}`, Wd / 2, hy + 78, FG.bodyB, 22, 1000, "#3a2a10");
  return { map: tex(c), metal: tex(m, false), rough: tex(r, false) };
}

/* ---------- event plaque: cream card, maroon heading, green text — like the printed pages ---------- */
export function plaqueTexture(e, lang) {
  const [c, x] = cv(1024, 720);
  const g = x.createRadialGradient(512, 360, 40, 512, 360, 620); g.addColorStop(0, "#fffaf0"); g.addColorStop(1, "#f2dfb6");
  x.fillStyle = g; x.fillRect(0, 0, 1024, 720);
  flowerBorder(x, 1024, 720);
  x.strokeStyle = x.fillStyle = "#c08a26"; x.lineWidth = 4; x.strokeRect(78, 78, 868, 564); x.lineWidth = 1.5; x.strokeRect(90, 90, 844, 540);
  txt(x, `॥ ${tr(e.n, lang)} ॥`, 512, 200, lang === "gu" ? FG.disp : FG.serif, lang === "gu" ? 76 : 70, 820, "#7a1022");
  x.strokeStyle = "#c08a26"; x.lineWidth = 2; x.beginPath(); x.moveTo(330, 262); x.lineTo(694, 262); x.stroke();
  txt(x, fmtEvDate(e, lang), 512, 322, FG.bodyB, 38, 820, "#1f5a2a");
  txt(x, fmtTime(e.from, lang), 512, 380, FG.bodyB, 40, 820, "#1f5a2a");
  txt(x, `(${tr(e.venue, lang)})`, 512, 448, FG.body, 32, 840, "#3a2a10");
  if (e.dress) txt(x, `${STR[lang].dress}: ${tr(e.dress, lang)}`, 512, 520, FG.bodyB, 32, 840, "#a3122a");
  return tex(c);
}

/* ---------- glowing names above the mandap ---------- */
export function nameTexture(lang) {
  const [c, x] = cv(2048, 520);
  const g = x.createLinearGradient(0, 80, 0, 360); g.addColorStop(0, "#fff4c8"); g.addColorStop(0.5, "#ffcb4e"); g.addColorStop(1, "#e5891c");
  const t = `${tr(W.groom, lang)} ${lang === "gu" ? "સંગ" : "&"} ${tr(W.bride, lang)}`;
  let s = lang === "gu" ? 210 : 250; const f = lang === "gu" ? FG.disp : FG.script;
  x.font = f(s); while (x.measureText(t).width > 1900) { s -= 6; x.font = f(s); }
  x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round"; x.lineWidth = 16; x.strokeStyle = "#5a0a18"; x.strokeText(t, 1024, 230); x.shadowColor = "rgba(255,150,40,.9)"; x.shadowBlur = 40; x.fillStyle = g; x.fillText(t, 1024, 230);
  x.shadowBlur = 0; x.lineWidth = 10; x.font = FG.bodyB(66); x.strokeText(fmtDate(W.weddingDate, lang), 1024, 450); txt(x, fmtDate(W.weddingDate, lang), 1024, 450, FG.bodyB, 66, 1800, "#ffe6a8");
  return tex(c);
}

export function sealTexture(lang) {
  const [c, x] = cv(256, 256);
  x.strokeStyle = x.fillStyle = "#f2c862"; x.lineWidth = 6; x.beginPath(); x.arc(128, 128, 112, 0, 7); x.stroke();
  x.lineWidth = 2; x.beginPath(); x.arc(128, 128, 98, 0, 7); x.stroke();
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; x.beginPath(); x.arc(128 + Math.cos(a) * 105, 128 + Math.sin(a) * 105, 2.5, 0, 7); x.fill(); }
  txt(x, tr(W.initials, lang), 128, 134, lang === "gu" ? FG.disp : FG.serif, 70, 170, "#f6d27a");
  return tex(c);
}

/* ---------- bandhani velvet envelope ---------- */
export function bandhaniTexture() {
  const [c, x] = cv(1024, 700);
  x.fillStyle = "#a20d1f"; x.fillRect(0, 0, 1024, 700);
  for (let i = 0; i < 16000; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? "0,0,0" : "255,140,160"},${Math.random() * 0.06})`; x.fillRect(Math.random() * 1024, Math.random() * 700, 2, 2); }
  bandhani(x, 1024, 700, 24, ["rgba(255,245,225,.7)", "rgba(255,206,60,.9)"]);
  x.strokeStyle = x.fillStyle = "#e3b04f"; scallopBorder(x, 1024, 700, 24);
  return tex(c);
}
export function bandRepeatTexture() { const t = bandhaniTexture(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 0.25); return t; }

/* ---------- carved palace door ---------- */
export function doorTexture(word) {
  const [c, x] = cv(512, 840);
  const g = x.createLinearGradient(0, 0, 512, 0); g.addColorStop(0, "#3d1708"); g.addColorStop(0.5, "#6a2e12"); g.addColorStop(1, "#3d1708");
  x.fillStyle = g; x.fillRect(0, 0, 512, 840);
  for (let i = 0; i < 260; i++) { x.strokeStyle = `rgba(20,6,0,${Math.random() * 0.25})`; x.beginPath(); const y0 = Math.random() * 840; x.moveTo(0, y0); x.bezierCurveTo(170, y0 + 10, 340, y0 - 10, 512, y0 + 4); x.stroke(); }
  x.strokeStyle = x.fillStyle = "#e0b45a";
  x.lineWidth = 8; x.strokeRect(24, 24, 464, 792); x.lineWidth = 3; x.strokeRect(46, 46, 420, 748);
  [[256, 210], [256, 610]].forEach(([a, b]) => mandala(x, a, b, 140, 2.4));
  x.fillStyle = "#eaf2ff"; for (let y = 70; y < 800; y += 46) [46, 466].forEach((xx) => { x.beginPath(); x.arc(xx, y, 6, 0, 7); x.fill(); });
  x.fillStyle = "#3d1708"; x.fillRect(110, 360, 292, 130);
  if (faith().sathiya) sathiya(x, 256, 320, 18, "#ff3b3b");
  txt(x, word, 256, 428, FG.disp, 92, 270, "#f6d58e");
  return tex(c);
}

/* ---------- garbo (perforated lamp pot): white = holes that glow ---------- */
export function garboTexture() {
  const [c, x] = cv(512, 256);
  x.fillStyle = "#000"; x.fillRect(0, 0, 512, 256); x.fillStyle = "#fff";
  for (let row = 0; row < 8; row++) {
    const y = 34 + row * 25, n = row % 2 ? 16 : 22, r = row === 3 || row === 4 ? 6 : 3.5;
    for (let i = 0; i < n; i++) { const xx = (i + (row % 2 ? 0.5 : 0)) * (512 / n); x.beginPath(); x.arc(xx, y, r, 0, 7); x.fill(); }
  }
  const t = tex(c); t.wrapS = THREE.RepeatWrapping; return t;
}
// Painted matki for the chori.
export function potTexture(seed) {
  const [c, x] = cv(256, 128);
  const p = [["#c8102e", "#ffd23f", "#1e8f4e"], ["#ff7b00", "#c8102e", "#2a5bd7"], ["#1e8f4e", "#ffd23f", "#c8102e"]][seed % 3];
  x.fillStyle = p[0]; x.fillRect(0, 0, 256, 128); x.fillStyle = p[1]; x.fillRect(0, 44, 256, 22); x.fillStyle = p[2]; x.fillRect(0, 74, 256, 14);
  x.fillStyle = "#fff"; for (let i = 0; i < 32; i++) { x.beginPath(); x.arc(i * 8 + 4, 55, 2.5, 0, 7); x.fill(); }
  x.strokeStyle = "#fff"; x.lineWidth = 2; x.beginPath(); for (let i = 0; i <= 32; i++) x.lineTo(i * 8, i % 2 ? 94 : 104); x.stroke();
  x.fillStyle = "#eef4ff"; for (let i = 0; i < 8; i++) { x.beginPath(); x.arc(i * 32 + 16, 22, 6, 0, 7); x.fill(); }
  return tex(c);
}

export function jaliTexture() {
  const [c, x] = cv(512, 512);
  x.fillStyle = "#fff"; x.fillRect(0, 0, 512, 512); x.fillStyle = "#000";
  const s = 64;
  for (let gy = 0; gy < 512; gy += s) for (let gx = 0; gx < 512; gx += s) {
    const cx = gx + s / 2, cy = gy + s / 2;
    x.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, rr = i % 2 ? 13 : 26; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
    x.closePath(); x.fill(); x.beginPath(); x.arc(gx, gy, 6, 0, 7); x.fill();
  }
  return tex(c, false, [9, 1.6]);
}

export function rangoliTexture(seed = 0) {
  const [c, x] = cv(1024, 1024), cx = 512;
  const pal = [["#e0115f", "#ff8a00", "#ffd000", "#1aa36a", "#2a5bd7", "#ffffff"], ["#c8102e", "#ff5d8f", "#ffb703", "#06d6a0", "#7b2cbf", "#ffffff"]][seed % 2];
  for (let ring = 7; ring >= 0; ring--) {
    const rr = 70 + ring * 56, n = 8 + ring * 2, col = pal[ring % pal.length];
    for (let i = 0; i < n; i++) {
      x.save(); x.translate(cx, cx); x.rotate((i / n) * Math.PI * 2 + ring * 0.2); x.fillStyle = col;
      x.beginPath(); x.moveTo(rr - 50, 0); x.quadraticCurveTo(rr, 34, rr + 30, 0); x.quadraticCurveTo(rr, -34, rr - 50, 0); x.fill();
      x.fillStyle = "#fff"; x.beginPath(); x.arc(rr + 40, 0, 6, 0, 7); x.fill(); x.restore();
    }
  }
  x.fillStyle = "#ffd000"; x.beginPath(); x.arc(cx, cx, 70, 0, 7); x.fill();
  if (faith().sathiya) sathiya(x, cx, cx, 38, "#c8102e"); else { x.fillStyle = "#c8102e"; x.beginPath(); x.arc(cx, cx, 30, 0, 7); x.fill(); }
  return tex(c);
}

export function glowTexture() {
  const [c, x] = cv(128, 128);
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.25, "rgba(255,255,255,.7)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return tex(c);
}

export function marbleTexture() {
  const [c, x] = cv(1024, 1024);
  x.fillStyle = "#efe6d6"; x.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 46; i++) {
    x.strokeStyle = `rgba(150,130,110,${0.05 + Math.random() * 0.08})`; x.lineWidth = 1 + Math.random() * 2;
    x.beginPath(); let px = Math.random() * 1024, py = 0; x.moveTo(px, py);
    while (py < 1024) { px += (Math.random() - 0.5) * 60; py += 30 + Math.random() * 40; x.lineTo(px, py); }
    x.stroke();
  }
  x.strokeStyle = "rgba(190,140,50,.8)"; x.lineWidth = 4;
  for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 256, 0); x.lineTo(i * 256, 1024); x.stroke(); x.beginPath(); x.moveTo(0, i * 256); x.lineTo(1024, i * 256); x.stroke(); }
  for (let gx = 0; gx < 4; gx++) for (let gy = 0; gy < 4; gy++) { x.save(); x.translate(gx * 256 + 128, gy * 256 + 128); x.rotate(Math.PI / 4); x.strokeStyle = "rgba(190,140,50,.6)"; x.lineWidth = 3; x.strokeRect(-46, -46, 92, 92); x.fillStyle = "rgba(160,40,50,.25)"; x.fillRect(-14, -14, 28, 28); x.restore(); }
  return tex(c, true, [4, 18]);
}
