'use client';
import { useEffect, useRef, useState } from 'react';
import { pageRank, startLinks, state } from '../world/state';
import { places, type Project } from './content';

const pages = ['pune-food-guide.com', 'best-pizza-pune.com', 'college-canteen-blog.com', 'pizza-recipes-home.com', 'cheap-eats-pune.com', 'pizza-pizza-pizza.com'];

/* runs once, the first time a section opens */
function useReveal(id: string, fn: () => void) {
  const f = useRef(fn); f.current = fn;
  useEffect(() => { const h = (e: Event) => { if ((e as CustomEvent).detail === id) { removeEventListener('reveal', h); f.current(); } }; addEventListener('reveal', h); return () => removeEventListener('reveal', h); }, [id]);
}

function Rank() {
  const [links, set] = useState(startLinks);
  const s = pageRank(links), order = s.map((_, i) => i).sort((a, b) => s[b] - s[a]), max = Math.max(...s);
  useEffect(() => { state.links = links; state.scores = pageRank(links); }, [links]);
  return <>
    <p className="hint">pizza-pizza-pizza.com repeats its keyword ten times and still ranks last, because nobody links to it. Give it some links.</p>
    <fieldset><legend>Pages linking to pizza-pizza-pizza.com</legend>{pages.slice(0, 5).map((p, i) => <label key={p}><input type="checkbox" checked={links[i].includes(5)} onChange={e => set(links.map((l, j) => (j !== i ? l : e.target.checked ? [...l, 5] : l.filter(x => x !== 5))))} /><span>{p}</span></label>)}</fieldset>
    <ol className="ranks">{pages.map((p, i) => <li key={p} className={i === 5 ? 'spam' : ''} style={{ '--i': order.indexOf(i), '--y': order.indexOf(i), '--w': s[i] / max } as React.CSSProperties}><b>{p}</b><i /><output>{(s[i] * 100).toFixed(1)}%</output></li>)}</ol>
  </>;
}

const corpus = 'the cat sat on the mat . the dog sat by the door . the cat likes the dog . the moon is bright tonight . i like my cat and my dog . the dog ran to the park . the kitten sat on the rug . a puppy ran in the park . the cat ran up the stairs . the moon sat over the park . my dog likes the rain . the rain is loud tonight .'.split(' ');
const vocab = [...new Set(corpus)], next: Record<string, Record<string, number>> = {};
corpus.forEach((w, i) => { const n = corpus[i + 1]; if (n) { next[w] ??= {}; next[w][n] = (next[w][n] || 0) + 1; } });
/* the same counts, sharpened or flattened by temperature */
const odds = (w: string, t: number) => { const e = Object.entries(next[w] || {}).map(([k, c]) => [k, Math.pow(c, 1 / t)] as [string, number]), sum = e.reduce((a, b) => a + b[1], 0); return e.map(([k, c]) => [k, c / sum] as [string, number]).sort((a, b) => b[1] - a[1]); };
const first = ['the'], LONG = 9;
function Tokens() {
  const [words, set] = useState(first), [heat, setHeat] = useState(1), [auto, setAuto] = useState(false), ended = words[words.length - 1] === '.' || words.length >= LONG, whole = words[words.length - 1] === '.';
  useEffect(() => { state.words = words; state.tokens = words.length; }, [words]);
  useEffect(() => { if (!auto) return; if (ended) { setAuto(false); return; } const t = setTimeout(() => { let r = Math.random(); const o = odds(words[words.length - 1], heat), w = (o.find(q => (r -= q[1]) <= 0) ?? o[0])[0]; set([...words, w]); }, state.reduced ? 120 : 520); return () => clearTimeout(t); }, [auto, words, heat, ended]);
  useReveal('llm', () => setTimeout(() => setAuto(true), 1500));
  const opts = ended ? [] : odds(words[words.length - 1], heat).slice(0, 4);
  return <>
    <p className="hint">A tiny model that has read twelve sentences. Choose the next word, or let it write.</p>
    <div className="tokens" aria-live="polite">{words.map((w, i) => <span key={i} style={{ '--i': vocab.indexOf(w), '--n': i } as React.CSSProperties}>{w}<small>{vocab.indexOf(w)}</small></span>)}</div>
    <div className="guess">{opts.map(([w, c]) => <button key={w} style={{ '--w': c } as React.CSSProperties} onClick={() => { setAuto(false); set([...words, w]); }}><b>{w === '.' ? 'end sentence' : w}</b><i /><span>{Math.round(c * 100)}%</span></button>)}{ended && <><p className="said">“{(words.join(' ').replace(/ \.$/, '') + (whole ? '.' : '…')).replace(/^./, x => x.toUpperCase())}”</p><p>{whole ? 'That’s a full sentence, one guess at a time.' : 'It stops at nine words, even mid-thought.'}</p></>}</div>
    <label className="heat"><span>Temperature</span><input type="range" min={0.3} max={2.5} step={0.1} value={heat} aria-valuetext={heat < 0.8 ? 'Predictable' : heat > 1.5 ? 'Surprising' : 'Balanced'} onChange={e => setHeat(+e.target.value)} /><output>{heat < 0.8 ? 'Predictable' : heat > 1.5 ? 'Surprising' : 'Balanced'}</output></label>
    <div className="row"><button className="btn" onClick={() => { if (ended) set(first); setAuto(a => !a); }}>{auto ? 'Pause' : 'Write for me'}</button><button className="btn quiet" onClick={() => { setAuto(false); set(first); }}>Start again</button></div>
  </>;
}

const tools = [['Codex', 'Set up the data'], ['Claude', 'Build the interface'], ['Antigravity', 'Test the flow'], ['Gemini', 'Write the notes']];
function Pass() {
  const [v, setV] = useState([1, 1, 1, 1]), [at, setAt] = useState(-1), timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined), plan = useRef(1);
  useEffect(() => () => clearInterval(timer.current), []);
  useEffect(() => { state.baton = at; }, [at]);
  const go = () => { clearInterval(timer.current); const n = ++plan.current; let i = 0; const step = () => { const k = i; if (k === 4) { clearInterval(timer.current); setAt(-1); return; } setAt(k); setV(o => o.map((x, j) => (j === k ? n : x))); i++; }; step(); timer.current = setInterval(step, state.reduced ? 80 : 620); };
  return <>
    <p className="hint">A sketch of the idea. Change the plan and watch it reach every tool.</p>
    <ul className="tools">{tools.map(([t, j], i) => <li key={t} className={at === i ? 'on' : ''} style={{ '--i': i } as React.CSSProperties}><b>{t}</b><span>{j}</span><output>Plan {v[i]}</output></li>)}</ul>
    <button className="btn" onClick={go}>Change the plan</button>
  </>;
}

/* Hydra's Council Mode, acted out. The model names are Hydra's own; the answers are written by hand. */
const heads = ['Leviathan', 'Viper', 'Sprite'], cases: { q: string; a: [string, string, string]; order: number[]; end: string }[] = [
  { q: 'Which language should I learn first?', a: ['Python. Its syntax stays out of the way while you learn to think in steps.', 'JavaScript. You see results in a browser on day one.', 'Either works. Finishing one small project matters more.'], order: [1, 2, 0], end: 'Start with Python, build one small thing in a week, then try JavaScript when you want it on the web.' },
  { q: 'Is a tomato a fruit or a vegetable?', a: ['Botanically a fruit: it grows from a flower and holds seeds.', 'A fruit in science, a vegetable in the kitchen.', 'Vegetable. Nobody puts it in a fruit salad.'], order: [2, 1, 0], end: 'Both. It is a fruit to a botanist and a vegetable to a cook.' },
  { q: 'How do I stop putting things off?', a: ['Shrink the task until starting takes two minutes.', 'Put your phone in another room and set a timer.', 'Tell a friend what you will finish today.'], order: [1, 0, 2], end: 'Pick a two-minute first step, move the phone away, and tell someone when you are done.' },
];
function Council() {
  const [k, setK] = useState(0), [done, setDone] = useState<number[]>([]), [judged, setJ] = useState(false), [busy, setBusy] = useState(false), ts = useRef<ReturnType<typeof setTimeout>[]>([]), c = cases[k];
  useEffect(() => () => { ts.current.forEach(clearTimeout); state.council = 0; }, []);
  const ask = (i: number) => {
    ts.current.forEach(clearTimeout); setK(i); setDone([]); setJ(false); setBusy(true); state.council = 3; const u = state.reduced ? 60 : 850;
    ts.current = cases[i].order.map((h, n) => setTimeout(() => setDone(d => [...d, h]), u * (n + 1))); ts.current.push(setTimeout(() => { setJ(true); setBusy(false); state.council = 4; }, u * 4.4), setTimeout(() => { state.council = 0; }, u * 9));
  };
  useReveal('hydra', () => setTimeout(() => ask(0), 1400));
  return <div className="council">
    <div className="asks" role="group" aria-label="Ask the council">{cases.map((x, i) => <button key={x.q} aria-pressed={i === k && (busy || judged)} onClick={() => ask(i)}>{x.q}</button>)}</div>
    <ul className={busy ? 'busy' : ''}>{heads.map((h, i) => { const p = done.indexOf(i); return <li key={h} className={p >= 0 ? 'on' : ''}><h3>{h}<output>{p < 0 ? (busy ? 'Thinking' : 'Ready') : ['First', 'Second', 'Third'][p]}</output></h3><i /><p>{p >= 0 ? c.a[i] : ''}</p></li>; })}</ul>
    <p className={'verdict' + (judged ? ' on' : '')} aria-live="polite">{judged ? <><b>The judge merges them.</b> {c.end}</> : <span>{busy ? 'The judge is waiting for all three.' : 'Pick a question and three models race to answer it.'}</span>}</p>
    <p className="hint">A scripted sketch of Council Mode. The live site asks real models.</p>
  </div>;
}

/* A small, true-to-scale map of Jaipur with a route between the places you choose */
const mx = (lng: number) => 26 + ((lng - 75.7886) / 0.0627) * 268, my = (lat: number) => 214 - ((lat - 26.9118) / 0.0737) * 190;
const km = (a: number, b: number) => { const p = places[a], q = places[b], r = Math.PI / 180, x = (q.lng - p.lng) * r * Math.cos(((p.lat + q.lat) / 2) * r), y = (q.lat - p.lat) * r; return Math.hypot(x, y) * 6371; };
function Trip() {
  const [on, set] = useState([0, 4, 6]), left = [...on], path: number[] = []; if (left.length) path.push(left.shift()!); while (left.length) { const c = path[path.length - 1]; left.sort((a, b) => km(c, a) - km(c, b)); path.push(left.shift()!); }
  const total = path.slice(1).reduce((s, p, i) => s + km(path[i], p), 0), [tip, setTip] = useState(0), d = path.map((p, i) => `${i ? 'L' : 'M'}${mx(places[p].lng).toFixed(1)} ${my(places[p].lat).toFixed(1)}`).join('');
  return <>
    <p className="hint">Choose where to go. The route joins up the nearest place each time.</p>
    <div className="trip"><svg className="map" viewBox="0 0 330 236" role="img" aria-label={path.length ? `Route: ${path.map(p => places[p].name).join(', then ')}` : 'Map of Jaipur with no stops chosen'}>
      <path className="hill" d="M178 10c-20 30-6 52-28 74s-38 36-30 66c14 10 30-6 40-24s34-30 40-60 4-46-22-56z" /><path className="hill" d="M330 60c-20 20-10 60-24 84s-6 60 24 62z" /><ellipse className="lake" cx={mx(75.846)} cy={my(26.9535)} rx="19" ry="12" /><path className="wall" d={`M${mx(75.8135)} ${my(26.9285)}H${mx(75.836)}V${my(26.9155)}H${mx(75.8135)}z`} />
      <path key={d} className="trail" d={d} pathLength={1} />
      {places.map((p, i) => { const n = path.indexOf(i), x = mx(p.lng), y = my(p.lat), end = x > 210; return <g key={p.name} className={n >= 0 ? 'on' : ''}><circle cx={x} cy={y} r={n >= 0 ? 9 : 4.5} />{n >= 0 && <><text className="n" x={x} y={y + 4}>{n + 1}</text><text className="t" x={x + (end ? -14 : 14)} y={y + 4} textAnchor={end ? 'end' : 'start'}>{p.name}</text></>}</g>; })}
    </svg>
    <div className="chips" role="group" aria-label="Places to visit">{places.map((p, i) => <button key={p.name} aria-pressed={on.includes(i)} onClick={() => { setTip(i); set(on.includes(i) ? on.filter(x => x !== i) : [...on, i]); }}>{p.name}</button>)}</div></div>
    <p className="tip" aria-live="polite">{path.length > 1 ? `${total.toFixed(1)} km in a straight line. ` : ''}{places[tip].name}: {places[tip].tip}</p>
  </>;
}

const Shot = ({ p }: { p: Project }) => (p.shot ? <figure className="shot"><div className="wipe"><img src={p.shot.src} alt={p.shot.alt} width={1100} height={688} loading="lazy" /></div><figcaption className="hint">{p.shot.note}</figcaption></figure> : null);
export function Demo({ p }: { p: Project }) {
  if (p.id === 'baton') return <Pass />;
  if (p.id === 'llm') return <Tokens />;
  if (p.id === 'mini') return <Rank />;
  if (p.id === 'hydra') return <Council />;
  return <><Trip /><Shot p={p} /></>;
}
export { Shot };
export function Tune() {
  const [v, put] = useState(100), run = useRef(0), set = (n: number) => { put(n); state.tune = n / 100; };
  /* it arrives as noise and tunes itself in; touching the slider takes over */
  useReveal('research', () => { const t0 = performance.now(), step = (now: number) => { const k = Math.min(1, Math.max(0, (now - t0 - 700) / 2400)); set(Math.round((k * k * (3 - 2 * k)) * 100)); if (k < 1) run.current = requestAnimationFrame(step); }; run.current = requestAnimationFrame(step); });
  useEffect(() => () => cancelAnimationFrame(run.current), []);
  return <label className="tune"><span>Drag to tune noise into signal</span><input type="range" min={0} max={100} value={v} aria-valuetext={`${v}% signal`} onChange={e => { cancelAnimationFrame(run.current); set(+e.target.value); }} /></label>;
}
