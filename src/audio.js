// Procedural music: tanpura drone + sitar-like Raag Yaman phrase (Karplus–Strong synthesis). No audio files.
let ctx, master, bus, timer, step = 0, nextAt = 0, on = false;
const buffers = {};

function pluck(freq, dur, decay, bright) {
  const sr = ctx.sampleRate, n = Math.floor(sr * dur), b = ctx.createBuffer(1, n, sr), y = b.getChannelData(0);
  const p = Math.max(2, Math.round(sr / freq));
  for (let i = 0; i < n; i++) {
    if (i < p) y[i] = (Math.random() * 2 - 1) * (0.6 + bright * 0.4);
    else y[i] = decay * (0.5 * (y[i - p] + y[i - p + 1]));
  }
  // gentle "jawari" buzz
  for (let i = 0; i < n; i++) y[i] = Math.tanh(y[i] * (1 + bright * 1.5)) * 0.8;
  return b;
}
function impulse(sec) {
  const sr = ctx.sampleRate, n = sr * sec, b = ctx.createBuffer(2, n, sr);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); }
  return b;
}
const SA = 220, R = { S: 1, R: 9 / 8, G: 5 / 4, M: 45 / 32, P: 3 / 2, D: 5 / 3, N: 15 / 8 };
const freq = (s) => { const low = s.endsWith("."), high = s.endsWith("'"); return SA * R[s[0]] * (low ? 0.5 : high ? 2 : 1); };
const PHRASE = "N. R G R S - N. D. N. R S - - G M D N D P - M G R G R S - - S S' N D P M G - R G M P - G R S - - -".split(" ");
const TANPURA = [110 * 1.5, 220, 220, 110];

function play(buf, at, gain, pan = 0) {
  const s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner();
  s.buffer = buf; g.gain.value = gain; p.pan.value = pan;
  s.connect(g).connect(p).connect(bus); s.start(at);
}
// Dhol — garba rhythm: deep "dha" and bright "ta" strokes.
let noiseBuf;
function dhol(at, kind, gain) {
  if (kind === "D") {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(110, at); o.frequency.exponentialRampToValueAtTime(48, at + 0.25);
    g.gain.setValueAtTime(gain, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.4);
    o.connect(g).connect(bus); o.start(at); o.stop(at + 0.45);
  } else {
    if (!noiseBuf) { noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    n.buffer = noiseBuf; f.type = "bandpass"; f.frequency.value = 2200; f.Q.value = 1.2;
    g.gain.setValueAtTime(gain * 0.7, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.09);
    n.connect(f).connect(g).connect(bus); n.start(at); n.stop(at + 0.12);
  }
}
const TAAL = ["D", "-", "T", "D", "T", "-", "D", "T"];

function schedule() {
  const beat = 0.42;
  while (nextAt < ctx.currentTime + 0.6) {
    const note = PHRASE[step % PHRASE.length];
    if (note !== "-") {
      if (!buffers[note]) buffers[note] = pluck(freq(note), 2.6, 0.996, 0.6);
      play(buffers[note], nextAt, 0.55, Math.sin(step) * 0.2);
    }
    if (step % 2 === 0) {
      const tf = TANPURA[(step / 2) % 4], key = "t" + tf;
      if (!buffers[key]) buffers[key] = pluck(tf, 5, 0.9994, 0.9);
      play(buffers[key], nextAt, 0.32, -0.3 + ((step / 2) % 4) * 0.2);
    }
    const tk = TAAL[step % TAAL.length];
    if (tk !== "-" && step >= 16) dhol(nextAt, tk, tk === "D" ? 0.55 : 0.35);
    step++; nextAt += beat;
  }
}
export function startMusic() {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
      bus = ctx.createGain(); const dry = ctx.createGain(), wet = ctx.createGain(), conv = ctx.createConvolver();
      conv.buffer = impulse(3); dry.gain.value = 0.75; wet.gain.value = 0.45;
      bus.connect(dry).connect(master); bus.connect(conv).connect(wet).connect(master);
    }
    ctx.resume(); on = true; nextAt = ctx.currentTime + 0.1;
    master.gain.cancelScheduledValues(ctx.currentTime); master.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 1.5);
    clearInterval(timer); timer = setInterval(schedule, 150); schedule();
  } catch (e) { /* audio unavailable */ }
}
export function stopMusic() {
  if (!ctx || !on) return; on = false;
  master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.8);
  setTimeout(() => { if (!on) clearInterval(timer); }, 900);
}
export function chime() {
  if (!ctx) return;
  ["S'", "G", "P", "S'"].forEach((n, i) => { const k = "c" + n; if (!buffers[k]) buffers[k] = pluck(freq(n) * 2, 2, 0.997, 0.2); play(buffers[k], ctx.currentTime + i * 0.12, 0.4); });
}
