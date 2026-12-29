import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { patches, type Patch, type Placed } from './cells';
import type { Wild } from './nature';
import { C, Kit, cyl, rng, soft, uniforms } from './kit';

/* The char bagh: lawns, flower borders and water rills laid out on a plan the ground shader reads. */
export const PLAN = { x0: -64, x1: 64, z0: -306, z1: 14, s: 8 };
export type Plan = { tex: THREE.CanvasTexture; at: (x: number, z: number) => [number, number, number] };
export function plan(road: THREE.Curve<THREE.Vector3>, plazas: [number, number, number][], pools: [number, number][], crossings: [number, number, number, number][]): Plan {
  const { x0, x1, z0, z1, s } = PLAN, c = document.createElement('canvas'); c.width = (x1 - x0) * s; c.height = (z1 - z0) * s;
  const g = c.getContext('2d', { willReadFrequently: true })!; g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.scale(s, s); g.translate(-x0, -z0); g.lineCap = 'round'; g.lineJoin = 'round';
  const pts = road.getPoints(400).filter(p => p.z < -47), line = (w: number, col: string) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p.x, p.z) : g.moveTo(p.x, p.z))); g.stroke(); }, disc = (x: number, z: number, r: number, col: string) => { g.fillStyle = col; g.beginPath(); g.arc(x, z, r, 0, 7); g.fill(); };
  g.fillStyle = '#f00'; g.fillRect(-41, -286, 82, 238);
  for (const [x, z] of pools) { /* a quartered garden with a lotus pool */
    g.fillStyle = '#0f0'; g.fillRect(x - 10, z - 9, 20, 18); g.fillStyle = '#000'; g.fillRect(x - 9, z - 8, 18, 16); g.fillStyle = '#f00'; for (const a of [-1, 1]) for (const b of [-1, 1]) { g.fillRect(x + a * 4.9 - 3.3, z + b * 4.4 - 2.8, 6.6, 5.6); } g.fillStyle = '#0f0'; for (const a of [-1, 1]) for (const b of [-1, 1]) disc(x + a * 4.9, z + b * 4.4, 1.3, '#0f0');
    g.fillStyle = '#00f'; g.fillRect(x - 9, z - 0.45, 18, 0.9); g.fillRect(x - 0.45, z - 8, 0.9, 16); disc(x, z, 3.1, '#000'); disc(x, z, 2.6, '#00f');
  }
  line(17.4, '#0f0'); line(14.8, '#000'); line(14, '#00f'); line(12.2, '#000');
  for (const [x, z, r] of plazas) { disc(x, z, r + 1.1, '#0f0'); disc(x, z, r, '#000'); const n = pts.reduce((a, b) => (Math.hypot(a.x - x, a.z - z) < Math.hypot(b.x - x, b.z - z) ? a : b)); g.strokeStyle = '#000'; g.lineCap = 'butt'; g.lineWidth = 7.4; g.beginPath(); g.moveTo(x, z); g.lineTo(n.x, n.z); g.stroke(); }
  for (const [a, b, d, e] of crossings) { g.strokeStyle = '#000'; g.lineWidth = 6; g.beginPath(); g.moveTo(a, b); g.lineTo(d, e); g.stroke(); }
  const px = g.getImageData(0, 0, c.width, c.height).data, tex = new THREE.CanvasTexture(c); tex.flipY = false; tex.anisotropy = 8; tex.colorSpace = THREE.NoColorSpace;
  return { tex, at: (x, z) => { const i = (Math.floor((z - z0) * s) * c.width + Math.floor((x - x0) * s)) * 4; return x < x0 || x > x1 || z < z0 || z > z1 ? [0, 0, 0] : [px[i] / 255, px[i + 1] / 255, px[i + 2] / 255]; } };
}

const sway = (m: THREE.Material, amount: string, glow = 0) => { m.onBeforeCompile = s => { if (glow) { s.uniforms.uNight = uniforms.uNight; s.fragmentShader = 'uniform float uNight;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `totalEmissiveRadiance=diffuseColor.rgb*mix(vec3(1.,.93,.7),vec3(.1,.1,.22),uNight)*${glow.toFixed(2)};`); } s.uniforms.uTime = uniforms.uTime; s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n{vec4 q=instanceMatrix*vec4(position,1.);float w=sin(uTime*1.5+q.x*.6+q.z*.5)+.5*sin(uTime*3.7+q.x*1.9);transformed.x+=w*${amount};transformed.z+=w*.6*${amount};}`); }; return m; };

/* Leaves are painted once on a small canvas and scattered as cards, so crowns look soft and leafy. */
function leafTexture(kind: 'leaf' | 'frond' | 'petal') {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!, r = rng(kind.length * 7);
  if (kind === 'frond') { g.lineCap = 'round'; for (let i = 0; i < 46; i++) { const y = 250 - i * 5.3, l = 118 * Math.sin(0.35 + (i / 46) * 2.55); for (const s of [-1, 1]) { g.strokeStyle = `hsl(0 0% ${74 + r() * 26}%)`; g.lineWidth = 4.6; g.beginPath(); g.moveTo(128, y); g.quadraticCurveTo(128 + s * l * 0.5, y - 20, 128 + s * l, y - 12 + r() * 8); g.stroke(); } } g.strokeStyle = '#c9b98a'; g.lineWidth = 6; g.beginPath(); g.moveTo(128, 256); g.lineTo(128, 8); g.stroke(); }
  else for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 92, w = kind === 'petal' ? 17 : 12, h = kind === 'petal' ? 20 : 30; g.save(); g.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d); g.rotate(a + r() * 1.6 - 0.8); const l = 66 + r() * 34; g.fillStyle = `hsl(0 0% ${l}%)`; g.beginPath(); g.moveTo(0, -h); g.quadraticCurveTo(w, 0, 0, h); g.quadraticCurveTo(-w, 0, 0, -h); g.fill(); g.strokeStyle = `hsl(0 0% ${l - 16}%)`; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, -h); g.lineTo(0, h); g.stroke(); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
type Card = [number, number, number, number, number, number, number, number, string, number]; /* xyz, size, normal, light, colour, spin */
function cards(list: Card[], seed: number) {
  const P: number[] = [], N: number[] = [], U: number[] = [], K: number[] = [], r = rng(seed), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), c = new THREE.Color();
  for (const [x, y, z, s, nx, ny, nz, l, col] of list) { q.setFromEuler(e.set(r() * 6.28, r() * 6.28, r() * 6.28)); c.set(col).multiplyScalar(l); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { v.set(a * s, b * s, 0).applyQuaternion(q); P.push(x + v.x, y + v.y, z + v.z); N.push(nx, ny, nz); U.push(a / 2 + 0.5, b / 2 + 0.5); K.push(c.r, c.g, c.b); } }
  const g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', K, 3]] as const) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); return g;
}
function limb(k: Kit, a: number[], b: number[], r0: number, r1: number, bend: number) { const A = new THREE.Vector3(...(a as [number, number, number])), B = new THREE.Vector3(...(b as [number, number, number])), m = A.clone().lerp(B, 0.5); m.x += bend; const t = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(A, m, B), 8, 1, 7), p = t.attributes.position, cv = t.parameters.path; for (let i = 0; i <= 8; i++) { const o = cv.getPointAt(i / 8), rr = r0 + (r1 - r0) * (i / 8); for (let j = 0; j <= 7; j++) { const q = i * 8 + j; p.setXYZ(q, o.x + (p.getX(q) - o.x) * rr, o.y + (p.getY(q) - o.y) * rr, o.z + (p.getZ(q) - o.z) * rr); } } k.add(t, '#7a5140'); }

export type Tree = { kind: 0 | 1 | 2 | 3; x: number; z: number; s: number; r: number };
export function grove(list: Tree[], matte: THREE.Material, small: boolean, wild: Wild | null) {
  const out = new THREE.Group(), dens = small ? 0.6 : 1, leaf = leafTexture('leaf'), frond = leafTexture('frond'), petal = leafTexture('petal');
  const kinds = [0, 1, 2, 3].map(kind => {
    const k = new Kit(), r = rng(31 + kind), L: Card[] = [];
    if (kind === 0) { /* neem: spreading crown */
      limb(k, [0, 0, 0], [0.12, 1.7, 0], 0.24, 0.16, 0.1); const blobs: number[][] = [[0, 3.35, 0, 1.15]]; for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3, q = 1.05 + r() * 0.3, y = 2.5 + (i % 3) * 0.32; limb(k, [0.12, 1.6, 0], [Math.cos(a) * q, y, Math.sin(a) * q], 0.12, 0.035, 0.1); blobs.push([Math.cos(a) * q, y + 0.25, Math.sin(a) * q, 0.78 + r() * 0.25]); }
      blobs.forEach(([bx, by, bz, R], j) => { for (let i = 0; i < 74 * dens * (R / 0.85) ** 2; i++) { const u = r() * 2 - 1, a = r() * 6.28, w = Math.sqrt(1 - u * u), d = R * (0.72 + r() * 0.36), nx = w * Math.cos(a), nz = w * Math.sin(a), x = bx + nx * d, y = by + u * d * 0.82, z = bz + nz * d, up = Math.min(1, Math.max(0, (y - 1.9) / 2.4)); L.push([x, y, z, 0.27 + r() * 0.1, nx * 0.6 + x * 0.25, u * 0.6 + 0.45, nz * 0.6 + z * 0.25, 0.5 + up * 0.62, ['#93c04a', '#aecb58', '#74ad4c', '#c6d668'][Math.floor(r() * 4)], j]); } });
    } else if (kind === 1) { /* ashoka: a tall soft spire */
      limb(k, [0, 0, 0], [0, 5.4, 0], 0.13, 0.03, 0.04); for (let i = 0; i < 430 * dens; i++) { const t = Math.pow(r(), 0.8), y = 0.75 + t * 5, a = r() * 6.28, R = 0.74 * Math.pow(1 - t, 0.62) + 0.07, d = R * (0.75 + r() * 0.35); L.push([Math.cos(a) * d, y, Math.sin(a) * d, 0.21 + r() * 0.07, Math.cos(a), 0.35, Math.sin(a), 0.55 + t * 0.4 + r() * 0.12, ['#62a85a', '#7dba5a', '#4c9660'][Math.floor(r() * 3)], 0]); }
    } else if (kind === 2) { /* date palm */
      limb(k, [0, 0, 0], [0.35, 4.6, 0], 0.2, 0.13, 0.25); for (let i = 0; i < 15; i++) k.add(cyl(0.2 - i * 0.004, 0.16, 0.12, 8), '#8a6248', 0.02 + (i / 15) ** 1.4 * 0.35 + Math.sin(i * 0.2) * 0.06, 0.3 + i * 0.29, 0); for (let i = 0; i < 7; i++) k.add(new THREE.SphereGeometry(0.13, 7, 6), '#d9822b', 0.35 + Math.cos(i) * 0.24, 4.35 - (i % 3) * 0.12, Math.sin(i) * 0.24);
    } else { /* bougainvillea */
      for (let i = 0; i < 4; i++) limb(k, [0, 0, 0], [Math.cos(i * 1.6) * 0.5, 0.95, Math.sin(i * 1.6) * 0.5], 0.05, 0.02, 0.05); for (let i = 0; i < 230 * dens; i++) { const u = r() * 2 - 0.75, a = r() * 6.28, w = Math.sqrt(Math.max(0, 1 - u * u)), R = 0.75 + r() * 0.3; L.push([w * Math.cos(a) * R * 1.15, 0.85 + u * 0.72, w * Math.sin(a) * R * 1.15, 0.2 + r() * 0.07, w * Math.cos(a), 0.5 + u * 0.5, w * Math.sin(a), 0.72 + Math.max(0, u) * 0.4, r() > 0.24 ? ['#e0307a', '#d42a68', '#f06aa0'][Math.floor(r() * 3)] : '#5b8f42', 0]); }
    }
    let g: THREE.BufferGeometry;
    if (kind === 2) { const parts: THREE.BufferGeometry[] = []; for (let i = 0; i < 17; i++) { const p = new THREE.PlaneGeometry(1.05, 2.7, 2, 8); p.translate(0, 1.35, 0); const a = p.attributes.position, lift = 0.95 - (i % 3) * 0.42, cl = new Float32Array(a.count * 3), cc = new THREE.Color(i % 2 ? '#a3c558' : '#7fb055'); for (let j = 0; j < a.count; j++) { const t = a.getY(j) / 2.7, x = a.getX(j); a.setXYZ(j, x, lift * t * 2.1 - t * t * 2.5 - Math.abs(x) * 0.35, t * 2.35); const l = 0.72 + t * 0.4; cl.set([cc.r * l, cc.g * l, cc.b * l], j * 3); } p.setAttribute('color', new THREE.BufferAttribute(cl, 3)); p.computeVertexNormals(); { const n = p.attributes.normal; for (let j = 0; j < n.count; j++) n.setXYZ(j, n.getX(j) * 0.3, Math.abs(n.getY(j)) + 0.4, n.getZ(j) * 0.4); } p.rotateY(i * 2.4); p.translate(0.35, 4.6, 0); parts.push(p.toNonIndexed()); } g = mergeGeometries(parts)!; } else g = cards(L, 5 + kind);
    return { trunk: k.geometry(), g, map: [leaf, leaf, frond, petal][kind] };
  });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), tint = new THREE.Color();
  kinds.forEach((kd, kind) => { const L = list.filter(t => t.kind === kind && !(wild && kind === 0)); if (!L.length) return;
    const lm = sway(new THREE.MeshStandardMaterial({ map: kd.map, vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.82, emissive: '#ffffff', emissiveIntensity: 0 }), 'position.y*.011', 0.3) as THREE.MeshStandardMaterial;
    const P: Placed[] = L.map((t, i) => ({ x: t.x, z: t.z, m: m4.clone().compose(new THREE.Vector3(t.x, 0, t.z), q.setFromAxisAngle(Y, t.r), new THREE.Vector3(t.s, t.s * (0.92 + (i % 4) * 0.06), t.s)), c: tint.clone().setHSL(0.1 + (i % 5) * 0.01, kind === 3 ? 0 : 0.35, 0.86 + (i % 3) * 0.05) }));
    for (const p of [...patches(kd.trunk, matte, P.map(p => ({ ...p, c: undefined })), true, 60), ...patches(kd.g, lm, P, true, 60)]) out.add(p.o); });
  if (wild) { /* broad garden trees by Quaternius, in two shapes */
    const lm = sway(new THREE.MeshStandardMaterial({ map: wild.tex.crown, vertexColors: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.85 }), 'position.y*.009', 0.22);
    ['CommonTree_3', 'CommonTree_5'].forEach((name, v) => {
      const wood = wild.geo(name, 'Bark').scale(0.8, 1, 0.8), crown = wild.geo(name, 'Leaves').scale(1.3, 1.08, 1.3), n = wood.attributes.position.count, bark = new THREE.Color('#8a5a45'), cl = wood.attributes.color; for (let i = 0; i < n; i++) { const l = 0.75 + cl.getX(i) * 0.4; cl.setXYZ(i, bark.r * l, bark.g * l, bark.b * l); } wood.deleteAttribute('uv'); wood.setAttribute('glow', new THREE.BufferAttribute(new Float32Array(n), 1));
      const k = v ? 0.78 : 0.62, P: Placed[] = list.filter((t, i) => t.kind === 0 && i % 2 === v).map((t, i) => ({ x: t.x, z: t.z, m: new THREE.Matrix4().compose(new THREE.Vector3(t.x, 0, t.z), q.clone().setFromAxisAngle(Y, t.r), new THREE.Vector3(t.s * k * 1.12, t.s * k * (0.94 + (i % 4) * 0.05), t.s * k * 1.12)), c: new THREE.Color().setHSL(0.13 + (i % 5) * 0.012, 0.5, 0.76 + (i % 3) * 0.05).multiplyScalar(1.75) }));
      if (P.length) for (const p of [...patches(wood, matte, P.map(p => ({ ...p, c: undefined })), true, 60), ...patches(crown, lm, P, true, 60)]) out.add(p.o);
    });
  }
  return out;
}

/* Grass and flowers planted wherever the plan says so. */
export function planting(p: Plan, roadX: (z: number) => number, small: boolean, wild: Wild | null) {
  const out = new THREE.Group(); let grass: Patch[] = [], flowers: Patch[] = []; const r = rng(77), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  const pick = (ch: number, n: number, reach: number) => { const L: [number, number][] = []; for (let i = 0; i < n * 14 && L.length < n; i++) { const z = -47 - r() * 236, x = roadX(z) + (r() < 0.5 ? -1 : 1) * (7 + Math.pow(r(), 1.5) * reach); if (p.at(x, z)[ch] > 0.6) L.push([x, z]); } return L; };
  { const P: number[] = [], N: number[] = [], K: number[] = []; for (let b = 0; b < 5; b++) { const a = b * 1.257, x = Math.cos(a) * 0.05, z = Math.sin(a) * 0.05, h = 0.2 + (b % 3) * 0.06, w = 0.022, dx = Math.cos(a) * 0.08, dz = Math.sin(a) * 0.08; P.push(x - w, 0, z + w, x + w, 0, z - w, x + dx, h, z + dz); for (let i = 0; i < 3; i++) { N.push(0, 1, 0); const l = i === 2 ? 1.2 : 0.85; K.push(l, l, l); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
    const L = pick(0, small ? 5000 : 15000, 26), gm = sway(new THREE.MeshStandardMaterial({ vertexColors: true, side: 2, roughness: 0.9 }), 'position.y*.12'), P2: Placed[] = []; L.forEach(([x, z], i) => { m4.compose(new THREE.Vector3(x, 0, z), q.setFromAxisAngle(Y, r() * 6), new THREE.Vector3(1.15, 0.8 + r() * 0.75, 1.15)); P2.push({ x, z, m: m4.clone(), c: c.clone().set(['#a9c95a', '#93bb50', '#bdd266', '#84b052'][i % 4]) }); }); grass = patches(g, gm, P2, false, 40); }
  { const bush = new THREE.IcosahedronGeometry(0.22, 0); bush.scale(1, 0.8, 1); bush.translate(0, 0.1, 0); const heads = [...Array(7)].map((_, i) => { const a = i * 2.4, d = i ? 0.1 + (i % 3) * 0.045 : 0, o = new THREE.IcosahedronGeometry(0.066 + (i % 2) * 0.014, 0); o.scale(1, 0.7, 1); o.translate(Math.cos(a) * d, 0.3 - d * 0.55, Math.sin(a) * d); return o; }); const cols = [[1, 1, 1], [0.2, 0.36, 0.1]]; const g = mergeGeometries([...heads, bush].map((o, k) => { const i = k === heads.length ? 1 : 0; o.deleteAttribute('uv'); const a = new Float32Array(o.attributes.position.count * 3); for (let j = 0; j < a.length; j++) a[j] = cols[i][j % 3]; o.setAttribute('color', new THREE.BufferAttribute(a, 3)); return o; }))!;
    const L = pick(1, small ? 1300 : 4200, 20), gm = sway(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), 'position.y*.05'), P2: Placed[] = [], sets = [['#ff9d1f', '#ffc23a', '#ff7a1c'], ['#e23d74', '#ff8fb4', '#fff1ea'], ['#8d4fc4', '#c79af0', '#fff4dc'], ['#e8323c', '#ff8a3d', '#ffd23f']]; L.forEach(([x, z], i) => { const s = 0.95 + r() * 0.6; m4.compose(new THREE.Vector3(x, 0, z), q.setFromAxisAngle(Y, r() * 6), new THREE.Vector3(s, s, s)); P2.push({ x, z, m: m4.clone(), c: c.clone().set(sets[Math.floor((-z + (x > 0 ? 9 : 0)) / 17) % 4][Math.floor(r() * 3)]) }); }); flowers = patches(g, gm, P2, false, 40); }
  const tufts: Patch[] = []; if (wild) {
    const set = (name: string, mat: string, tex: THREE.Texture, spots: [number, number][], size: number, to: Patch[], tint: string[], bright: number, move: string) => { const P: Placed[] = spots.map(([x, z], i) => { const k = size * (0.8 + ((i * 7) % 10) * 0.05); return { x, z, m: new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), q.clone().setFromAxisAngle(Y, i * 2.4), new THREE.Vector3(k, k, k)), c: new THREE.Color(tint[i % tint.length]).multiplyScalar(bright) }; }); to.push(...patches(wild.geo(name, mat), sway(new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, alphaTest: 0.4, side: 2, roughness: 0.8 }), move), P, false, 40)); };
    const G = pick(0, small ? 900 : 3400, 18); set('Grass_Common_Short', 'Grass', wild.tex.grass, G, 0.42, tufts, ['#fff6c8', '#eaffc0', '#fffbe0'], 1.25, 'position.y*.05');
    const F = pick(1, small ? 520 : 1700, 14), A = F.filter((_, i) => i % 4 > 0), B = F.filter((_, i) => i % 4 === 0), w = ['#ffffff'];
    for (const [n, L, k] of [['Flower_3_Single', A, 0.44], ['Flower_4_Single', B, 0.4]] as const) { set(n, 'Leaves', wild.tex.leaves, L, k, tufts, w, 1.1, 'position.y*.03'); set(n, 'Flowers', wild.tex.flowers, L, k, tufts, w, 1.5, 'position.y*.03'); }
    const S = pick(0, small ? 24 : 64, 22).filter(([x, z]) => Math.abs(x - roadX(z)) > 9); set('Bush_Common_Flowers', 'Leaves', wild.tex.crown, S, 0.95, tufts, ['#fff9c0', '#f0ffc8'], 1.7, 'position.y*.012'); set('Bush_Common_Flowers', 'Flowers', wild.tex.flowers, S, 0.95, tufts, w, 1.4, 'position.y*.012');
  }
  [...grass, ...flowers, ...tufts].forEach(p => out.add(p.o)); return { group: out, grass, flowers, tufts };
}

/* Marble pools with jets of water */
export function fountains(k: Kit, pools: [number, number][], small: boolean) {
  const P: number[] = [], S: number[] = [], n = small ? 90 : 210, r = rng(9);
  for (const [x, z] of pools) {
    k.add(new THREE.TorusGeometry(2.75, 0.17, 8, 8), C.trim, x, 0.14, z, [Math.PI / 2, 0, 0]); k.add(cyl(0.2, 0.34, 0.7, 12), C.trim, x, 0.35, z); k.add(new THREE.LatheGeometry([[0, 0.7], [0.5, 0.72], [0.92, 0.9], [0.96, 0.98], [0.5, 0.84], [0, 0.8]].map(p => new THREE.Vector2(p[0], p[1])), 24), C.trim, x, 0, z); k.add(cyl(0.05, 0.1, 0.5, 8), C.brass, x, 1, z);
    for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 1.3 + (i % 3) * 0.45; k.add(cyl(0.24, 0.24, 0.02, 10), '#4c8a55', x + Math.cos(a) * q, 0.05, z + Math.sin(a) * q); if (i % 2 === 0) for (let j = 0; j < 6; j++) k.add(new THREE.SphereGeometry(0.07, 6, 4), '#f7a9c4', x + Math.cos(a) * q + Math.cos(j) * 0.07, 0.12, z + Math.sin(a) * q + Math.sin(j) * 0.07, [0, j, 0.5]); }
    for (const a of [-1, 1]) for (const b of [-1, 1]) { k.add(soft(6.9, 0.42, 0.42, 0.14), '#4f8447', x + a * 4.9, 0.2, z + b * 7.35); k.add(soft(0.42, 0.42, 5.8, 0.14), '#5b9049', x + a * 8.3, 0.2, z + b * 4.4); k.add(new THREE.SphereGeometry(0.42, 12, 9), '#5f9650', x + a * 1.35, 0.42, z + b * 7.35); }
    for (let i = 0; i < n; i++) { P.push(x, 1.22, z); S.push(r(), r() * 6.283, 0.55 + r() * 0.5); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('s', new THREE.Float32BufferAttribute(S, 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: uniforms.uTime, uNight: uniforms.uNight, px: { value: small ? 420 : 640 } }, vertexShader: 'attribute vec3 s;uniform float uTime,px;varying float a;void main(){float t=fract(s.x+uTime*.62),v=1.75*s.z;vec3 p=position+vec3(cos(s.y)*v*t,(4.2*t-5.2*t*t)*s.z*1.25,sin(s.y)*v*t);a=(1.-t*.6)*step(.04,p.y);vec4 q=modelViewMatrix*vec4(p,1.);gl_PointSize=min(14.,px*.055/-q.z);gl_Position=projectionMatrix*q;}', fragmentShader: 'uniform float uNight;varying float a;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(mix(vec3(1.,1.02,1.05),vec3(1.1,.75,.5),uNight),a*smoothstep(.5,.1,d)*.75);}' })); m.frustumCulled = false; return m;
}
