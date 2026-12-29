import { state } from './state';
/* The site's own score plays first: two matching recordings, day and night, that blend as the sky changes (made by scripts/score.mjs).
   After it come the seven tracks from the first version of this site, synthesised live. */
export const Music = (() => {
  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx, master, verb, dly, an, noise, bins, clean, bus = null, timer = null, stopT = null, step = 0, nextT = 0, cur = 0;
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const rnd = (a, b) => a + Math.random() * (b - a);

  function impulse(sec) {
    const len = ctx.sampleRate * sec, b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.8); }
    return b;
  }
  function init() {
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18; comp.ratio.value = 5; comp.attack.value = .004; comp.release.value = .2;
    const lim = ctx.createDynamicsCompressor();   // brick-wall-ish limiter so nothing clips
    lim.threshold.value = -4; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .08;
    an = ctx.createAnalyser(); an.fftSize = 256; an.smoothingTimeConstant = .72; bins = new Uint8Array(an.frequencyBinCount);
    const out = ctx.createGain(); out.gain.value = .8;
    master.connect(comp); comp.connect(lim); clean = ctx.createGain(); clean.gain.value = 0; clean.connect(lim);   // the score is already mixed, so it skips the compressor
 lim.connect(out); out.connect(an); an.connect(ctx.destination);
    verb = ctx.createConvolver(); verb.buffer = impulse(3.8);
    const wet = ctx.createGain(); wet.gain.value = .55; verb.connect(wet); wet.connect(master);
    dly = ctx.createDelay(2);
    const fb = ctx.createGain(); fb.gain.value = .3;
    const dlp = ctx.createBiquadFilter(); dlp.frequency.value = 2400;
    dly.connect(dlp); dlp.connect(fb); fb.connect(dly); dlp.connect(verb); dlp.connect(master);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const nd = noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  }
  // each track plays into its own bus so switching can crossfade cleanly
  function newBus() {
    const B = { dry: ctx.createGain(), wet: ctx.createGain(), del: ctx.createGain(), duck: ctx.createGain(), score: ctx.createGain() };
    B.score.connect(clean);
    B.duck.connect(B.dry); B.dry.connect(master); B.wet.connect(verb); B.del.connect(dly);
    return B;
  }
  function voice(B, freq, t, dur, o) {
    const osc = ctx.createOscillator(); osc.type = o.type; osc.frequency.value = freq; osc.detune.value = o.detune || 0;
    if (o.from) { osc.frequency.setValueAtTime(o.from, t); osc.frequency.exponentialRampToValueAtTime(freq, t + (o.glide || .08)); }
    if (o.vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(o.vib, t + .3); l.connect(lg); lg.connect(osc.frequency); l.start(t); l.stop(t + Math.max(dur, o.attack) + o.release + .1); }
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = o.cutoff; lp.Q.value = .5;
    const g = ctx.createGain(), hold = t + Math.max(dur, o.attack);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.gain, t + o.attack);
    g.gain.setValueAtTime(o.gain, hold); g.gain.exponentialRampToValueAtTime(.0001, hold + o.release);
    osc.connect(lp); lp.connect(g); g.connect(o.duck ? B.duck : B.dry);
    if (o.send) { const s = ctx.createGain(); s.gain.value = o.send; g.connect(s); s.connect(B.wet); }
    if (o.delay) { const s = ctx.createGain(); s.gain.value = o.delay; g.connect(s); s.connect(B.del); }
    osc.start(t); osc.stop(hold + o.release + .05);
  }
  function hit(B, t, o) {
    const s = ctx.createBufferSource(); s.buffer = noise;
    const f = ctx.createBiquadFilter(); f.type = o.type; f.frequency.value = o.freq; f.Q.value = o.q || .7;
    const g = ctx.createGain(); g.gain.setValueAtTime(o.gain, t); g.gain.exponentialRampToValueAtTime(.0001, t + o.decay);
    s.connect(f); f.connect(g); g.connect(B.dry);
    if (o.send) { const w = ctx.createGain(); w.gain.value = o.send; g.connect(w); w.connect(B.wet); }
    s.start(t, Math.random() * .5); s.stop(t + o.decay + .05);
  }
  function kick(B, t, v = 1) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + .13);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.55 * v, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + .42);
    o.connect(g); g.connect(B.dry); o.start(t); o.stop(t + .45);
    B.duck.gain.setValueAtTime(.35, t); B.duck.gain.linearRampToValueAtTime(1, t + .26);   // sidechain pump
  }
  const snare = (B, t, v = 1, send = .35) => {
    hit(B, t, { type: 'bandpass', freq: 1900, q: .8, gain: .3 * v, decay: .2, send });
    voice(B, 190, t, .02, { type: 'triangle', gain: .1 * v, attack: .002, release: .1, cutoff: 2000 });
  };
  const hat = (B, t, v = 1) => hit(B, t, { type: 'highpass', freq: 7500, gain: .065 * v, decay: .045 });
  const ohat = (B, t, v = 1) => hit(B, t, { type: 'highpass', freq: 6500, gain: .055 * v, decay: .22 });
  const clap = (B, t, v = 1, send = .3) => [0, .011, .023].forEach((o, i) =>
    hit(B, t + o, { type: 'bandpass', freq: 1400, q: 1.2, gain: (i === 2 ? .28 : .16) * v, decay: i === 2 ? .16 : .02, send: i === 2 ? send : 0 }));
  function sub808(B, m, t, dur, from) {
    [[0, 'sine', .42], [12, 'triangle', .07]].forEach(([oct, type, lvl]) => {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type;
      o.frequency.setValueAtTime(hz((from ?? m) + oct), t);
      if (from != null) o.frequency.exponentialRampToValueAtTime(hz(m + oct), t + .12);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(lvl, t + .006);
      g.gain.setValueAtTime(lvl, t + dur * .55); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g); g.connect(B.dry); o.start(t); o.stop(t + dur + .05);
    });
  }
  function tabla(B, t, kind, v = 1) {
    if (kind === 'ge') {   // low bayan stroke with a pitch bend
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(115, t); o.frequency.exponentialRampToValueAtTime(72, t + .28);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.32 * v, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + .42);
      o.connect(g); g.connect(B.dry); o.start(t); o.stop(t + .45);
      return;
    }
    if (kind === 'ka') { hit(B, t, { type: 'bandpass', freq: 900, q: 1.5, gain: .1 * v, decay: .04 }); return; }
    const f = kind === 'na' ? 560 : 340, ring = kind === 'na' ? .32 : .16;   // dayan: 'na' rings, 'dha' is shorter
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(f * 1.05, t); o.frequency.exponentialRampToValueAtTime(f, t + .03);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.15 * v, t + .002); g.gain.exponentialRampToValueAtTime(.0001, t + ring);
    o.connect(g); g.connect(B.dry);
    const s = ctx.createGain(); s.gain.value = .25; g.connect(s); s.connect(B.wet);
    o.start(t); o.stop(t + ring + .05);
    hit(B, t, { type: 'bandpass', freq: kind === 'na' ? 3600 : 1900, q: 2, gain: .05 * v, decay: .03 });
  }
  const bell = (B, m, t, v = 1, rel = 1.6) => {
    voice(B, hz(m), t, .02, { type: 'sine', gain: .032 * v, attack: .004, release: rel, cutoff: 6000, send: .55, delay: .35 });
    voice(B, hz(m) * 2.76, t, .01, { type: 'sine', gain: .009 * v, attack: .002, release: rel * .3, cutoff: 9000, send: .4 });
  };

  const level = (v, sec) => { const n = ctx.currentTime; [master, clean].forEach(g => { g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(g.gain.value, n); g.gain.linearRampToValueAtTime(v, n + sec); }); };
  const PRE = .25, LOOP = 32 * 4 * 60 / 84, takes = {};
  // decoded at 32 kHz to keep the memory small on phones; kept once loaded
  const take = name => takes[name] ??= fetch(`/music/${name}.mp3`).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
    .then(b => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 32000).decodeAudioData(b)).catch(e => { delete takes[name]; throw e; });
  const score = {
    name: 'Gates of the Pink City', vol: .95, step: .1, delay: .5,
    start(B) {
      let dead = false, t0 = 0; const on = [], first = state.t > .5 ? 'night' : 'day';
      B.mix = {};
      const add = name => take(name).then(buf => {
        if (dead) return;
        const src = ctx.createBufferSource(), g = ctx.createGain(), n = ctx.currentTime + .05; if (!t0) t0 = n;
        src.buffer = buf; src.loop = true; src.loopStart = PRE; src.loopEnd = PRE + LOOP;
        g.gain.value = 0; src.connect(g); g.connect(B.score); src.start(n, PRE + ((n - t0) % LOOP)); on.push(src); B.mix[name] = g;
      });
      // the version for the current sky plays as soon as it lands; the other joins in step, silent until the sky turns
      add(first).then(() => add(first === 'day' ? 'night' : 'day')).catch(() => { if (!dead && !on.length) { B.failed = true; } });
      return () => { dead = true; on.forEach(s => { try { s.stop(); } catch (e) {} }); };
    },
    play(B, n, t) {
      const k = Math.min(1, Math.max(0, state.t)), both = B.mix.day && B.mix.night, set = (g, v) => g && g.gain.setTargetAtTime(v, ctx.currentTime, .12);
      set(B.mix.day, both ? Math.cos(k * Math.PI / 2) : 1); set(B.mix.night, both ? Math.sin(k * Math.PI / 2) : 1);
    }
  };

  const tracks = [
    { // upbeat synthwave
      name: 'Neon Pulse', vol: 1.25, step: 60 / 104 / 4, delay: 60 / 104 * .75,
      chords: [[45,57,60,64,69],[41,53,57,60,65],[48,55,60,64,67],[43,55,59,62,67]],
      arp: [1,2,3,4,3,2,1,2,3,4,3,2,4,3,2,1],
      play(B, n, t, S) {
        const bar = Math.floor(n / 16), s = n % 16, ch = this.chords[bar % 4];
        const drums = bar >= 2 && bar % 8 !== 7;
        if (drums) {
          if (s % 4 === 0) kick(B, t);
          if (s === 4 || s === 12) snare(B, t, .9);
          hat(B, t, s % 4 === 2 ? 1 : s % 2 ? .25 : .5);
        }
        if (s % 2 === 0) voice(B, hz(ch[0] - 12 + (s % 4 === 2 ? 12 : 0)), t, S * 1.2, { type: 'sawtooth', gain: .07, attack: .005, release: .12, cutoff: 520, send: .04, duck: true });
        if (s === 0) ch.slice(1).forEach(m => [-8, 8].forEach(d =>
          voice(B, hz(m), t, S * 15, { type: 'sawtooth', gain: .011, attack: .35, release: 1.2, cutoff: 1400, send: .6, detune: d, duck: true })));
        voice(B, hz(ch[this.arp[s]] + 12), t, S * .5, { type: 'square', gain: .016, attack: .003, release: .18, cutoff: 2600, send: .3, delay: .35 });
        if (s === 14 && bar % 2) voice(B, hz(ch[4] + 24), t, S, { type: 'sine', gain: .03, attack: .01, release: 1.5, cutoff: 6000, send: .8, delay: .5 });
      }
    },
    { // warm lo-fi with swing and vinyl crackle
      name: 'Lo-fi Sunset', vol: 1.3, step: 60 / 78 / 4, delay: 60 / 78 * .5,
      chords: [[38,53,57,60,64],[43,53,59,64,69],[36,52,55,59,62],[45,55,60,64,67]],
      scale: [69,72,74,76,79,81],
      start(B, t) {
        const src = ctx.createBufferSource(); src.buffer = noise; src.loop = true;
        const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 4000;
        const g = ctx.createGain(); g.gain.value = .006;
        src.connect(f); f.connect(g); g.connect(B.dry); src.start(t);
        return () => { try { src.stop(); } catch (e) {} };
      },
      ep(B, m, t, dur, v) {
        const d = rnd(-5, 5);
        voice(B, hz(m), t, dur, { type: 'sine', gain: .05 * v, attack: .01, release: 1.1, cutoff: 1800, send: .35, detune: d });
        voice(B, hz(m) * 2, t, dur * .4, { type: 'triangle', gain: .012 * v, attack: .005, release: .5, cutoff: 2200, send: .2, detune: d });
      },
      play(B, n, t, S) {
        const bar = Math.floor(n / 16), s = n % 16, ch = this.chords[bar % 4];
        const tt = t + (s % 4 === 2 ? S * .34 : 0);   // swing the off-beats
        if (s === 0) ch.slice(1).forEach((m, i) => this.ep(B, m, t + i * .018, S * 7, 1));
        if (s === 6) ch.slice(1).forEach((m, i) => this.ep(B, m, tt + i * .015, S * 3, .6));
        if (s === 10) this.ep(B, ch[4], tt, S * 2, .5);
        if (s === 0 || s === 8) voice(B, hz(ch[0]), t, S * 5, { type: 'triangle', gain: .14, attack: .01, release: .3, cutoff: 500 });
        if (bar >= 1) {
          if (s === 0 || s === 10) kick(B, tt, .7);
          if (s === 4 || s === 12) snare(B, t, .5, .5);
          if (s % 2 === 0) hat(B, tt, s % 4 ? .7 : .45);
        }
        if ((s === 2 || s === 14) && Math.random() < .4) {
          const m = this.scale[Math.floor(Math.random() * this.scale.length)];
          voice(B, hz(m), tt, S, { type: 'sine', gain: .03, attack: .01, release: 1.2, cutoff: 3000, send: .5, delay: .4 });
        }
        if (Math.random() < .12) hit(B, t + rnd(0, S), { type: 'highpass', freq: 2500, gain: .045, decay: .008 });
      }
    },
    { // calm ambient
      name: 'Midnight Drift', vol: 1, step: .5, delay: .75,
      chords: [[45,57,60,64,67,71],[41,57,60,64,67,69],[48,55,59,64,67,71],[43,55,59,62,64,71]],
      play(B, n, t) {
        const ch = this.chords[Math.floor(n / 16) % 4], s = n % 16, k = [0,3,6,8,10,13].indexOf(s);
        if (s === 0) {
          voice(B, hz(ch[0]), t, 7, { type: 'sine', gain: .14, attack: 1.2, release: 2, cutoff: 300, send: .15 });
          ch.slice(1).forEach(m => [-7, 7].forEach(d => voice(B, hz(m), t, 6.5, { type: 'sawtooth', gain: .011, attack: 2.6, release: 3.2, cutoff: 750, send: .7, detune: d })));
        }
        if (k > -1) voice(B, hz(ch[[2,4,5,3,4,2][k]] + 12), t, .04, { type: 'triangle', gain: .05, attack: .008, release: 1.3, cutoff: 2600, send: .55, delay: 1 });
        if (n % 32 === 20) voice(B, hz(ch[5] + 24), t, .05, { type: 'sine', gain: .022, attack: .02, release: 2.6, cutoff: 5000, send: .9, delay: 1 });
      }
    },
    { // driving electro-house
      name: 'Quantum Drive', vol: 1.15, step: 60 / 122 / 4, delay: 60 / 122 * .75,
      chords: [[38,53,57,62,64],[34,53,58,62,65],[41,53,57,60,64],[36,52,55,60,64]],
      hook: [[0,69],[3,72],[6,74],[8,72],[11,69],[14,67]],
      play(B, n, t, S) {
        const bar = Math.floor(n / 16), s = n % 16, ch = this.chords[bar % 4];
        const full = bar >= 2 && bar % 16 !== 15;
        if (full) {
          if (s % 4 === 0) kick(B, t, 1.05);
          if (s === 4 || s === 12) clap(B, t, .9);
          if (s % 4 === 2) ohat(B, t, .9); else hat(B, t, s % 2 ? .35 : .5);
          if (s % 4 === 2) voice(B, hz(ch[0]), t, S * .9, { type: 'sawtooth', gain: .075, attack: .004, release: .08, cutoff: 650, send: .03, duck: true });
          if (s % 4 === 3) voice(B, hz(ch[0] + 12), t, S * .6, { type: 'sawtooth', gain: .05, attack: .004, release: .06, cutoff: 800, duck: true });
        }
        if (s === 2 || s === 7 || s === 10) ch.slice(1).forEach(m =>
          voice(B, hz(m), t, S * .9, { type: 'sawtooth', gain: .016, attack: .004, release: .14, cutoff: full ? 2200 : 900, send: .4, delay: .25, duck: true }));
        if (s === 0) ch.slice(1).forEach(m => voice(B, hz(m - 12), t, S * 15, { type: 'triangle', gain: .02, attack: .6, release: 1, cutoff: 900, send: .5, duck: true }));
        if (bar >= 4 && bar % 4 >= 2) { const h = this.hook.find(x => x[0] === s); if (h) voice(B, hz(h[1]), t, S * 1.6, { type: 'square', gain: .022, attack: .005, release: .25, cutoff: 3200, send: .35, delay: .45 }); }
      }
    },
    { // Jaipur at night: drone, bansuri-like melody with meend, tabla keherwa
      name: 'Pink City Nights', vol: 1.25, step: 60 / 92 / 4, delay: 60 / 92 * .75,
      phrases: [
        [[0,69,4],[4,71,2],[6,72,2],[8,74,6],[14,72,2],[16,71,4],[20,69,4],[24,67,4],[28,69,4]],
        [[0,65,3],[3,67,3],[6,69,2],[8,67,4],[12,65,2],[14,64,2],[16,62,8],[24,64,4],[28,65,4]],
        [[0,74,4],[4,76,2],[6,74,2],[8,72,4],[12,71,2],[14,72,2],[16,69,6],[22,67,2],[24,69,8]],
        [[0,67,2],[2,69,2],[4,71,4],[8,69,2],[10,67,2],[12,65,4],[16,64,4],[20,62,12]]
      ],
      theka: [['ge','dha'],['ge'],['na'],['na',.5],['na',.8],['ka'],['ge','dha'],['na',.7]],
      start(B, t) {
        const nodes = [];
        [[38, .028], [45, .022], [50, .012]].forEach(([m, lvl], i) => {
          const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = i * 3;
          const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 650; f.Q.value = 2;
          const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = .12 + i * .05; lg.gain.value = 260;
          lfo.connect(lg); lg.connect(f.frequency);
          const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lvl, t + 2.5);
          const w = ctx.createGain(); w.gain.value = .6;
          o.connect(f); f.connect(g); g.connect(B.dry); g.connect(w); w.connect(B.wet);
          o.start(t); lfo.start(t); nodes.push(o, lfo);
        });
        this.prev = null;
        return () => nodes.forEach(x => { try { x.stop(); } catch (e) {} });
      },
      play(B, n, t, S) {
        const bar = Math.floor(n / 16), s = n % 16;
        if (s % 2 === 0) {
          const [a, b] = this.theka[s / 2], v = typeof b === 'number' ? b : 1;
          tabla(B, t, a, a === 'ge' ? 1 : v); if (typeof b === 'string') tabla(B, t, b, 1);
        } else if (s === 15 && bar % 2) tabla(B, t, 'na', .45);
        if (s === 0) voice(B, hz(38), t, S * 8, { type: 'sine', gain: .12, attack: .02, release: .6, cutoff: 400 });
        if (bar >= 2) {
          const ph = this.phrases[Math.floor((bar - 2) / 2) % 4], k = ((bar - 2) % 2) * 16 + s;
          const note = ph.find(x => x[0] === k);
          if (note) {
            voice(B, hz(note[1]), t, S * note[2] * .9, { type: 'sine', gain: .055, attack: .06, release: .5, cutoff: 3000, send: .6, delay: .25,
              from: this.prev ? hz(this.prev) : null, glide: .1, vib: note[2] >= 4 ? 5 : 0 });
            voice(B, hz(note[1]) * 2, t, S * note[2] * .9, { type: 'triangle', gain: .008, attack: .08, release: .4, cutoff: 3000, send: .4 });
            this.prev = note[1];
          }
        }
        if (s % 4 === 2 && Math.random() < .3) voice(B, hz([62,65,67,69,72,74][Math.floor(Math.random() * 6)] + 12), t, .02,
          { type: 'triangle', gain: .02, attack: .002, release: .7, cutoff: 4000, send: .5, delay: .4 });
      }
    },
    { // dreamy bells
      name: 'Crystal Rain', vol: 1, step: 60 / 84 / 4, delay: 60 / 84 * .5,
      chords: [[39,58,62,65,70],[36,55,58,62,67],[44,56,60,63,67],[46,58,62,65,70]],
      arp: [1,2,3,4,3,2,4,3,1,3,2,4,3,4,2,3],
      play(B, n, t, S) {
        const bar = Math.floor(n / 16), s = n % 16, ch = this.chords[bar % 4];
        if (s === 0) {
          voice(B, hz(ch[0]), t, S * 15, { type: 'sine', gain: .13, attack: .3, release: 1, cutoff: 300 });
          ch.slice(1).forEach(m => voice(B, hz(m - 12), t, S * 15, { type: 'triangle', gain: .018, attack: 1.2, release: 1.8, cutoff: 1100, send: .7 }));
        }
        if (s % 2 === 0 || bar % 2) bell(B, ch[this.arp[s]] + 12 + (s % 8 === 6 ? 12 : 0), t, s % 4 === 0 ? 1 : .7);
        if (bar >= 2) {
          if (s === 0 || s === 10) kick(B, t, .55);
          if (s === 4 || s === 12) clap(B, t, .45, .55);
          hit(B, t + (s % 2 ? S * .1 : 0), { type: 'highpass', freq: 9000, gain: .03 * (s % 4 === 2 ? 1 : .55), decay: .03 });
        }
      }
    },
    { // dark trap, half-time
      name: 'Afterglow 808', vol: .62, step: 60 / 140 / 4, delay: 60 / 140 * .75,
      chords: [[36,55,60,63,67],[32,56,60,63,68],[39,55,58,63,67],[34,53,58,62,65]],
      play(B, n, t, S) {
        const bar = Math.floor(n / 16), s = n % 16, ch = this.chords[bar % 4], r = ch[0];
        if (s === 0) ch.slice(1).forEach(m => [-6, 6].forEach(d =>
          voice(B, hz(m), t, S * 15, { type: 'sawtooth', gain: .009, attack: .5, release: 1.2, cutoff: 1000, send: .6, detune: d })));
        if ([0, 3, 6, 10].includes(s)) bell(B, ch[[4,3,2,3][[0,3,6,10].indexOf(s)]] + 12, t, .8, 1.2);
        if (bar < 1) return;
        if (s === 0) { kick(B, t, .9); sub808(B, r, t, S * 6); }
        if (s === 7) sub808(B, r, t, S * 2.5);
        if (s === 10) { kick(B, t, .7); sub808(B, r + 12, t, S * 3, r); }
        if (s === 14) sub808(B, r - 2, t, S * 2, r + 12);
        if (s === 8) { clap(B, t, 1); snare(B, t, .5, .2); }
        if (s % 2 === 0) hat(B, t, s % 4 === 0 ? .8 : .55);
        if (bar % 2 && s >= 12) { hat(B, t + S / 3, .45); hat(B, t + S * 2 / 3, .45); }
        if (s === 6 && bar % 4 === 3) ohat(B, t, .8);
      }
    }
  ];

  // the calm and Indian-sounding ones come straight after the score
  { const [neon, lofi, drift, quantum, pink, rain, glow] = tracks; tracks.splice(0, 7, score, pink, rain, drift, lofi, neon, quantum, glow); }

  function startTrack(i) {
    if (bus) {
      const old = bus, n = ctx.currentTime;
      [old.dry, old.wet, old.del, old.score].forEach(g => { g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(g.gain.value, n); g.gain.linearRampToValueAtTime(0, n + .6); });
      setTimeout(() => { old.stop && old.stop(); [old.dry, old.wet, old.del, old.score].forEach(g => g.disconnect()); }, 900);
    }
    cur = (i + tracks.length) % tracks.length;
    const tr = tracks[cur];
    bus = newBus(); step = 0; nextT = ctx.currentTime + .08;
    dly.delayTime.setValueAtTime(tr.delay, ctx.currentTime);
    if (tr.start) bus.stop = tr.start(bus, nextT);
    if (timer !== null) level(.9 * tr.vol, .8);
  }
  function tick() {
    if (bus.failed) startTrack(cur + 1);   // no recording to play: go on to a live track
    const tr = tracks[cur];
    while (nextT < ctx.currentTime + .2) { tr.play(bus, step, nextT, tr.step); nextT += tr.step; step++; }
  }
  // go quiet while the page is hidden, and carry on when it is back
  document.addEventListener('visibilitychange', () => { if (!ctx || timer === null) return; if (document.hidden) ctx.suspend(); else { ctx.resume(); nextT = Math.max(nextT, ctx.currentTime + .05); } });

  return {
    get playing() { return timer !== null; },
    get name() { return tracks[cur].name; },
    get index() { return cur; },
    get count() { return tracks.length; },
    play() {
      if (!AC) return false;
      if (!ctx) { init(); startTrack(cur); }
      clearTimeout(stopT); ctx.resume();
      if (timer === null) { nextT = Math.max(nextT, ctx.currentTime + .05); tick(); timer = setInterval(tick, 50); }
      level(.9 * tracks[cur].vol, 1.5);
      return true;
    },
    pause() {
      if (!ctx || timer === null) return;
      level(0, .6);
      clearInterval(timer); timer = null;
      stopT = setTimeout(() => ctx.suspend(), 700);
    },
    next() { if (!ctx) { cur = (cur + 1) % tracks.length; return; } startTrack(cur + 1); },
    levels() {
      if (!an) return null;
      an.getByteFrequencyData(bins);
      const avg = (a, b) => { let s = 0; for (let i = a; i <= b; i++) s += bins[i]; return s / (b - a + 1) / 255; };
      return { bass: avg(1, 3), bands: [avg(1, 3), avg(4, 10), avg(11, 28), avg(29, 70)] };
    }
  };
})();
