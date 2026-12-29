'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { clamp, lerp, smooth, state } from '../world/state';
import { route } from './content';

type World = Awaited<ReturnType<typeof import('../world/index').createWorld>>;
type Tunes = { playing: boolean; name: string; play(): boolean; pause(): void; next(): void };

/* The stretch of scroll, measured at mid-screen, where the camera holds still so a panel can be read.
   Desktop: around the panel's centre. Phone: from the panel reaching half way up until its end is in view. */
/* Wide panels stick to the bottom of the screen, so their section decides instead */
const wide = (sec: HTMLElement) => innerWidth >= 800 && sec.classList.contains('wide');
function hold(sec: HTMLElement): [number, number] {
  if (wide(sec)) { const r = sec.getBoundingClientRect(), c = r.top + scrollY + r.height / 2; return [c - innerHeight * 0.3, c + innerHeight * 0.3]; }
  const b = (sec.firstElementChild as HTMLElement).getBoundingClientRect(), top = b.top + scrollY, bottom = top + b.height, vh = innerHeight, mid = (top + bottom) / 2;
  if (innerWidth < 800) return [top + vh * 0.02, Math.max(top + vh * 0.1, bottom - vh * 0.3)];
  return b.height > vh * 0.72 ? [Math.min(mid - vh * 0.14, top + vh * 0.36), Math.max(mid + vh * 0.14, bottom - vh * 0.36)] : [mid - vh * 0.16, mid + vh * 0.16];
}

export default function Shell() {
  const canvas = useRef<HTMLCanvasElement>(null), world = useRef<World | null>(null), auto = useRef<HTMLElement>(null), ring = useRef<HTMLDivElement>(null), veil = useRef<HTMLDivElement>(null), tags = useRef<HTMLDivElement>(null), fxs = useRef<{ on: boolean; play(): void; stop(): void } | null>(null), music = useRef<Tunes | null>(null);
  const [load, setLoad] = useState(0), [ready, setReady] = useState(false), [night, setNight] = useState(false), [at, setAt] = useState(0), [open, setOpen] = useState(false), [sound, setSound] = useState(false), [track, setTrack] = useState('Gates of the Pink City'), [fx, setFx] = useState(false);

  const drive = useRef(0);
  /* theme: one number from 0 to 1 that both CSS and the world follow */
  const tween = useRef(0);
  const flip = useCallback((n: boolean, save = true) => {
    document.documentElement.dataset.theme = n ? 'night' : 'day'; setNight(n); state.night = n;
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', n ? '#141031' : '#f6cfae');
    if (save) try { localStorage.setItem('hk-theme', n ? 'night' : 'day'); } catch {}
    cancelAnimationFrame(tween.current); const from = state.t, to = n ? 1 : 0, dur = state.reduced ? 0 : 3600 * Math.abs(to - from), t0 = performance.now();
    const step = (now: number) => { const k = dur ? clamp((now - t0) / dur) : 1; state.t = k === 1 ? to : lerp(from, to, k * k * (3 - 2 * k)); if (k < 1) tween.current = requestAnimationFrame(step); }; step(t0);
  }, []);

  useEffect(() => {
    const root = document.documentElement, mq = matchMedia('(prefers-reduced-motion: reduce)'), rm = () => { state.reduced = mq.matches; if (mq.matches) delete root.dataset.motion; else root.dataset.motion = 'on'; }; rm(); mq.addEventListener('change', rm);
    const n = root.dataset.theme === 'night'; setNight(n); state.night = n; state.t = n ? 1 : 0;

    const secs = [...document.querySelectorAll<HTMLElement>('main > section')]; let holds: [number, number][] = [], end = 1e9, vh = innerHeight, vw = innerWidth, bx = [0, 0], left: [number, number][] = [];
    const boxes = secs.map(e => e.firstElementChild as HTMLElement), met = new Set<string>(); let spans: [number, number][] = [];
    const measure = () => { vh = innerHeight; vw = innerWidth; end = document.documentElement.scrollHeight - 4; { const b = auto.current; if (b) { const x0 = b.offsetLeft - b.offsetWidth / 2; bx = [x0, x0 + b.offsetWidth]; } left = boxes.map(e => [e.offsetLeft, e.offsetLeft + e.offsetWidth]); } spans = boxes.map((e, i) => { if (wide(secs[i])) { const r = secs[i].getBoundingClientRect(), c = r.top + scrollY + r.height / 2; return [c - innerHeight * 0.16, c - innerHeight * 0.02]; } const b = e.getBoundingClientRect(); return [b.top + scrollY, b.bottom + scrollY]; }); holds = secs.map((e, i) => (i ? hold(e) : [innerHeight / 2, innerHeight * 0.5 + 2])); onScroll(); };
    const onScroll = () => {
      const top = scrollY, y = top + vh / 2; let s = holds.length - 1;
      for (let i = 0; i < holds.length - 1; i++) if (y < holds[i + 1][0]) { s = i + smooth(0, 1, (y - holds[i][1]) / (holds[i + 1][0] - holds[i][1])); if (i === 0) { const k = clamp((y - holds[0][1]) / (holds[1][0] - holds[0][1])); s = lerp(k, s, 0.35); } break; }
      if (top + vh >= end) s = holds.length - 1;
      /* the name lifts away as the car sets off, and each section opens when it comes into view */
      secs[0].style.setProperty('--g', String(clamp((top / vh - 0.04) / 0.62)));
      spans.forEach(([a, b], i) => { if (!i) return; const on = top + vh * (vw < 800 ? 0.86 : 0.74) > a && top + vh * 0.1 < b; if (on === boxes[i].classList.contains('in')) return; boxes[i].classList.toggle('in', on); if (on && !met.has(secs[i].id) && !state.reduced) { met.add(secs[i].id); dispatchEvent(new CustomEvent('reveal', { detail: secs[i].id })); } });
      /* on phones the top bar turns solid while a panel passes under it, so words never show between its buttons */
      document.documentElement.classList.toggle('lid', vw < 800 && spans.some(([a, b], i) => i > 0 && a < top + 62 && b > top + 8));
      /* the stop bar never sits on top of words: it slides away while a panel passes under it */
      const bar = auto.current; if (bar) { const [x0, x1] = bx, line = vh - 84; bar.classList.toggle('tuck', boxes.some((_, i) => i > 0 && !!spans[i] && !wide(secs[i]) && spans[i][0] < top + vh && spans[i][1] > top + line && left[i][1] > x0 && left[i][0] < x1)); }
      state.section = s; const near = Math.round(s); let leg = 0; route.forEach((r, i) => { if (near >= r[2]) leg = i; }); setAt(leg);
      let pos = route.length - 1; for (let i = 0; i < route.length - 1; i++) if (s < route[i + 1][2]) { pos = i + (s - route[i][2]) / (route[i + 1][2] - route[i][2]); break; }
      auto.current?.style.setProperty('--p', String(pos / (route.length - 1)));
    };
    const ro = new ResizeObserver(measure); ro.observe(document.body); boxes.forEach(b => ro.observe(b)); addEventListener('scroll', onScroll, { passive: true });

    const fine = matchMedia('(pointer: fine)').matches; let hx = 0, hy = 0, x = 0, y = 0, raf = 0, mag: HTMLElement | null = null;
    const move = (e: PointerEvent) => {
      state.mx = (e.clientX / innerWidth) * 2 - 1; state.my = (e.clientY / innerHeight) * 2 - 1; hx = e.clientX; hy = e.clientY; if (!fine || state.reduced) return;
      const el = (e.target as Element).closest?.<HTMLElement>('a,button,label,input') ?? null; ring.current?.classList.toggle('over', !!el); ring.current?.classList.add('live');
      const m = el?.matches('.btn') ? el : null; if (mag && mag !== m) mag.style.translate = ''; mag = m; if (m) { const b = m.getBoundingClientRect(); m.style.translate = `${(hx - b.left - b.width / 2) * 0.14}px ${(hy - b.top - b.height / 2) * 0.24}px`; }
    };
    const follow = () => { x += (hx - x) * 0.2; y += (hy - y) * 0.2; if (ring.current) ring.current.style.transform = `translate(${x}px,${y}px)`; raf = requestAnimationFrame(follow); }; if (fine) raf = requestAnimationFrame(follow);
    /* names pinned to the parts of each building */
    const pins = [...(tags.current?.children ?? [])] as HTMLElement[]; let tagRaf = 0, shown = true; const pin = () => { if (!state.labels.length && !shown) { tagRaf = requestAnimationFrame(pin); return; } shown = state.labels.length > 0; const put: number[][] = []; state.labels.forEach(l => { const half = l.t.length * 3.9 + 14; l.x = clamp(l.x, half, Math.max(half, vw - half)); const y0 = Math.max(96, l.y), free = (y: number) => y >= 96 && put.every(([x, q, h]) => Math.abs(x - l.x) > h + half - 6 || Math.abs(q - y) >= 31); l.y = [0, -31, 31, -62, 62, 93, 124].map(d => y0 + d).find(free) ?? y0; put.push([l.x, l.y, half]); }); pins.forEach((e, i) => { const l = state.labels[i]; e.style.opacity = l ? String(l.o) : '0'; if (!l) return; if (e.textContent !== l.t) e.textContent = l.t; e.style.transform = `translate(${l.x.toFixed(1)}px,${l.y.toFixed(1)}px) translate(-50%,-100%)`; }); tagRaf = requestAnimationFrame(pin); }; tagRaf = requestAnimationFrame(pin);
    addEventListener('pointermove', move, { passive: true });
    const keys = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); }; addEventListener('keydown', keys);

    let dead = false;
    import('../world/index').then(m => (dead || !canvas.current ? null : m.createWorld(canvas.current, p => !dead && setLoad(p)))).then(w => { if (!w) return; if (dead) { w.dispose(); return; } world.current = w; measure(); w.snap(); if (process.env.NODE_ENV !== 'production') Object.assign(window, { world: w, state }); setTimeout(() => { setReady(true); w.start(); }, 350); })
      .catch(err => { console.warn('3D view unavailable, showing the still version.', err); root.classList.add('nogl'); setReady(true); });
    return () => { dead = true; world.current?.dispose(); ro.disconnect(); cancelAnimationFrame(raf); cancelAnimationFrame(tagRaf); fxs.current?.stop(); removeEventListener('scroll', onScroll); removeEventListener('pointermove', move); removeEventListener('keydown', keys); mq.removeEventListener('change', rm); };
  }, []);

  /* long hops pass through a cloud instead of racing down the whole road */
  const go = useCallback((id: string) => {
    const el = document.getElementById(id); if (!el) return; setOpen(false);
    const jump = () => { const [a, b] = hold(el); scrollTo({ top: id === 'top' ? 0 : (innerWidth < 800 ? a : (a + b) / 2) - innerHeight / 2 + 1, behavior: 'instant' }); cancelAnimationFrame(drive.current); history.replaceState(null, '', '#' + id); el.querySelector<HTMLElement>('h1,h2')?.focus({ preventScroll: true }); requestAnimationFrame(() => world.current?.snap()); };
    if (state.reduced || !veil.current) return jump();
    veil.current.classList.add('on'); setTimeout(() => { jump(); setTimeout(() => veil.current?.classList.remove('on'), 160); }, 420);
  }, []);
  /* "Open the gates" drives the first leg for you; any scroll, touch or key hands it back */
  const ride = useCallback(() => {
    const el = document.getElementById('about'); if (!el) return; if (state.reduced || !world.current) return go('about');
    const from = scrollY, [a, b] = hold(el), to = (innerWidth < 800 ? a : (a + b) / 2) - innerHeight / 2 + 1, t0 = performance.now(), dur = 8200, stop = () => { cancelAnimationFrame(drive.current); ['wheel', 'touchstart', 'keydown'].forEach(n => removeEventListener(n, stop)); };
    cancelAnimationFrame(drive.current); ['wheel', 'touchstart', 'keydown'].forEach(n => addEventListener(n, stop, { passive: true }));
    const step = (now: number) => { const k = clamp((now - t0) / dur), q = lerp(k, k * k * (3 - 2 * k), 0.75); scrollTo({ top: lerp(from, to, q), behavior: 'instant' }); if (k < 1) drive.current = requestAnimationFrame(step); else { stop(); el.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true }); } }; drive.current = requestAnimationFrame(step);
  }, [go]);
  useEffect(() => { const h = (e: MouseEvent) => { if ((e.target as Element).closest?.('[data-ride]')) return ride(); const a = (e.target as Element).closest?.<HTMLAnchorElement>('a[href^="#"]'); if (a && !e.metaKey && !e.ctrlKey) { e.preventDefault(); go(a.hash.slice(1)); } }; document.addEventListener('click', h); return () => document.removeEventListener('click', h); }, [go, ride]);

  const toggleSound = async (nextTrack = false) => {
    if (!music.current) music.current = (await import('../world/music.js')).Music as unknown as Tunes; const m = music.current;
    if (nextTrack) { m.next(); if (!m.playing) m.play(); } else if (m.playing) m.pause(); else m.play();
    if (!fxs.current) fxs.current = (await import('../world/sfx')).Sfx; if (!nextTrack) { m.playing ? fxs.current.play() : fxs.current.stop(); setFx(m.playing); }
    setSound(m.playing); setTrack(m.name);
  };
  const toggleFx = () => { const f = fxs.current; if (!f) return; f.on ? f.stop() : f.play(); setFx(f.on); };

  return <>
    <canvas id="world" ref={canvas} aria-hidden="true" />
    <div className="tags" ref={tags} aria-hidden="true">{[...Array(9)].map((_, i) => <span key={i} />)}</div>
    <div className="veil" ref={veil} aria-hidden="true" />
    <div className="ring" ref={ring} aria-hidden="true" />
    <div className={'loader' + (ready ? ' gone' : '')} role="status" aria-label={ready ? 'Ready' : 'Loading the observatory'}>
      <div className="hk" aria-hidden="true" style={{ '--n': load } as React.CSSProperties}>{[...Array(22)].map((_, i) => <i key={i} style={{ '--i': i } as React.CSSProperties} />)}</div>
      <p aria-hidden="true">{load < 0.3 ? 'Raising the gate' : load < 0.6 ? 'Opening the bazaar' : load < 0.85 ? 'Planting the gardens' : 'Bringing the car round'}</p>
    </div>
    <header>
      <a className="mark" href="#top">Hemant Kumar</a>
      <div className="tools-bar">
        <a className="to-quick" href="/quick">Quick view</a>
        <span className="sound"><button className="ico" aria-pressed={sound} aria-label={sound ? 'Turn sound off' : 'Turn sound on'} onClick={() => toggleSound()}><svg viewBox="0 0 24 24" aria-hidden="true" className={sound ? 'eq play' : 'eq'}><path d="M4 9v6M9 5v14M14 8v8M19 10v4" /></svg></button>{sound && <button className="track" onClick={() => toggleSound(true)} aria-label={`Playing ${track}. Next track`}>{track}</button>}{sound && <button className="track" aria-pressed={fx} onClick={toggleFx}>{fx ? 'Effects on' : 'Effects off'}</button>}</span>
        <button className="sunmoon" role="switch" aria-checked={night} aria-label="Night mode" onClick={() => flip(!night)}><svg viewBox="0 0 40 40" aria-hidden="true"><defs><mask id="bite"><rect width="40" height="40" fill="#fff" /><circle className="bite" cx="20" cy="20" r="9" fill="#000" /></mask></defs><g className="rays">{[...Array(8)].map((_, i) => <path key={i} d="M20 4.5v4" transform={`rotate(${i * 45} 20 20)`} />)}</g><circle className="disc" cx="20" cy="20" r="8" mask="url(#bite)" /></svg><span>{night ? 'Night' : 'Day'}</span></button>
      </div>
    </header>
    <nav className={'route' + (open ? ' open' : '')} aria-label="Sections" ref={auto}>
      <button className="here" aria-expanded={open} aria-controls="stops" onClick={() => setOpen(!open)}><span>{route[at][1]}</span><small>Stop {at + 1} of {route.length}</small></button>
      <ol id="stops">{route.map(([id, name], i) => <li key={id}><a href={'#' + id} aria-current={i === at ? 'true' : undefined}>{name}</a></li>)}</ol>
      <svg className="wee" viewBox="0 0 46 20" aria-hidden="true"><path className="b" d="M3 13.5C3 9.5 5 8 9 8h13l3-3.6h1.2L25 8l14 .8c2.6.2 4 1.7 4 4.7z" /><path className="w" d="M2 14c2-4.500 11-5 13 0h13c2-5 12-4.500 15 0" /><circle cx="9" cy="14.500" r="4" /><circle cx="36" cy="14.500" r="4" /></svg>
    </nav>
  </>;
}
