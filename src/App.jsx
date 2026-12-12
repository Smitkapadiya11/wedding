import { Suspense, useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import World from "./World";
import { S, updateT } from "./store";
import { W, fmtDay, fmtTime, guestFromHash, slug, calLink, waLink } from "./config";
import { startMusic, stopMusic, chime } from "./audio";

const CHAPTERS = ["Invitation", "The card", "Celebrations", "The day", "Venue", "RSVP", "Share"];

function useCountdown(iso) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  const s = Math.max(0, Math.floor((new Date(iso) - now) / 1000));
  return [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60];
}

export default function App() {
  const [guest, setGuest] = useState(guestFromHash());
  const [started, setStarted] = useState(false);
  const [sound, setSound] = useState(false);
  const [low, setLow] = useState(() => innerWidth < 700 || (navigator.hardwareConcurrency || 8) <= 4);
  const [chap, setChap] = useState(0);
  const bar = useRef();

  useEffect(() => {
    const onScroll = () => updateT();
    const onMove = (e) => { S.px = (e.clientX / innerWidth - 0.5) * 2; S.py = (e.clientY / innerHeight - 0.5) * 2; };
    const onHash = () => setGuest(guestFromHash());
    addEventListener("scroll", onScroll, { passive: true }); addEventListener("resize", onScroll); addEventListener("pointermove", onMove); addEventListener("hashchange", onHash);
    let raf; const tick = () => { if (bar.current) bar.current.style.transform = `scaleX(${Math.min(1, S.ts / 6)})`; const c = Math.round(S.ts); setChap((p) => (p === c ? p : c)); raf = requestAnimationFrame(tick); }; tick();
    updateT();
    return () => { removeEventListener("scroll", onScroll); removeEventListener("resize", onScroll); removeEventListener("pointermove", onMove); removeEventListener("hashchange", onHash); cancelAnimationFrame(raf); };
  }, []);

  const enter = (music) => {
    setStarted(true); S.started = true; scrollTo(0, 0);
    if (music) { startMusic(); setTimeout(chime, 400); setSound(true); }
  };
  const toggle = () => { if (sound) stopMusic(); else startMusic(); setSound(!sound); };
  const go = (i) => document.querySelectorAll("[data-k]")[i]?.scrollIntoView({ behavior: "smooth" });

  return (
    <>
      <div className="gl" aria-hidden="true">
        <Canvas dpr={[1, low ? 1.25 : 1.75]} gl={{ antialias: false, powerPreference: "high-performance" }} camera={{ position: [0, 1.35, 4.4], fov: 42, near: 0.1, far: 220 }}>
          <PerformanceMonitor onDecline={() => setLow(true)} />
          <Suspense fallback={null}><World guest={guest} low={low} /></Suspense>
        </Canvas>
      </div>

      <div className="bar"><i ref={bar} /></div>
      {started && (
        <>
          <button className="snd" aria-pressed={sound} onClick={toggle}>{sound ? "♫ Music on" : "Music off"}</button>
          <nav className="dots" aria-label="Chapters">
            {CHAPTERS.map((c, i) => <button key={c} className={chap === i ? "on" : ""} onClick={() => go(i)} aria-label={c}><span>{c}</span></button>)}
          </nav>
        </>
      )}

      {!started && <Splash guest={guest} onEnter={enter} />}
      <Overlay guest={guest} />
    </>
  );
}

function Splash({ guest, onEnter }) {
  return (
    <div className="splash" role="dialog" aria-label="Welcome">
      <div className="splash-in">
        <p className="deva">॥ शुभ विवाह ॥</p>
        {guest ? <p className="dear">Dear {guest},</p> : <p className="dear">You are warmly invited</p>}
        <h1 className="script">{W.bride} <em>&</em> {W.groom}</h1>
        <p className="sub">{W.dateText} · {W.city}</p>
        <div className="row c">
          <button className="btn" onClick={() => onEnter(true)}>Open with music</button>
          <button className="ghost" onClick={() => onEnter(false)}>Open quietly</button>
        </div>
        <p className="tiny">Best with sound on · scroll to walk through the celebration</p>
      </div>
    </div>
  );
}

function Overlay({ guest }) {
  const [d, h, m, s] = useCountdown(W.dateISO);
  const [r, setR] = useState({ name: guest || "", count: "2", go: "Joyfully attending", ev: "All events", note: "" });
  const [gname, setGname] = useState("");
  const [copied, setCopied] = useState("");
  const set = (k) => (e) => setR({ ...r, [k]: e.target.value });
  const base = W.shareURL || location.href.split("#")[0];
  const gs = slug(gname), glink = gs ? `${base}#${gs}` : base;
  const invite = (gn, url) => `${gn ? `Dear ${gn},\n\n` : ""}With joy, ${W.families} invite you to the wedding of ${W.bride} & ${W.groom} 💛\n📅 ${W.dateText}\n📍 ${W.venue}, ${W.city}\n\nStep into your 3D invitation ✨\n${url}`;
  const rsvpText = `🙏 RSVP — ${W.bride} & ${W.groom}'s wedding\nName: ${r.name || "—"}\nGuests: ${r.count}\nResponse: ${r.go}\nEvents: ${r.ev}${r.note ? `\nMessage: ${r.note}` : ""}`;
  const copy = async (t) => { try { await navigator.clipboard.writeText(t); setCopied("Link copied"); } catch { setCopied("Press and hold the link to copy"); } setTimeout(() => setCopied(""), 2400); };

  return (
    <main>
      <section data-k="0" className="sec hero">
        <div className="hero-in">
          <p className="deva">॥ श्री गणेशाय नमः ॥</p>
          <h1 className="script big">{W.bride} <em>&</em> {W.groom}</h1>
          <p className="sub">are getting married · {W.dateText}</p>
        </div>
        <p className="cue">Scroll to break the seal ↓</p>
      </section>

      <section data-k="1" className="sec">
        <div className="panel left">
          <h2>With the blessings of our elders</h2>
          <p>{W.families} request the honour of your presence as we celebrate the union of</p>
          <div className="couple">
            <div><h3 className="script">{W.bride}</h3><p>{W.brideFamily}</p></div>
            <div><h3 className="script">{W.groom}</h3><p>{W.groomFamily}</p></div>
          </div>
          {W.sample && <p className="tiny">Sample names, dates and venue — replace with the real details.</p>}
        </div>
      </section>

      <section data-k="2" className="sec events">
        <div className="ev-head panel"><h2>Five days of celebration</h2><p>Walk through the palace — each lantern-lit arch holds an event.</p></div>
        {W.events.map((e, i) => (
          <article key={e.n} className={"panel ev " + (i % 2 ? "right" : "left")}>
            <span className="when">{fmtDay(e.date)} · {fmtTime(e.from)} – {fmtTime(e.to)}</span>
            <h3 className="script">{e.n}</h3>
            <p>{e.p}</p>
            <p><b>Dress code:</b> {e.dress}</p>
            <a className="link" href={calLink(e)} target="_blank" rel="noopener">Add to Google Calendar →</a>
          </article>
        ))}
      </section>

      <section data-k="3" className="sec day">
        <div className="panel center">
          <h2>The pheras begin in</h2>
          <div className="cd" role="timer" aria-label="Countdown to the wedding">
            {[[d, "days"], [h, "hours"], [m, "minutes"], [s, "seconds"]].map(([v, l]) => <div key={l}><b>{String(v).padStart(2, "0")}</b><span>{l}</span></div>)}
          </div>
          <p>{W.dateText} · 6:30 PM under the mandap</p>
        </div>
      </section>

      <section data-k="4" className="sec">
        <div className="panel left">
          <h2>{W.venue}</h2>
          <p>{W.venueAddr}</p>
          <div className="row">
            <a className="btn" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(W.mapQuery)}`} target="_blank" rel="noopener">Open in Google Maps</a>
            <a className="ghost" href={calLink(W.events[3])} target="_blank" rel="noopener">Save the date</a>
          </div>
          <ul className="facts"><li>Valet parking at the main gate</li><li>Guest rooms held nearby — ask the family</li><li>Garba sticks provided at Sangeet</li></ul>
        </div>
      </section>

      <section data-k="5" className="sec">
        <form className="panel right" onSubmit={(e) => e.preventDefault()}>
          <h2>Will you bless us with your presence?</h2>
          <label>Your name<input id="r-name" value={r.name} onChange={set("name")} placeholder="Full name" autoComplete="name" /></label>
          <div className="row">
            <label className="f1">Guests<select id="r-count" value={r.count} onChange={set("count")}>{["1", "2", "3", "4", "5", "6+"].map((v) => <option key={v}>{v}</option>)}</select></label>
            <label className="f2">Response<select id="r-go" value={r.go} onChange={set("go")}><option>Joyfully attending</option><option>Sadly can't make it</option></select></label>
          </div>
          <label>Events<select id="r-ev" value={r.ev} onChange={set("ev")}><option>All events</option>{W.events.map((e) => <option key={e.n}>{e.n}</option>)}</select></label>
          <label>Blessing for the couple (optional)<input id="r-note" value={r.note} onChange={set("note")} placeholder="A few warm words" /></label>
          <a className="btn wide" href={waLink(rsvpText, W.hostPhone)} target="_blank" rel="noopener">Send RSVP on WhatsApp</a>
        </form>
      </section>

      <section data-k="6" className="sec finale">
        <form className="panel center" onSubmit={(e) => e.preventDefault()}>
          <h2>Invite your loved ones</h2>
          <p>Type a guest's name to create their personal invitation — the card and the welcome screen greet them by name.</p>
          <label>Guest name<input id="g-name" value={gname} onChange={(e) => setGname(e.target.value)} placeholder="e.g. Rahul Mehta" /></label>
          <div className="out" aria-live="polite">{glink}</div>
          <div className="row c">
            <a className="btn" href={waLink(invite(gname.trim(), glink))} target="_blank" rel="noopener">Share on WhatsApp</a>
            <button type="button" className="ghost" onClick={() => copy(glink)}>Copy link</button>
          </div>
          <p className="tiny" aria-live="polite">{copied}</p>
        </form>
        <footer>With love from both families · Crafted by Kapadiya & Sons · <a href="https://www.kapadiya.tech/" target="_blank" rel="noopener">kapadiya.tech</a></footer>
      </section>
    </main>
  );
}
