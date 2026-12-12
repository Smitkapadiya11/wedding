import { Suspense, useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import World from "./World";
import { S, updateT } from "./store";
import { W, faith, tr, num, fmtDate, fmtEvDate, fmtDay, fmtTime, guestFromHash, slug, calLink, waLink, mapLink } from "./config";
import { STR } from "./i18n";
import { startMusic, stopMusic, chime } from "./audio";
import Lenis from "lenis";
import { Mandala, Lotus, Diya, Divider, Corners } from "./Vectors";

const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } } };
const isTouch = typeof matchMedia !== "undefined" && matchMedia("(pointer: coarse)").matches;

function useCountdown(iso) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  const s = Math.floor((new Date(iso) - now) / 1000);
  if (s <= 0) return null;
  return [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60];
}
function useReveal(dep) {
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add("in")), { threshold: 0.12 });
    document.querySelectorAll(".rv:not(.in)").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [dep]);
}

export default function App() {
  const [lang, setLang] = useState(() => store.get("kk-lang") || W.defaultLang || "gu");
  const [guest, setGuest] = useState(guestFromHash());
  const [started, setStarted] = useState(false);
  const [sound, setSound] = useState(false);
  const [low, setLow] = useState(() => innerWidth < 760 || isTouch || (navigator.hardwareConcurrency || 8) <= 4);
  const [chap, setChap] = useState(0);
  const [fr, setFr] = useState(0);
  const [paused, setPaused] = useState(false);
  const bar = useRef(), chips = useRef();
  const s = STR[lang];

  useEffect(() => { document.documentElement.lang = lang === "gu" ? "gu" : "en"; document.body.dataset.lang = lang; store.set("kk-lang", lang); }, [lang]);

  useEffect(() => {
    const fonts = ["48px Shrikhand", "500 32px 'Hind Vadodara'", "600 32px 'Hind Vadodara'", "700 32px Rasa", "48px 'Great Vibes'"];
    Promise.race([Promise.all(fonts.map((f) => document.fonts.load(f, "શુભ લગ્ન Aa").catch(() => null))), new Promise((r) => setTimeout(r, 3500))]).catch(() => null).finally(() => setFr((v) => v + 1));
    document.fonts.ready?.then(() => setTimeout(() => setFr((v) => v + 1), 300)).catch(() => null);
    const onScroll = () => updateT();
    const onMove = (e) => { if (e.pointerType === "mouse") { S.px = (e.clientX / innerWidth - 0.5) * 2; S.py = (e.clientY / innerHeight - 0.5) * 2; } };
    const onHash = () => setGuest(guestFromHash());
    addEventListener("scroll", onScroll, { passive: true }); addEventListener("resize", onScroll); addEventListener("pointermove", onMove); addEventListener("hashchange", onHash);
    let raf, buzzed = 0, ks = null;
    const tick = () => {
      if (bar.current) bar.current.style.transform = `scaleX(${Math.min(1, S.ts / 6)})`;
      if (!ks || !ks.length) ks = [...document.querySelectorAll("[data-k]")].map((el) => +el.dataset.k);
      const y = innerHeight * 0.45; let c = 0;
      document.querySelectorAll("[data-nav]").forEach((el, i) => { if (el.getBoundingClientRect().top <= y) c = i; });
      setChap((p) => (p === c ? p : c));
      // while a solid page fills the screen the 3D is hidden — stop rendering so reading stays smooth
      let covered = false;
      document.querySelectorAll(".page").forEach((el) => { const r = el.getBoundingClientRect(); if (r.top <= 0 && r.bottom >= innerHeight) covered = true; });
      setPaused((p) => (p === covered ? p : covered));
      if (buzzed === 0 && S.ts > 0.25) { buzzed = 1; navigator.vibrate?.(28); }
      if (buzzed === 1 && S.ts > 1.45) { buzzed = 2; navigator.vibrate?.([14, 50, 14]); }
      raf = requestAnimationFrame(tick);
    };
    tick(); updateT();
    return () => { removeEventListener("scroll", onScroll); removeEventListener("resize", onScroll); removeEventListener("pointermove", onMove); removeEventListener("hashchange", onHash); cancelAnimationFrame(raf); };
  }, []);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ lerp: 0.08, smoothWheel: true, wheelMultiplier: 0.9, touchMultiplier: 1.2 });
    window.__lenis = lenis; let id;
    const raf = (t) => { lenis.raf(t); id = requestAnimationFrame(raf); }; id = requestAnimationFrame(raf);
    return () => { cancelAnimationFrame(id); lenis.destroy(); window.__lenis = null; };
  }, []);
  useEffect(() => { chips.current?.querySelector(".on")?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" }); }, [chap]);
  useReveal(lang + started);

  const enableGyro = async () => {
    if (!isTouch || typeof DeviceOrientationEvent === "undefined") return;
    try { if (DeviceOrientationEvent.requestPermission) { const r = await DeviceOrientationEvent.requestPermission(); if (r !== "granted") return; } } catch { return; }
    addEventListener("deviceorientation", (e) => { if (e.gamma == null) return; S.px = Math.max(-1, Math.min(1, e.gamma / 25)); S.py = Math.max(-1, Math.min(1, (e.beta - 45) / 25)); });
  };
  const enter = (music) => {
    setStarted(true); S.started = true; window.__lenis ? window.__lenis.scrollTo(0, { immediate: true }) : scrollTo(0, 0); enableGyro();
    if (music) { startMusic(); chime(); setSound(true); }
  };
  const toggle = () => { if (sound) stopMusic(); else startMusic(); setSound(!sound); };
  const go = (i) => { const el = document.querySelectorAll("[data-nav]")[i]; if (!el) return; if (window.__lenis) window.__lenis.scrollTo(el, { duration: 1.8 }); else el.scrollIntoView({ behavior: "smooth" }); };
  const LangBtn = ({ cls = "" }) => (
    <button className={"lang " + cls} onClick={() => setLang(lang === "gu" ? "en" : "gu")} aria-label="Change language">
      <span className={lang === "gu" ? "on" : ""}>ગુજરાતી</span><span className={lang === "en" ? "on" : ""}>EN</span>
    </button>
  );

  return (
    <>
      <div className="gl" aria-hidden="true">
        <Canvas frameloop={paused ? "never" : "always"} flat shadows="soft" dpr={low ? [1, 1.5] : [1, 1.75]} gl={{ antialias: false, powerPreference: "high-performance", stencil: false }} camera={{ position: [0, 1.35, 4.4], fov: 42, near: 0.1, far: 220 }}>
          <PerformanceMonitor onDecline={() => setLow(true)} />
          <Suspense fallback={null}><World guest={guest} low={low} lang={lang} fr={fr} /></Suspense>
        </Canvas>
      </div>

      <div className="bar"><i ref={bar} /></div>
      {started && (
        <>
          <div className="top"><LangBtn /><button className="snd" aria-pressed={sound} onClick={toggle}><span className={"eq" + (sound ? " play" : "")}><i /><i /><i /></span>{sound ? s.music_on : s.music_off}</button></div>
          <nav className="dots" aria-label="Chapters">{s.chapters.map((c, i) => <button key={i} className={chap === i ? "on" : ""} onClick={() => go(i)} aria-label={c}><span>{c}</span></button>)}</nav>
          <nav className="chips" ref={chips} aria-label="Chapters">{s.chapters.map((c, i) => <button key={i} className={chap === i ? "on" : ""} onClick={() => go(i)}>{c}</button>)}</nav>
        </>
      )}

      {!started && <Splash guest={guest} s={s} lang={lang} onEnter={enter} LangBtn={LangBtn} />}
      <Overlay guest={guest} s={s} lang={lang} go={go} />
    </>
  );
}

function Garland() {
  return (
    <svg className="garland" viewBox="0 0 400 70" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 6 Q100 46 200 10 Q300 46 400 6" fill="none" stroke="#3d8b2f" strokeWidth="2" />
      {[...Array(41)].map((_, i) => { const x = i * 10, t = (x % 200) / 200, y = 6 + Math.sin(t * Math.PI) * 30; return <circle key={i} cx={x} cy={y} r="4" fill={["#f48fb1", "#fff", "#f06292", "#ffd54f"][i % 4]} />; })}
      {[40, 120, 160, 240, 280, 360].map((x, i) => <g key={i}><line x1={x} y1="10" x2={x} y2="44" stroke="#8a6a1a" strokeWidth="1" /><path d={`M${x - 6} 52 q6 -14 12 0 z`} fill="#d9a441" /><circle cx={x} cy="53" r="2" fill="#a8742a" /></g>)}
    </svg>
  );
}

function Splash({ guest, s, lang, onEnter, LangBtn }) {
  const [opening, setOpening] = useState(false);
  const open = (music) => { if (opening) return; setOpening(true); if (music) startMusic(); setTimeout(() => onEnter(music), 1500); };
  return (
    <div className={"splash" + (opening ? " opening" : "")} role="dialog" aria-label="Welcome">
      <div className="door l" /><div className="door r" />
      <Garland />
      <div className="petals" aria-hidden="true">{[...Array(16)].map((_, i) => <i key={i} style={{ "--x": `${(i * 37) % 100}%`, "--d": `${7 + (i % 5)}s`, "--del": `${-i * 0.7}s` }} />)}</div>
      <div className="burst" aria-hidden="true">{[...Array(36)].map((_, i) => <i key={i} style={{ "--a": `${(i / 36) * 360}deg`, "--r": `${38 + (i % 5) * 9}vmax`, "--t": `${0.9 + (i % 4) * 0.15}s` }} />)}</div>
      <LangBtn cls="corner" />
      <div className="splash-in">
        <Mandala className="bg" />
        <Lotus className="top" />
        <p className="inv">{tr(W.invocations, lang)[1]}</p>
        <p className="title">{tr(W.title, lang)}</p>
        <h1 className="couple-names"><span>{tr(W.prefix.groom, lang)} {tr(W.groom, lang)}</span><em>{s.sang}</em><span>{tr(W.prefix.bride, lang)} {tr(W.bride, lang)}</span></h1>
        <Divider className="on" />
        <p className="date">{fmtDate(W.weddingDate, lang)}</p>
        <p className="dear">{guest ? s.dear(guest) : s.invited}</p>
        <div className="row c">
          <button className="btn" onClick={() => open(true)}>{s.open_music}</button>
          <button className="ghost" onClick={() => open(false)}>{s.open_quiet}</button>
        </div>
        <p className="tiny">{s.hint}</p>
      </div>
      <Diya className="dl" /><Diya className="dr" />
    </div>
  );
}

const MapA = ({ q, label }) => <a className="map" href={mapLink(q)} target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z" fill="currentColor" /></svg>{label}</a>;

function Overlay({ guest, s, lang, go }) {
  const cd = useCountdown(W.dateISO);
  const [r, setR] = useState({ name: guest || "", count: "2", go: "yes", note: "" });
  const [gname, setGname] = useState("");
  const [copied, setCopied] = useState("");
  const set = (k) => (e) => setR({ ...r, [k]: e.target.value });
  const base = W.shareURL || location.href.split("#")[0];
  const gs = slug(gname), glink = gs ? `${base}#${encodeURIComponent(gs)}` : base;
  const Gm = tr(W.groom, lang), Bd = tr(W.bride, lang), date = fmtDate(W.weddingDate, lang);
  const pg = tr(W.prefix.groom, lang), pb = tr(W.prefix.bride, lang);
  const greet = tr(faith().greet, lang), family = tr(W.familyName, lang);
  const inviteText = s.inviteMsg({ greet, guest: gname.trim(), groom: Gm, bride: Bd, date, venue: `${tr(W.venue, lang)}, ${tr(W.venueAddr, lang)}`, url: glink, family });
  const rsvpText = s.rsvpMsg({ greet, name: r.name, yes: r.go === "yes" ? s.yes : s.no, count: r.go === "yes" ? num(r.count, lang) : "", groom: Gm, bride: Bd, note: r.note });
  const copy = async (t) => { try { await navigator.clipboard.writeText(t); setCopied(s.copied); } catch { setCopied(s.copyFail); } setTimeout(() => setCopied(""), 2400); };
  const wedding = W.events[W.events.length - 1];
  const Couple = ({ cls = "" }) => (
    <h1 className={"couple-names " + cls}><span>{pg} {Gm}</span><em>{s.sang}</em><span>{pb} {Bd}</span></h1>
  );

  return (
    <main>
      {/* 1 — opening scene over the 3D envelope */}
      <section data-k="0" data-nav className="scene hero">
        <div className="scene-title">
          <p className="inv">{tr(W.invocations, lang)[0]}</p>
          <p className="title">{tr(W.title, lang)}</p>
          <Couple />
          <p className="date">{date}</p>
        </div>
        <button className="seal-btn" onClick={() => go(1)} aria-label={s.tapSeal}><span className="ring" /><span className="ring r2" /><b>{tr(W.initials, lang)}</b><small>{s.tapSeal}</small></button>
        <p className="cue">{s.cue} ↓</p>
      </section>
      <section data-k="1" className="scene short" aria-hidden="true" />

      {/* 2 — the kankotri page */}
      <section data-k="1.35" data-nav className="page">
        <div className="sheet rv">
          <Corners />
          <p className="inv">{tr(W.invocations, lang)[1]}</p>
          <p className="title">{tr(W.title, lang)}</p>
          <Couple cls="sm" />
          <p className="date">{date}</p>
          <p className="tithi">{tr(W.tithi, lang)}</p>
          <Divider />
          <h2>{s.parinay_h}</h2>
          <p className="prose">{tr(W.parinay, lang)}</p>
          <div className="pair">
            <div><h3>{pg} {Gm}</h3><p>{s.son(tr(W.groomParents, lang))}</p><p className="muted">{s.of(tr(W.groomCity, lang))}</p></div>
            <div><h3>{pb} {Bd}</h3><p>{s.daughter(tr(W.brideParents, lang))}</p><p className="muted">{s.of(tr(W.brideCity, lang))}</p></div>
          </div>
          <Divider />
          <h2>{s.nimantrak}</h2>
          <ul className="names-list">{tr(W.nimantrak, lang).map((n, i) => <li key={i}>{n}</li>)}</ul>
        </div>
      </section>

      {/* 3 — walk through the palace corridor */}
      <section data-k="2" className="scene tall">
        <div className="scene-title sticky"><p className="eyebrow">{s.events_h}</p><p className="scene-sub">{s.events_p}</p></div>
      </section>

      {/* 4 — the ceremonies page */}
      <section data-k="2.75" data-nav className="page">
        <div className="sheet wide rv">
          <Corners />
          <h2 className="big-h">{s.events_h}</h2>
          <Divider />
          <ol className="timeline">
            {W.events.map((e, i) => (
              <li key={i} className="ev rv">
                <div className="ev-date"><b>{num(String(+e.date.slice(8)), lang)}</b><span>{fmtDay(e.date, lang).split(",")[0]}</span></div>
                <div className="ev-body">
                  <h3>{tr(e.n, lang)}</h3>
                  <p className="when">{fmtEvDate(e, lang)}</p>
                  <p className="time">{fmtTime(e.from, lang)}</p>
                  {e.p && <p className="prose sm">{tr(e.p, lang)}</p>}
                  <p className="vn">{tr(e.venue, lang)}</p>
                  {e.dress && <p className="dress">{s.dress}: {tr(e.dress, lang)}</p>}
                  <div className="ev-links"><MapA q={e.map} label={s.map} /><a className="link" href={calLink(e, lang)} target="_blank" rel="noopener">＋ {s.cal}</a></div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 5 — the chori, the wedding moment */}
      <section data-k="3" data-nav className="scene">
        <div className="moment rv">
          {cd ? (<>
            <p className="eyebrow">{s.day_h}</p>
            <div className="cd" role="timer" aria-label="Countdown">{cd.map((v, i) => <div key={i}><b>{num(String(v).padStart(2, "0"), lang)}</b><span>{s.units[i]}</span></div>)}</div>
          </>) : (<>
            <p className="moment-h">{s.done_h} 🙏</p>
            <p>{s.done_p}</p>
          </>)}
          <p className="when">{fmtEvDate(wedding, lang)} · {fmtTime(wedding.from, lang)}</p>
        </div>
      </section>

      {/* 6 — venue page */}
      <section data-k="3.6" data-nav className="page">
        <div className="sheet rv">
          <Corners />
          <p className="eyebrow">{s.lagna_sthal}</p>
          <h2 className="big-h">{tr(W.venue, lang)}</h2>
          <p className="lead">{tr(W.venueAddr, lang)}</p>
          <div className="row c"><a className="btn" href={mapLink(W.mapQuery)} target="_blank" rel="noopener">{s.maps}</a><a className="ghost" href={calLink(wedding, lang)} target="_blank" rel="noopener">{s.save}</a></div>
          <Divider />
          <p className="eyebrow">{s.aangnu}</p>
          <h3 className="home-name">{tr(W.home.name, lang)}</h3>
          <p className="lead">{tr(W.home.addr, lang)}</p>
          <p className="phones">{W.home.phones.map((p) => <a key={p} href={`tel:+91${p.replace(/\s/g, "")}`}>📞 {p}</a>)}</p>
          <div className="row c"><MapA q={W.home.map} label={s.map} /></div>
        </div>
      </section>

      {/* 7 — family page */}
      <section data-k="4.2" data-nav className="page">
        <div className="sheet wide rv">
          <Corners />
          <h2 className="big-h">{s.family_h}</h2>
          <Divider />
          <div className="fam-grid">
            {W.families.map((f, i) => (
              <div key={i} className={f.wide ? "fg wide" : "fg"}><h3>{tr(f.h, lang)}</h3><ul>{tr(f, lang).map((x, j) => <li key={j}>{x}</li>)}</ul></div>
            ))}
          </div>
          <div className="farmaish"><h3>{tr(W.farmaish.h, lang)}</h3><p>“{tr(W.farmaish.text, lang)}”</p><p className="by">— {tr(W.farmaish.by, lang)}</p></div>
        </div>
      </section>

      {/* 8 — reply page */}
      <section data-k="4.8" data-nav className="page">
        <form className="sheet rv" onSubmit={(e) => e.preventDefault()}>
          <Corners />
          <h2 className="big-h">{s.rsvp_h}</h2>
          <Divider />
          <p className="prose">{tr(W.closing, lang)}</p>
          <p className="ok">{tr(W.okNote, lang)}</p>
          <label>{s.name}<input id="r-name" value={r.name} onChange={set("name")} placeholder={s.name_ph} autoComplete="name" /></label>
          <div className="seg" role="radiogroup" aria-label={s.rsvp_h}>
            {[["yes", s.yes], ["no", s.no]].map(([v, l]) => <button type="button" key={v} role="radio" aria-checked={r.go === v} className={r.go === v ? "on" : ""} onClick={() => setR({ ...r, go: v })}>{l}</button>)}
          </div>
          {r.go === "yes" && <label>{s.guests}<select id="r-count" value={r.count} onChange={set("count")}>{["1", "2", "3", "4", "5", "6", "7", "8"].map((v) => <option key={v} value={v}>{num(v, lang)}</option>)}</select></label>}
          <label>{s.blessing}<input id="r-note" value={r.note} onChange={set("note")} placeholder={s.blessing_ph} /></label>
          <a className="btn wide wa" href={waLink(rsvpText, W.hostPhone)} target="_blank" rel="noopener">{s.send}</a>
        </form>
      </section>

      {/* 9 — finale under the fireworks */}
      <section data-k="6" data-nav className="scene finale">
        <div className="moment rv">
          <p className="eyebrow">{s.aashirvad_h}</p>
          <p>{tr(W.aashirvad, lang)}</p>
          <p className="fam-name">॥ {family} ॥</p>
        </div>
        <form className="sheet share rv" onSubmit={(e) => e.preventDefault()}>
          <Corners />
          <h2>{s.share_h}</h2>
          <p className="muted">{s.share_p}</p>
          <label>{s.gname}<input id="g-name" value={gname} onChange={(e) => setGname(e.target.value)} placeholder={s.gname_ph} /></label>
          <div className="out" aria-live="polite">{decodeURIComponent(glink)}</div>
          <div className="row c">
            <a className="btn wa" href={waLink(inviteText)} target="_blank" rel="noopener">{s.share}</a>
            <button type="button" className="ghost" onClick={() => copy(glink)}>{s.copy}</button>
          </div>
          <p className="muted" aria-live="polite">{copied}</p>
        </form>
        <footer>Crafted by Kapadiya & Sons · <a href="https://www.kapadiya.tech/" target="_blank" rel="noopener">kapadiya.tech</a></footer>
      </section>
    </main>
  );
}
