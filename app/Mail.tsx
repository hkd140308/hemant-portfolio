'use client';
import { useState } from 'react';
import { links } from './content';

const web = `https://mail.google.com/mail/?view=cm&fs=1&to=${links.email}`;
/* On an iPhone the web address opens Gmail's inbox, not a new message, so ask the Gmail app first and fall back to the web */
export function Gmail() {
  return <a className="btn quiet" href={web} target="_blank" rel="noopener noreferrer" onClick={e => {
    if (!/iPhone|iPad|iPod/.test(navigator.userAgent)) return;
    e.preventDefault(); const t = setTimeout(() => { if (!document.hidden) location.href = web; }, 1500);
    addEventListener('pagehide', () => clearTimeout(t), { once: true }); document.addEventListener('visibilitychange', () => clearTimeout(t), { once: true });
    location.href = `googlegmail:///co?to=${links.email}`;
  }}>Open in Gmail<span className="sr"> (new message)</span></a>;
}
export function Copy() {
  const [ok, set] = useState(false);
  return <button className="copy" onClick={async () => { try { await navigator.clipboard.writeText(links.email); set(true); setTimeout(() => set(false), 2200); } catch {} }}><span>{links.email}</span><b aria-live="polite">{ok ? 'Copied' : 'Copy'}</b></button>;
}
