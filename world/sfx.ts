import { state, clamp } from './state';
/* Sounds of the ride, synthesised live from what the world is doing. Off until the visitor turns sound on. */
let ctx: AudioContext | null = null, out: GainNode, timer: ReturnType<typeof setInterval> | undefined;
let engine: { a: OscillatorNode; b: OscillatorNode; f: BiquadFilterNode; g: GainNode }, creak: { f: BiquadFilterNode; g: GainNode }, burner: GainNode, last = { gate: 0, ring: 0, council: 0, bell: 0 };
function noise(c: AudioContext) { const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); let v = 0; for (let i = 0; i < d.length; i++) { v = v * 0.96 + (Math.random() * 2 - 1) * 0.2; d[i] = v; } const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.start(); return s; }
/* a struck bell: a few inharmonic partials that die away */
function bell(hz: number, vol: number, len = 1.6) { if (!ctx) return; const t = ctx.currentTime; [1, 2.01, 2.76, 5.4].forEach((m, i) => { const o = ctx!.createOscillator(), g = ctx!.createGain(); o.frequency.value = hz * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol / (i * 1.7 + 1), t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + len / (i * 0.6 + 1)); o.connect(g).connect(out); o.start(t); o.stop(t + len); }); }
function thud() { if (!ctx) return; const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.3); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5); o.connect(g).connect(out); o.start(t); o.stop(t + 0.5); }
function init() {
  const c = (ctx = new AudioContext()); out = c.createGain(); out.gain.value = 0; const lim = c.createDynamicsCompressor(); out.connect(lim).connect(c.destination);
  const f = c.createBiquadFilter(), g = c.createGain(), a = c.createOscillator(), b = c.createOscillator(); a.type = 'sawtooth'; b.type = 'square'; f.type = 'lowpass'; f.frequency.value = 180; g.gain.value = 0; a.connect(f); b.connect(f); f.connect(g).connect(out); a.start(); b.start(); engine = { a, b, f, g };
  const n = noise(c), cf = c.createBiquadFilter(), cg = c.createGain(); cf.type = 'bandpass'; cf.Q.value = 14; cg.gain.value = 0; n.connect(cf).connect(cg).connect(out); creak = { f: cf, g: cg };
  const bf = c.createBiquadFilter(); burner = c.createGain(); burner.gain.value = 0; bf.type = 'lowpass'; bf.frequency.value = 900; n.connect(bf).connect(burner).connect(out);
}
function tick() {
  if (!ctx) return; const t = ctx.currentTime, set = (p: AudioParam, v: number, k = 0.09) => p.setTargetAtTime(v, t, k), v = clamp(state.speed / 14);
  const hz = 34 + v * 46 + Math.sin(t * 7) * 1.2; set(engine.a.frequency, hz); set(engine.b.frequency, hz * 0.5); set(engine.f.frequency, 130 + v * 420); set(engine.g.gain, state.lift > 0.1 ? 0 : 0.035 + v * 0.13);
  const turn = Math.min(1, Math.abs(state.gate - last.gate) * 26); set(creak.f.frequency, 260 + state.gate * 340 + Math.sin(t * 31) * 90, 0.03); set(creak.g.gain, turn * 1.5, 0.05); if (state.gate > 0.985 && last.gate <= 0.985) thud(); last.gate = state.gate;
  if (state.bells > 0.25 && t - last.bell > 0.42) { last.bell = t; bell([1180, 1320, 990][Math.floor(Math.random() * 3)], 0.05 * state.bells, 0.9); }
  if (state.ring > 0.6 && last.ring <= 0.6) bell([392, 494, 587][Math.floor(Math.random() * 3)], 0.17, 2.6); last.ring = state.ring;
  if (state.council === 4 && last.council !== 4) bell(659, 0.12, 2); last.council = state.council;
  set(burner.gain, state.lift * (0.35 + 0.65 * clamp(Math.sin((performance.now() / 1000) * 0.8) * 1.4 + 0.3)) * 1.5, 0.15);
}
export const Sfx = {
  on: false,
  play() { if (!ctx) init(); void ctx!.resume(); this.on = true; last.gate = state.gate; out.gain.setTargetAtTime(0.55, ctx!.currentTime, 0.2); clearInterval(timer); timer = setInterval(tick, 50); },
  stop() { this.on = false; if (!ctx) return; out.gain.setTargetAtTime(0, ctx.currentTime, 0.08); clearInterval(timer); setTimeout(() => { if (!this.on) void ctx?.suspend(); }, 500); },
};
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!ctx || !Sfx.on) return; void (document.hidden ? ctx.suspend() : ctx.resume()); });
