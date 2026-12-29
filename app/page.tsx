import { Copy, Gmail } from './Mail';
import { Demo, Shot, Tune } from './Demos';
import GitHub from './GitHub';
import Journey from './Journey';
import Shell from './Shell';
import { courses, links, projects, skills } from './content';

const sides = ['right', 'left', 'right', 'wide', 'right'];
const Letters = ({ t, from }: { t: string; from: number }) => <span className="line" aria-hidden="true">{[...t].map((c, i) => <i key={i} style={{ '--i': i + from } as React.CSSProperties}>{c}</i>)}</span>;

/* Headings rise letter by letter; sentences settle word by word. Screen readers get the plain text. */
const Title = ({ t }: { t: string }) => { let n = 0; return <h2 tabIndex={-1} aria-label={t}>{t.split(' ').map((w, k) => <span key={k} aria-hidden="true"><span className="wd">{[...w].map((c, i) => <i key={i} style={{ '--i': n++ } as React.CSSProperties}>{c}</i>)}</span>{' '}</span>)}</h2>; };
const Say = ({ t, from = 0 }: { t: string; from?: number }) => <p>{t.split(' ').map((w, i) => <span key={i}><span className="w" style={{ '--i': i + from } as React.CSSProperties}>{w}</span>{' '}</span>)}</p>;

export default function Page() {
  return <>
    <a className="skip" href="#about">Skip to content</a>
    <Shell />
    <main>
      <section id="top"><div className="hero"><h1 aria-label="Hemant Kumar" tabIndex={-1}><Letters t="Hemant" from={0} /><Letters t="Kumar" from={3} /></h1><p>I study computer science and AI, research trading signals, and build things you can take apart.</p><div className="cue"><button className="btn" data-ride>Open the gates</button><a className="btn quiet" href="/quick">30-second version</a><span>or just scroll</span></div></div></section>
      <section id="about" className="left"><div className="panel">
        <Title t="Curious first, then careful" />
        <div className="who"><img src="/img/portrait.jpg" alt="Hemant Kumar in a dark suit and paisley tie" width={960} height={1280} /><Say t="I’m a first-year B.Tech student in Computer Science and AI at Newton School of Technology, Rishihood University. I’m based in Delhi." /></div>
        <Say t="On WorldQuant BRAIN I design, test and refine quantitative signals as an approved Research Consultant. The rest of the time I learn by building, usually tools that open up something most people only use from the outside." />
        <Say t="On campus I’m part of the AIRIS AI Club and the Creators Club." />
      </div></section>
      {projects.map((p, i) => <section key={p.id} id={p.id} className={sides[i]}><article className="panel">
        <div className="intro"><Title t={p.name} /><Say t={p.line} /><p className="place">{p.place}</p>{sides[i] === 'wide' && <Shot p={p} />}</div>
        <div className="demo"><Demo p={p} /></div>
        <div className="foot"><p className="made">{p.stack}. Built with AI assistance.</p>
        {p.live ? <div className="row"><a className="btn" href={p.live} target="_blank" rel="noopener">Open live site</a><a className="btn quiet" href={p.repo} target="_blank" rel="noopener">View code</a></div> : <p className="made">Not public yet. Launching soon.</p>}</div>
      </article></section>)}
      <section id="journey" className="wide"><div className="panel"><Title t="One year, told by a sundial" /><p className="hint">Drag along the year. The sun and the shadows move with you.</p><Journey /></div></section>
      <section id="research" className="right"><div className="panel">
        <Title t="Finding the signal" />
        <Say t="I’m an approved Research Consultant on WorldQuant BRAIN, after reaching Bronze, Silver and Gold in the WorldQuant Challenge. The work is telling a real pattern apart from noise." />
        <Tune />
        <div className="skills"><div><h3>Using now</h3><ul>{skills.using.map((s, i) => <li key={s} style={{ '--i': i } as React.CSSProperties}>{s}</li>)}</ul></div><div><h3>Learning</h3><ul>{skills.learning.map((s, i) => <li key={s} style={{ '--i': i + 2 } as React.CSSProperties}>{s}</li>)}</ul></div></div>
        <details><summary>Seven AI courses, summer 2026</summary><ul>{courses.map(c => <li key={c}>{c}</li>)}</ul></details>
      </div></section>
      <section id="github" className="left"><div className="panel">
        <Title t="A lamp for every commit" />
        <Say t="This is a deepmala, a temple lamp tower. Each flame outside is one public commit of mine on GitHub." />
        <div className="demo"><GitHub /></div>
        <div className="row"><a className="btn" href={links.github} target="_blank" rel="noopener">Open my GitHub</a></div>
      </div></section>
      <section id="honours" className="left"><div className="honours">
        <Title t="The view from the top" />
        <article className="letter"><h3>Selected for the 2027 HPAIR Harvard Conference</h3><p>Delegate, 5 to 7 February 2027. Organised by the Harvard College Project for Asian and International Relations. This year’s theme is “Tuning In: The Search for Signal”.</p></article>
        <article className="third"><b aria-hidden="true">3</b><div><h3>Third place, Hack The Hunt 3.0</h3><p>An eight-hour cybersecurity treasure hunt at Rishihood University, 21 November 2026.</p></div></article>
      </div></section>
      <section id="contact"><div className="contact">
        <Title t="Come and say hello" />
        <Say t="I’m open to internships, collaborations and good conversations about technology and quant research." />
        <Copy />
        <div className="row"><a className="btn" href={`mailto:${links.email}`}>Email me</a><Gmail /><a className="btn quiet" href={links.github} target="_blank" rel="noopener">GitHub</a><a className="btn quiet" href={links.linkedin} target="_blank" rel="noopener">LinkedIn</a></div>
      </div></section>
    </main>
  </>;
}
