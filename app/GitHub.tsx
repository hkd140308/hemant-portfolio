'use client';
import { useState } from 'react';
import { state } from '../world/state';
import data from './github.json';
/* Real public commits, saved by scripts/github.mjs. Choosing a repository lights its flames on the tower. */
const day = 864e5, days: Record<string, number> = data.days, dates = Object.keys(days).sort(), at = (s: string) => Date.parse(s + 'T00:00:00Z');
const start = at(dates[0]) - new Date(at(dates[0])).getUTCDay() * day, weeks = Math.ceil((at(data.asOf) - start + day) / (7 * day)), total = data.repos.reduce((a, r) => a + r.commits, 0);
const label = (t: number) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
export default function GitHub() {
  const [pick, set] = useState(-1), go = (i: number) => { const n = pick === i ? -1 : i; set(n); state.repo = n; };
  return <>
    <div className="year" role="img" aria-label={`${total} public commits since ${label(at(dates[0]))}`}>{[...Array(weeks)].map((_, w) => <div key={w}><small>{(() => { const d = new Date(start + w * 7 * day); return d.getUTCDate() <= 7 || !w ? d.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' }) : ''; })()}</small>{[...Array(7)].map((_, d) => { const t = start + (w * 7 + d) * day, n = days[new Date(t).toISOString().slice(0, 10)] || 0; return <i key={d} title={n ? `${label(t)}: ${n} commit${n > 1 ? 's' : ''}` : undefined} data-n={n > 9 ? 3 : n > 2 ? 2 : n ? 1 : 0} hidden={t > at(data.asOf)} style={{ '--i': w * 2 + d } as React.CSSProperties} />; })}</div>)}</div>
    <ul className="repos">{data.repos.map((r, i) => <li key={r.name} style={{ '--i': i, '--w': Math.sqrt(r.commits / data.repos[0].commits) } as React.CSSProperties}><button aria-pressed={pick === i} onClick={() => go(i)}><b>{r.name}</b><i /><span>{r.commits}</span></button><a href={r.url} target="_blank" rel="noopener" aria-label={`Open ${r.name} on GitHub`}>{r.language ?? 'Files'}</a></li>)}</ul>
    <p className="hint">{total} public commits in {data.repos.length} repositories, counted on {label(at(data.asOf))}. Choose one to light its lamps on the tower.</p>
  </>;
}
