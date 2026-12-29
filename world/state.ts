/* One plain object shared by the page and the 3D world. The page writes, the world reads. */
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

const n = 6;
export const startLinks = [[1], [0, 2], [1, 3], [1, 4], [1], [0]];
export function pageRank(links: number[][]) {
  const d = 0.85;
  let pr = Array(n).fill(1 / n) as number[];
  for (let k = 0; k < 120; k++) {
    const nx = Array(n).fill((1 - d) / n) as number[];
    links.forEach((l, i) => l.forEach(j => (nx[j] += (d * pr[i]) / l.length)));
    pr = nx;
  }
  return pr;
}

export const state = {
  section: 0,          // continuous scroll position, 1.0 = second stop centred
  tokens: 1,
  links: startLinks.map(l => [...l]),
  scores: pageRank(startLinks),
  words: ['the'] as string[],
  baton: -1,
  council: 0,          // 0 idle, 1 to 3 models answering, 4 judged
  repo: -1,            // repository picked at the lamp tower
  speed: 0, gate: 0, lift: 0, bells: 0, ring: 0, labels: [] as { t: string; x: number; y: number; o: number }[],
  mile: 7,
  tune: 1,
  night: false,
  t: 0,                // 0 day, 1 night, animated
  mx: 0, my: 0,
  reduced: false,
};
