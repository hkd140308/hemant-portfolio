import type { Metadata } from 'next';
import { courses, links, projects, skills } from '../content';
import Print from './Print';
/* Everything a recruiter needs on one screen. It also prints to the résumé PDF: npm run resume */
export const metadata: Metadata = { title: 'Hemant Kumar in 30 seconds', description: 'Hemant Kumar: skills, projects, recognition and contact on one page.', alternates: { canonical: '/quick' } };
const bare = (u: string) => u.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, '');
export default function Quick() {
  return <main className="quick">
    <div className="q-id"><img src="/img/portrait.jpg" alt="Hemant Kumar in a dark suit and paisley tie" width={960} height={1280} />
      <div><h1>Hemant Kumar</h1><p>First-year B.Tech student in Computer Science and AI, and an approved Research Consultant on WorldQuant BRAIN. Open to internships and collaborations. Based in Delhi.</p></div>
      <nav className="q-go" aria-label="Contact and résumé"><a className="btn" href={`mailto:${links.email}`}>Email me</a><a className="btn quiet" href="/Hemant-Kumar-Resume.pdf" download>Download résumé</a><a className="btn quiet" href="/">Take the full ride</a></nav>
      <address className="q-print"><a href={`mailto:${links.email}`}>{links.email}</a><a href={links.github}>{bare(links.github)}</a><a href={links.linkedin}>{bare(links.linkedin)}</a><a href="https://hemant-portfolio-iota.vercel.app">hemant-portfolio-iota.vercel.app</a></address></div>
    <section className="q-work"><h2>Projects</h2><ul>{projects.map(p => <li key={p.id}><div className="q-top"><h3>{p.name}</h3><p className="q-links">{p.live ? <><a href={p.live} target="_blank" rel="noopener">Live site</a><a href={p.repo} target="_blank" rel="noopener">Code</a></> : <span>Launching soon</span>}</p></div><p>{p.line}</p><p className="made">{p.stack}. Built with AI assistance.</p></li>)}</ul></section>
    <section><h2>Recognition</h2><dl>
      <dt>2027 HPAIR Harvard Conference</dt><dd>Selected as a delegate, 5 to 7 February 2027</dd>
      <dt>Hack The Hunt 3.0</dt><dd>Third place, 21 November 2026</dd>
      <dt>WorldQuant Challenge</dt><dd>Bronze, Silver and Gold levels</dd>
      <dt>NexHack 2.0</dt><dd>National-level hackathon, 24 to 25 November 2026</dd></dl></section>
    <section><h2>Skills</h2><h3>Using now</h3><p>{skills.using.join(', ')}</p><h3>Learning</h3><p>{skills.learning.join(', ')}</p></section>
    <section><h2>Education</h2><h3>B.Tech, Computer Science and AI</h3><p>Newton School of Technology, Rishihood University. Class of 2030.</p><h3>On campus</h3><p>AIRIS AI Club and Creators Club</p><details className="q-courses"><summary>Seven AI courses, summer 2026</summary><p>{courses.join('; ')}</p></details></section>
    <footer><a href={links.github} target="_blank" rel="noopener">GitHub</a><a href={links.linkedin} target="_blank" rel="noopener">LinkedIn</a><Print /></footer>
  </main>;
}
