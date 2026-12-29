import * as THREE from 'three';
import { C, Kit, archFace, archFrame, archPoints, archWall, box, chhatri, cyl, soft, uniforms } from './all';
import { state, lerp, smooth } from './state';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
type Tick = (time: number, dt: number, near: (i: number) => boolean) => void;
const damp = (a: number, b: number, k: number, dt: number) => lerp(a, b, state.reduced ? 1 : 1 - Math.exp(-k * dt));

export const spots = { baton: V(-17, 0, -62), llm: V(16, 0, -86), mini: V(-17, 0, -110), hydra: V(17, 0, -134), jaipur: V(-20, 0, -158), samrat: V(16, 0, -198), pins: V(-19, 0, -232), tower: V(14, 0, -263) };
/* Hydra's rings leave their stand and hang over the road for the car to drive through */
export const hoops = { k: 0, at: [0, 1, 2].map(() => ({ p: V(0, 0, 0), d: V(0, 0, 1), hit: 0 })) };
type Tag = { stop: number; get(): { t: string; p: THREE.Vector3 }[] };
export const SAM = { L: 24, H: 16.5 };

export function instruments(kit: Kit, scene: THREE.Scene, matte: THREE.Material, brass: THREE.Material, small: boolean): { tick: Tick; live: { g: THREE.Object3D; stop: number }[]; tags: Tag[] } {
  const tags: Tag[] = [];
  const live: { g: THREE.Object3D; stop: number }[] = [], ticks: Tick[] = [], P = '#ec9a80', P2 = '#f2b596';
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; };
  const plinth = (r: number, x: number, z: number) => { kit.add(cyl(r, r + 0.35, 0.3, 48), C.trim, x, 0.15, z); kit.add(cyl(r - 0.5, r - 0.5, 0.12, 48), P2, x, 0.32, z); };

  { /* Rama Yantra: the baton passes round the ring */
    const { x, z } = spots.baton; plinth(8.4, x, z); const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); live.push({ g, stop: 2 });
    kit.at(x, 0.3, z, 0, 1, () => {
      for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; kit.at(Math.sin(a) * 6.2, 0, Math.cos(a) * 6.2, a, 1, () => { kit.add(archWall(2.44, 5.4, 0.8, [{ x: 0, w: 1.45, h: 3.9, c: 5 }], 0.03), P); for (const s of [0.42, -0.56]) kit.add(archFrame(1.45, 3.9, 0.12, 0.12), C.trim, 0, 0, s); kit.add(archFrame(0.5, 0.8, 0.08, 0.1), C.trim, 0, 4.3, 0.42); }); }
      kit.add(new THREE.TorusGeometry(6.25, 0.2, 10, 96), C.trim, 0, 5.5, 0, [Math.PI / 2, 0, 0]); kit.add(new THREE.LatheGeometry([[5.6, 5.5], [6.9, 5.5], [6.95, 5.72], [5.55, 5.72]].map(p => new THREE.Vector2(p[0], p[1])), 96), C.trim, 0, 0, 0);
      kit.add(cyl(0.22, 0.3, 6.6, 20), C.trim, 0, 3.3, 0);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; kit.add(box(0.05, 0.04, 3.6), C.trim, Math.sin(a) * 2.8, 0.1, Math.cos(a) * 2.8, [0, a, 0]); }
      for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.5; chhatri(kit, Math.sin(a) * 6.25, 5.7, Math.cos(a) * 6.25, 0.72, P); }
    });
    const crew = ['Codex', 'Claude', 'Antigravity', 'Gemini'].map((t, i) => ({ t, p: V(x + Math.sin(i * 1.571 + 0.5) * 6.25, 8.9, z + Math.cos(i * 1.571 + 0.5) * 6.25) })); tags.push({ stop: 2, get: () => crew });
    mesh(new THREE.SphereGeometry(0.4, 28, 18), brass, 0, 7, 0, g).castShadow = true;
    const ball = mesh(new THREE.SphereGeometry(0.5, 32, 20), brass, 0, 6.5, 6.2, g), trail = [...Array(10)].map((_, i) => mesh(new THREE.SphereGeometry(0.3 * (1 - i / 11), 14, 10), brass, 0, 6, 0, g)); let run = 0.5;
    ticks.push((_, dt, near) => { if (!near(2)) return; const b = state.baton, goal = b < 0 ? run + dt * 0.35 : Math.ceil((run - 0.5 - b * 1.571) / 6.2832 - 0.3) * 6.2832 + 0.5 + b * 1.571; run = b < 0 ? goal : damp(run, goal, 7, dt); const hop = (a: number) => 6.5 + Math.abs(Math.sin((a - 0.5) * 2)) * 0.7; ball.position.set(Math.sin(run) * 6.2, hop(run), Math.cos(run) * 6.2); trail.forEach((t, i) => { const a = run - (i + 1) * 0.085; t.position.set(Math.sin(a) * 6.2, hop(a), Math.cos(a) * 6.2); }); });
  }
  { /* Jai Prakash: a bowl of the sky, one bead per token */
    const { x, z } = spots.llm; plinth(7.4, x, z); const g = new THREE.Group(); g.position.set(x, 0.3, z); scene.add(g); live.push({ g, stop: 3 });
    kit.at(x, 0.3, z, 0, 1, () => {
      const pts = [[0, 0.3], ...[...Array(16)].map((_, i) => { const a = -Math.PI / 2 + ((i + 1) / 16) * (Math.PI / 2); return [Math.cos(a) * 4.6, 4.75 + Math.sin(a) * 4.45]; }), [5.25, 4.75], [5.25, 0]].map(p => new THREE.Vector2(p[0], p[1]));
      kit.add(new THREE.LatheGeometry(pts, 80), P);
      for (let i = 0; i < 6; i++) { const t = new THREE.TorusGeometry(4.52, 0.045, 6, 48, Math.PI); t.rotateZ(Math.PI); t.rotateY((i * Math.PI) / 6); kit.add(t, C.trim, 0, 4.78, 0); }
      for (const q of [0.35, 0.65]) kit.add(new THREE.TorusGeometry(Math.cos(-Math.PI / 2 + q * 1.571) * 4.52, 0.04, 6, 60), C.trim, 0, 4.75 + Math.sin(-Math.PI / 2 + q * 1.571) * 4.35, 0, [Math.PI / 2, 0, 0]);
      kit.add(new THREE.TorusGeometry(4.93, 0.17, 10, 90), C.trim, 0, 4.8, 0, [Math.PI / 2, 0, 0]);
      for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; kit.at(Math.sin(a) * 5.24, 0.25, Math.cos(a) * 5.24, a, 1, () => { kit.add(archFrame(1.05, 2.9, 0.1, 0.12), C.trim); kit.add(archFace(1.05, 2.9), i % 3 ? '#a5522c' : C.dark, 0, 0, 0.05, [0, 0, 0], { glow: i % 3 ? 2 : 0 }); }); }
    });
    const beads = [...Array(9)].map((_, i) => { const b = mesh(new THREE.SphereGeometry(0.46, 30, 20), brass, 0, 5, 0, g); b.scale.setScalar(0.001); void i; return b; });
    tags.push({ stop: 3, get: () => beads.slice(0, state.tokens).map((b, i) => ({ t: state.words[i] ?? '', p: V(x + b.position.x, b.position.y + 1.05, z + b.position.z) })) });
    const tg = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(27), 3)), line = new THREE.Line(tg, new THREE.LineBasicMaterial({ color: '#ffcf7a' })); line.frustumCulled = false; g.add(line);
    ticks.push((time, dt, near) => { if (!near(3)) return; const p = tg.attributes.position as THREE.BufferAttribute; beads.forEach((o, k) => { const on = k < state.tokens, a = k * 0.72 + time * 0.14, r = 3 - k * 0.12; o.scale.setScalar(damp(o.scale.x, on ? 1 : 0.001, 7, dt)); o.position.set(Math.cos(a) * r, 5.0 + k * 0.52 + Math.sin(time * 0.9 + k) * 0.1, Math.sin(a) * r); const v = beads[Math.min(k, state.tokens - 1)].position; p.setXYZ(k, v.x, v.y, v.z); }); p.needsUpdate = true; });
  }
  { /* Rashivalaya: six dials, height = live PageRank, arcs = links */
    const { x, z } = spots.mini; plinth(8.6, x, z); const g = new THREE.Group(); g.position.set(x, 0.34, z); scene.add(g); live.push({ g, stop: 4 });
    const at = (i: number) => [Math.cos((i * Math.PI) / 3 + 0.3) * 5.6, Math.sin((i * Math.PI) / 3 + 0.3) * 5.6];
    const sk = new Kit(); sk.add(archWall(1.9, 1, 0.9, [{ x: 0.25, w: 0.5, h: 0.62 }], 0.02), P); sk.add(box(1.96, 0.05, 1), C.trim, 0, 1.02, 0); for (const s of [-1, 1]) sk.add(cyl(0.12, 0.14, 1, 8), C.trim, s * 0.95, 0.5, 0.47); const dg = sk.geometry();
    const dials = [...Array(6)].map((_, i) => { const [a, b] = at(i); kit.add(cyl(1.75, 1.85, 0.24, 40), C.trim, x + a, 0.46, z + b); const m = mesh(dg, matte, a, 0.2, b, g); m.receiveShadow = true; m.rotation.y = (-i * Math.PI) / 3 + 0.6; m.scale.y = 0.01; const top = mesh(new THREE.SphereGeometry(0.3, 22, 16), brass, a, 1, b, g); return { m, top, a, b }; });
    const names = ['Food guide', 'Best pizza', 'Canteen blog', 'Recipes', 'Cheap eats', 'Pizza pizza pizza']; tags.push({ stop: 4, get: () => dials.map((d, i) => ({ t: `${names[i]} ${Math.round(state.scores[i] * 100)}%`, p: V(x + d.a, d.top.position.y + 1.1, z + d.b) })) });
    const arcs = new THREE.Group(); g.add(arcs); let sig = '';
    const pulses = [...Array(18)].map(() => mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.8, 0.7) }), 0, -5, 0, g)); let curves: THREE.QuadraticBezierCurve3[] = [];
    ticks.push((time, dt, near) => {
      if (!near(4)) return;
      const s = JSON.stringify(state.links);
      if (s !== sig) { sig = s; arcs.children.forEach(c => (c as THREE.Mesh).geometry.dispose()); arcs.clear(); curves = []; state.links.forEach((l, i) => l.forEach(j => { const a = dials[i], b = dials[j], ya = 1.9 + state.scores[i] * 15, yb = 1.9 + state.scores[j] * 15, c = new THREE.QuadraticBezierCurve3(V(a.a, ya, a.b), V((a.a + b.a) * 0.35, Math.max(ya, yb) + 2.6, (a.b + b.b) * 0.35), V(b.a, yb, b.b)); curves.push(c); arcs.add(new THREE.Mesh(new THREE.TubeGeometry(c, 28, 0.05, 6), brass)); })); }
      dials.forEach((d, k) => { const h = 1.2 + state.scores[k] * 15; d.m.scale.y = damp(d.m.scale.y, h, 5, dt); d.top.position.y = 0.2 + d.m.scale.y + 0.5; });
      pulses.forEach((p, i) => { const c = curves[i]; if (!c) { p.position.y = -9; return; } c.getPoint((time * 0.28 + i * 0.37) % 1, p.position); });
    });
  }
  { /* Chakra Yantra: three rings, one per model */
    const { x, z } = spots.hydra; plinth(7.6, x, z); const g = new THREE.Group(); g.position.set(x, 0.3, z); g.rotation.y = -0.9; scene.add(g); live.push({ g, stop: 5 });
    kit.at(x, 0.3, z, -0.9, 1, () => { for (let i = 0; i < 4; i++) kit.add(soft(10.6 - i * 0.7, 0.28, 4.6 - i * 0.7, 0.05), i % 2 ? P2 : C.trim, 0, 0.14 + i * 0.28, 0); for (const s of [-1, 1]) { kit.at(s * 4.5, 1.1, 0, Math.PI / 2, 1, () => { kit.add(archWall(2, 7.4, 0.95, [{ x: 0, w: 1.05, h: 3.2, c: 5 }], 0.05), P); for (const q of [0.5, -0.62]) { kit.add(archFrame(1.05, 3.2, 0.12, 0.12), C.trim, 0, 0, q); kit.add(archFrame(0.8, 1.7, 0.1, 0.12), C.trim, 0, 4.4, q); } }); kit.add(soft(1.5, 0.2, 2.5, 0.06), C.trim, s * 4.5, 8.55, 0); chhatri(kit, s * 4.5, 8.6, 0, 0.92, P); } });
    const rings = [3.75, 3.05, 2.35].map(r => { const q = new THREE.Group(); q.position.y = 5.5; g.add(q); mesh(new THREE.TorusGeometry(r, 0.15, 18, 110), brass, 0, 0, 0, q); mesh(new THREE.TorusGeometry(r - 0.22, 0.035, 8, 110), brass, 0, 0, 0, q); for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283, t = mesh(box(0.05, i % 6 ? 0.18 : 0.36, 0.05), brass, Math.cos(a) * (r - 0.2), Math.sin(a) * (r - 0.2), 0, q); t.rotation.z = a - Math.PI / 2; } return q; });
    const coreM = (brass as THREE.MeshStandardMaterial).clone(); coreM.emissive.set('#ff9a3c'); const core = mesh(new THREE.SphereGeometry(0.72, 40, 26), coreM, 0, 5.5, 0, g), spinUp = [0, 0, 0], extra = [0, 0, 0]; let glowK = 0;
    const home = V(0, 5.5, 0), lp = V(0, 0, 0), ld = V(0, 0, 0), Zp = V(0, 0, 1), qq = new THREE.Quaternion(), gi = new THREE.Quaternion(), sizes = [3.75, 3.05, 2.35], up = [0, 1, 2].map(() => V(0, 0, 0)); g.updateMatrixWorld(); g.getWorldQuaternion(gi).invert();
    tags.push({ stop: 5, get: () => ['Leviathan', 'Viper', 'Sprite'].map((t, k) => { const a = 0.75 + k * 1.05; up[k].set(Math.cos(a) * sizes[k], Math.sin(a) * sizes[k], 0).applyQuaternion(rings[k].quaternion).add(rings[k].position); g.localToWorld(up[k]); return { t, p: up[k] }; }) });
    ticks.push((time, _dt, near) => { if (!near(5)) return; const w = 0.5 - 0.5 * Math.cos(time * 0.35); rings.forEach((r, k) => { const busy = state.council === 4 ? 0 : state.council > k ? 1 : 0; spinUp[k] = damp(spinUp[k], busy, 4, _dt); extra[k] += spinUp[k] * _dt * (3.2 + k); r.rotation.x = w * (time * 0 + k * 1.05 + 0.5) + Math.sin(time * 0.3 + k) * 0.25; r.rotation.y = w * (k * 1.6 + 0.4) + time * (0.22 - k * 0.09) + extra[k]; }); if (hoops.k > 0) { g.updateMatrixWorld(); rings.forEach((r, k) => { const o = hoops.at[k], e = Math.min(1, Math.max(0, hoops.k * 1.5 - k * 0.25)), q = e * e * (3 - 2 * e); lp.copy(o.p); g.worldToLocal(lp); r.position.lerpVectors(home, lp, q); r.position.y += Math.sin(q * Math.PI) * 4; ld.copy(o.d).applyQuaternion(gi); qq.setFromUnitVectors(Zp, ld); r.quaternion.slerp(qq, q); r.scale.setScalar(lerp(1, (3.95 / sizes[k]) * (1 + o.hit * 0.09), q)); }); } else rings.forEach(r => { r.position.copy(home); r.scale.setScalar(1); }); glowK = damp(glowK, state.council === 4 ? 1 : 0, 4, _dt); core.scale.setScalar(1 + glowK * 0.35); coreM.emissiveIntensity = glowK * 2.4 + uniforms.uNight.value * 0.25; });
  }
  { /* Palace of windows for The Jaipur Journals */
    const { x, z } = spots.jaipur;
    kit.at(x, 0, z, Math.PI / 2 - 0.35, 1, () => {
      let y = 0; const rows = [13, 13, 11, 7, 3];
      rows.forEach((n, l) => {
        const w = n * 1.5, h = 2.9; kit.add(box(w, h, 3.4), P, 0, y + h / 2, -1.7); kit.add(soft(w + 0.4, 0.16, 3.8, 0.05), C.trim, 0, y + h, -1.6);
        for (let i = 0; i < n; i++) { const q = (i - (n - 1) / 2) * 1.5; if (l === 0 && i === 6) { kit.add(archFrame(1.3, 2.5, 0.12, 0.2), C.trim, q, 0, 0.0); kit.add(archFace(1.3, 2.5), C.dark, q, 0, 0.02); continue; }
          if (i % 2 === 0) { kit.add(cyl(0.62, 0.62, 2.0, 8), P2, q, y + 1.25, 0.02); kit.add(cyl(0.72, 0.62, 0.1, 8), C.trim, q, y + 0.28, 0.02); kit.add(cyl(0.75, 0.68, 0.1, 8), C.trim, q, y + 2.28, 0.02); kit.add(new THREE.SphereGeometry(0.6, 14, 8, 0, 7, 0, Math.PI / 2), P, q, y + 2.32, 0.02); for (const s of [-0.785, 0, 0.785]) kit.at(q, y + 0.62, 0.02, s, 1, () => { kit.add(archFace(0.34, 1.25), '#a5522c', 0, 0, 0.585, [0, 0, 0], { glow: (i + l) % 3 ? 2.6 : 0.6 }); kit.add(archFrame(0.34, 1.25, 0.05, 0.04), C.trim, 0, 0, 0.57); }); }
          else { kit.add(archFrame(0.62, 1.6, 0.09, 0.1), C.trim, q, y + 0.5, 0); kit.add(archFace(0.62, 1.6), '#a5522c', q, y + 0.5, 0.03, [0, 0, 0], { glow: (i * 3 + l) % 4 ? 2.2 : 0.4 }); } }
        y += h; if (l > 1) for (const s of [-1, 1]) chhatri(kit, s * (rows[l - 1] * 0.75 - 0.9), y - h, -0.9, 0.62, P);
      });
      kit.add(new THREE.SphereGeometry(2.2, 24, 10, 0, 7, 0, Math.PI / 2), P, 0, y, -1.7); chhatri(kit, 0, y + 1.9, -1.7, 0.8, P);
    });
  }
  { /* Samrat Yantra: the great sundial */
    const { x, z } = spots.samrat, { L, H } = SAM;
    kit.at(x, 0, z, 0.32, 1, () => {
      const tri = new THREE.Shape([[-L / 2, 0], [L / 2, 0], [L / 2, H], [L / 2 - 1.1, H], [-L / 2, 0.5]].map(p => new THREE.Vector2(p[0], p[1])));
      for (const [a, w, h, y] of [[-1.6, 1.5, 3.4, 0.6], [2.2, 2.2, 5.2, 0.6], [7, 2.8, 7.4, 0.6], [7.9, 1.2, 2.2, 10.2]]) { const f = archFrame(w, h, 0.18, 0.2).translate(0, y, 0); for (const s of [1.12, -1.32]) kit.add(f, C.trim, a, 0, s); const p = new THREE.Path(archHole(w, h).map(q => new THREE.Vector2(q.x + a, q.y + y))); tri.holes.push(p); }
      const wall = new THREE.ExtrudeGeometry(tri, { depth: 0.5, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 1 }); kit.add(wall, P, 0, 0, 0.62); kit.add(wall, P, 0, 0, -1.12);
      const n = 60, run = L - 1.1, rise = H - 0.5; for (let i = 0; i < n; i++) kit.add(box(run / n + 0.03, 0.42, 1.4), C.trim, -L / 2 + ((i + 0.5) * run) / n, 0.42 + ((i + 0.5) * rise) / n - 0.16, 0);
      for (const s of [0.9, -0.9]) kit.add(soft(Math.hypot(run, rise), 0.2, 0.62, 0.06), C.trim, -0.55, (H + 0.5) / 2 + 0.12, s, [0, 0, Math.atan2(rise, run)]);
      kit.add(soft(4.4, 0.4, 4.4, 0.1), C.trim, L / 2 - 0.9, H + 0.1, 0); chhatri(kit, L / 2 - 0.9, H + 0.3, 0, 1.75, P);
      /* the two hour quadrants */
      const R = 8.2, cy = 8.7, q = new THREE.Shape(); q.moveTo(0, 0); q.lineTo(0, cy - R); q.absarc(0, cy, R, -Math.PI / 2, -0.06, false); q.lineTo(R + 1.2, cy - 0.45); q.lineTo(R + 1.2, 0);
      const qg = new THREE.ExtrudeGeometry(q, { depth: 4.2, bevelEnabled: false, curveSegments: 48 });
      for (const s of [1, -1]) { kit.add(qg, P, s > 0 ? 3.4 : -0.8, 0, s * 1.2, [0, (-s * Math.PI) / 2, 0]); for (let i = 0; i < 49; i++) { const a = -Math.PI / 2 + (i * (Math.PI / 2 - 0.08)) / 48; kit.add(box(i % 4 ? 1.3 : 4.1, 0.05, i % 4 ? 0.06 : 0.12), C.trim, i % 4 ? (i % 2 ? 2.6 : 0) : 1.3, cy + Math.sin(a) * (R - 0.02), s * (1.2 + Math.cos(a) * (R - 0.02)), [-s * (a + Math.PI / 2), 0, 0]); } }
    });
  }
  { /* A square of pins: noise tuned into signal */
    const { x, z } = spots.pins, n = small ? 30 : 46, pitch = 17 / n, g = new THREE.CylinderGeometry(0.42 * pitch, 0.42 * pitch, 1, 8); g.translate(0, 0.5, 0);
    kit.add(soft(19.6, 0.5, 19.6, 0.12), C.trim, x, 0.25, z); kit.add(box(17.6, 0.1, 17.6), C.dark, x, 0.5, z);
    const im = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0, emissive: '#ffffff', emissiveIntensity: 0 }), n * n), m = new THREE.Matrix4(), c = new THREE.Color(), lo = new THREE.Color('#17788a'), hi = new THREE.Color('#ffb01f'); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.position.set(x, 0.5, z); scene.add(im);
    const pinNight = { value: 0 }; (im.material as THREE.MeshStandardMaterial).onBeforeCompile = s => { s.uniforms.pn = pinNight; s.fragmentShader = 'uniform float pn;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance=vColor.rgb*vColor.r*pn*1.5+vColor.rgb*pn*.22;'); };
    const seed = [...Array(n * n)].map((_, i) => (Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1)); let tune = 1;
    ticks.push((time, dt, near) => { if (!near(8)) { im.visible = near(7); if (time) return; } im.visible = true; pinNight.value = smooth(0.35, 0.85, state.t); tune = damp(tune, state.tune, 4, dt); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const k = i * n + j, u = (i / n - 0.5) * 2, v = (j / n - 0.5) * 2, r = Math.hypot(u, v), sig = 0.5 + 0.5 * Math.sin(u * 5.2 + v * 2.1 - time * 1.1) * Math.exp(-r * r * 0.5), noi = 0.5 + 0.5 * Math.sin(seed[k] * 60 + time * (1 + seed[k] * 2.4)), h = lerp(noi * 0.9, sig, tune); m.makeScale(1, 0.12 + h * 3.1, 1).setPosition(u * 8.6, 0, v * 8.6); im.setMatrixAt(k, m); im.setColorAt(k, c.copy(lo).lerp(hi, h * h)); } im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; });
  }
  tags.push({ stop: 6, get: () => [{ t: 'Hawa Mahal', p: V(spots.jaipur.x, 17.6, spots.jaipur.z) }] }, { stop: 7, get: () => [{ t: 'The great sundial', p: V(spots.samrat.x + 9.4, 21.6, spots.samrat.z - 3.2) }] }, { stop: 9, get: () => [{ t: 'One flame, one commit', p: V(spots.tower.x, 14.6, spots.tower.z) }] });
  return { tick: (t, dt, near) => ticks.forEach(f => f(t, dt, near)), live, tags };
}
const archHole = (w: number, h: number) => archPoints(w, h).reverse();
