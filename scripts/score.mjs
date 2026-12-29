/* Composes and renders "Gates of the Pink City", the site's own score, as two takes in the same key, tempo and harmony:
   day (sitar, santoor, full tabla) and night (bansuri, soft strings), so they can cross-fade with the sky.
   Every instrument is modelled in code here; nothing is sampled. Run: node scripts/score.mjs   (needs ffmpeg) */
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const SR = 44100, BEAT = 60 / 84, BARS = 32, N = Math.round(BARS * 4 * BEAT * SR), PRE = 0.5, TAU = Math.PI * 2;
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), hz = m => 440 * 2 ** ((m - 69) / 12), wob = a => (rnd() * 2 - 1) * a;

/* one instrument: a looped stereo track, so tails at the end ring on into the start */
const bus = () => ({ l: new Float32Array(N), r: new Float32Array(N) });
function put(b, sig, beat, vol = 1, pan = 0) { const at = Math.round(beat * BEAT * SR + wob(0.004) * SR) + N, gl = vol * Math.cos((pan + 1) * Math.PI / 4), gr = vol * Math.sin((pan + 1) * Math.PI / 4); for (let i = 0; i < sig.length; i++) { const j = (at + i) % N; b.l[j] += sig[i] * gl; b.r[j] += sig[i] * gr; } }
const peak = s => { let m = 1e-9; for (const v of s) m = Math.max(m, Math.abs(v)); for (let i = 0; i < s.length; i++) s[i] /= m; return s; };

/* a plucked string: buzz bends the string against its bridge, as on a sitar or tanpura; from slides into the note */
function pluck(f, sec, { ring = 3, dark = 0.4, soft = 0.4, spot = 0.13, buzz = 0, from = 0, slide = 0.09, vib = 0 } = {}) {
  const n = Math.round(sec * SR), out = new Float32Array(n), size = Math.ceil(SR / (f * 0.7)) + 8, line = new Float32Array(size), P = Math.round(SR / f), ex = new Float32Array(P); let lp = 0, prev = 0, w = 0, last = 0;
  for (let i = 0; i < P; i++) { lp += (rnd() * 2 - 1 - lp) * (1 - soft); ex[i] = lp; } const k = Math.round(P * spot), g = 10 ** (-3 / (f * ring));
  for (let i = 0; i < n; i++) {
    const t = i / SR, bend = from ? from * Math.exp(-((t / slide) ** 2)) : 0, sway = vib && t > 0.25 ? vib * Math.sin(TAU * 5.1 * t) * Math.min(1, (t - 0.25) * 4) : 0, d = SR / (f * 2 ** ((bend + sway) / 12)) - dark - buzz * Math.max(0, last) * P * 0.012;
    const p = w - d + size * 2, a = Math.floor(p), q = p - a, x = line[a % size] * (1 - q) + line[(a + 1) % size] * q, y = g * ((1 - dark) * x + dark * prev); prev = x;
    last = y + (i < P ? ex[i] - ex[(i - k + P) % P] * 0.9 : 0); line[w] = last; w = (w + 1) % size; out[i] = last * Math.min(1, (n - i) / 2000);
  }
  return peak(out);
}
/* a bamboo flute playing a whole phrase in one breath, gliding between notes */
function flute(notes, vib = 0.16) {
  const end = notes.at(-1), n = Math.round((end[0] + end[1]) * BEAT * SR + 0.5 * SR), out = new Float32Array(n); let ph = 0, pitch = notes[0][2] - 0.7, amp = 0, k = 0, b1 = 0, b2 = 0, age = 0;
  for (let i = 0; i < n; i++) {
    const beat = i / SR / BEAT; while (k + 1 < notes.length && beat >= notes[k + 1][0]) { k++; age = 0; } age += 1 / SR; const on = beat < notes[k][0] + notes[k][1] - 0.06; pitch += (notes[k][2] - pitch) * 0.00055; amp += ((on ? 0.8 + 0.2 * Math.sin(Math.min(1, age / 0.7) * Math.PI) : 0) - amp) * (on ? 0.0006 : 0.00022);
    const v = vib * Math.min(1, Math.max(0, age - 0.28) * 2.6), f = hz(pitch + v * Math.sin(TAU * 5 * i / SR)); ph += TAU * f / SR;
    const w = 2 * Math.sin(Math.PI * Math.min(f * 2, 9000) / SR), air = (rnd() * 2 - 1); b1 += w * b2; b2 += w * (air - b1 - 0.35 * b2);
    out[i] = amp * (Math.sin(ph) + 0.3 * amp * Math.sin(2 * ph + 0.4) + 0.13 * amp * Math.sin(3 * ph) + 0.03 * Math.sin(4 * ph) + b2 * (0.045 + 0.12 * Math.exp(-age * 16)));
  }
  return out;
}
/* bowed strings: a few slightly detuned saws, filtered soft, with a slow swell */
function bows(m, beats, cut = 1500) {
  const n = Math.round((beats * BEAT + 1.2) * SR), out = new Float32Array(n), hold = beats * BEAT; for (let v = 0; v < 5; v++) { const f = hz(m + (v - 2) * 0.055 + wob(0.02)), dt = f / SR; let p = rnd(); const r = 4.6 + rnd(), z = rnd() * TAU; for (let i = 0; i < n; i++) { p += dt * (1 + 0.0022 * Math.sin(TAU * r * i / SR + z)); if (p >= 1) p -= 1; let s = 2 * p - 1; if (p < dt) { const x = p / dt; s -= x + x - x * x - 1; } else if (p > 1 - dt) { const x = (p - 1) / dt; s -= x * x + x + x + 1; } out[i] += s * 0.2; } }
  let a = 0, b = 0; for (let i = 0; i < n; i++) { const t = i / SR, e = Math.min(1, t / 0.55) ** 1.4 * (t > hold ? Math.exp(-(t - hold) * 4.5) : 1) * Math.min(1, (n - i) / 3000), c = 1 - Math.exp(-TAU * cut * (0.55 + 0.45 * e) / SR); a += (out[i] - a) * c; b += (a - b) * c; out[i] = b * e; }
  return out;
}
/* struck things: a list of [ratio, loudness, ring time] over a base pitch, with an optional pitch fall and a click */
function strike(f, modes, { fall = 0, fallT = 0.05, click = 0, clickHz = 3000, sec = 0 } = {}) {
  const n = Math.round((sec || Math.max(...modes.map(m => m[2])) * 1.6) * SR), out = new Float32Array(n);
  for (const [r, a, d] of modes) { let ph = 0; for (let i = 0; i < n; i++) { const t = i / SR; ph += TAU * f * r * (1 + fall * Math.exp(-t / fallT)) / SR; out[i] += a * Math.sin(ph) * Math.exp(-t * 5 / d) * Math.min(1, t / 0.0012); } }
  if (click) { let lp = 0; const c = 1 - Math.exp(-TAU * clickHz / SR); for (let i = 0; i < SR * 0.03; i++) { lp += (rnd() * 2 - 1 - lp) * c; out[i] += lp * click * Math.exp(-i / SR / 0.006); } }
  for (let i = 1; i <= 400; i++) out[n - i] *= i / 400; return out;
}
const hits = {
  na: strike(293.7, [[1, 0.2, 0.25], [2, 1, 0.75], [3.01, 0.6, 0.5], [4.02, 0.28, 0.3], [5.05, 0.16, 0.2]], { click: 0.7, clickHz: 5200 }),
  tin: strike(293.7, [[1, 1, 0.8], [2.01, 0.45, 0.5], [3.02, 0.16, 0.3]], { click: 0.3, clickHz: 2600 }),
  te: strike(240, [[1, 0.5, 0.1], [2.3, 0.4, 0.07], [3.7, 0.2, 0.05]], { click: 1, clickHz: 2200 }),
  ge: strike(74, [[1, 1, 0.95], [2, 0.32, 0.45], [3.1, 0.1, 0.2]], { fall: 0.55, fallT: 0.07, click: 0.25, clickHz: 700 }),
  gee: strike(92, [[1, 1, 1.0], [2, 0.3, 0.5]], { fall: -0.28, fallT: 0.13, click: 0.2, clickHz: 700 }),
  jin: strike(2640, [[1, 0.6, 1.5], [1.006, 0.6, 1.4], [1.51, 0.35, 0.9], [2.24, 0.3, 0.6], [2.83, 0.2, 0.4]]),
  bell: strike(587.3, [[1, 1, 3.4], [2.76, 0.3, 1.4], [5.4, 0.1, 0.6]]),
};
const shake = (() => { const n = Math.round(0.09 * SR), o = new Float32Array(n); let lp = 0; for (let i = 0; i < n; i++) { const x = rnd() * 2 - 1; lp += (x - lp) * 0.55; o[i] = (x - lp) * Math.sin(Math.PI * Math.min(1, i / n * 1.6) ** 0.7) * Math.exp(-i / SR * 34); } return peak(o); })();

/* ---- the music: D major with the flattened seventh of Rajasthani folk turning up in the third section ---- */
const D = [50, 57, 62, 66], G = [43, 59, 62, 67], Bm = [47, 59, 62, 66], A = [45, 57, 61, 64], Em = [52, 59, 64, 67], DF = [54, 57, 62, 69], C = [48, 60, 64, 67], As = [45, 57, 62, 64];
const a8 = [D, D, G, D, Bm, G, A, D], chords = [...a8, G, D, Em, A, G, DF, [52, 59, 64, 69], D, Bm, A, G, D, Em, G, C, As, ...a8];
const line = s => { let t = 0; return s.split(/[\s|]+/).filter(Boolean).flatMap(x => { const [m, d] = x.split(':'); const e = [t, +d, +m]; t += +d; return m === 'r' ? [] : [e]; }); };
const tuneA = line('69:1.5 71:.5 69:1 66:1 | 67:.5 66:.5 64:1 62:2 | 67:1 69:.5 71:.5 74:2 | 71:.5 69:.5 66:1 69:2 | 71:1.5 73:.5 74:1 71:1 | 71:.5 69:.5 67:1 71:2 | 69:1 67:.5 66:.5 64:1 66:.5 64:.5 | 62:3 r:1');
const tuneB = line('74:1.5 76:.5 74:1 71:1 | 69:.5 71:.5 69:1 66:2 | 67:1 69:.5 67:.5 64:2 | 69:1 71:.5 73:.5 76:2 | 79:1 78:.5 76:.5 74:1 71:1 | 74:.5 71:.5 69:1 66:2 | 64:.5 66:.5 67:1 69:1 64:1 | 62:3 r:1');
const tuneC = line('78:1.5 76:.5 74:2 | 73:.5 74:.5 73:1 69:2 | 71:1 69:.5 67:.5 71:2 | 69:1.5 67:.5 66:2 | 67:1 69:.5 71:.5 76:2 | 74:1 71:1 67:2 | 72:1.5 71:.5 67:1 64:1 | 69:3 r:1');
/* a gentle line underneath, for the last section */
const under = line('66:2 62:2 | 64:2 57:2 | 62:2 67:2 | 66:4 | 66:2 71:2 | 67:4 | 64:2 61:2 | 57:3 r:1');

const sitar = (b, tune, bar, v = 1) => tune.forEach(([t, d, m], i) => { const long = d >= 1.5, step = i ? Math.max(-2, Math.min(2, tune[i - 1][2] - m)) : -2; put(b, pluck(hz(m), Math.min(3.4, d * BEAT + 1), { ring: 4.2, dark: 0.22, soft: 0.25, spot: 0.09, buzz: 0.8, from: long || d === 1 ? step : 0, slide: 0.075, vib: long ? 0.22 : 0 }), bar * 4 + t, v * (long ? 1 : 0.82), -0.12); if (long) for (const x of [0.5, 1]) if (x < d) put(b, pluck(hz(74), 1.2, { ring: 2.4, dark: 0.2, soft: 0.2, buzz: 0.6 }), bar * 4 + t + x, v * 0.2, 0.2); });
const santoor = (b, bar, pat, v) => pat.forEach(([t, i, up = 12], n) => { const c = chords[bar], m = c[1 + (i % 3)] + up; for (const d of [-0.035, 0.035]) put(b, pluck(hz(m + d), 1.9, { ring: 3.4, dark: 0.1, soft: 0.3, spot: 0.22 }), bar * 4 + t, v * (n % 4 ? 0.62 : 0.85), d * 12 + (i - 1) * 0.25); });
const sing = (b, tune, bar, v = 1, vib) => { let cut = [[]]; tune.forEach((n, i) => { cut.at(-1).push(n); if (n[1] >= 2 && i < tune.length - 1) cut.push([]); }); cut.filter(p => p.length).forEach(p => put(b, flute(p.map(([t, d, m]) => [t - p[0][0], d, m]), vib), bar * 4 + p[0][0], v, 0.14)); };

function base(night) {
  const tan = bus(), pad = bus(), low = bus();
  for (let k = 0; k < BARS * 2; k++) [[0, 45], [0.5, 50], [1, 50], [1.5, 38]].forEach(([t, m], i) => put(tan, pluck(hz(m), 5, { ring: 7, dark: 0.18, soft: 0.45, spot: 0.3, buzz: 1 }), k * 2 + t, i === 3 ? 0.9 : 0.6, [-0.5, 0.3, 0.5, -0.1][i]));
  chords.forEach((c, i) => { const s = Math.floor(i / 8), v = [0.7, 0.9, 1.1, 1][s]; c.slice(1).forEach((m, j) => put(pad, bows(m, 4, night ? 950 : 1500), i * 4, v, (j - 1) * 0.55)); if (s === 2 || s === 3) put(pad, bows(c[3] + 12, 4, 1700), i * 4, 0.42, 0.35);
    const r = c[0] > 50 ? c[0] - 12 : c[0]; const beats = night ? [[0, 0], [2.5, 7]] : [[0, 0], [1.5, 0], [2, 7], [3, 0]]; beats.forEach(([t, u]) => put(low, pluck(hz(r + (u && r + u <= 50 ? u : 0)), 1.5, { ring: 1.7, dark: 0.5, soft: 0.8, spot: 0.25 }), i * 4 + t, t ? 0.7 : 1)); });
  return { tan, pad, low };
}
/* keherwa, eight half-beats to the bar, with a run-in at the end of every eighth bar */
function drums(b, bar, night) {
  const full = [[0, 'na', 1], [0, 'ge', 1], [0.5, 'te', 0.45], [1, 'na', 0.75], [1.5, 'tin', 0.55], [1.75, 'te', 0.25], [2, 'na', 0.7], [2.5, 'te', 0.5], [2.5, 'gee', 0.55], [3, 'tin', 0.75], [3, 'ge', 0.8], [3.5, 'na', 0.7], [3.75, 'te', 0.3]], calm = [[0, 'tin', 0.8], [0, 'ge', 0.8], [1, 'na', 0.35], [1.5, 'tin', 0.4], [2.5, 'gee', 0.45], [3, 'tin', 0.55], [3.5, 'te', 0.22]];
  let p = night ? calm : full; if (!night && bar % 8 === 7) p = [[0, 'na', 1], [0, 'ge', 1], [0.5, 'te', 0.5], [1, 'na', 0.7], ...[1.5, 2.25, 3].flatMap(t => [[t, 'na', 0.8], [t + 0.25, 'te', 0.5], [t + 0.5, 'na', 0.95], [t + 0.5, 'ge', 0.9]])];
  p.forEach(([t, h, v]) => put(b, hits[h], bar * 4 + t, v * (0.92 + wob(0.08)), h[0] === 'g' ? -0.15 : 0.15));
}
const roll = [[0, 0], [0.5, 1], [1, 2], [1.5, 1], [2, 0, 24], [2.5, 2], [3, 1], [3.5, 2]], few = [[0.5, 0], [1.5, 1], [2.5, 2], [3, 1, 24]];
const day = () => { const x = base(false), lead = bus(), fl = bus(), san = bus(), tab = bus(), jin = bus(); sitar(lead, tuneA, 0); sing(fl, tuneB, 8); sitar(lead, tuneC, 16, 0.95); sitar(lead, tuneA, 24); sing(fl, under, 24, 0.55);
  for (let i = 0; i < BARS; i++) { if (i >= 4) santoor(san, i, i < 8 ? few : roll, i < 8 ? 0.7 : 1); if (i >= 2) drums(tab, i, false); if (i >= 8) for (const t of [1, 3]) put(jin, hits.jin, i * 4 + t, 0.8, 0.4); for (let e = 0; e < 8; e++) if (i >= 4) put(jin, shake, i * 4 + e / 2, e % 2 ? 0.7 : 0.35, -0.4); }
  return mix([[lead, -19, 0.2], [fl, -20.5, 0.34], [san, -27, 0.3], [tab, -21.5, 0.13], [jin, -37, 0.3], [x.tan, -30, 0.25], [x.pad, -28, 0.35], [x.low, -23.5, 0.03]]); };
const night = () => { const x = base(true), fl = bus(), san = bus(), tab = bus(), bl = bus(), lead = bus(); sing(fl, tuneA, 0, 1, 0.2); sitar(lead, tuneB, 8, 0.8); sing(fl, tuneC, 16, 1, 0.2); sing(fl, tuneA, 24, 0.95, 0.2);
  for (let i = 0; i < BARS; i++) { if (i >= 2) santoor(san, i, few, 0.9); if (i >= 8) drums(tab, i, true); if (i % 4 === 0) put(bl, hits.bell, i * 4, 0.7, 0.4); if (i % 8 === 6) put(bl, hits.bell, i * 4 + 2, 0.4, -0.5); }
  return mix([[fl, -19.5, 0.45], [lead, -21.5, 0.35], [san, -27.5, 0.45], [tab, -25, 0.2], [bl, -33, 0.5], [x.tan, -28, 0.32], [x.pad, -24.5, 0.42], [x.low, -24.5, 0.04]]); };

/* each instrument is set to a loudness measured only while it plays, then shares one courtyard-sized echo */
function mix(parts) {
  const l = new Float32Array(N), r = new Float32Array(N), sl = new Float32Array(N), sr = new Float32Array(N);
  for (const [b, db, send] of parts) { let e = 0, c = 0; for (let i = 0; i < N; i += 4410) { let s = 0; for (let j = i; j < i + 4410 && j < N; j++) s += b.l[j] ** 2 + b.r[j] ** 2; s /= 8820; if (s > 1e-7) { e += s; c++; } } const g = 10 ** (db / 20) / Math.sqrt(e / Math.max(1, c)); for (let i = 0; i < N; i++) { const x = b.l[i] * g, y = b.r[i] * g; l[i] += x; r[i] += y; sl[i] += x * send; sr[i] += y * send; } }
  const len = [1487, 1601, 1867, 2053, 2251, 2399, 2617, 2903], z = len.map(n => new Float32Array(n)), at = len.map(() => 0), lp = len.map(() => 0), T = 2.3, g = len.map(n => 10 ** (-3 * n / SR / T)), pre = Math.round(0.022 * SR); let hl = 0, hr = 0;
  for (let i = -Math.round(4 * SR); i < N; i++) { const j = (i - pre + N * 2) % N, o = z.map((q, k) => q[at[k]]), sum = o.reduce((a, b) => a + b, 0) / 4; let wl = 0, wr = 0; o.forEach((v, k) => { lp[k] += (v - sum - lp[k]) * 0.42; z[k][at[k]] = lp[k] * g[k] + (k % 2 ? sr[j] : sl[j]) * 0.5; at[k] = (at[k] + 1) % len[k]; if (k % 2) wr += v * (k & 2 ? -1 : 1); else wl += v * (k & 2 ? -1 : 1); });
    hl += (wl - hl) * 0.02; hr += (wr - hr) * 0.02; if (i >= 0) { l[i] += (wl - hl) * 0.9; r[i] += (wr - hr) * 0.9; } }
  return [l, r];
}
const out = process.argv[2] || new URL('../public/music/', import.meta.url).pathname.replace(/%20/g, ' '), tmp = mkdtempSync(join(tmpdir(), 'score-'));
for (const [name, make] of [['day', day], ['night', night]].filter(x => !process.argv[3] || x[0] === process.argv[3])) {
  const [l, r] = make(); let e = 0; for (let i = 0; i < N; i++) e += l[i] ** 2 + r[i] ** 2; const g = 10 ** (-19.5 / 20) / Math.sqrt(e / N / 2), lim = x => { const a = Math.abs(x); return a < 0.5 ? x : Math.sign(x) * (0.5 + 0.28 * Math.tanh((a - 0.5) / 0.28)); };
  /* the file starts half a second early and runs half a second long, so any player's padding still loops without a gap */
  const pad = Math.round(PRE * SR), total = N + pad * 2, f = new Float32Array(total * 2); for (let i = 0; i < total; i++) { const j = (i - pad + N) % N; f[i * 2] = lim(l[j] * g); f[i * 2 + 1] = lim(r[j] * g); }
  const raw = join(tmp, name + '.f32'); writeFileSync(raw, Buffer.from(f.buffer)); execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(SR), '-ac', '2', '-i', raw, '-af', 'highpass=f=32', '-c:a', 'libmp3lame', '-b:a', '96k', join(out, name + '.mp3')]); console.log(name, (N / SR).toFixed(3) + ' s loop');
}
