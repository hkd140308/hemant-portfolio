// Refreshes app/github.json from the public GitHub API: node scripts/github.mjs
import { writeFileSync } from 'node:fs';
const user = 'hkd140308', get = async p => { const r = await fetch('https://api.github.com' + p); if (!r.ok) throw new Error(p + ' ' + r.status); return r.json(); };
const repos = (await get(`/users/${user}/repos?per_page=100`)).filter(r => !r.fork), days = {}, out = [];
for (const r of repos) {
  let n = 0; for (let page = 1; page < 6; page++) { const c = await get(`/repos/${user}/${r.name}/commits?per_page=100&page=${page}`); c.forEach(x => { const d = x.commit.author.date.slice(0, 10); days[d] = (days[d] || 0) + 1; }); n += c.length; if (c.length < 100) break; }
  const langs = await get(`/repos/${user}/${r.name}/languages`);
  out.push({ name: r.name, language: r.language, commits: n, pushed: r.pushed_at.slice(0, 10), url: r.html_url, languages: langs });
}
const data = { user, asOf: new Date().toISOString().slice(0, 10), repos: out.sort((a, b) => b.commits - a.commits), days };
writeFileSync(new URL('../app/github.json', import.meta.url), JSON.stringify(data, null, 1)); console.log(out.map(r => `${r.name} ${r.commits} ${JSON.stringify(r.languages)}`).join('\n'), '\n', JSON.stringify(days));
