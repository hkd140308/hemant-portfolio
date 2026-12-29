import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const uniforms = { uNight: { value: 0 }, uTime: { value: 0 } };
/* scroll stop, read by anything that assembles itself as you arrive */
export const uStop = { value: 0 };
const BUILD = `float bk=clamp((uStop-(born.w-.54))/.42-fract(born.x*3.7+born.z*5.3)*.3-born.y*.016,0.,.45)/.45;float be=1.-pow(1.-bk,3.);be+=sin(bk*3.1416)*.07;transformed=mix(born.xyz,transformed,be);transformed.y-=(1.-bk)*(1.-bk)*3.2;`;

/* A seeded random, so the city is identical on every visit. */
export function rng(seed: number) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/* Lime-plaster paint: vertex colour, soft hand-painted variation, a darker foot, and windows that light at night. */
export function paint(opts: THREE.MeshStandardMaterialParameters = {}, { grain = true, builds = false } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, ...opts });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms); if (builds) { s.uniforms.uStop = uStop; s.vertexShader = 'uniform float uStop;attribute vec4 born;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + BUILD); }
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow;varying float vGlow;varying vec3 vW;')
      .replace('#include <project_vertex>', `#include <project_vertex>
vGlow=glow;vec4 wp=vec4(transformed,1.);
#ifdef USE_INSTANCING
wp=instanceMatrix*wp;
#endif
vW=(modelMatrix*wp).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform float uNight,uTime;varying float vGlow;varying vec3 vW;
float kh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float kn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(kh(i),kh(i+vec3(1,0,0)),f.x),mix(kh(i+vec3(0,1,0)),kh(i+vec3(1,1,0)),f.x),f.y),mix(mix(kh(i+vec3(0,0,1)),kh(i+vec3(1,0,1)),f.x),mix(kh(i+vec3(0,1,1)),kh(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float wash=kn(vW*vec3(.55,.3,.55))*.6+kn(vW*vec3(2.1,.9,2.1))*.4;
diffuseColor.rgb*=mix(.84,1.12,wash);
float nearBy=1.-smoothstep(22.,64.,length(vViewPosition));float grain=0.;
#if GRAIN
if(nearBy>.01){grain=kn(vW*7.)*.6+kn(vW*23.)*.4;float drip=kn(vec3(vW.x*2.6,vW.y*.22,vW.z*2.6));diffuseColor.rgb*=1.-nearBy*(.2*smoothstep(.55,.85,drip)+.1*smoothstep(.6,.3,grain));}
#endif
diffuseColor.rgb*=mix(vec3(.8,.7,.74),vec3(1.),smoothstep(-.2,1.6,vW.y));`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
#if GRAIN
{float hh=grain*.014*nearBy;vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px);float dt=dot(px,r1);{vec3 nb=abs(dt)*normal-sign(dt)*(dFdx(hh)*r1+dFdy(hh)*r2);if(dot(nb,nb)>1e-24)normal=normalize(nb);}}
#endif`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
float fl=.86+.14*sin(uTime*2.3+floor(vW.x*.7)*3.1+floor(vW.z*.7)*1.7);
vec3 lampC=vColor.rgb/max(max(vColor.r,vColor.g),vColor.b);totalEmissiveRadiance+=mix(vec3(1.,.48,.16),lampC,step(lampC.g,.2)*.95)*vGlow*uNight*fl;`);
    s.fragmentShader = `#define GRAIN ${grain ? 1 : 0}\n` + s.fragmentShader;
  };
  m.customProgramCacheKey = () => `paint${grain}${builds}`;
  return m;
}
/* the same assembling motion, for shadows */
export function buildDepth() {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = s => { s.uniforms.uStop = uStop; s.vertexShader = 'uniform float uStop;attribute vec4 born;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + BUILD); };
  return m;
}

export type Opt = { glow?: number };
const tmp = new THREE.Color();

/* Collects many small shapes and hands back a single mesh. */
export class Kit {
  private parts: THREE.BufferGeometry[] = [];
  part: [number, number] = [0, 0];
  constructor(private rigged = false) {}
  private stack: THREE.Matrix4[] = [new THREE.Matrix4()];
  at(x: number, y: number, z: number, ry: number, s: number | [number, number, number], fn: () => void) {
    const sc = typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), sc);
    this.stack.push(this.stack[this.stack.length - 1].clone().multiply(m)); fn(); this.stack.pop();
  }
  add(geo: THREE.BufferGeometry, color: string, x = 0, y = 0, z = 0, rot: [number, number, number] = [0, 0, 0], opt: Opt = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.morphAttributes = {};
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1)));
    g.applyMatrix4(this.stack[this.stack.length - 1]);
    const n = g.attributes.position.count, c = new Float32Array(n * 3), e = new Float32Array(n).fill(opt.glow ?? 0);
    tmp.set(color);
    for (let i = 0; i < n; i++) { c[i * 3] = tmp.r; c[i * 3 + 1] = tmp.g; c[i * 3 + 2] = tmp.b; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('glow', new THREE.BufferAttribute(e, 1));
    if (this.rigged) { const a = new Float32Array(n * 2); for (let i = 0; i < n; i++) a.set(this.part, i * 2); g.setAttribute('part', new THREE.BufferAttribute(a, 2)); }
    this.parts.push(g);
  }
  /* give every part its own centre and the stop it belongs to, so it can be put together piece by piece */
  tagStops(stopOf: (z: number) => number) {
    for (const g of this.parts) { g.computeBoundingBox(); const c = g.boundingBox!.getCenter(new THREE.Vector3()), n = g.attributes.position.count, a = new Float32Array(n * 4), s = stopOf(c.z); for (let i = 0; i < n; i++) a.set([c.x, c.y, c.z, s], i * 4); g.setAttribute('born', new THREE.BufferAttribute(a, 4)); }
  }
  geometry() { const g = mergeGeometries(this.parts, false)!; this.parts.forEach(p => p.dispose()); this.parts = []; return g; }
  /* one mesh per stretch of road, so the parts behind you cost nothing */
  meshes(mat: THREE.Material, cell = 24, pad = 0, depth?: THREE.Material) {
    const by = new Map<number, THREE.BufferGeometry[]>(), out = new THREE.Group(), c = new THREE.Vector3();
    for (const p of this.parts) { p.computeBoundingBox(); p.boundingBox!.getCenter(c); const k = Math.floor(c.z / cell) * 2 + (c.x > 0 ? 1 : 0); by.get(k)?.push(p) ?? by.set(k, [p]); }
    this.parts = []; for (const l of by.values()) { const g = mergeGeometries(l, false)!; l.forEach(p => p.dispose()); g.computeBoundingSphere(); g.boundingSphere!.radius += pad; const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; if (depth) m.customDepthMaterial = depth; out.add(m); }
    return out;
  }
  mesh(mat: THREE.Material) { const m = new THREE.Mesh(this.geometry(), mat); m.castShadow = m.receiveShadow = true; return m; }
}

export const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
export const soft = (w: number, h: number, d: number, r = 0.08) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
export const cyl = (a: number, b: number, h: number, n = 16) => new THREE.CylinderGeometry(a, b, h, n);

/* A Mughal cusped arch, drawn from (x-w/2, 0) to (x+w/2, 0). */
export const fine = { n: 18 };
export function archPoints(w: number, h: number, x = 0, cusps = 0) {
  const p: THREE.Vector2[] = [], spring = h * 0.56, n = fine.n;
  p.push(new THREE.Vector2(x - w / 2, 0));
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = Math.PI * (1 - t);
    const tip = Math.pow(1 - Math.abs(t - 0.5) * 2, 4) * h * 0.09;
    const bite = cusps ? 1 - 0.07 * Math.abs(Math.sin(t * Math.PI * cusps)) : 1;
    p.push(new THREE.Vector2(x + (Math.cos(a) * w * bite) / 2, spring + Math.sin(a) * (h * 0.91 - spring) * bite + tip));
  }
  p.push(new THREE.Vector2(x + w / 2, 0));
  return p;
}
export const archFace = (w: number, h: number) => new THREE.ShapeGeometry(new THREE.Shape(archPoints(w, h)));
export function archFrame(w: number, h: number, t = 0.14, d = 0.14) {
  const outer = new THREE.Shape(archPoints(w + t * 2, h + t));
  outer.holes.push(new THREE.Path(archPoints(w, h).reverse()));
  return new THREE.ExtrudeGeometry(outer, { depth: d, bevelEnabled: false });
}
/* A wall whose arches reach the ground, so you can pass through. */
export function archWall(w: number, h: number, d: number, arches: { x: number; w: number; h: number; c?: number }[], bevel = 0.06) {
  const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0)]);
  for (const a of arches) archPoints(a.w, a.h, a.x, a.c ?? 0).forEach(p => s.lineTo(p.x, p.y));
  s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 });
  g.translate(0, 0, -d / 2);
  return g;
}

export const C = {
  walls: ['#eda085', '#e58c7a', '#f0b08e', '#dc7f70', '#f3c39c', '#e99a92', '#eda085', '#e9b765', '#f3dcb8', '#8fb8b0', '#dd8f9f'],
  pinks: ['#eda085', '#e58c7a', '#f0b08e', '#dc7f70', '#f3c39c', '#e99a92'],
  trim: '#fbe9d2', dark: '#6b2f4c', teal: '#1f8a83', saffron: '#f0a02c', rose: '#b8294a', brass: '#d79a3a', leaf: '#6f9a52', leaf2: '#94b45c', leaf3: '#4a8a68',
};

/* Domed kiosk */
export function chhatri(k: Kit, x: number, y: number, z: number, s: number, dome = C.pinks[0]) {
  k.at(x, y, z, 0, s, () => {
    k.add(cyl(1, 1.08, 0.16, 8), C.trim, 0, 0.08, 0);
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4 + 0.39; k.add(cyl(0.055, 0.075, 1.15, 8), C.trim, Math.cos(a) * 0.8, 0.72, Math.sin(a) * 0.8); }
    k.add(cyl(1.3, 1, 0.1, 8), C.trim, 0, 1.32, 0);
    k.add(cyl(0.86, 0.92, 0.14, 24), dome, 0, 1.43, 0);
    const pts = [...Array(15)].map((_, i) => { const t = i / 14; return new THREE.Vector2(Math.max(0.001, 0.86 * Math.pow(Math.cos((t * Math.PI) / 2), 0.72)), 1.1 * Math.sin((t * Math.PI) / 2) + t * t * t * 0.12); });
    k.add(new THREE.LatheGeometry(pts, 24), dome, 0, 1.5, 0);
    k.add(new THREE.SphereGeometry(0.1, 12, 8), C.brass, 0, 2.78, 0); k.add(new THREE.ConeGeometry(0.05, 0.4, 8), C.brass, 0, 3.02, 0);
    k.add(new THREE.SphereGeometry(0.15, 10, 8), '#ffd9a0', 0, 1.1, 0, [0, 0, 0], { glow: 6 });
  });
}
