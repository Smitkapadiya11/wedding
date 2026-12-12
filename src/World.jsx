import * as THREE from "three";
import { useMemo, useRef, useLayoutEffect, useEffect } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Stars, Environment, MeshReflectorMaterial, Sparkles, useGLTF } from "@react-three/drei";
import { EffectComposer, Bloom, Vignette, N8AO, ToneMapping, SMAA, HueSaturation, BrightnessContrast } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { S } from "./store";
import { W } from "./config";
import * as TX from "./textures";

/* ---------- helpers ---------- */
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ease = (v) => { v = clamp01(v); return v * v * v * (v * (v * 6 - 15) + 10); };
const seg = (t, a, b) => ease((t - a) / (b - a));
const V2 = (pts) => pts.map(([x, y]) => new THREE.Vector2(x, y));
function swag(a, b, sag, step = 0.07) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(2, Math.round(d / step)), out = [];
  for (let i = 0; i <= n; i++) { const t = i / n; out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t]); }
  return out;
}
function strand(x, y0, y1, z, step = 0.075) { const out = []; for (let y = y0; y > y1; y -= step) out.push([x, y, z]); return out; }
function useDisposable(make, deps) {
  const v = useMemo(make, deps); // eslint-disable-line
  useEffect(() => () => { [].concat(v).forEach((t) => t && t.dispose && t.dispose()); }, [v]);
  return v;
}

/* ---------- HD PBR materials (textures baked in Blender, see /assets) ---------- */
export const Q = typeof window !== "undefined" && (innerWidth < 760 || matchMedia("(pointer: coarse)").matches) ? "sd" : "hd";
const TL = new THREE.TextureLoader();
function tx(file, rep = [1, 1], srgb = false) {
  const t = TL.load(`./tex/${Q}/${file}.webp`);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = Q === "hd" ? 8 : 4;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  return t;
}
function pbr(name, rep, extra = {}) {
  const o = { map: tx(`${name}_col`, rep, true), normalMap: tx(`${name}_nrm`, rep), roughnessMap: tx(`${name}_rgh`, rep) };
  if (extra.mtl) o.metalnessMap = tx(`${name}_mtl`, rep);
  return o;
}
const glow = TX.glowTexture();
const M = {
  gold: new THREE.MeshStandardMaterial({ ...pbr("gold", [2, 2]), metalness: 1, roughness: 1, normalScale: new THREE.Vector2(0.5, 0.5) }),
  goldDark: new THREE.MeshStandardMaterial({ ...pbr("gold", [2, 2]), color: "#b9874a", metalness: 1, roughness: 1.2 }),
  stone: new THREE.MeshStandardMaterial({ ...pbr("relief", [1.0, 1.0]), roughness: 1, normalScale: new THREE.Vector2(0.45, 0.45) }),
  marble: new THREE.MeshStandardMaterial({ ...pbr("marble", [1, 1]), roughness: 1 }),
  brass: new THREE.MeshStandardMaterial({ ...pbr("brass", [2, 2]), metalness: 1, roughness: 1, side: THREE.DoubleSide }),
  plinth: new THREE.MeshStandardMaterial({ ...pbr("marble", [3, 1]), roughness: 1 }),
  velvet: new THREE.MeshPhysicalMaterial({ ...pbr("velvet", [3, 3]), roughness: 1, sheen: 1, sheenColor: new THREE.Color("#ff8fa8"), sheenRoughness: 0.35 }),
  velvetRed: new THREE.MeshPhysicalMaterial({ ...pbr("velvet", [4, 2]), roughness: 1, sheen: 1, sheenColor: new THREE.Color("#ffb0c0"), sheenRoughness: 0.4 }),
  clay: new THREE.MeshStandardMaterial({ ...pbr("clay", [2, 2]), roughness: 1 }),
  copper: new THREE.MeshStandardMaterial({ ...pbr("brass", [2, 2]), color: "#e08a5a", metalness: 1, roughness: 0.9 }),
  coconut: new THREE.MeshStandardMaterial({ ...pbr("wood", [1, 3]), color: "#9a6a44", roughness: 1 }),
  leaf: new THREE.MeshStandardMaterial({ map: tx("leaf_col", [1, 1], true), normalMap: tx("leaf_nrm"), alphaTest: 0.5, roughness: 0.55, side: THREE.DoubleSide }),
  mirror: new THREE.MeshStandardMaterial({ color: "#ffffff", metalness: 1, roughness: 0.04 }),
  lamp: new THREE.MeshStandardMaterial({ color: "#ffb347", emissive: new THREE.Color("#ffa040"), emissiveIntensity: 5, toneMapped: false }),
  flame: new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 2.6, 0.8), toneMapped: false }),
  sprite: new THREE.SpriteMaterial({ map: glow, color: new THREE.Color(1.6, 0.8, 0.28), blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, transparent: true }),
  wax: new THREE.MeshPhysicalMaterial({ color: "#a30a1c", roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.15, transparent: true, normalMap: tx("clay_nrm", [1, 1]), normalScale: new THREE.Vector2(0.4, 0.4) }),
  garbo: new THREE.MeshStandardMaterial({ ...pbr("clay", [3, 1]), emissive: new THREE.Color("#ffb050"), emissiveMap: TX.garboTexture(), emissiveIntensity: 3.2, roughness: 1 }),
  pen: ["#c8102e", "#ffc21a", "#1e8f4e", "#ff6a00"].map((c) => new THREE.MeshStandardMaterial({ ...pbr("velvet", [1, 1]), color: c, roughness: 1, side: THREE.DoubleSide })),
  flower: (() => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.68 });
    // light passing through petals: a soft self-glow from the petal colour (cheap subsurface look)
    m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb * 0.42;"); };
    return m; })(),
  door: new THREE.MeshStandardMaterial({ ...pbr("door", [1, 1], { mtl: true }), metalness: 1, roughness: 1 }),
};
const DIYA = new THREE.LatheGeometry(V2([[0, 0], [0.06, 0.005], [0.11, 0.04], [0.13, 0.075], [0.115, 0.08], [0.08, 0.045], [0, 0.04]]), 28);
const KALASH = new THREE.LatheGeometry(V2([[0, 0], [0.18, 0.02], [0.24, 0.16], [0.16, 0.32], [0.08, 0.36], [0.12, 0.42], [0.05, 0.5], [0.02, 0.75], [0, 0.78]]), 24);
const POT = new THREE.LatheGeometry(V2([[0, 0], [0.1, 0], [0.2, 0.05], [0.25, 0.15], [0.22, 0.27], [0.12, 0.34], [0.1, 0.36], [0.12, 0.4], [0, 0.4]]), 28);
const GARBO = new THREE.LatheGeometry(V2([[0, 0], [0.11, 0], [0.2, 0.06], [0.25, 0.18], [0.23, 0.31], [0.14, 0.41], [0.09, 0.45], [0.105, 0.5], [0.08, 0.5]]), 32);
const MKALASH = new THREE.LatheGeometry(V2([[0, 0], [0.12, 0], [0.2, 0.06], [0.24, 0.17], [0.2, 0.28], [0.11, 0.33], [0.1, 0.36], [0.14, 0.39], [0.13, 0.4]]), 32);
const BELL = new THREE.LatheGeometry(V2([[0.13, 0], [0.125, 0.02], [0.1, 0.06], [0.085, 0.14], [0.075, 0.2], [0.05, 0.24], [0.0, 0.25]]), 24);
const SAMAI = new THREE.LatheGeometry(V2([[0, 0], [0.26, 0], [0.27, 0.03], [0.2, 0.06], [0.07, 0.1], [0.05, 0.25], [0.09, 0.3], [0.05, 0.35], [0.04, 1.0], [0.08, 1.04], [0.04, 1.08], [0.04, 1.15], [0.2, 1.2], [0.22, 1.24], [0.05, 1.22], [0, 1.22]]), 28);
const LEAF = (() => { const g = new THREE.PlaneGeometry(0.16, 0.36, 1, 4); g.translate(0, -0.18, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getY(i) / -0.36) * Math.PI) * 0.02); g.computeVertexNormals(); return g; })();
const PENNANT = (() => { const s = new THREE.Shape(); s.moveTo(-0.15, 0); s.lineTo(0.15, 0); s.lineTo(0, -0.3); s.closePath(); return new THREE.ShapeGeometry(s); })();
const ARCH = { W: 7, H: 7.2, w: 4.4, h: 3.6, peak: 5.7 };
// Pointed arch with nine cusps (the multifoil arch of Mughal and Gujarati palaces).
function archCurve({ w, h, peak }, n = 9) {
  const c = new THREE.Path(); c.moveTo(-w / 2, h); c.quadraticCurveTo(-w / 2, peak - 0.55, 0, peak); c.quadraticCurveTo(w / 2, peak - 0.55, w / 2, h);
  return c.getSpacedPoints(n);
}
function archShape(A) {
  const { W: aw, H, w, h } = A; const s = new THREE.Shape(); const pts = archCurve(A);
  s.moveTo(-aw / 2, 0); s.lineTo(-w / 2, 0); s.lineTo(pts[0].x, pts[0].y);
  const cx = 0, cy = h * 0.82;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    const dx = cx - mx, dy = cy - my, l = Math.hypot(dx, dy) || 1, d = 0.16;
    s.quadraticCurveTo(mx + (dx / l) * d, my + (dy / l) * d, b.x, b.y);
  }
  s.lineTo(w / 2, 0); s.lineTo(aw / 2, 0); s.lineTo(aw / 2, H); s.lineTo(-aw / 2, H); s.closePath();
  return s;
}
const FLUTE = (() => { const g = new THREE.CylinderGeometry(0.16, 0.18, 1, 48, 1, true); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), r = Math.hypot(x, z) * (1 - 0.06 * Math.max(0, Math.cos(a * 16))); p.setX(i, Math.cos(a) * r); p.setZ(i, Math.sin(a) * r); } g.computeVertexNormals(); return g; })();
const CAPITAL = new THREE.LatheGeometry(V2([[0, 0], [0.2, 0], [0.22, 0.05], [0.18, 0.1], [0.26, 0.22], [0.32, 0.3], [0.32, 0.36], [0, 0.36]]), 32);
const BASE = new THREE.LatheGeometry(V2([[0, 0], [0.3, 0], [0.3, 0.12], [0.24, 0.18], [0.26, 0.24], [0.19, 0.3], [0, 0.3]]), 32);
function Column({ x, z, h }) {
  return (
    <group position={[x, 0, z]}>
      <mesh geometry={BASE} material={M.marble} />
      <mesh geometry={FLUTE} position-y={0.3 + (h - 0.66) / 2} scale={[1, h - 0.66, 1]} material={M.marble} />
      <mesh geometry={CAPITAL} position-y={h - 0.36} material={M.gold} />
    </group>
  );
}
const ARCH_GEO = (() => { const g = new THREE.ExtrudeGeometry(archShape(ARCH), { depth: 0.7, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2, curveSegments: 28 }); g.translate(0, 0, -0.35); return g; })();
const TRIM_GEO = (() => {
  const p = new THREE.Path(); const { w, h, peak } = ARCH;
  const sp = archShape(ARCH).getPoints(24).filter((v) => Math.abs(v.x) <= w / 2 + 0.01 && v.y > 0.2 && v.y < peak + 0.01);
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sp.map((v) => new THREE.Vector3(v.x, v.y, 0))), 220, 0.045, 8, false);
})();

/* ---------- small pieces ---------- */
function Beads({ points, colors, r = 0.05 }) {
  const isString = colors === STRING, isRose = colors === ROSE;
  const kind = isString ? "jasmine" : isRose ? "rose" : Q === "sd" || r >= 0.06 ? "marigold_lo" : "marigold";
  const gltf = useGLTF(`./models/${kind}.glb`);
  const geo = useMemo(() => { let g; gltf.scene.traverse((o) => { if (o.isMesh && !g) g = o.geometry; }); return g; }, [gltf]);
  const [main, roses] = useMemo(() => (isString ? [points.filter((_, i) => i % 6 !== 3), points.filter((_, i) => i % 6 === 3)] : [points, []]), [points, isString]);
  const ref = useRef();
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(), c = new THREE.Color(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3(), e = new THREE.Euler();
    const tints = isRose ? ["#ffffff", "#ffd0dc", "#ff9fb8", "#ffe6ee"] : isString ? ["#ffffff", "#fffaf0"] : ["#ffffff", "#fff0c8", "#ffd9a0", "#ffb878"];
    main.forEach((pt, i) => {
      const k = (0.85 + Math.random() * 0.35) * r * 2.1;
      if (isString) { sc.set(k * 0.75, k * 0.75, k * 1.25); q.setFromEuler(e.set(Math.PI / 2 + (Math.random() - 0.5) * 0.5, 0, Math.random() * 6)); }
      else { sc.set(k, k, k); q.setFromEuler(e.set(Math.random() * 6, Math.random() * 6, Math.random() * 6)); }
      p.set(...pt); ref.current.setMatrixAt(i, m.compose(p, q, sc));
      ref.current.setColorAt(i, c.set(tints[i % tints.length]));
    });
    ref.current.instanceMatrix.needsUpdate = true;
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
  }, [main, isRose, isString, r]);
  return (
    <>
      <instancedMesh ref={ref} args={[geo, M.flower, main.length]} frustumCulled={false} receiveShadow />
      {roses.length > 0 && <Beads points={roses} colors={ROSE} r={r * 1.15} />}
    </>
  );
}
const MARIGOLD = ["#ff8a00", "#ffb000", "#ff6a00", "#ff9d1c"];
const JASMINE = ["#fff8ec", "#fff1d6"];
const ROSE = ["#f06292", "#f8bbd0", "#ffffff"];
const STRING = ["#ffffff", "#ffffff", "#f06292", "#ffffff", "#ffd54f", "#ffffff", "#e91e63"];

function Diya({ position, scale = 1, light = false }) {
  const f = useRef(), seed = position[0] * 7 + position[2];
  useFrame((st) => { const t = st.clock.elapsedTime + seed; if (f.current) f.current.scale.set(1, 1 + Math.sin(t * 13) * 0.15 + Math.sin(t * 7.3) * 0.1, 1); });
  return (
    <group position={position} scale={scale}>
      <mesh geometry={DIYA} material={M.clay} />
      <group ref={f} position-y={0.08}><mesh position-y={0.045} material={M.flame}><coneGeometry args={[0.022, 0.09, 10]} /></mesh></group>
      <sprite position-y={0.12} scale={0.2} material={M.sprite} />
      {light && <pointLight position-y={0.2} color="#ff9a3c" intensity={2.5} distance={3} decay={2} />}
    </group>
  );
}

// Garbo — the perforated clay pot with a lamp inside, heart of every Gujarati Navratri.
function Garbo({ position, scale = 1 }) {
  return (
    <group position={position} scale={scale}>
      <mesh geometry={GARBO} material={M.garbo} />
      <mesh position-y={0.53} material={M.flame}><coneGeometry args={[0.025, 0.08, 8]} /></mesh>
      <sprite position-y={0.55} scale={0.26} material={M.sprite} />
    </group>
  );
}

// Brass ghanta (temple bell) on a chain, gently swinging — as on the printed card.
function Bell({ position, len = 0.55 }) {
  const g = useRef();
  useFrame((st) => { if (g.current) g.current.rotation.z = Math.sin(st.clock.elapsedTime * 1.7 + position[0] * 3 + position[2]) * 0.12; });
  return (
    <group position={position}><group ref={g}>
      <mesh position-y={-len / 2} material={M.goldDark}><cylinderGeometry args={[0.006, 0.006, len, 4]} /></mesh>
      <mesh position-y={-len - 0.25} geometry={BELL} material={M.brass} />
      <mesh position-y={-len - 0.26} material={M.brass}><sphereGeometry args={[0.035, 10, 8]} /></mesh>
    </group></group>
  );
}
// Samai — the tall brass lamp with five wicks.
function Samai({ position, scale = 1 }) {
  return (
    <group position={position} scale={scale}>
      <mesh geometry={SAMAI} material={M.brass} />
      {[0, 1, 2, 3, 4].map((k) => { const a = (k / 5) * Math.PI * 2; return (
        <group key={k} position={[Math.cos(a) * 0.19, 1.26, Math.sin(a) * 0.19]}>
          <mesh position-y={0.03} material={M.flame}><coneGeometry args={[0.016, 0.06, 6]} /></mesh>
          <sprite position-y={0.05} scale={0.13} material={M.sprite} />
        </group>); })}
    </group>
  );
}

function Lantern({ position, light }) {
  const ref = useRef();
  useFrame((st) => { if (ref.current) ref.current.rotation.z = Math.sin(st.clock.elapsedTime * 0.8 + position[2]) * 0.04; });
  return (
    <group position={position}>
      <group ref={ref}>
        <mesh position-y={0.55} material={M.goldDark}><cylinderGeometry args={[0.008, 0.008, 1.1, 4]} /></mesh>
        <mesh position-y={0.02} material={M.gold}><coneGeometry args={[0.28, 0.2, 6]} /></mesh>
        <mesh position-y={-0.28} material={M.lamp}><cylinderGeometry args={[0.2, 0.15, 0.42, 6]} /></mesh>
        <mesh position-y={-0.28}><cylinderGeometry args={[0.215, 0.165, 0.42, 6, 1, true]} /><meshStandardMaterial color="#a8742a" metalness={1} roughness={0.35} wireframe /></mesh>
        <mesh position-y={-0.55} rotation-x={Math.PI} material={M.gold}><coneGeometry args={[0.17, 0.14, 6]} /></mesh>
        <sprite position-y={-0.28} scale={0.75} material={M.sprite} />
      </group>
      {light && <pointLight position-y={-0.3} color="#ffa040" intensity={14} distance={9} decay={2} />}
    </group>
  );
}

// Toran — door hanging of mango leaves and mirror-work pennants.
function Toran({ w = 4.4, y = 3.72, z = 0.45 }) {
  const g = useRef();
  const band = useMemo(() => new THREE.MeshStandardMaterial({ map: TX.bandRepeatTexture(), roughness: 0.7 }), []);
  const n = Math.round(w / 0.3), xs = [...Array(n)].map((_, i) => -w / 2 + (i + 0.5) * (w / n));
  useFrame((st) => { if (g.current) g.current.children.forEach((c, i) => { if (c.userData.s) c.rotation.x = Math.sin(st.clock.elapsedTime * 1.6 + i * 0.7) * 0.13; }); });
  return (
    <group ref={g} position={[0, y, z]}>
      <mesh material={band}><boxGeometry args={[w + 0.25, 0.17, 0.04]} /></mesh>
      {[...Array(Math.round(w / 0.18))].map((_, i) => <mesh key={"m" + i} position={[-w / 2 + i * 0.18 + 0.05, 0, 0.022]} material={M.mirror}><circleGeometry args={[0.028, 12]} /></mesh>)}
      {xs.map((x, i) => i % 2 === 0 ? (
        <group key={i} position-x={x} userData={{ s: true }}>
          <mesh geometry={PENNANT} position-y={-0.08} material={M.pen[(i / 2) % 4]} />
          <mesh position={[0, -0.2, 0.01]} material={M.mirror}><circleGeometry args={[0.035, 16]} /></mesh>
        </group>
      ) : (
        <group key={i} position-x={x} userData={{ s: true }}>
          <mesh geometry={LEAF} position-y={-0.07} rotation-z={0.16} material={M.leaf} />
          <mesh geometry={LEAF} position-y={-0.07} rotation-z={-0.16} material={M.leaf} />
        </group>
      ))}
    </group>
  );
}

function Arch({ z, lantern = true, light = false }) {
  return (
    <group position-z={z}>
      <mesh geometry={ARCH_GEO} material={M.stone} />
      {[-1, 1].map((sx) => <Column key={sx} x={sx * (ARCH.w / 2 + 0.3)} z={0.5} h={ARCH.h} />)}
      <mesh geometry={TRIM_GEO} position-z={0.41} material={M.gold} />
      <mesh geometry={TRIM_GEO} position-z={-0.41} material={M.gold} />
      <mesh position={[0, ARCH.H + 0.08, 0]} material={M.gold}><boxGeometry args={[ARCH.W + 0.3, 0.16, 0.9]} /></mesh>
      {[-3, -1.5, 0, 1.5, 3].map((x) => (
        <group key={x} position={[x, ARCH.H + 0.16, 0]}>
          <mesh position-y={0.25} material={M.stone}><cylinderGeometry args={[0.32, 0.36, 0.5, 8]} /></mesh>
          <mesh position-y={0.5} scale={[1, 0.85, 1]} material={x === 0 ? M.gold : M.stone}><sphereGeometry args={[0.34, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
          <mesh position-y={0.78} scale={0.5} geometry={KALASH} material={M.gold} />
        </group>
      ))}
      {lantern && <Lantern position={[0, 4.75, 0.1]} light={light} />}
      {[-1.5, 1.5].map((x) => <Bell key={x} position={[x, 5.15, 0.2]} />)}
    </group>
  );
}

/* ---------- camera rig ---------- */
const K = [
  [0, 1.35, 4.4, 0, 1.6, 0],
  [0, 2.15, 3.05, 0, 2.2, 0],
  [0, 1.75, -9, 0, 1.7, -20],
  [0, 2.6, -35.5, 0, 3.3, -47],
  [6.2, 3.0, -38.5, 0, 2.6, -47],
  [-5.2, 2.0, -40.2, 0, 1.9, -47],
  [0, 2.0, -40, 0, 8, -60],
];
function Rig() {
  const { camera, size } = useThree();
  const p = useMemo(() => new THREE.Vector3(), []), l = useMemo(() => new THREE.Vector3(), []);
  useFrame((_, dt) => {
    dt = Math.min(dt, 0.1);
    S.ts = THREE.MathUtils.damp(S.ts, S.t, 2.6, dt);
    S.sx = THREE.MathUtils.damp(S.sx || 0, S.px, 4, dt); S.sy = THREE.MathUtils.damp(S.sy || 0, S.py, 4, dt);
    const t = Math.min(S.ts, K.length - 1.0001), i = Math.floor(t), f = ease(t - i), a = K[i], b = K[i + 1];
    p.set(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f);
    l.set(a[3] + (b[3] - a[3]) * f, a[4] + (b[4] - a[4]) * f, a[5] + (b[5] - a[5]) * f);
    const aspect = size.width / size.height;
    if (aspect < 1) p.z += (1 - aspect) * 3.6 * (1 - seg(t, 1, 2));
    const fov = aspect < 1 ? 60 : 42;
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    if (aspect > 1.2) { const w = (1 - Math.min(1, Math.abs(t - 1))) * 0.95; p.x -= w; l.x -= w; }
    p.x += S.sx * 0.35; p.y -= S.sy * 0.2;
    camera.position.copy(p); camera.lookAt(l);
  });
  return null;
}

/* ---------- Act 1–2: bandhani envelope, kumkum seal, kankotri ---------- */
function Envelope({ lang, guest, fr }) {
  const g = useRef(), flap = useRef(), card = useRef(), sl = useRef(), sr = useRef(), sealTop = useRef(), seal = useRef();
  const band = useMemo(() => TX.bandhaniTexture(), [fr]);
  const cardT = useDisposable(() => TX.cardTextures(lang, guest), [lang, guest, fr]);
  const sealT = useDisposable(() => TX.sealTexture(lang), [lang, fr]);
  const flapGeo = useMemo(() => { const s = new THREE.Shape(); s.moveTo(-1.2, 0); s.lineTo(1.2, 0); s.quadraticCurveTo(0.25, -0.72, 0, -0.95); s.quadraticCurveTo(-0.25, -0.72, -1.2, 0); return new THREE.ShapeGeometry(s, 24); }, []);
  const pipeGeo = useMemo(() => { const pts = [[-1.2, 0], [-0.6, -0.42], [0, -0.95], [0.6, -0.42], [1.2, 0]].map(([x, y]) => new THREE.Vector3(x, y, 0.004)); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.012, 6, false); }, []);
  const front = useMemo(() => new THREE.MeshPhysicalMaterial({ map: band, roughness: 0.9, sheen: 1, sheenColor: new THREE.Color("#ff9fb5"), sheenRoughness: 0.35 }), [band]);
  const flapMat = useMemo(() => new THREE.MeshPhysicalMaterial({ map: band, roughness: 0.88, sheen: 1, sheenColor: new THREE.Color("#ff9fb5"), sheenRoughness: 0.35, side: THREE.DoubleSide }), [band]);
  const paper = useMemo(() => new THREE.MeshStandardMaterial({ map: cardT.map, metalnessMap: cardT.metal, roughnessMap: cardT.rough, metalness: 1, roughness: 1 }), [cardT]);
  const sealMat = useMemo(() => new THREE.MeshStandardMaterial({ map: sealT, transparent: true, metalness: 0.8, roughness: 0.3 }), [sealT]);
  const cream = useMemo(() => new THREE.MeshStandardMaterial({ color: "#f3e3c3", roughness: 0.8 }), []);

  useFrame((st) => {
    const t = S.ts, time = st.clock.elapsedTime;
    const a = seg(t, 0.1, 0.38), b = seg(t, 0.28, 0.68), c = seg(t, 0.55, 1), d = seg(t, 1.05, 1.55);
    g.current.position.y = 1.2 + Math.sin(time * 1.1) * 0.03 * (1 - c) - d * 0.8;
    g.current.rotation.y = Math.sin(time * 0.45) * 0.05 * (1 - c);
    sl.current.position.set(-a * 0.45, -a * a * 1.3, a * 0.2); sl.current.rotation.z = a * 1.3;
    sr.current.position.set(a * 0.45, -a * a * 1.3, a * 0.2); sr.current.rotation.z = -a * 1.3;
    M.wax.opacity = 1 - a; sealMat.opacity = 1 - clamp01(a * 4); seal.current.visible = a < 0.999;
    flap.current.rotation.x = -Math.PI * 0.97 * b;
    flap.current.position.z = 0.046 - 0.11 * seg(b, 0.45, 0.8);
    card.current.position.set(0, c * 1.3 + d * 3.4, 0.07 * c - d * 1.6);
    card.current.rotation.x = -d * 1.15 + Math.sin(time * 0.8) * 0.015 * c;
  });

  return (
    <group ref={g} position={[0, 1.2, 0]} rotation-x={-0.05}>
      <mesh material={[M.velvet, M.velvet, M.velvet, M.velvet, front, M.velvet]}><boxGeometry args={[2.4, 1.6, 0.08]} /></mesh>
      <group ref={flap} position={[0, 0.8, 0.046]}>
        <mesh geometry={flapGeo} material={flapMat} />
        <mesh geometry={pipeGeo} material={M.gold} />
      </group>
      <group ref={seal} position={[0, -0.13, 0.08]}>
        <group ref={sl}><mesh rotation-x={Math.PI / 2} material={M.wax}><cylinderGeometry args={[0.18, 0.19, 0.05, 32, 1, false, Math.PI, Math.PI]} /></mesh></group>
        <group ref={sr}><mesh rotation-x={Math.PI / 2} material={M.wax}><cylinderGeometry args={[0.18, 0.19, 0.05, 32, 1, false, 0, Math.PI]} /></mesh></group>
        <mesh ref={sealTop} position-z={0.027} material={sealMat}><circleGeometry args={[0.165, 40]} /></mesh>
      </group>
      <group ref={card}>
        <mesh material={[cream, cream, cream, cream, paper, cream]}><boxGeometry args={[2.2, 1.571, 0.012]} /></mesh>
      </group>
      <spotLight position={[1.5, 3.5, 4]} angle={0.5} penumbra={0.8} intensity={45} color="#ffe2b8" distance={14} decay={2} />
      <pointLight position={[0, 2.5, -1.5]} intensity={6} color="#ff7a3a" distance={6} decay={2} />
    </group>
  );
}

/* ---------- Act 3: palace gate with toran + corridor of ceremonies ---------- */
function Gate({ fr }) {
  const L = useRef(), R = useRef();
  const doors = useMemo(() => [M.door, M.door], []);
  const words = useMemo(() => ["શુભ", "લગ્ન"].map((w) => { const c = document.createElement("canvas"); c.width = 512; c.height = 256; const x = c.getContext("2d"); x.font = '120px Shrikhand, "Hind Vadodara", serif'; x.textAlign = "center"; x.textBaseline = "middle"; x.shadowColor = "rgba(0,0,0,.6)"; x.shadowBlur = 12; x.fillStyle = "#f2c862"; x.fillText(w, 256, 140); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t, transparent: true, metalness: 0.9, roughness: 0.3, depthWrite: false }); }), [fr]);
  useFrame(() => { const s = seg(S.ts, 1.2, 1.75); L.current.rotation.y = s * 1.65; R.current.rotation.y = -s * 1.65; });
  return (
    <group position-z={-6}>
      <Arch z={0} lantern={false} />
      <group ref={L} position={[-ARCH.w / 2, 0, 0.1]}><mesh position={[ARCH.w / 4, ARCH.h / 2, 0]} material={[M.goldDark, M.goldDark, M.goldDark, M.goldDark, doors[0], doors[0]]}><boxGeometry args={[ARCH.w / 2, ARCH.h, 0.12]} /></mesh><mesh position={[ARCH.w / 4, ARCH.h / 2, 0.065]} material={words[0]}><planeGeometry args={[1.4, 0.7]} /></mesh></group>
      <group ref={R} position={[ARCH.w / 2, 0, 0.1]}><mesh position={[-ARCH.w / 4, ARCH.h / 2, 0]} material={[M.goldDark, M.goldDark, M.goldDark, M.goldDark, doors[1], doors[1]]}><boxGeometry args={[ARCH.w / 2, ARCH.h, 0.12]} /></mesh><mesh position={[-ARCH.w / 4, ARCH.h / 2, 0.065]} material={words[1]}><planeGeometry args={[1.4, 0.7]} /></mesh></group>
      <Toran />
      <Lantern position={[-2.9, 3.4, 0.8]} light />
      <Lantern position={[2.9, 3.4, 0.8]} light />
      <Beads points={[...swag([-2.6, 5.0, 0.45], [0, 5.55, 0.45], 0.35), ...swag([0, 5.55, 0.45], [2.6, 5.0, 0.45], 0.35), ...strand(-2.35, 4.9, 2.4, 0.45), ...strand(2.35, 4.9, 2.4, 0.45)]} colors={MARIGOLD} />
      <Garbo position={[-1.4, 0, 1.3]} scale={1.3} /><Garbo position={[1.4, 0, 1.3]} scale={1.3} />
      <Samai position={[-2.7, 0, 1.1]} scale={1.2} /><Samai position={[2.7, 0, 1.1]} scale={1.2} />
    </group>
  );
}

const ARCH_Z = [-10, -15.5, -21, -26.5, -32, -37.5];
function Corridor({ low, lang, fr }) {
  const jali = useMemo(() => { const t = TX.jaliTexture(); t.repeat.set(16, 3); return t; }, []);
  const wallTex = useMemo(() => pbr("marble", [5, 1]), []);
  const floor = useMemo(() => pbr("floor", [8, 36], { mtl: true }), []);
  const rang = useMemo(() => [TX.rangoliTexture(0), TX.rangoliTexture(1)], []);
  const garlands = useMemo(() => {
    const k = low ? 1.6 : 1, mg = [], jas = [], rose = [];
    ARCH_Z.forEach((z, i) => {
      mg.push(...swag([-2.6, 5.0, z + 0.45], [0, 5.55, z + 0.45], 0.35, 0.07 * k), ...swag([0, 5.55, z + 0.45], [2.6, 5.0, z + 0.45], 0.35, 0.07 * k));
      jas.push(...strand(-2.35, 4.9, 2.6, z + 0.45, 0.075 * k), ...strand(2.35, 4.9, 2.6, z + 0.45, 0.075 * k));
      if (i < ARCH_Z.length - 1) [-3.3, 3.3].forEach((x) => { mg.push(...swag([x, 4.7, z - 0.4], [x, 4.7, ARCH_Z[i + 1] + 0.4], 0.8, 0.07 * k)); rose.push(...swag([x, 4.4, z - 0.4], [x, 4.4, ARCH_Z[i + 1] + 0.4], 0.6, 0.09 * k)); });
    });
    return { mg, jas, rose };
  }, [low]);
  const n = W.events.length;
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, -26]}>
        <planeGeometry args={[16, 72]} />
        {low ? <meshStandardMaterial {...floor} roughness={1} metalness={1} envMapIntensity={1.2} />
          : <MeshReflectorMaterial {...floor} resolution={1024} blur={[200, 60]} mixBlur={0.6} mixStrength={1.1} mirror={0.2} roughness={1} metalness={1} depthScale={0.6} minDepthThreshold={0.5} maxDepthThreshold={1.3} />}
      </mesh>
      {ARCH_Z.map((z, i) => <Arch key={z} z={z} light={low ? i === 0 || i === 4 : i % 2 === 0} />)}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 3.5, 2.8, -24]} rotation-y={-s * Math.PI / 2}><planeGeometry args={[28, 5.6]} /><meshStandardMaterial {...wallTex} roughness={1} alphaMap={jali} alphaTest={0.5} side={THREE.DoubleSide} /></mesh>
          <mesh position={[s * 4.0, 2.8, -24]} rotation-y={-s * Math.PI / 2}><planeGeometry args={[28, 5.6]} /><meshBasicMaterial color={new THREE.Color(0.95, 0.72, 0.5)} toneMapped={false} /></mesh>
          <mesh position={[s * 3.5, 5.7, -24]} material={M.gold}><boxGeometry args={[0.3, 0.18, 28]} /></mesh>
          <mesh position={[s * 3.5, 0.15, -24]} material={M.stone}><boxGeometry args={[0.35, 0.3, 28]} /></mesh>
        </group>
      ))}
      <Beads points={garlands.mg} colors={MARIGOLD} />
      <Beads points={garlands.jas} colors={STRING} r={0.04} />
      <Beads points={garlands.rose} colors={ROSE} r={0.045} />
      {[[-15.5, 0], [-26.5, 1], [-41.5, 0]].map(([z, k]) => (
        <mesh key={z} rotation-x={-Math.PI / 2} position={[0, 0.012, z]}><planeGeometry args={[3.2, 3.2]} /><meshStandardMaterial map={rang[k]} transparent roughness={0.9} depthWrite={false} /></mesh>
      ))}
      {W.events.map((e, i) => <Plaque key={i} e={e} i={i} z={-12.3 - i * (24.5 / Math.max(1, n - 1))} lang={lang} fr={fr} low={low} />)}
      {ARCH_Z.flatMap((z) => [-1, 1].map((s) => <Garbo key={z + "" + s} position={[s * 2.95, 0, z + 0.95]} scale={1.15} />))}
    </group>
  );
}

function Plaque({ e, i, z, lang, fr, low }) {
  const side = i % 2 ? 1 : -1;
  const t = useDisposable(() => TX.plaqueTexture(e, lang), [e, lang, fr]);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.22, roughness: 0.75 }), [t]);
  return (
    <group position={[side * 2.35, 0, z]} rotation-y={-side * 0.62}>
      <mesh position-y={0.55} material={M.stone}><cylinderGeometry args={[0.16, 0.22, 1.1, 12]} /></mesh>
      <mesh position-y={1.12} material={M.gold}><cylinderGeometry args={[0.24, 0.2, 0.06, 16]} /></mesh>
      <Diya position={[0, 1.15, 0]} scale={1.2} light={!low} />
      <Samai position={[side * 1.05, 0, 0.15]} />
      <group position-y={2.08}>
        <mesh material={M.gold}><boxGeometry args={[1.78, 1.3, 0.07]} /></mesh>
        <mesh position-z={0.037} material={mat}><planeGeometry args={[1.66, 1.17]} /></mesh>
      </group>
    </group>
  );
}

/* ---------- Act 4: the chori (Gujarati mandap of stacked pots) with sacred fire ---------- */
function Fire({ position, low }) {
  const N = low ? 90 : 150, outer = useRef(), core = useRef();
  const d = useMemo(() => {
    const mk = () => ({ pos: new Float32Array(N * 3), life: Float32Array.from({ length: N }, () => Math.random()), v: [...Array(N)].map(() => [(Math.random() - 0.5) * 0.3, 0.7 + Math.random() * 0.8, (Math.random() - 0.5) * 0.3, Math.random() * 6]) });
    return { o: mk(), c: mk() };
  }, [N]);
  const light = useRef();
  useFrame((st, dt) => {
    const t = st.clock.elapsedTime;
    [[d.o, outer, 1.1], [d.c, core, 0.55]].forEach(([s, ref, h]) => {
      for (let i = 0; i < N; i++) {
        s.life[i] += dt * (0.9 + (i % 5) * 0.12); if (s.life[i] > 1) s.life[i] -= 1;
        const l = s.life[i], v = s.v[i], k = 1 - l;
        s.pos[i * 3] = v[0] * k * 0.9 + Math.sin(t * 6 + v[3]) * 0.04 * l; s.pos[i * 3 + 1] = l * v[1] * h; s.pos[i * 3 + 2] = v[2] * k * 0.9;
      }
      ref.current.geometry.attributes.position.needsUpdate = true;
    });
    if (light.current) light.current.intensity = 11 + Math.sin(t * 17) * 3 + Math.sin(t * 7) * 3;
  });
  return (
    <group position={position}>
      <points ref={outer} frustumCulled={false}><bufferGeometry><bufferAttribute attach="attributes-position" array={d.o.pos} count={N} itemSize={3} /></bufferGeometry>
        <pointsMaterial map={glow} size={0.38} color={new THREE.Color(3, 0.9, 0.18)} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></points>
      <points ref={core} frustumCulled={false}><bufferGeometry><bufferAttribute attach="attributes-position" array={d.c.pos} count={N} itemSize={3} /></bufferGeometry>
        <pointsMaterial map={glow} size={0.24} color={new THREE.Color(3.5, 2.4, 0.8)} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></points>
      <Sparkles count={low ? 20 : 40} scale={[1, 2.2, 1]} position-y={1.2} size={3} speed={0.8} color="#ffb060" />
      <pointLight ref={light} position-y={0.6} color="#ff8a30" intensity={11} distance={10} decay={2} />
    </group>
  );
}

function Curtain({ position, rotation }) {
  const ref = useRef(), base = useRef();
  useFrame((st) => {
    const g = ref.current.geometry, p = g.attributes.position;
    if (!base.current) base.current = p.array.slice();
    const t = st.clock.elapsedTime, b = base.current;
    for (let i = 0; i < p.count; i++) { const x = b[i * 3], y = b[i * 3 + 1]; p.array[i * 3 + 2] = Math.sin(x * 4 + t * 1.3) * 0.06 * (1.6 - y) * 0.6 + Math.sin(y * 3 + t) * 0.03; }
    p.needsUpdate = true; g.computeVertexNormals();
  });
  return (
    <mesh ref={ref} position={position} rotation={rotation}>
      <planeGeometry args={[0.9, 3.3, 10, 24]} />
      <meshPhysicalMaterial color="#ffe3a0" roughness={0.6} transparent opacity={0.72} side={THREE.DoubleSide} sheen={1} sheenColor="#ffd6a0" />
    </mesh>
  );
}

function Chori({ x, z, mats }) {
  let y = 0.45; const pots = [];
  for (let i = 0; i < 7; i++) { const s = 1.25 - i * 0.11; pots.push(<mesh key={i} geometry={POT} material={mats[(i + (x > 0 ? 1 : 0)) % 3]} position-y={y} scale={s} />); y += 0.4 * s; }
  return (
    <group position={[x, 0, z]}>
      {pots}
      <mesh position-y={(y + 3.95) / 2} material={M.gold}><cylinderGeometry args={[0.035, 0.035, 3.95 - y, 8]} /></mesh>
      {[0, 1, 2, 3].map((k) => <mesh key={k} geometry={LEAF} position={[0, y + 0.1, 0]} rotation={[Math.PI * 0.9, (k * Math.PI) / 2, 0.5]} scale={1.4} material={M.leaf} />)}
    </group>
  );
}

function MangalKalash({ position }) {
  return (
    <group position={position}>
      <mesh geometry={MKALASH} material={M.copper} />
      <mesh position-y={0.52} scale={[1, 1.25, 1]} material={M.coconut}><sphereGeometry args={[0.12, 20, 14]} /></mesh>
      {[...Array(6)].map((_, k) => <mesh key={k} geometry={LEAF} position-y={0.42} rotation={[Math.PI * 0.72, (k * Math.PI) / 3, 0]} scale={0.8} material={M.leaf} />)}
      <mesh position={[0, 0.19, 0.235]} rotation-x={-0.1}><planeGeometry args={[0.12, 0.12]} /><meshBasicMaterial color="#d40020" transparent opacity={0.9} /></mesh>
    </group>
  );
}

function Mandap({ low, lang, fr }) {
  const k = low ? 1.5 : 1;
  const beads = useMemo(() => {
    const mg = [], jas = [], back = [], backJ = [];
    for (let i = -2.5; i <= 2.5; i += 0.36 * k) [[i, -2.6], [i, 2.6], [-2.6, i], [2.6, i]].forEach(([x, z], j) => (j % 2 ? jas : mg).push(...strand(x, 3.95, (j === 1 ? 3.45 : 3.1) - Math.abs(Math.sin(i * 2)) * 0.2, z, 0.075 * k)));
    for (let x = -4.2; x <= 4.2; x += 0.21 * k) { const col = Math.round((x + 4.2) / (0.21 * k)) % 4 === 0 ? backJ : back; col.push(...strand(x, 6.3, 0.2, -4.6, 0.12 * k)); }
    return { mg, jas, back, backJ };
  }, [k]);
  const potMats = useMemo(() => [0, 1, 2].map((i) => new THREE.MeshStandardMaterial({ map: TX.potTexture(i), roughness: 0.55 })), []);
  const nameT = useDisposable(() => TX.nameTexture(lang), [lang, fr]);
  const nameMat = useMemo(() => new THREE.MeshBasicMaterial({ map: nameT, transparent: true, depthWrite: false, color: new THREE.Color(1.7, 1.45, 1.1), toneMapped: false }), [nameT]);
  const nameRef = useRef();
  useFrame((st) => { if (nameRef.current) nameRef.current.position.y = 6.55 + Math.sin(st.clock.elapsedTime * 0.8) * 0.06; });
  return (
    <group position-z={-47}>
      <mesh position-y={0.22} material={M.plinth}><cylinderGeometry args={[3.2, 3.4, 0.44, 8]} /></mesh>
      <mesh position-y={0.45} rotation-x={Math.PI / 2} rotation-z={Math.PI / 8} material={M.gold}><torusGeometry args={[3.15, 0.05, 8, 8]} /></mesh>
      <mesh position={[0, 0.12, 3.5]} material={M.stone}><boxGeometry args={[2.4, 0.24, 0.8]} /></mesh>
      {[[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]].map(([x, z]) => <Chori key={x + "" + z} x={x} z={z} mats={potMats} />)}
      <mesh position-y={4.05} material={M.gold}><boxGeometry args={[5.4, 0.26, 5.4]} /></mesh>
      <mesh position-y={4.18} scale={[1, 0.75, 1]} material={M.stone}><sphereGeometry args={[2.3, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
      <mesh position-y={4.2} rotation-x={Math.PI / 2} material={M.gold}><torusGeometry args={[2.32, 0.06, 8, 48]} /></mesh>
      <mesh position-y={5.85} geometry={KALASH} scale={1.2} material={M.gold} />
      <group position-z={2.75}><Toran w={5} y={3.88} z={0} /></group>
      <Beads points={beads.mg} colors={MARIGOLD} r={0.045} />
      <Beads points={beads.jas} colors={STRING} r={0.038} />
      <Beads points={beads.back} colors={MARIGOLD} r={0.06} />
      <Beads points={beads.backJ} colors={ROSE} r={0.05} />
      <mesh position={[0, 3.3, -4.75]}><planeGeometry args={[9, 6.6]} /><meshBasicMaterial color={new THREE.Color(1.1, 0.4, 0.14)} toneMapped={false} /></mesh>
      <Curtain position={[-2.0, 2.2, 2.3]} rotation={[0, 0.35, 0]} />
      <Curtain position={[2.0, 2.2, 2.3]} rotation={[0, -0.35, 0]} />
      <mesh position-y={0.6} material={M.goldDark}><cylinderGeometry args={[0.45, 0.32, 0.32, 4]} /></mesh>
      <Fire key={low ? "lo" : "hi"} position={[0, 0.78, 0]} low={low} />
      <Samai position={[-2.9, 0.44, 2.9]} scale={1.1} /><Samai position={[2.9, 0.44, 2.9]} scale={1.1} />
      {[-1.4, 1.4].map((x) => <Bell key={x} position={[x, 3.92, 2.62]} len={0.35} />)}
      <MangalKalash position={[0.95, 0.45, 0.95]} />
      <MangalKalash position={[-0.95, 0.45, 0.95]} />
      {[[-1.1, -1.1], [1.1, -1.1], [0, 1.6], [0, -1.6], [1.6, 0], [-1.6, 0]].map(([x, z]) => <Diya key={x + "_" + z} position={[x, 0.45, z]} />)}
      <mesh ref={nameRef} position={[0, 6.55, 0.4]} material={nameMat}><planeGeometry args={[7, 1.78]} /></mesh>
      <pointLight position={[3, 6, 5]} intensity={22} color="#ffd8a8" distance={16} decay={2} />
      {!low && <pointLight position={[0, 3.6, 0]} intensity={5} color="#ffc070" distance={7} decay={2} />}
    </group>
  );
}

/* ---------- Sky: golden morning at the gate, turning to a night of fireworks by the end ---------- */
const lerp = (a, b, t) => a + (b - a) * t;
function gradTex(stops) {
  const c = document.createElement("canvas"); c.width = 4; c.height = 512; const x = c.getContext("2d");
  const g = x.createLinearGradient(0, 0, 0, 512); stops.forEach(([o, col]) => g.addColorStop(o, col));
  x.fillStyle = g; x.fillRect(0, 0, 4, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function Sky({ bloom }) {
  const { scene } = useThree();
  const day = useMemo(() => gradTex([[0, "#d98a4e"], [0.35, "#efb276"], [0.7, "#f8d6a6"], [1, "#fbe6c6"]]), []);
  const night = useMemo(() => new THREE.MeshBasicMaterial({ map: gradTex([[0, "#07051a"], [0.55, "#2a0a2e"], [0.85, "#5a1426"], [1, "#8a2a1a"]]), fog: false, transparent: true, opacity: 0 }), []);
  const towers = useMemo(() => [...Array(9)].map((_, i) => ({ x: -26 + i * 6.5 + Math.random() * 2, h: 6 + Math.random() * 9, r: 1.2 + Math.random() * 1.4 })), []);
  const dark = useMemo(() => new THREE.MeshStandardMaterial({ color: "#eadcc6", roughness: 1, transparent: true, opacity: 0 }), []);
  const win = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 0.9, 0.3), toneMapped: false, fog: false, transparent: true, opacity: 0 }), []);
  const moon = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.5, 1.25), toneMapped: false, fog: false, transparent: true, opacity: 0 }), []);
  const sun = useMemo(() => new THREE.SpriteMaterial({ map: glow, color: new THREE.Color(1.6, 1.25, 0.8), transparent: true, depthWrite: false, fog: false, toneMapped: false }), []);
  const hemi = useRef(), amb = useRef(), dir = useRef(), stars = useRef();
  const C = useMemo(() => ({ bgD: new THREE.Color("#f0c995"), bgN: new THREE.Color("#12020a"), fgD: new THREE.Color("#eec597"), fgN: new THREE.Color("#1a030b"), hD: new THREE.Color("#fff1d8"), hN: new THREE.Color("#3a4a8a"), dD: new THREE.Color("#ffd9a6"), dN: new THREE.Color("#9fb3ff"), tD: new THREE.Color("#eadcc6"), tN: new THREE.Color("#1b0812") }), []);
  const { camera } = useThree();
  useEffect(() => { scene.add(dir.current.target); return () => scene.remove(dir.current.target); }, [scene]);
  useFrame(() => {
    const n = seg(S.ts, 3.0, 5.4);
    const fwd = camera.position.z - 6; // keep the shadow frustum around what the camera sees
    dir.current.position.set(camera.position.x - 9, 18, fwd + 14); dir.current.target.position.set(camera.position.x, 0, fwd);
    scene.environmentIntensity = lerp(0.85, 0.28, n);
    if (scene.background?.isColor) scene.background.lerpColors(C.bgD, C.bgN, n);
    if (scene.fog) { scene.fog.color.lerpColors(C.fgD, C.fgN, n); scene.fog.near = lerp(16, 12, n); scene.fog.far = lerp(80, 58, n); }
    hemi.current.intensity = lerp(0.18, 0.3, n); hemi.current.color.lerpColors(C.hD, C.hN, n);
    amb.current.intensity = lerp(0.04, 0.12, n);
    dir.current.intensity = lerp(2.0, 0.45, n); dir.current.color.lerpColors(C.dD, C.dN, n);
    night.opacity = n; win.opacity = n; moon.opacity = n; sun.opacity = 1 - n;
    dark.color.lerpColors(C.tD, C.tN, n); dark.opacity = seg(n, 0.1, 0.6);
    if (stars.current) stars.current.visible = n > 0.2;
    if (bloom.current?.luminanceMaterial) bloom.current.luminanceMaterial.threshold = lerp(1.9, 1.05, n);
  });
  return (
    <group>
      <ambientLight ref={amb} intensity={0.3} color="#ffd2b0" />
      <hemisphereLight ref={hemi} args={["#fff1d8", "#c9a27a", 0.75]} />
      <directionalLight ref={dir} position={[-10, 20, 10]} intensity={1.1} color="#fff0d0" castShadow shadow-mapSize={Q === "hd" ? [2048, 2048] : [1024, 1024]} shadow-bias={-0.0004} shadow-normalBias={0.03} shadow-camera-left={-11} shadow-camera-right={11} shadow-camera-top={11} shadow-camera-bottom={-11} shadow-camera-near={1} shadow-camera-far={60} />
      <mesh position={[0, 20, -100]}><planeGeometry args={[260, 70]} /><meshBasicMaterial map={day} fog={false} /></mesh>
      <mesh position={[0, 20, -99.5]} material={night}><planeGeometry args={[260, 70]} /></mesh>
      <sprite position={[14, 16, -96]} scale={22} material={sun} />
      <group ref={stars}><Stars radius={90} depth={40} count={2500} factor={4} saturation={0} fade speed={0.6} /></group>
      <mesh position={[-22, 30, -95]} material={moon}><sphereGeometry args={[3, 32, 16]} /></mesh>
      <group position-z={-72}>
        {towers.map((t, i) => (
          <group key={i} position-x={t.x}>
            <mesh position-y={t.h / 2} material={dark}><cylinderGeometry args={[t.r * 0.8, t.r, t.h, 10]} /></mesh>
            <mesh position-y={t.h} scale={[1, 1.2, 1]} material={dark}><sphereGeometry args={[t.r * 0.9, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
            {[0.3, 0.55, 0.8].map((k) => <mesh key={k} position={[0, t.h * k, t.r * 0.9]} material={win}><planeGeometry args={[0.35, 0.6]} /></mesh>)}
          </group>
        ))}
      </group>
    </group>
  );
}

const FW_COL = ["#ffcf5a", "#ff4d6d", "#7cf0ff", "#b388ff", "#ff9a3c", "#ffffff", "#6dff9e"];
function Fireworks({ low }) {
  const N = low ? 150 : 240;
  const bursts = useMemo(() => [...Array(7)].map(() => {
    const g = new THREE.BufferGeometry(), pos = new Float32Array(N * 3);
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({ map: glow, size: 0.55, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.visible = false;
    return { pts, pos, vel: new Float32Array(N * 3), age: 99 };
  }), [N]);
  const acc = useRef(0);
  useFrame((_, dt) => {
    dt = Math.min(dt, 0.05); acc.current += dt;
    if (S.ts > 5.2 && acc.current > 0.55) {
      acc.current = 0; const b = bursts.find((x) => x.age > 2.8);
      if (b) {
        b.age = 0; const ox = (Math.random() - 0.5) * 26, oy = 10 + Math.random() * 8, oz = -58 - Math.random() * 12, sp = 5 + Math.random() * 3;
        b.pts.material.color.set(FW_COL[(Math.random() * FW_COL.length) | 0]).multiplyScalar(3);
        for (let i = 0; i < N; i++) {
          const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u), k = sp * (0.85 + Math.random() * 0.15);
          b.vel[i * 3] = r * Math.cos(th) * k; b.vel[i * 3 + 1] = u * k; b.vel[i * 3 + 2] = r * Math.sin(th) * k;
          b.pos[i * 3] = ox; b.pos[i * 3 + 1] = oy; b.pos[i * 3 + 2] = oz;
        }
      }
    }
    bursts.forEach((b) => {
      if (b.age > 2.8) { b.pts.visible = false; return; }
      b.pts.visible = true; b.age += dt;
      for (let i = 0; i < N; i++) { b.vel[i * 3 + 1] -= 3 * dt; for (let j = 0; j < 3; j++) { b.vel[i * 3 + j] *= 0.982; b.pos[i * 3 + j] += b.vel[i * 3 + j] * dt; } }
      b.pts.material.opacity = Math.max(0, 1 - b.age / 2.8) * (0.75 + Math.random() * 0.25);
      b.pts.geometry.attributes.position.needsUpdate = true;
    });
  });
  return <group>{bursts.map((b, i) => <primitive key={i} object={b.pts} />)}</group>;
}

/* ---------- falling rose & marigold petals ---------- */
function Petals({ count = 260 }) {
  const ref = useRef(); const { camera } = useThree();
  const geo = useMemo(() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.04, 0.035, 0, 0.085); s.quadraticCurveTo(-0.04, 0.035, 0, 0); const g = new THREE.ShapeGeometry(s, 6); g.translate(0, -0.04, 0); return g; }, []);
  const d = useMemo(() => [...Array(count)].map(() => ({ x: (Math.random() - 0.5) * 10, y: Math.random() * 7, z: 4 - Math.random() * 10, s: 0.18 + Math.random() * 0.3, r: Math.random() * 6, w: 0.5 + Math.random() * 1.8 })), [count]);
  const m4 = useMemo(() => new THREE.Matrix4(), []), e = useMemo(() => new THREE.Euler(), []), q = useMemo(() => new THREE.Quaternion(), []), p = useMemo(() => new THREE.Vector3(), []), sc = useMemo(() => new THREE.Vector3(1, 1, 1), []);
  useLayoutEffect(() => { const c = new THREE.Color(); const pal = ["#c8102e", "#e8335a", "#ff8a00", "#ffb3c1", "#ffc21a"]; d.forEach((_, i) => ref.current.setColorAt(i, c.set(pal[i % pal.length]))); ref.current.instanceColor.needsUpdate = true; }, [d]);
  useFrame((st, dt) => {
    dt = Math.min(dt, 0.05); const t = st.clock.elapsedTime, cz = camera.position.z, cx = camera.position.x, cy = camera.position.y;
    d.forEach((o, i) => {
      o.y -= o.s * dt; o.r += o.w * dt; o.x += Math.sin(t * o.w + i) * 0.004;
      if (o.y < cy - 3 || o.y < 0) o.y = cy + 3.5 + Math.random();
      if (o.z - cz > 3) o.z -= 10; else if (o.z - cz < -7) o.z += 10;
      if (o.x - cx > 5) o.x -= 10; else if (o.x - cx < -5) o.x += 10;
      e.set(o.r, o.r * 0.7, o.r * 0.3); q.setFromEuler(e); p.set(o.x, o.y, o.z);
      ref.current.setMatrixAt(i, m4.compose(p, q, sc));
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[geo, null, count]} frustumCulled={false}><meshStandardMaterial side={THREE.DoubleSide} roughness={0.7} /></instancedMesh>;
}

/* ---------- every solid object casts and receives soft shadows ---------- */
function ShadowSetup() {
  const { scene } = useThree(); const n = useRef(0);
  useFrame(() => {
    if (n.current++ % 30 !== 0 || n.current > 600) return;
    scene.traverse((o) => {
      if (!o.isMesh || o.userData.shadowSet) return; o.userData.shadowSet = true;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      const solid = m && !m.transparent && !m.isMeshBasicMaterial && !o.isInstancedMesh;
      o.castShadow = !!solid && o.geometry?.type !== "PlaneGeometry"; o.receiveShadow = true;
    });
  });
  return null;
}

/* ---------- the whole world ---------- */
export default function World({ guest, low, lang, fr }) {
  const bloom = useRef();
  return (
    <>
      <color attach="background" args={["#f6e2c4"]} />
      <fog attach="fog" args={["#f0d6b2", 12, 62]} />
      <Environment files="./hdri/venice_sunset_1k.hdr" />
      <ShadowSetup />
      <Rig />
      <Envelope lang={lang} guest={guest} fr={fr} />
      <Gate fr={fr} />
      <Corridor low={low} lang={lang} fr={fr} />
      <Mandap low={low} lang={lang} fr={fr} />
      <Sky bloom={bloom} />
      <Fireworks key={low ? "lo" : "hi"} low={low} />
      <Petals key={low ? "lo" : "hi"} count={low ? 130 : 260} />
      <EffectComposer multisampling={0} enableNormalPass={false}>
        {Q === "hd" ? <N8AO aoRadius={0.8} distanceFalloff={0.8} intensity={1.6} quality="performance" halfRes /> : <></>}
        <Bloom ref={bloom} mipmapBlur intensity={0.55} luminanceThreshold={1.05} luminanceSmoothing={0.25} radius={0.7} />
        <HueSaturation saturation={0.04} />
        <BrightnessContrast contrast={0.06} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        <Vignette offset={0.25} darkness={0.55} />
        {Q === "hd" ? <SMAA /> : <></>}
      </EffectComposer>
    </>
  );
}
