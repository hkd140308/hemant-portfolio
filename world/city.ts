import * as THREE from 'three';
import { C, Kit, archFace, archFrame, archPoints, archWall, box, chhatri, cyl, rng, soft, uniforms } from './kit';

/* One upper-floor window: recess, frame, sill, sometimes a domed balcony */
function windowBay(k: Kit, x: number, y: number, z: number, w: number, h: number, wall: string, o: { lit: number; shade: string; jharokha: boolean }) {
  k.add(archFrame(w, h, 0.13, 0.16), C.trim, x, y, z - 0.02);
  if (o.jharokha) {
    k.add(cyl(w * 0.72, w * 0.5, 0.22, 8), C.trim, x, y - 0.1, z + 0.2); k.add(cyl(w * 0.5, w * 0.12, 0.42, 8), wall, x, y - 0.42, z + 0.2);
    k.add(cyl(w * 0.62, w * 0.62, h * 0.4, 8), wall, x, y + h * 0.2, z + 0.2);
    for (const s of [-1, 1]) { k.add(cyl(0.045, 0.055, h * 0.62, 8), C.trim, x + s * w * 0.55, y + h * 0.68, z + 0.42); k.add(cyl(0.045, 0.055, h * 0.62, 8), C.trim, x + s * w * 0.24, y + h * 0.68, z + 0.75); }
    k.add(cyl(w * 0.8, w * 0.66, 0.1, 8), C.trim, x, y + h * 1.02, z + 0.22);
    k.add(new THREE.SphereGeometry(w * 0.6, 16, 8, 0, 7, 0, Math.PI / 2), wall, x, y + h * 1.06, z + 0.22); k.add(new THREE.ConeGeometry(0.05, 0.4, 6), C.brass, x, y + h * 1.06 + w * 0.7, z + 0.22);
  } else k.add(soft(w + 0.42, 0.11, 0.3, 0.04), C.trim, x, y - 0.04, z + 0.12);
  k.add(archFace(w, h), o.lit ? '#a5522c' : C.dark, x, y, z + 0.015, [0, 0, 0], { glow: o.lit });
  if (!o.lit) for (const s of [-1, 1]) k.add(box(w * 0.42, h * 0.62, 0.05), o.shade, x + s * w * 0.62, y + h * 0.32, z + 0.13, [0, s * -0.5, 0]);
}

/* A Pink City house. Its front faces +z at z = 0. */
export function house(k: Kit, w: number, floors: number, seed: number, detail = 1) {
  const r = rng(seed), wall = C.walls[Math.floor(r() * C.walls.length)], d = 6 + r() * 3, g = 3.5, f = 2.75, H = g + floors * f;
  const n = Math.max(2, Math.round(w / 2.1)), pitch = w / n, shade = [C.teal, '#2f6f8f', '#e6b04a'][Math.floor(r() * 3)];
  if (detail) {
    k.at(0, 0, -0.4, 0, 1, () => k.add(archWall(w, g, 0.8, [...Array(n)].map((_, i) => ({ x: (i - (n - 1) / 2) * pitch, w: pitch * 0.7, h: 2.75, c: 5 })), 0.04), wall));
    k.add(box(w, g, d - 2), wall, 0, g / 2, -d / 2 - 1.2);
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * pitch, q = r();
      k.add(archFrame(pitch * 0.7, 2.75, 0.1, 0.1), C.trim, x, 0, 0.03);
      k.add(box(pitch * 0.8, 2.9, 0.1), q > 0.4 ? '#8c4a2b' : shade, x, 1.45, -1.9, [0, 0, 0], { glow: q > 0.4 ? 1.6 : 0 });
      if (q > 0.35) { /* shop: cloth stacks and awning */
        const cols = [C.saffron, C.rose, C.teal, '#f4d9b0', '#7a3f8f'];
        for (let j = 0; j < 5; j++) k.add(soft(0.26, 0.3 + r() * 0.6, 0.4, 0.06), cols[Math.floor(r() * 5)], x - 0.55 + j * 0.27, 0.35, -1.1);
        k.add(soft(pitch * 0.62, 0.42, 0.5, 0.05), '#8a4a30', x, 0.21, -0.75);
        const col = cols[Math.floor(r() * 4)];
        for (let j = 0; j < 6; j++) k.add(box((pitch * 0.92) / 6, 0.05, 1.45), j % 2 ? col : '#fff1dc', x + ((j - 2.5) * pitch * 0.92) / 6, 2.86, 0.68, [0.34, 0, 0]);
      }
    }
  } else { k.add(box(w, g, d), wall, 0, g / 2, -d / 2); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * pitch; k.add(archFrame(pitch * 0.62, 2.6, 0.12, 0.12), C.trim, x, 0, 0); k.add(archFace(pitch * 0.62, 2.6), r() > 0.5 ? '#8c4a2b' : shade, x, 0, 0.02, [0, 0, 0], { glow: r() > 0.5 ? 1.2 : 0 }); } }
  k.add(box(w, H - g, d), wall, 0, g + (H - g) / 2, -d / 2);
  for (let l = 0; l <= floors; l++) k.add(soft(w + 0.24, 0.17, 0.5, 0.05), C.trim, 0, g + l * f - 0.04, 0.02);
  const mid = r() > 0.45 && n % 2 ? (n - 1) / 2 : -1;
  for (let l = 0; l < floors; l++) for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * pitch, y = g + l * f + 0.62, lit = r() > 0.42 ? 1.5 + r() * 1.6 : 0;
    windowBay(k, x, y, 0, Math.min(1.05, pitch * 0.5), 1.62, wall, { lit, shade, jharokha: detail > 0 && (i === mid || r() > 0.86) });
    if (detail) { for (const s of [-1, 1]) k.add(cyl(0.07, 0.07, 0.03, 8), C.trim, x + s * pitch * 0.42, y + 1.5, 0.015, [Math.PI / 2, 0, 0]); }
  }
  /* parapet */
  const m = Math.floor(w / 0.72);
  for (let i = 0; i < m; i++) k.add(new THREE.ExtrudeGeometry(new THREE.Shape(archPoints(0.56, 0.72)), { depth: 0.2, bevelEnabled: false, curveSegments: 4 }), i % 2 ? wall : C.trim, (i - (m - 1) / 2) * 0.72, H, -0.2);
  const top = r();
  if (top > 0.5) chhatri(k, (r() - 0.5) * w * 0.5, H, -1.8, 1.05 + r() * 0.4, wall);
  else if (top > 0.3) { /* a rooftop room with a painted door */ k.add(box(w * 0.42, 2.1, 2.6), wall, w * 0.18, H + 1.05, -2.6); k.add(soft(w * 0.46, 0.14, 2.9, 0.05), C.trim, w * 0.18, H + 2.12, -2.6); k.add(archFace(0.7, 1.5), shade, w * 0.18, H + 0.05, -1.28); }
  if (detail && top < 0.75) { /* washing on the line */ const cols = [C.saffron, C.rose, '#fff3dd', C.teal, '#7a3f8f', '#e2608c']; for (const s of [-1, 1]) k.add(cyl(0.03, 0.03, 1.5, 5), '#8a5a3a', s * w * 0.4, H + 0.75, -0.9); k.add(cyl(0.012, 0.012, w * 0.8, 4), '#fff3dd', 0, H + 1.42, -0.9, [0, 0, Math.PI / 2]); for (let i = 0; i < 6; i++) k.add(box(w * 0.09, 0.5 + r() * 0.5, 0.03), cols[Math.floor(r() * 6)], (i - 2.5) * w * 0.125, H + 1.1 - r() * 0.1, -0.9, [0.08 * (r() - 0.5), 0, 0]); }
  if (detail) for (let i = 0; i < 3; i++) if (r() > 0.4) { const x = (r() - 0.5) * w * 0.8; k.add(cyl(0.2, 0.14, 0.26, 9), '#b4553a', x, g + 0.18, 0.42); k.add(new THREE.IcosahedronGeometry(0.26, 1), ['#5f9650', '#e0407f', '#e9782f'][i], x, g + 0.46, 0.42); }
}

/* The ceremonial gate the road runs through */
export function gate(k: Kit) {
  const P = '#ea947c', w = 21, h = 11.2;
  k.add(archWall(w, h, 3.4, [{ x: 0, w: 6.4, h: 8.4, c: 9 }, { x: -7, w: 3.2, h: 5.4, c: 7 }, { x: 7, w: 3.2, h: 5.4, c: 7 }], 0.08), P);
  for (const z of [1.78, -1.92]) {
    k.add(archFrame(6.4, 8.4, 0.34, 0.16), C.trim, 0, 0, z); for (const s of [-1, 1]) k.add(archFrame(3.2, 5.4, 0.22, 0.14), C.trim, s * 7, 0, z);
    for (const s of [-1, 1]) for (const [x, y] of [[4.35, 1], [4.35, 4], [9.55, 1], [9.55, 4], [4.35, 7]]) k.add(new THREE.ShapeGeometry(new THREE.Shape(archPoints(0.62, 1.7))), C.trim, s * x, y, z + (z > 0 ? 0.02 : 0.12), [0, z > 0 ? 0 : Math.PI, 0]);
    /* painted sun roundels in the spandrels */
    for (const s of [-1, 1]) { k.add(cyl(0.62, 0.62, 0.1, 28), C.trim, s * 3.35, 8.35, z + 0.05, [Math.PI / 2, 0, 0]); k.add(cyl(0.42, 0.42, 0.16, 24), C.saffron, s * 3.35, 8.35, z + 0.05, [Math.PI / 2, 0, 0]); }
    for (let i = 0; i < 11; i++) { const x = (i - 5) * 1.74; k.add(archFrame(0.92, 1.36, 0.1, 0.14), C.trim, x, 9.3, z); k.add(archFace(0.92, 1.36), '#a5522c', x, 9.3, z + (z > 0 ? 0.03 : 0.1), [0, z > 0 ? 0 : Math.PI, 0], { glow: 2.4 }); }
  }
  for (const y of [8.95, 11.25]) k.add(soft(w + 0.7, 0.24, 4.3, 0.08), C.trim, 0, y, 0);
  for (let i = 0; i < 27; i++) for (const z of [1.7, -1.9]) k.add(new THREE.ExtrudeGeometry(new THREE.Shape(archPoints(0.6, 0.86)), { depth: 0.2, bevelEnabled: false }), i % 2 ? P : C.trim, (i - 13) * 0.78, 11.35, z);
  k.add(archWall(8.4, 3.4, 2.4, [{ x: 0, w: 1.7, h: 2.6 }, { x: -2.7, w: 1.4, h: 2.3 }, { x: 2.7, w: 1.4, h: 2.3 }], 0.05), P, 0, 11.35, 0); k.add(soft(9.2, 0.2, 3.2, 0.07), C.trim, 0, 14.8, 0);
  chhatri(k, 0, 14.9, 0, 1.6, P); for (const s of [-1, 1]) { chhatri(k, s * 3.5, 14.9, 0, 0.8, P); chhatri(k, s * 8.6, 11.35, 0, 1.35, P); }
  for (const s of [-1, 1]) { k.add(cyl(1.75, 1.95, h + 1.2, 12), P, s * 11.4, (h + 1.2) / 2, 0); for (const y of [3.4, 6.8, 10.2]) k.add(cyl(1.92, 1.92, 0.2, 12), C.trim, s * 11.4, y, 0); k.add(cyl(2.2, 1.9, 0.26, 12), C.trim, s * 11.4, h + 1.3, 0); chhatri(k, s * 11.4, h + 1.4, 0, 1.55, P); }
}

export function tree(k: Kit, x: number, z: number, s: number, seed: number) {
  const r = rng(seed), cols = [C.leaf, C.leaf2, C.leaf3];
  k.at(x, 0, z, r() * 6, s, () => {
    k.add(cyl(0.12, 0.24, 2.6, 8), '#7b4a3a', 0, 1.3, 0, [0.05, 0, 0.06]);
    for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 0.35 + (i % 3) * 0.42, g = new THREE.IcosahedronGeometry(0.72 + r() * 0.42, 4), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const n = 1 + 0.05 * Math.sin(p.getX(j) * 7 + i) * Math.sin(p.getY(j) * 8) * Math.cos(p.getZ(j) * 7); p.setXYZ(j, p.getX(j) * n, p.getY(j) * n * 0.82, p.getZ(j) * n); } { const q2 = g.attributes.position, nn = g.attributes.normal; for (let j = 0; j < q2.count; j++) { const l = Math.hypot(q2.getX(j), q2.getY(j), q2.getZ(j)); nn.setXYZ(j, q2.getX(j) / l, q2.getY(j) / l, q2.getZ(j) / l); } } k.add(g, cols[i % 3], Math.cos(a) * q, 2.75 + (i % 4) * 0.4, Math.sin(a) * q); }
  });
}
export function flowerPot(k: Kit, x: number, z: number, seed: number) {
  const r = rng(seed); k.add(cyl(0.34, 0.23, 0.42, 14), '#b4553a', x, 0.21, z); k.add(cyl(0.38, 0.38, 0.08, 14), '#c96a4a', x, 0.42, z);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 0.05 + (i / 9) * 0.27; k.add(new THREE.IcosahedronGeometry(0.11 + r() * 0.04, 1), i % 4 ? '#f39a1d' : '#ffd23f', x + Math.cos(a) * q, 0.6 + (1 - i / 9) * 0.16, z + Math.sin(a) * q); }
  k.add(new THREE.IcosahedronGeometry(0.29, 1), C.leaf3, x, 0.47, z);
}

/* Marigold strings and lamps across the bazaar */
export function streetStrings(k: Kit, z: number, y: number, half: number) {
  const n = 34; for (let i = 0; i <= n; i++) { const t = (i / n) * 2 - 1, yy = y - (1 - t * t) * 1.25; k.add(new THREE.IcosahedronGeometry(0.1, 1), i % 2 ? '#f39a1d' : '#ffcf4a', t * half, yy, z); if (i % 4 === 2) { k.add(cyl(0.008, 0.008, 0.3, 4), C.dark, t * half, yy - 0.2, z); k.add(new THREE.SphereGeometry(0.105, 10, 8), '#ffe7b8', t * half, yy - 0.4, z, [0, 0, 0], { glow: 8 }); } }
}

/* Low hills with a fort wall */
export function hills() {
  /* flat, hazy silhouettes: their colour follows the air each frame */
  const g = new THREE.Group(), mats = [0, 1].map(() => new THREE.MeshBasicMaterial({ fog: false, side: THREE.DoubleSide }));
  for (const [R, H, col, sd] of [[330, 62, '#b5746f', 1], [262, 30, '#c98270', 5]] as const) {
    const n = 220, m = 10, P: number[] = [], cols: number[] = [], I: number[] = [], c = new THREE.Color(col), hh = (a: number) => H * (0.28 + 0.4 * Math.abs(Math.sin(a * 2.5 + sd)) + 0.22 * Math.abs(Math.sin(a * 7 + sd * 3)) + 0.08 * Math.sin(a * 23 + sd));
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const a = (i / n) * Math.PI * 2, t = j / m; P.push(Math.cos(a) * (R + t * 50), hh(a) * Math.sin((t * Math.PI) / 2) * (1 + 0.08 * Math.sin(a * 60 + t * 9)) - 2, Math.sin(a) * (R + t * 50)); cols.push(c.r, c.g, c.b); }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + 1, d = a + m + 1; I.push(a, b, d, b, d + 1, d); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); q.setAttribute('glow', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3), 1)); q.setIndex(I); q.computeVertexNormals();
    const mat = mats[sd === 1 ? 0 : 1], mesh = new THREE.Mesh(q, mat); g.add(mesh);
    if (sd === 1) { const k = new Kit(); for (let i = 0; i < 46; i++) { const a = -2.35 + i * 0.022, y = hh(a) - 6; k.at(Math.cos(a) * (R + 46), y, Math.sin(a) * (R + 46), -a + Math.PI / 2, 1, () => { k.add(box(8.8, 20, 3), '#d99072', 0, 0, 0); if (i % 7 === 0) { k.add(cyl(4, 5, 28, 12), '#d99072', 0, 0, 0); k.add(new THREE.SphereGeometry(3.6, 14, 8, 0, 7, 0, Math.PI / 2), '#e8a88a', 0, 14, 0); } }); } const f = k.mesh(mat); f.castShadow = false; g.add(f); }
  }
  g.position.z = -120;
  return { group: g, mats };
}

/* Sandstone paving drawn in the shader, in world space */
export const wet = { uWet: { value: 0 }, uMirror: { value: null as THREE.Texture | null }, uMM: { value: new THREE.Matrix4() } };
export const turf = { uPlan: { value: null as THREE.Texture | null } };
export function ground(mirrored = false) {
  const m = new THREE.MeshStandardMaterial({ color: '#ecc3a2', roughness: 0.94 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms, wet, turf); if (mirrored) s.fragmentShader = '#define MIRROR\n' + s.fragmentShader;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform float uWet,uTime;uniform sampler2D uPlan;vec3 gP=vec3(0.);uniform float uNight;uniform sampler2D uMirror;uniform mat4 uMM;varying vec3 vW;float gJ=0.;float gh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+1.),f.x),f.y);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{vec2 p=vW.xz;float far=smoothstep(40.,130.,length(vViewPosition));
vec2 q=p/vec2(2.6,1.9);q.x+=.5*mod(floor(q.y),2.);vec2 id=floor(q),f=fract(q);vec2 e=min(f,1.-f)*vec2(2.6,1.9);float d=min(e.x,e.y),w=fwidth(d)+.012;
float j=1.-smoothstep(.02,.02+w*1.5,d);
float tone=mix(.9,1.1,gh(id+3.1));vec3 c=diffuseColor.rgb*mix(tone,1.,far);
c*=mix(.86,1.1,gn(p*.16)*.65+gn(p*1.3)*.35);c=mix(c,c*vec3(.66,.52,.56),j*(1.-far)*.7);
vec2 pu=(p-vec2(-64.,-306.))/vec2(128.,320.);if(pu.x>0.&&pu.x<1.&&pu.y>0.&&pu.y<1.)gP=smoothstep(.35,.65,texture2D(uPlan,pu).rgb);
vec3 edge=smoothstep(.02,.3,texture2D(uPlan,pu).rgb)*(1.-gP);float rim=max(edge.r,max(edge.g,edge.b))*(1.-max(gP.r,max(gP.g,gP.b)));if(pu.x>0.&&pu.x<1.&&pu.y>0.&&pu.y<1.)c=mix(c,vec3(.97,.86,.72),rim*.75);
if(gP.r+gP.g>.004){float mow=.5+.5*sin((p.x+p.y)*1.1);vec3 gr=mix(vec3(.20,.33,.075),vec3(.36,.47,.13),gn(p*.35)*.6+gn(p*2.7)*.4);gr*=mix(.9,1.08,smoothstep(.3,.7,mow))*(.82+.3*gn(p*9.));c=mix(c,gr,gP.r);
vec2 fc=p*2.6,fi=floor(fc),ff=fract(fc)-.5-(vec2(gh(fi),gh(fi+7.))-.5)*.5;float dot_=smoothstep(.34,.2,length(ff));float hue=floor(mod((-p.y+(p.x>0.?9.:0.))/17.,4.));vec3 fcA=hue<.5?vec3(1.,.42,.03):hue<1.5?vec3(.86,.13,.33):hue<2.5?vec3(.42,.16,.66):vec3(.9,.12,.08);vec3 fcB=hue<.5?vec3(1.,.66,.08):hue<1.5?vec3(1.,.72,.72):hue<2.5?vec3(.85,.68,.95):vec3(1.,.6,.1);c=mix(c,mix(vec3(.13,.24,.06),mix(fcA,fcB,step(.55,gh(fi+3.))),dot_),gP.g);
}
if(gP.b>.004)c=mix(c,vec3(.02,.13,.13)+vec3(.03,.09,.07)*gn(p*1.4+uTime*.2),gP.b);
gJ=j*(1.-far);c*=mix(1.,.62,uWet*(1.-far*.6)*(1.-gP.r*.6));diffuseColor.rgb=c;}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{float nr=1.-smoothstep(16.,48.,length(vViewPosition));float soft_=max(gP.r,gP.g);float hh=((gn(vW.xz*5.)*.6+gn(vW.xz*17.)*.4)*.022*(1.+soft_*2.)*(1.-gP.b)-gJ*.03*(1.-soft_)*(1.-gP.b)+gP.b*.012*(gn(vW.xz*3.+vec2(uTime*.7,uTime*.4))+gn(vW.xz*7.-vec2(uTime*.5))))*nr;vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px);float dt=dot(px,r1);{vec3 nb=abs(dt)*normal-sign(dt)*(dFdx(hh)*r1+dFdy(hh)*r2);if(dot(nb,nb)>1e-24)normal=normalize(nb);}}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.06,gP.b);')
      .replace('#include <opaque_fragment>', `outgoingLight+=gP.b*mix(vec3(.17,.23,.25)*(.55+.9*smoothstep(.45,.75,gn(vW.xz*vec2(1.2,3.)+uTime*.35))),vec3(.05,.05,.16),uNight)*pow(1.-clamp(abs(cameraPosition.y-vW.y)/length(vViewPosition),0.,1.),2.);
#ifdef MIRROR
if(uWet>.01){vec4 rc=uMM*vec4(vW,1.);vec2 uv=rc.xy/rc.w;float dist=length(vViewPosition);vec2 wob=(vec2(gn(vW.xz*2.3),gn(vW.xz*2.3+9.))-.5)*.02+(vec2(gn(vW.xz*11.),gn(vW.xz*11.+5.))-.5)*.008;uv+=wob;
float pud=smoothstep(.34,.66,gn(vW.xz*.32)*.7+gn(vW.xz*1.1)*.3);vec3 rf=vec3(0.);float sp=mix(.013,.003,pud);for(int i=0;i<6;i++){float o=(float(i)-2.5);rf+=min(texture2D(uMirror,uv+vec2(o*sp*.22,o*sp)).rgb,vec3(5.));}rf/=6.;
float fr=.1+.9*pow(1.-clamp(normalize(vViewPosition).y*0.+abs(cameraPosition.y-vW.y)/dist,0.,1.),3.);outgoingLight+=rf*mix(fr*mix(.34,.95,pud),.75,gP.b)*uWet*(1.-max(gP.r,gP.g))*(1.-gJ*.7)*(1.-smoothstep(70.,150.,dist));}
#endif
#include <opaque_fragment>`);
  };
  const g = new THREE.Mesh(new THREE.CircleGeometry(420, 64), m); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; return { mesh: g, mat: m };
}
