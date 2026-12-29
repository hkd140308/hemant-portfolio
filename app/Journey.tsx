'use client';
import { useState } from 'react';
import { state } from '../world/state';
import { milestones } from './content';
/* Drag along the year and the sun moves with you */
export default function Journey() {
  const [at, set] = useState(7), n = milestones.length, go = (i: number) => { set(i); state.mile = i; }, [when, title, text] = milestones[at];
  return <div className="year-line" style={{ '--p': at / (n - 1) } as React.CSSProperties}>
    <div className="now" aria-live="polite" key={at}><time>{when}</time><h3>{title}</h3><p>{text}</p></div>
    <div className="rail"><input type="range" min={0} max={n - 1} value={at} aria-label="Move through the year" aria-valuetext={`${when}, ${title}`} onChange={e => go(+e.target.value)} />
      <ol>{milestones.map(([w, t], i) => <li key={t} style={{ '--i': i } as React.CSSProperties}><button aria-current={i === at ? 'true' : undefined} onClick={() => go(i)}><b>{t}</b><span>{w}</span></button></li>)}</ol></div>
  </div>;
}
