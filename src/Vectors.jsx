// Hand-built vector ornaments, animated with CSS (stroke drawing, blooming, flicker).
const P = Math.PI;

// A mandala that draws itself ring by ring in gold line-work.
export function Mandala({ size = 560, className = "" }) {
  const c = 50, rings = [
    { r: 9, n: 8, len: 6, w: 3.2 }, { r: 15, n: 12, len: 7, w: 3.4 }, { r: 23, n: 16, len: 8, w: 3.6 },
    { r: 32, n: 24, len: 8.5, w: 3.2 }, { r: 41, n: 32, len: 7.5, w: 2.6 },
  ];
  const petal = (r, a, len, w) => {
    const x0 = c + Math.cos(a) * r, y0 = c + Math.sin(a) * r, x1 = c + Math.cos(a) * (r + len), y1 = c + Math.sin(a) * (r + len);
    const nx = -Math.sin(a) * w, ny = Math.cos(a) * w, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    return `M${x0.toFixed(2)} ${y0.toFixed(2)} Q${(mx + nx).toFixed(2)} ${(my + ny).toFixed(2)} ${x1.toFixed(2)} ${y1.toFixed(2)} Q${(mx - nx).toFixed(2)} ${(my - ny).toFixed(2)} ${x0.toFixed(2)} ${y0.toFixed(2)}Z`;
  };
  return (
    <svg className={"mandala " + className} viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
      {rings.map((g, i) => (
        <g key={i} style={{ "--d": `${0.15 + i * 0.28}s` }}>
          <circle cx={c} cy={c} r={g.r} pathLength="1" />
          {[...Array(g.n)].map((_, k) => <path key={k} d={petal(g.r, (k / g.n) * 2 * P + (i % 2 ? P / g.n : 0), g.len, g.w)} pathLength="1" />)}
          {[...Array(g.n)].map((_, k) => { const a = (k / g.n) * 2 * P + (i % 2 ? P / g.n : 0); return <circle key={"d" + k} className="dot" cx={c + Math.cos(a) * (g.r + g.len + 1.4)} cy={c + Math.sin(a) * (g.r + g.len + 1.4)} r="0.45" />; })}
        </g>
      ))}
      <circle cx={c} cy={c} r="3" className="core" />
    </svg>
  );
}

// A lotus that blooms petal by petal.
export function Lotus({ size = 120, className = "" }) {
  const petals = [-60, -35, -12, 12, 35, 60];
  return (
    <svg className={"lotus " + className} viewBox="0 0 120 80" width={size} height={size * 0.66} aria-hidden="true">
      <defs>
        <linearGradient id="lp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffd1df" /><stop offset="1" stopColor="#e2557f" /></linearGradient>
        <linearGradient id="lp2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff0f5" /><stop offset="1" stopColor="#f48fb1" /></linearGradient>
      </defs>
      {petals.map((a, i) => <path key={i} style={{ "--a": `${a}deg`, "--i": i }} d="M60 70 C48 52 50 30 60 12 C70 30 72 52 60 70Z" fill={Math.abs(a) > 30 ? "url(#lp)" : "url(#lp2)"} stroke="#c2185b" strokeWidth="0.6" />)}
      <path className="lc" d="M60 70 C52 54 54 34 60 20 C66 34 68 54 60 70Z" fill="url(#lp2)" stroke="#c2185b" strokeWidth="0.6" />
      <ellipse cx="60" cy="71" rx="26" ry="4" fill="#3d8b2f" opacity=".85" />
    </svg>
  );
}

// Brass diya with a living flame.
export function Diya({ size = 70, className = "" }) {
  return (
    <svg className={"vdiya " + className} viewBox="0 0 80 80" width={size} height={size} aria-hidden="true">
      <defs>
        <radialGradient id="fl" cx="50%" cy="70%" r="60%"><stop offset="0" stopColor="#fff7c2" /><stop offset=".45" stopColor="#ffc531" /><stop offset="1" stopColor="#ff6a00" stopOpacity="0" /></radialGradient>
        <linearGradient id="br" x1="0" x2="1"><stop offset="0" stopColor="#8a5a14" /><stop offset=".5" stopColor="#f6cc62" /><stop offset="1" stopColor="#8a5a14" /></linearGradient>
      </defs>
      <circle className="halo" cx="40" cy="34" r="22" fill="url(#fl)" opacity=".55" />
      <path className="flame" d="M40 14 C47 26 47 34 40 40 C33 34 33 26 40 14Z" fill="url(#fl)" />
      <path d="M12 48 Q40 72 68 48 Q62 44 40 46 Q18 44 12 48Z" fill="url(#br)" />
      <path d="M60 47 Q72 42 74 38" stroke="#b7862f" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  );
}

// Gold divider with a centre lotus bud that draws itself.
export function Divider({ className = "" }) {
  return (
    <svg className={"divider " + className} viewBox="0 0 240 24" aria-hidden="true">
      <path pathLength="1" d="M4 12 H96 M144 12 H236" />
      <path pathLength="1" d="M96 12 Q108 2 120 12 Q132 2 144 12 Q132 22 120 12 Q108 22 96 12Z" />
      <circle cx="120" cy="12" r="2.6" className="dot" />
      <circle cx="4" cy="12" r="2" className="dot" /><circle cx="236" cy="12" r="2" className="dot" />
    </svg>
  );
}

// Corner ornament (paisley + vine) used on every panel.
export function Corners() {
  const d = "M2 2 H40 M2 2 V40 M10 10 H30 M10 10 V30 M10 10 Q26 14 30 30 M18 4 Q30 6 34 16 Q36 24 28 24 Q22 22 26 16 M4 18 Q6 30 16 34 Q24 36 24 28 Q22 22 16 26";
  return (
    <>
      {["tl", "tr", "bl", "br"].map((k) => (
        <svg key={k} className={"corner " + k} viewBox="0 0 44 44" aria-hidden="true"><path pathLength="1" d={d} /></svg>
      ))}
    </>
  );
}
