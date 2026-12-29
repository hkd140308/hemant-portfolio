import * as THREE from 'three';

/* The city is cut into short stretches of road, so only what the camera can see is ever drawn. */
export const CELL = 24;
export type Placed = { x: number; z: number; m: THREE.Matrix4; c?: THREE.Color };
export type Patch = { o: THREE.InstancedMesh; x: number; z: number; n: number };
export function patches(geo: THREE.BufferGeometry, mat: THREE.Material, list: Placed[], shadow: boolean, wide = 200): Patch[] {
  const by = new Map<string, Placed[]>(); for (const p of list) { const k = `${Math.floor(p.z / CELL)},${Math.floor(p.x / wide + 0.5)}`; by.get(k)?.push(p) ?? by.set(k, [p]); }
  return [...by.values()].map(L => {
    const o = new THREE.InstancedMesh(geo, mat, L.length); L.forEach((p, i) => { o.setMatrixAt(i, p.m); if (p.c) o.setColorAt(i, p.c); });
    o.castShadow = shadow; o.receiveShadow = true; o.computeBoundingSphere(); o.boundingSphere!.radius += 0.6; const c = o.boundingSphere!.center; return { o, x: c.x, z: c.z, n: L.length };
  });
}
/* Small plants thin out with distance, where the painted ground already carries the colour */
export const thin = (list: Patch[], eye: THREE.Vector3, near: number, far: number, least = 0) => { for (const p of list) { const d = Math.max(0, Math.hypot(p.x - eye.x, p.z - eye.z, eye.y) - CELL * 0.5), k = 1 - Math.min(1, Math.max(0, (d - near) / (far - near))); p.o.count = Math.ceil(p.n * Math.max(least, k)); p.o.visible = p.o.count > 0 && k + least > 0.01; } };

/* The screen's own refresh time in ms, measured while nothing is being drawn */
export const refresh = () => new Promise<number>(done => {
  const a: number[] = []; let last = 0; const end = () => { clearTimeout(t); a.sort((x, y) => x - y); done(a.length < 8 ? 16.7 : Math.min(33.4, Math.max(6.9, a[a.length >> 1]))); }, t = setTimeout(end, 900);
  const f = (n: number) => { if (last) a.push(n - last); last = n; if (a.length < 24) requestAnimationFrame(f); else end(); }; requestAnimationFrame(f);
});
/* Holds a steady frame rate: lowers sharpness a little at a time, and never bounces back and forth.
   A fast screen that still cannot be kept up with settles on an even half rate, which looks smoother than an uneven one. */
export function governor(down: (slow: boolean) => boolean, half: () => void, restore: () => void) {
  let goal = 16.7, bad = 0, n = 0, sum = 0, first = 0, steps = 0;
  return { goal(ms: number) { goal = ms; n = sum = bad = 0; }, reset() { n = sum = 0; }, add(ms: number) {
    if (ms > 200) { n = sum = 0; return; } sum += ms; if (++n < 45) return; const mean = sum / n; n = sum = 0;
    if (mean < goal * 1.2) { bad = steps = 0; return; } if (++bad < 2) return; bad = 0;
    /* two steps down and no faster: the browser or battery saver is setting the pace, so give the sharpness back */
    if (!steps) first = mean; else if (steps === 2 && mean > first * 0.93) { restore(); goal = mean; steps = 0; return; }
    steps++; if (!down(mean > 28) && goal < 12) { half(); goal *= 2; }
  } };
}
