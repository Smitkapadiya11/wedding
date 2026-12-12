import { Suspense, useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import World from "./World";
import { S, updateT } from "./store";
import { W, faith, tr, num, fmtDate, fmtDay, fmtTime, guestFromHash, slug, calLink, waLink } from "./config";
import { STR } from "./i18n";
import { startMusic, stopMusic, chime } from "./audio";

const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } } };
const isTouch = typeof matchMedia !== "undefined" && matchMedia("(pointer: coarse)").matches;

function useCountdown(iso) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  const s = Math.max(0, Math.floor((new Date(iso) - now) / 1000));
  return [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60];
}

function useReveal(dep) {
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add("in")), { threshold: 0.15 });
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
    let raf, buzzed = 0;
    const tick = () => {
      if (bar.current) bar.current.style.transform = `scaleX(${Math.min(1, S.ts / 6)})`;
      const c = Math.round(S.ts); setChap((p) => (p === c ? p : c));
      if (buzzed === 0 && S.ts > 0.25) { buzzed = 1; navigator.vibrate?.(28); }
      if (buzzed === 1 && S.ts > 1.45) { buzzed = 2; navigator.vibrate?.([14, 50, 14]); }
      raf = requestAnimationFrame(tick);
    };
    tick(); updateT();
    return () => { removeEventListener("scroll", onScroll); removeEventListener("resize", onScroll); removeEventListener("pointermove", onMove); removeEventListener("hashchange", onHash); cancelAnimationFrame(raf); };
  }, []);

  useEffect(() => { chips.current?.querySelector(".on")?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" }); }, [chap]);
  useReveal(lang + started);

  const enableGyro = async () => {
    if (!isTouch || typeof DeviceOrientationEvent === "undefined") return;
    try { if (DeviceOrientationEvent.requestPermission) { const r = await DeviceOrientationEvent.requestPermission(); if (r !== "granted") return; } } catch { return; }
    addEventListener("deviceorientation", (e) => {
      if (e.gamma == null) return;
      S.px = Math.max(-1, Math.min(1, e.gamma / 25)); S.py = Math.max(-1, Math.min(1, (e.beta - 45) / 25));
    });
  };
  const enter = (music) => {
    setStarted(true); S.started = true; scrollTo(0, 0); enableGyro();
    if (music) { startMusic(); setTimeout(chime, 400); setSound(true); }
  };
  const toggle = () => { if (sound) stopMusic(); else startMusic(); setSound(!sound); };
  const go = (i) => document.querySelectorAll("[data-k]")[i]?.scrollIntoView({ behavior: "smooth" });
  const LangBtn = ({ cls = "" }) => (
    <button className={"lang " + cls} onClick={() => setLang(lang === "gu" ? "en" : "gu")} aria-label="Change language">
      <span className={lang === "gu" ? "on" : ""}>ગુજરાતી</span><span className={lang === "en" ? "on" : ""}>EN</span>
    </button>
  );

  return (
    <>
      <div className="gl" aria-hidden="true">
        <Canvas dpr={low ? [1, 1.4] : [1, 1.75]} gl={{ antialias: false, powerPreference: "high-performance" }} camera={{ position: [0, 1.35, 4.4], fov: 42, near: 0.1, far: 220 }}>
          <PerformanceMonitor onDecline={() => setLow(true)} />
          <Suspense fallback={null}><World guest={guest} low={low} lang={lang} fr={fr} /></Suspense>
        </Canvas>
      </div>

      <div className="bar"><i ref={bar} /></div>
      {started && (
        <>
          <div className="top"><LangBtn /><button className="snd" aria-pressed={sound} onClick={toggle}><span className={"eq" + (sound ? " play" : "")}><i /><i /><i /></span>{sound ? s.music_on : s.music_off}</button></div>
          <nav className="dots" aria-label="Chapters">
            {s.chapters.map((c, i) => <button key={i} className={chap === i ? "on" : ""} onClick={() => go(i)} aria-label={c}><span>{c}</span></button>)}
          </nav>
          <nav className="chips" ref={chips} aria-label="Chapters">
            {s.chapters.map((c, i) => <button key={i} className={chap === i ? "on" : ""} onClick={() => go(i)}>{c}</button>)}
          </nav>
        </>
      )}

      {!started && <Splash guest={guest} s={s} lang={lang} onEnter={enter} LangBtn={LangBtn} />}
      <Overlay guest={guest} s={s} lang={lang} go={go} />
    </>
  );
}

function Toran() {
  return (
    <svg className="toran" viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true">
      <rect x="0" y="0" width="400" height="10" fill="#c8102e" />
      {[...Array(40)].map((_, i) => <circle key={"d" + i} cx={5 + i * 10} cy="5" r="1.6" fill="#ffe08a" />)}
      {[...Array(20)].map((_, i) => i % 2 ? (
        <path key={i} d={`M${i * 20 + 10} 10 q6 18 0 40 q-6 -22 0 -40z`} fill="#2f8a22" />
      ) : (
        <g key={i}><path d={`M${i * 20} 10 h20 l-10 26z`} fill={["#ffc21a", "#c8102e", "#1e8f4e", "#ff6a00"][(i / 2) % 4]} /><circle cx={i * 20 + 10} cy="20" r="3" fill="#eef4ff" /></g>
      ))}
    </svg>
  );
}

function Splash({ guest, s, lang, onEnter, LangBtn }) {
  return (
    <div className="splash" role="dialog" aria-label="Welcome">
      <Toran />
      <div className="petals" aria-hidden="true">{[...Array(14)].map((_, i) => <i key={i} style={{ "--x": `${(i * 37) % 100}%`, "--d": `${6 + (i % 5)}s`, "--del": `${-i * 0.7}s` }} />)}</div>
      <LangBtn cls="corner" />
      <div className="splash-in">
        <p className="inv">{tr(faith().invocation, lang)}</p>
        <p className="kicker">{s.shubh}</p>
        <p className="dear">{guest ? s.dear(guest) : s.invited}</p>
        <h1 className="names"><span className="shine">{tr(W.bride, lang)}</span><em>{lang === "gu" ? "સંગ" : "&"}</em><span className="shine">{tr(W.groom, lang)}</span></h1>
        <p className="sub">{fmtDate(W.weddingDate, lang)} · {tr(W.city, lang)}</p>
        <div className="row c">
          <button className="btn" onClick={() => onEnter(true)}>{s.open_music}</button>
          <button className="ghost" onClick={() => onEnter(false)}>{s.open_quiet}</button>
        </div>
        <p className="tiny">{s.hint}</p>
      </div>
    </div>
  );
}

function Overlay({ guest, s, lang, go }) {
  const [d, h, m, sec] = useCountdown(W.dateISO);
  const [r, setR] = useState({ name: guest || "", count: "2", go: "yes", ev: "all", note: "" });
  const [gname, setGname] = useState("");
  const [copied, setCopied] = useState("");
  const set = (k) => (e) => setR({ ...r, [k]: e.target.value });
  const base = W.shareURL || location.href.split("#")[0];
  const gs = slug(gname), glink = gs ? `${base}#${encodeURIComponent(gs)}` : base;
  const B = tr(W.bride, lang), G = tr(W.groom, lang), date = fmtDate(W.weddingDate, lang);
  const inviteText = s.inviteMsg({ greet: tr(faith().greet, lang), guest: gname.trim(), bride: B, groom: G, date, venue: `${tr(W.venue, lang)}, ${tr(W.city, lang)}`, url: glink });
  const rsvpText = s.rsvpMsg({ ...r, go: r.go === "yes" ? s.yes : s.no, ev: r.ev === "all" ? s.all : tr(W.events[+r.ev].n, lang) }, B, G);
  const copy = async (t) => { try { await navigator.clipboard.writeText(t); setCopied(s.copied); } catch { setCopied(s.copyFail); } setTimeout(() => setCopied(""), 2400); };

  return (
    <main>
      <section data-k="0" className="sec hero">
        <div className="hero-in">
          <p className="inv">{tr(faith().invocation, lang)}</p>
          <h1 className="names big"><span className="shine">{B}</span><em>{lang === "gu" ? "સંગ" : "&"}</em><span className="shine">{G}</span></h1>
          <p className="sub">{s.weds} · {date}</p>
        </div>
        <button className="seal-btn" onClick={() => go(1)} aria-label={s.tapSeal}><span className="ring" /><span className="ring r2" /><b>{tr(W.initials, lang)}</b><small>{s.tapSeal}</small></button>
        <p className="cue">{s.cue} ↓</p>
      </section>

      <section data-k="1" className="sec">
        <div className="panel left rv">
          <p className="eyebrow">{s.shubh}</p>
          <h2>{s.blessing_h}</h2>
          <p>{s.invite_p}</p>
          <div className="couple">
            <div><small>{s.chiBride}</small><h3 className="nm">{B}</h3><p>{s.daughter(tr(W.brideParents, lang))}</p></div>
            <div><small>{s.chiGroom}</small><h3 className="nm">{G}</h3><p>{s.son(tr(W.groomParents, lang))}</p></div>
          </div>
          <details className="fam">
            <summary>{s.family_more}</summary>
            <h4>{s.darshan_h}</h4><ul>{tr(W.darshan, lang).map((x, i) => <li key={i}>{x}</li>)}</ul>
            <h4>{s.swagat_h}</h4><ul>{tr(W.swagat, lang).map((x, i) => <li key={i}>{x}</li>)}</ul>
            <h4>{s.tahuko_h}</h4><p className="tahuko">“{tr(W.tahuko, lang)}”</p>
          </details>
          {W.sample && <p className="tiny">{s.sample}</p>}
        </div>
      </section>

      <section data-k="2" className="sec events">
        <div className="ev-head panel rv"><h2>{s.events_h}</h2><p>{s.events_p}</p></div>
        {W.events.map((e, i) => (
          <article key={i} className={"panel ev rv " + (i % 2 ? "right" : "left")}>
            <span className="when">{fmtDay(e.date, lang)} · {fmtTime(e.from, lang)} – {fmtTime(e.to, lang)}</span>
            <h3 className="nm">{tr(e.n, lang)}</h3>
            <p>{tr(e.p, lang)}</p>
            <p className="dress"><b>{s.dress}:</b> {tr(e.dress, lang)}</p>
            <a className="link" href={calLink(e, lang)} target="_blank" rel="noopener">＋ {s.cal}</a>
          </article>
        ))}
      </section>

      <section data-k="3" className="sec day">
        <div className="panel center rv">
          <h2>{s.day_h}</h2>
          <div className="cd" role="timer" aria-label="Countdown">
            {[d, h, m, sec].map((v, i) => <div key={i}><b>{num(String(v).padStart(2, "0"), lang)}</b><span>{s.units[i]}</span></div>)}
          </div>
          <p>{s.day_p(date)}</p>
        </div>
      </section>

      <section data-k="4" className="sec">
        <div className="panel left rv">
          <p className="eyebrow">{tr(W.city, lang)}</p>
          <h2>{tr(W.venue, lang)}</h2>
          <p>{tr(W.venueAddr, lang)}</p>
          <div className="row">
            <a className="btn" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(W.mapQuery)}`} target="_blank" rel="noopener">{s.maps}</a>
            <a className="ghost" href={calLink(W.events.find((e) => e.date === W.weddingDate) || W.events[0], lang)} target="_blank" rel="noopener">{s.save}</a>
          </div>
          <ul className="facts">{s.facts.map((f, i) => <li key={i}>{f}</li>)}</ul>
        </div>
      </section>

      <section data-k="5" className="sec">
        <form className="panel right rv" onSubmit={(e) => e.preventDefault()}>
          <h2>{s.rsvp_h}</h2>
          <label>{s.name}<input id="r-name" value={r.name} onChange={set("name")} placeholder={s.name_ph} autoComplete="name" /></label>
          <div className="seg" role="radiogroup" aria-label={s.response}>
            {[["yes", s.yes], ["no", s.no]].map(([v, l]) => <button type="button" key={v} role="radio" aria-checked={r.go === v} className={r.go === v ? "on" : ""} onClick={() => setR({ ...r, go: v })}>{l}</button>)}
          </div>
          <div className="row nomt">
            <label className="f1">{s.guests}<select id="r-count" value={r.count} onChange={set("count")}>{["1", "2", "3", "4", "5", "6+"].map((v) => <option key={v} value={v}>{num(v, lang)}</option>)}</select></label>
            <label className="f2">{s.evs}<select id="r-ev" value={r.ev} onChange={set("ev")}><option value="all">{s.all}</option>{W.events.map((e, i) => <option key={i} value={i}>{tr(e.n, lang)}</option>)}</select></label>
          </div>
          <label>{s.blessing}<input id="r-note" value={r.note} onChange={set("note")} placeholder={s.blessing_ph} /></label>
          <a className="btn wide wa" href={waLink(rsvpText, W.hostPhone)} target="_blank" rel="noopener">{s.send}</a>
        </form>
      </section>

      <section data-k="6" className="sec finale">
        <form className="panel center rv" onSubmit={(e) => e.preventDefault()}>
          <h2>{s.share_h}</h2>
          <p>{s.share_p}</p>
          <label>{s.gname}<input id="g-name" value={gname} onChange={(e) => setGname(e.target.value)} placeholder={s.gname_ph} /></label>
          <div className="out" aria-live="polite">{decodeURIComponent(glink)}</div>
          <div className="row c">
            <a className="btn wa" href={waLink(inviteText)} target="_blank" rel="noopener">{s.share}</a>
            <button type="button" className="ghost" onClick={() => copy(glink)}>{s.copy}</button>
          </div>
          <p className="tiny" aria-live="polite">{copied}</p>
        </form>
        <footer>{s.footer} · Crafted by Kapadiya & Sons · <a href="https://www.kapadiya.tech/" target="_blank" rel="noopener">kapadiya.tech</a></footer>
      </section>
    </main>
  );
}
