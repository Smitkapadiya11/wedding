import * as THREE from "three";
import { useMemo, useRef, useLayoutEffect } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Text, Stars, Environment, Lightformer, MeshReflectorMaterial, Sparkles } from "@react-three/drei";
import { EffectComposer, Bloom, Vignette, Noise } from "@react-three/postprocessing";
import { S } from "./store";
import { W, fmtDay, fmtTime } from "./config";
import * as TX from "./textures";

/* ---------- helpers ---------- */
const F = { m: "./fonts/Marcellus-Regular.ttf", s: "./fonts/GreatVibes-Regular.ttf", c: "./fonts/CinzelDecorative-Bold.ttf", u: "./fonts/Mukta-Regular.ttf" };
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ease = (v) => { v = clamp01(v); return v * v * v * (v * (v * 6 - 15) + 10); };
const seg = (t, a, b) => ease((t - a) / (b - a));
const V2 = (pts) => pts.map(([x, y]) => new THREE.Vector2(x, y));
function T({ f = "m", ...p }) { return <Text font={F[f]} anchorX="center" anchorY="middle" {...p} />; }

function swag(a, b, sag, step = 0.07) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(2, Math.round(d / step)), out = [];
  for (let i = 0; i <= n; i++) { const t = i / n; out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t]); }
  return out;
}
function strand(x, y0, y1, z, step = 0.075) { const out = []; for (let y = y0; y > y1; y -= step) out.push([x, y, z]); return out; }

/* ---------- shared materials & geometry ---------- */
const glow = TX.glowTexture();
const M = {
  gold: new THREE.MeshStandardMaterial({ color: "#e0ab4c", metalness: 1, roughness: 0.2 }),
  goldDark: new THREE.MeshStandardMaterial({ color: "#a8742a", metalness: 1, roughness: 0.35 }),
  stone: new THREE.MeshStandardMaterial({ color: "#c9a77e", roughness: 0.7 }),
  plinth: new THREE.MeshStandardMaterial({ color: "#6e1a24", roughness: 0.45, metalness: 0.2 }),
  velvet: new THREE.MeshPhysicalMaterial({ color: "#5c0b1e", roughness: 0.9, sheen: 1, sheenColor: new THREE.Color("#ff8fa8"), sheenRoughness: 0.35 }),
  velvetRed: new THREE.MeshPhysicalMaterial({ color: "#8c1028", roughness: 0.85, sheen: 1, sheenColor: new THREE.Color("#ffb0c0"), sheenRoughness: 0.4 }),
  clay: new THREE.MeshStandardMaterial({ color: "#a4502a", roughness: 0.8 }),
  lamp: new THREE.MeshStandardMaterial({ color: "#ffb347", emissive: new THREE.Color("#ffa040"), emissiveIntensity: 6, toneMapped: false }),
  flame: new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 2.2, 0.6), toneMapped: false }),
  textGlow: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.7, 0.75), toneMapped: false }),
  sprite: new THREE.SpriteMaterial({ map: glow, color: new THREE.Color(2.2, 1.1, 0.35), blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, transparent: true }),
  wax: new THREE.MeshPhysicalMaterial({ color: "#8a0d1d", roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.15, transparent: true }),
};
const DIYA = new THREE.LatheGeometry(V2([[0, 0], [0.06, 0.005], [0.11, 0.04], [0.13, 0.075], [0.115, 0.08], [0.08, 0.045], [0, 0.04]]), 28);
const PILLAR = new THREE.LatheGeometry(V2([[0, 0], [0.34, 0], [0.34, 0.22], [0.24, 0.32], [0.21, 0.48], [0.26, 0.58], [0.17, 0.78], [0.15, 1.4], [0.18, 1.5], [0.15, 1.6], [0.15, 2.9], [0.21, 3.02], [0.14, 3.14], [0.26, 3.34], [0.3, 3.52], [0, 3.52]]), 32);
const KALASH = new THREE.LatheGeometry(V2([[0, 0], [0.18, 0.02], [0.24, 0.16], [0.16, 0.32], [0.08, 0.36], [0.12, 0.42], [0.05, 0.5], [0.02, 0.75], [0, 0.78]]), 24);
const ARCH = { W: 7, H: 7.2, w: 4.4, h: 3.6, peak: 5.7 };
function archShape({ W: aw, H, w, h, peak }) {
  const s = new THREE.Shape();
  s.moveTo(-aw / 2, 0); s.lineTo(-w / 2, 0); s.lineTo(-w / 2, h);
  s.quadraticCurveTo(-w / 2, peak - 0.55, 0, peak); s.quadraticCurveTo(w / 2, peak - 0.55, w / 2, h);
  s.lineTo(w / 2, 0); s.lineTo(aw / 2, 0); s.lineTo(aw / 2, H); s.lineTo(-aw / 2, H); s.closePath();
  return s;
}
const ARCH_GEO = (() => { const g = new THREE.ExtrudeGeometry(archShape(ARCH), { depth: 0.7, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2, curveSegments: 28 }); g.translate(0, 0, -0.35); return g; })();
const TRIM_GEO = (() => {
  const p = new THREE.Path(); const { w, h, peak } = ARCH;
  p.moveTo(-w / 2, 0.2); p.lineTo(-w / 2, h); p.quadraticCurveTo(-w / 2, peak - 0.55, 0, peak); p.quadraticCurveTo(w / 2, peak - 0.55, w / 2, h); p.lineTo(w / 2, 0.2);
  const pts = p.getPoints(40).map((v) => new THREE.Vector3(v.x, v.y, 0));
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.06, 8, false);
})();

/* ---------- small pieces ---------- */
function Beads({ points, colors, r = 0.05 }) {
  const ref = useRef();
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(), c = new THREE.Color(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    points.forEach((pt, i) => {
      const k = 0.8 + Math.random() * 0.45; s.set(k, k * 0.85, k); p.set(...pt);
      q.setFromEuler(new THREE.Euler(Math.random() * 3, Math.random() * 3, 0));
      ref.current.setMatrixAt(i, m.compose(p, q, s));
      ref.current.setColorAt(i, c.set(colors[i % colors.length]));
    });
    ref.current.instanceMatrix.needsUpdate = true;
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
  }, [points, colors]);
  return (
    <instancedMesh ref={ref} args={[null, null, points.length]} frustumCulled={false}>
      <dodecahedronGeometry args={[r, 1]} />
      <meshStandardMaterial roughness={0.85} />
    </instancedMesh>
  );
}
const MARIGOLD = ["#ff8a00", "#ffb000", "#ff6a00", "#ff9d1c"];
const JASMINE = ["#fff8ec", "#fff1d6"];
const ROSE = ["#c4102e", "#e0244a"];

function Diya({ position, scale = 1, light = false }) {
  const f = useRef(), seed = position[0] * 7 + position[2];
  useFrame((st) => { const t = st.clock.elapsedTime + seed; if (f.current) f.current.scale.set(1, 1 + Math.sin(t * 13) * 0.15 + Math.sin(t * 7.3) * 0.1, 1); });
  return (
    <group position={position} scale={scale}>
      <mesh geometry={DIYA} material={M.clay} />
      <group ref={f} position-y={0.08}><mesh position-y={0.045} material={M.flame}><coneGeometry args={[0.022, 0.09, 10]} /></mesh></group>
      <sprite position-y={0.13} scale={0.38} material={M.sprite} />
      {light && <pointLight position-y={0.2} color="#ff9a3c" intensity={2.5} distance={3} decay={2} />}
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
        <sprite position-y={-0.28} scale={1.5} material={M.sprite} />
      </group>
      {light && <pointLight position-y={-0.3} color="#ffa040" intensity={14} distance={9} decay={2} />}
    </group>
  );
}

function Arch({ z, lantern = true, light = false, door = false }) {
  return (
    <group position-z={z}>
      <mesh geometry={ARCH_GEO} material={M.stone} />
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
    </group>
  );
}

/* ---------- camera rig ---------- */
const K = [
  [0, 1.35, 4.4, 0, 1.6, 0],
  [0, 2.15, 3.0, 0, 2.2, 0],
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
    S.ts = THREE.MathUtils.damp(S.ts, S.t, 2.6, Math.min(dt, 0.1));
    const t = Math.min(S.ts, K.length - 1.0001), i = Math.floor(t), f = ease(t - i), a = K[i], b = K[i + 1];
    p.set(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f);
    l.set(a[3] + (b[3] - a[3]) * f, a[4] + (b[4] - a[4]) * f, a[5] + (b[5] - a[5]) * f);
    const aspect = size.width / size.height;
    if (aspect < 1) p.z += (1 - aspect) * 3.6 * (1 - seg(t, 1, 2));
    const fov = aspect < 1 ? 60 : 42;
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    p.x += S.px * 0.3; p.y -= S.py * 0.18;
    camera.position.copy(p); camera.lookAt(l);
  });
  return null;
}

/* ---------- Act 1–2: velvet envelope, wax seal, gold-foil card ---------- */
function Envelope({ guest }) {
  const g = useRef(), flap = useRef(), card = useRef(), sl = useRef(), sr = useRef(), sealTxt = useRef(), seal = useRef();
  const tx = useMemo(() => ({ card: TX.cardTextures(), velvet: TX.velvetTexture() }), []);
  const flapGeo = useMemo(() => { const s = new THREE.Shape(); s.moveTo(-1.2, 0); s.lineTo(1.2, 0); s.quadraticCurveTo(0.25, -0.72, 0, -0.95); s.quadraticCurveTo(-0.25, -0.72, -1.2, 0); return new THREE.ShapeGeometry(s, 24); }, []);
  const pipeGeo = useMemo(() => { const pts = [[-1.2, 0], [-0.6, -0.42], [0, -0.95], [0.6, -0.42], [1.2, 0]].map(([x, y]) => new THREE.Vector3(x, y, 0.004)); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.012, 6, false); }, []);
  const front = useMemo(() => new THREE.MeshPhysicalMaterial({ map: tx.velvet, roughness: 0.9, sheen: 1, sheenColor: new THREE.Color("#ff9fb5"), sheenRoughness: 0.35 }), [tx]);
  const flapMat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#6a0e24", roughness: 0.88, sheen: 1, sheenColor: new THREE.Color("#ff9fb5"), sheenRoughness: 0.35, side: THREE.DoubleSide }), []);
  const paper = useMemo(() => new THREE.MeshStandardMaterial({ map: tx.card.map, metalnessMap: tx.card.metal, roughnessMap: tx.card.rough, metalness: 1, roughness: 1 }), [tx]);
  const cream = useMemo(() => new THREE.MeshStandardMaterial({ color: "#f3e3c3", roughness: 0.8 }), []);

  useFrame((st) => {
    const t = S.ts, time = st.clock.elapsedTime;
    const a = seg(t, 0.1, 0.38), b = seg(t, 0.28, 0.68), c = seg(t, 0.55, 1), d = seg(t, 1.05, 1.55);
    g.current.position.y = 1.2 + Math.sin(time * 1.1) * 0.03 * (1 - c) - d * 0.8;
    g.current.rotation.y = Math.sin(time * 0.45) * 0.05 * (1 - c);
    sl.current.position.set(-a * 0.45, -a * a * 1.3, a * 0.2); sl.current.rotation.z = a * 1.3;
    sr.current.position.set(a * 0.45, -a * a * 1.3, a * 0.2); sr.current.rotation.z = -a * 1.3;
    M.wax.opacity = 1 - a; seal.current.visible = a < 0.999; sealTxt.current.visible = a < 0.03;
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
        <group ref={sl}><mesh rotation-x={Math.PI / 2} material={M.wax}><cylinderGeometry args={[0.17, 0.18, 0.05, 32, 1, false, Math.PI, Math.PI]} /></mesh></group>
        <group ref={sr}><mesh rotation-x={Math.PI / 2} material={M.wax}><cylinderGeometry args={[0.17, 0.18, 0.05, 32, 1, false, 0, Math.PI]} /></mesh></group>
        <group ref={sealTxt}>
          <mesh position-z={0.027} material={M.goldDark}><torusGeometry args={[0.13, 0.008, 6, 40]} /></mesh>
          <T f="c" fontSize={0.075} position-z={0.03} material={M.gold}>{W.initials}</T>
        </group>
      </group>
      <group ref={card}>
        <mesh material={[cream, cream, cream, cream, paper, cream]}><boxGeometry args={[2.2, 1.45, 0.012]} /></mesh>
        <group position-z={0.0075}>
          <T fontSize={0.072} color="#9a6b1c" position={[0, 0.4, 0]}>Shubh Vivah</T>
          <T f="u" fontSize={0.05} color="#6b3a2a" position={[0, 0.31, 0]}>{`${W.families} invite you to celebrate`}</T>
          <T f="s" fontSize={0.23} color="#7a1230" position={[0, 0.14, 0]}>{W.bride}</T>
          <T fontSize={0.09} color="#b07a20" position={[0, -0.005, 0]}>&</T>
          <T f="s" fontSize={0.23} color="#7a1230" position={[0, -0.15, 0]}>{W.groom}</T>
          <T fontSize={0.066} color="#7a4a10" position={[0, -0.35, 0]}>{W.dateText}</T>
          <T f="u" fontSize={0.048} color="#6b3a2a" position={[0, -0.44, 0]}>{`${W.venue} · ${W.city}`}</T>
          {guest && <T f="u" fontSize={0.046} color="#8a1c2c" position={[0, -0.545, 0]}>{`Reserved for ${guest}`}</T>}
        </group>
      </group>
      <spotLight position={[1.5, 3.5, 4]} angle={0.5} penumbra={0.8} intensity={45} color="#ffe2b8" distance={14} decay={2} />
      <pointLight position={[0, 2.5, -1.5]} intensity={6} color="#ff7a3a" distance={6} decay={2} />
    </group>
  );
}

/* ---------- Act 3: palace gate + lantern corridor of celebrations ---------- */
function Gate() {
  const L = useRef(), R = useRef();
  const doors = useMemo(() => [TX.doorTexture("शुभ"), TX.doorTexture("विवाह")].map((m) => new THREE.MeshStandardMaterial({ map: m, roughness: 0.55, metalness: 0.25 })), []);
  useFrame(() => { const s = seg(S.ts, 1.2, 1.75); L.current.rotation.y = s * 1.65; R.current.rotation.y = -s * 1.65; });
  return (
    <group position-z={-6}>
      <Arch z={0} lantern={false} />
      <group ref={L} position={[-ARCH.w / 2, 0, 0.1]}><mesh position={[ARCH.w / 4, ARCH.h / 2, 0]} material={[M.goldDark, M.goldDark, M.goldDark, M.goldDark, doors[0], doors[0]]}><boxGeometry args={[ARCH.w / 2, ARCH.h, 0.12]} /></mesh></group>
      <group ref={R} position={[ARCH.w / 2, 0, 0.1]}><mesh position={[-ARCH.w / 4, ARCH.h / 2, 0]} material={[M.goldDark, M.goldDark, M.goldDark, M.goldDark, doors[1], doors[1]]}><boxGeometry args={[ARCH.w / 2, ARCH.h, 0.12]} /></mesh></group>
      <Lantern position={[-2.9, 3.4, 0.8]} light />
      <Lantern position={[2.9, 3.4, 0.8]} light />
      <Beads points={[...swag([-2.6, 5.0, 0.45], [0, 5.55, 0.45], 0.35), ...swag([0, 5.55, 0.45], [2.6, 5.0, 0.45], 0.35), ...strand(-2.35, 4.9, 2.4, 0.45), ...strand(2.35, 4.9, 2.4, 0.45)]} colors={MARIGOLD} />
      <Diya position={[-1.2, 0.02, 1.2]} scale={1.4} /><Diya position={[1.2, 0.02, 1.2]} scale={1.4} />
    </group>
  );
}

const ARCH_Z = [-10, -15.5, -21, -26.5, -32, -37.5];
function Corridor({ low }) {
  const jali = useMemo(() => { const t = TX.jaliTexture(); t.repeat.set(9, 1.6); return t; }, []);
  const marble = useMemo(() => TX.marbleTexture(), []);
  const rang = useMemo(() => [TX.rangoliTexture(0), TX.rangoliTexture(1)], []);
  const garlands = useMemo(() => {
    const mg = [], jas = [], rose = [];
    ARCH_Z.forEach((z, i) => {
      mg.push(...swag([-2.6, 5.0, z + 0.45], [0, 5.55, z + 0.45], 0.35), ...swag([0, 5.55, z + 0.45], [2.6, 5.0, z + 0.45], 0.35));
      jas.push(...strand(-2.35, 4.9, 2.6, z + 0.45), ...strand(2.35, 4.9, 2.6, z + 0.45));
      if (i < ARCH_Z.length - 1) [-3.3, 3.3].forEach((x) => { mg.push(...swag([x, 4.7, z - 0.4], [x, 4.7, ARCH_Z[i + 1] + 0.4], 0.8)); rose.push(...swag([x, 4.4, z - 0.4], [x, 4.4, ARCH_Z[i + 1] + 0.4], 0.6, 0.09)); });
    });
    return { mg, jas, rose };
  }, []);
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, -26]}>
        <planeGeometry args={[16, 72]} />
        {low ? <meshStandardMaterial map={marble} roughness={0.3} metalness={0.35} />
          : <MeshReflectorMaterial map={marble} resolution={512} blur={[300, 90]} mixBlur={0.9} mixStrength={1.8} mirror={0.5} roughness={0.55} metalness={0.4} depthScale={0.8} minDepthThreshold={0.4} maxDepthThreshold={1.4} />}
      </mesh>
      {ARCH_Z.map((z, i) => <Arch key={z} z={z} light={i % 2 === 0} />)}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 3.5, 2.8, -24]} rotation-y={-s * Math.PI / 2}><planeGeometry args={[28, 5.6]} /><meshStandardMaterial color="#b58d64" roughness={0.75} alphaMap={jali} alphaTest={0.5} side={THREE.DoubleSide} /></mesh>
          <mesh position={[s * 4.0, 2.8, -24]} rotation-y={-s * Math.PI / 2}><planeGeometry args={[28, 5.6]} /><meshBasicMaterial color={new THREE.Color(1.15, 0.45, 0.16)} toneMapped={false} /></mesh>
          <mesh position={[s * 3.5, 5.7, -24]} material={M.gold}><boxGeometry args={[0.3, 0.18, 28]} /></mesh>
          <mesh position={[s * 3.5, 0.15, -24]} material={M.stone}><boxGeometry args={[0.35, 0.3, 28]} /></mesh>
        </group>
      ))}
      <Beads points={garlands.mg} colors={MARIGOLD} />
      <Beads points={garlands.jas} colors={JASMINE} r={0.04} />
      <Beads points={garlands.rose} colors={ROSE} r={0.045} />
      {[[-15.5, 0], [-26.5, 1], [-41.5, 0]].map(([z, k]) => (
        <mesh key={z} rotation-x={-Math.PI / 2} position={[0, 0.012, z]}><planeGeometry args={[3.2, 3.2]} /><meshStandardMaterial map={rang[k]} transparent roughness={0.9} depthWrite={false} /></mesh>
      ))}
      {W.events.map((e, i) => <Plaque key={e.n} e={e} i={i} />)}
      {ARCH_Z.flatMap((z) => [-1, 1].map((s) => <Diya key={z + "" + s} position={[s * 2.9, 0.02, z + 0.9]} scale={1.3} />))}
    </group>
  );
}

function Plaque({ e, i }) {
  const side = i % 2 ? 1 : -1, z = -12.75 - i * 5.5;
  return (
    <group position={[side * 2.35, 0, z]} rotation-y={-side * 0.62}>
      <mesh position-y={0.55} material={M.stone}><cylinderGeometry args={[0.16, 0.22, 1.1, 12]} /></mesh>
      <mesh position-y={1.12} material={M.gold}><cylinderGeometry args={[0.24, 0.2, 0.06, 16]} /></mesh>
      <Diya position={[0, 1.15, 0]} scale={1.2} light />
      <group position-y={2.05}>
        <mesh material={M.gold}><boxGeometry args={[1.72, 1.16, 0.07]} /></mesh>
        <mesh position-z={0.037} material={M.velvet}><planeGeometry args={[1.56, 1.0]} /></mesh>
        <T f="s" fontSize={0.22} position={[0, 0.2, 0.045]} material={M.textGlow}>{e.n}</T>
        <T fontSize={0.085} position={[0, -0.07, 0.045]} color="#fbeedd">{`${fmtDay(e.date)} · ${fmtTime(e.from)}`}</T>
        <T f="u" fontSize={0.062} position={[0, -0.25, 0.045]} color="#e8bd6a">{`Dress code: ${e.dress}`}</T>
      </group>
    </group>
  );
}

/* ---------- Act 4: the mandap with sacred fire ---------- */
function Fire({ position }) {
  const N = 150, outer = useRef(), core = useRef();
  const d = useMemo(() => {
    const mk = () => ({ pos: new Float32Array(N * 3), life: Float32Array.from({ length: N }, () => Math.random()), v: [...Array(N)].map(() => [(Math.random() - 0.5) * 0.3, 0.7 + Math.random() * 0.8, (Math.random() - 0.5) * 0.3, Math.random() * 6]) });
    return { o: mk(), c: mk() };
  }, []);
  const light = useRef();
  useFrame((st, dt) => {
    const t = st.clock.elapsedTime;
    [[d.o, outer, 1.1], [d.c, core, 0.55]].forEach(([s, ref, h]) => {
      for (let i = 0; i < N; i++) {
        s.life[i] += dt * (0.9 + (i % 5) * 0.12); if (s.life[i] > 1) s.life[i] -= 1;
        const l = s.life[i], v = s.v[i], k = 1 - l;
        s.pos[i * 3] = v[0] * k * 0.9 + Math.sin(t * 6 + v[3]) * 0.04 * l;
        s.pos[i * 3 + 1] = l * v[1] * h;
        s.pos[i * 3 + 2] = v[2] * k * 0.9;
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
      <Sparkles count={40} scale={[1, 2.2, 1]} position-y={1.2} size={3} speed={0.8} color="#ffb060" />
      <pointLight ref={light} position-y={0.6} color="#ff8a30" intensity={18} distance={10} decay={2} />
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
      <meshPhysicalMaterial color="#fff1dc" roughness={0.6} transmission={0} transparent opacity={0.72} side={THREE.DoubleSide} sheen={1} sheenColor="#ffd6a0" />
    </mesh>
  );
}

function Mandap() {
  const beads = useMemo(() => {
    const mg = [], jas = [], back = [], backJ = [];
    for (let i = -2.5; i <= 2.5; i += 0.36) [[i, -2.6], [i, 2.6], [-2.6, i], [2.6, i]].forEach(([x, z], k) => (k % 2 ? jas : mg).push(...strand(x, 3.95, (k === 1 ? 3.45 : 3.1) - Math.abs(Math.sin(i * 2)) * 0.2, z)));
    for (let x = -4.2; x <= 4.2; x += 0.21) { const col = Math.round((x + 4.2) / 0.21) % 4 === 0 ? backJ : back; col.push(...strand(x, 6.3, 0.2, -4.6, 0.12)); }
    return { mg, jas, back, backJ };
  }, []);
  const nameRef = useRef();
  useFrame((st) => { if (nameRef.current) nameRef.current.position.y = 6.5 + Math.sin(st.clock.elapsedTime * 0.8) * 0.06; });
  return (
    <group position-z={-47}>
      <mesh position-y={0.22} material={M.plinth}><cylinderGeometry args={[3.2, 3.4, 0.44, 8]} /></mesh>
      <mesh position-y={0.45} rotation-x={Math.PI / 2} rotation-z={Math.PI / 8} material={M.gold}><torusGeometry args={[3.15, 0.05, 8, 8]} /></mesh>
      <mesh position={[0, 0.12, 3.5]} material={M.stone}><boxGeometry args={[2.4, 0.24, 0.8]} /></mesh>
      {[[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]].map(([x, z]) => <mesh key={x + "" + z} geometry={PILLAR} position={[x, 0.44, z]} material={M.gold} />)}
      <mesh position-y={4.05} material={M.gold}><boxGeometry args={[5.4, 0.26, 5.4]} /></mesh>
      <mesh position-y={4.18} scale={[1, 0.75, 1]} material={M.velvetRed}><sphereGeometry args={[2.3, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
      <mesh position-y={4.2} rotation-x={Math.PI / 2} material={M.gold}><torusGeometry args={[2.32, 0.06, 8, 48]} /></mesh>
      <mesh position-y={5.85} geometry={KALASH} scale={1.2} material={M.gold} />
      <Beads points={beads.mg} colors={MARIGOLD} r={0.045} />
      <Beads points={beads.jas} colors={JASMINE} r={0.038} />
      <Beads points={beads.back} colors={MARIGOLD} r={0.06} />
      <Beads points={beads.backJ} colors={JASMINE} r={0.05} />
      <mesh position={[0, 3.3, -4.75]}><planeGeometry args={[9, 6.6]} /><meshBasicMaterial color={new THREE.Color(1.1, 0.4, 0.14)} toneMapped={false} /></mesh>
      <Curtain position={[-2.0, 2.2, 2.3]} rotation={[0, 0.35, 0]} />
      <Curtain position={[2.0, 2.2, 2.3]} rotation={[0, -0.35, 0]} />
      <mesh position-y={0.6} material={M.goldDark}><cylinderGeometry args={[0.45, 0.32, 0.32, 4]} /></mesh>
      <Fire position={[0, 0.78, 0]} />
      {[[-1.1, 1.1], [1.1, 1.1], [-1.1, -1.1], [1.1, -1.1], [0, 1.6], [0, -1.6], [1.6, 0], [-1.6, 0]].map(([x, z]) => <Diya key={x + "_" + z} position={[x, 0.45, z]} />)}
      <group ref={nameRef} position={[0, 6.5, 0.4]}>
        <T f="s" fontSize={0.95} material={M.textGlow}>{`${W.bride} & ${W.groom}`}</T>
        <T fontSize={0.2} position-y={-0.68} color="#f6d58e">{W.dateText}</T>
      </group>
      <pointLight position={[3, 6, 5]} intensity={22} color="#ffd8a8" distance={16} decay={2} />
      <pointLight position={[0, 3.6, 0]} intensity={5} color="#ffc070" distance={7} decay={2} />
    </group>
  );
}

/* ---------- Act 5: night sky, palace skyline, fireworks ---------- */
function Sky() {
  const grad = useMemo(() => {
    const c = document.createElement("canvas"); c.width = 4; c.height = 512; const x = c.getContext("2d");
    const g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, "#07051a"); g.addColorStop(0.55, "#2a0a2e"); g.addColorStop(0.85, "#5a1426"); g.addColorStop(1, "#8a2a1a");
    x.fillStyle = g; x.fillRect(0, 0, 4, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, []);
  const towers = useMemo(() => [...Array(9)].map((_, i) => ({ x: -26 + i * 6.5 + Math.random() * 2, h: 6 + Math.random() * 9, r: 1.2 + Math.random() * 1.4 })), []);
  return (
    <group>
      <mesh position={[0, 20, -100]}><planeGeometry args={[260, 70]} /><meshBasicMaterial map={grad} fog={false} /></mesh>
      <Stars radius={90} depth={40} count={2500} factor={4} saturation={0} fade speed={0.6} />
      <mesh position={[-22, 30, -95]}><sphereGeometry args={[3, 32, 16]} /><meshBasicMaterial color={new THREE.Color(1.6, 1.5, 1.25)} toneMapped={false} fog={false} /></mesh>
      <group position-z={-72}>
        {towers.map((t, i) => (
          <group key={i} position-x={t.x}>
            <mesh position-y={t.h / 2}><cylinderGeometry args={[t.r * 0.8, t.r, t.h, 10]} /><meshStandardMaterial color="#1b0812" roughness={1} fog={false} /></mesh>
            <mesh position-y={t.h} scale={[1, 1.2, 1]}><sphereGeometry args={[t.r * 0.9, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#1b0812" roughness={1} fog={false} /></mesh>
            {[0.3, 0.55, 0.8].map((k) => <mesh key={k} position={[0, t.h * k, t.r * 0.9]}><planeGeometry args={[0.35, 0.6]} /><meshBasicMaterial color={new THREE.Color(1.8, 0.9, 0.3)} toneMapped={false} fog={false} /></mesh>)}
          </group>
        ))}
      </group>
    </group>
  );
}

const FW_COL = ["#ffcf5a", "#ff4d6d", "#7cf0ff", "#b388ff", "#ff9a3c", "#ffffff", "#6dff9e"];
function Fireworks() {
  const N = 240;
  const bursts = useMemo(() => [...Array(7)].map(() => {
    const g = new THREE.BufferGeometry(), pos = new Float32Array(N * 3);
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({ map: glow, size: 0.55, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.visible = false;
    return { pts, pos, vel: new Float32Array(N * 3), age: 99 };
  }), []);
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

/* ---------- the whole world ---------- */
export default function World({ guest, low }) {
  return (
    <>
      <color attach="background" args={["#12020a"]} />
      <fog attach="fog" args={["#1a030b", 10, 55]} />
      <ambientLight intensity={0.22} color="#ffd2b0" />
      <hemisphereLight args={["#3a4a8a", "#3a0a14", 0.5]} />
      <directionalLight position={[-10, 20, -30]} intensity={0.6} color="#9fb3ff" />
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={1.8} color="#ffd8a0" position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[20, 20, 1]} />
        <Lightformer form="rect" intensity={1.3} color="#ff8040" position={[-8, 2, 0]} rotation-y={Math.PI / 2} scale={[20, 4, 1]} />
        <Lightformer form="rect" intensity={1.3} color="#ffb070" position={[8, 2, 0]} rotation-y={-Math.PI / 2} scale={[20, 4, 1]} />
        <Lightformer form="ring" intensity={2.5} color="#fff0d0" position={[0, 3, 6]} scale={3} />
      </Environment>
      <Rig />
      <Envelope guest={guest} />
      <Gate />
      <Corridor low={low} />
      <Mandap />
      <Sky />
      <Fireworks />
      <Petals count={low ? 140 : 260} />
      <EffectComposer multisampling={low ? 0 : 4}>
        <Bloom mipmapBlur intensity={1.15} luminanceThreshold={1} luminanceSmoothing={0.3} />
        <Vignette offset={0.22} darkness={0.78} />
        <Noise opacity={0.028} />
      </EffectComposer>
    </>
  );
}
