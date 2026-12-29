import * as THREE from 'three';
import { rng } from './kit';

export const skyU = { t: { value: 0 }, time: { value: 0 }, sun: { value: new THREE.Vector3(0, 0.3, -1) }, moon: { value: new THREE.Vector3(0, 0.5, -1) }, cover: { value: 0.47 } };

const noise = `
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;mat2 r=mat2(.8,.6,-.6,.8);for(int i=0;i<5;i++){s+=a*n2(p);p=r*p*2.03+7.1;a*=.5;}return s;}`;

export function makeSky(small: boolean) {
  const group = new THREE.Group();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform float t,time,cover;uniform vec3 sun,moon;${noise}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);float s=max(dot(v,sun),0.),m=max(dot(v,moon),0.);
float dusk=exp(-pow((t-.42)/.2,2.)),n=smoothstep(.38,.85,t);
vec3 zen=mix(vec3(.035,.20,.50),vec3(.13,.08,.33),dusk),mid=mix(vec3(.20,.50,.68),vec3(.66,.20,.34),dusk),hor=mix(vec3(1.05,.56,.28),vec3(1.1,.34,.10),dusk);
zen=mix(zen,vec3(.010,.014,.062),n);mid=mix(mid,vec3(.035,.035,.14),n);hor=mix(hor,vec3(.17,.10,.26),n);
vec3 c=mix(hor,mid,smoothstep(.02,.30,y));c=mix(c,zen,smoothstep(.2,.85,y));
float day=1.-n;c+=vec3(1.,.55,.22)*(pow(s,9.)*.30+pow(s,60.)*.5)*day;
float disc=smoothstep(.99905,.9993,s)*day;
/* cumulus: density, then a second sample towards the light gives the lit edge */
vec2 p=v.xz/(v.y+.16)*1.15+vec2(time*.004,time*.0015);
float e=fbm(p*1.05),dn=smoothstep(cover,cover+.26,e+(fbm(p*3.7)-.5)*.16);
vec3 L=mix(sun,moon,step(.5,t));vec2 o=normalize(L.xz-v.xz+1e-4)*.16;
float lit=clamp((e-fbm((p+o)*1.05))*3.4+.52,0.,1.);
vec3 shade=mix(vec3(.44,.38,.62),vec3(.34,.12,.33),dusk),light=mix(vec3(1.35,.98,.72),vec3(1.5,.62,.32),dusk);
shade=mix(shade,vec3(.035,.035,.12),n);light=mix(light,vec3(.22,.21,.42),n);
vec3 cl=mix(shade,light,lit)+vec3(.8,.4,.16)*pow(s,18.)*(1.-dn*.6)*day+vec3(.35,.36,.6)*pow(m,24.)*n;
float fade=smoothstep(.015,.17,v.y);
c=mix(c,cl,dn*fade*.94);c+=vec3(3.4,2.5,1.5)*disc*(1.-dn*.85);
gl_FragColor=vec4(c,1.);}`,
  }));
  dome.renderOrder = -10; dome.frustumCulled = false; group.add(dome);

  const r = rng(7), dot = softDot();
  const stars = [900, 140].map((n, k) => {
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const q = r() * 6.283, y = 0.05 + r() * 0.93, w = Math.sqrt(1 - y * y); a.set([Math.cos(q) * w * 800, y * 800, Math.sin(q) * w * 800], i * 3); }
    const p = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(a, 3)), new THREE.PointsMaterial({ size: k ? 11 : 5, map: dot, color: k ? 0xfff0d8 : 0xdcdcff, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, opacity: 0 }));
    p.frustumCulled = false; p.renderOrder = -9; group.add(p); return p;
  });

  const mc = document.createElement('canvas'); mc.width = mc.height = 256; const x = mc.getContext('2d')!;
  x.fillStyle = '#f7f2ff'; x.fillRect(0, 0, 256, 256);
  for (const [a, b, q, o] of [[90, 90, 44, 0.3], [150, 70, 26, 0.24], [165, 150, 52, 0.26], [80, 170, 30, 0.28], [120, 125, 18, 0.2], [200, 105, 16, 0.28], [110, 215, 20, 0.22]]) { const g = x.createRadialGradient(a, b, q * 0.3, a, b, q); g.addColorStop(0, `rgba(100,92,150,${o})`); g.addColorStop(0.8, `rgba(100,92,150,${o})`); g.addColorStop(1, 'rgba(100,92,150,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); }
  const mt = new THREE.CanvasTexture(mc); mt.colorSpace = THREE.SRGBColorSpace;
  const moon = new THREE.Mesh(new THREE.CircleGeometry(30, 64), new THREE.MeshBasicMaterial({ map: mt, color: new THREE.Color(1.5, 1.45, 1.7), fog: false, transparent: true })); moon.renderOrder = -8; group.add(moon);

  /* Night only: HK drawn in stars */
  const S = ([[0, 0], [0, 4.5], [0, 9], [4.6, 4.7], [4.6, 0], [4.6, 9], [9, 0], [9, 4.4], [9, 9], [13.6, 9.2], [13.4, -0.2]] as const).map(([a, b]) => new THREE.Vector3((a - 6.8) * 17, (b - 4.5) * 14, 0));
  const pairs = [[0, 1], [1, 2], [1, 3], [4, 3], [3, 5], [6, 7], [7, 8], [7, 9], [7, 10]];
  const con = new THREE.Group(); group.add(con);
  const lines = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pairs.flatMap(p => [S[p[0]], S[p[1]]])), new THREE.LineBasicMaterial({ color: 0xbdb8ff, transparent: true, opacity: 0, fog: false }));
  const pts = new THREE.Points(new THREE.BufferGeometry().setFromPoints(S), new THREE.PointsMaterial({ size: 20, map: dot, color: 0xffffff, transparent: true, opacity: 0, fog: false, depthWrite: false, blending: THREE.AdditiveBlending }));
  con.add(lines, pts);

  /* Cloud puffs for the sea above the city */
  const n = small ? 70 : 150, geo = new THREE.PlaneGeometry(1, 1), cm = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, uniforms: { ...skyU, a: { value: 0 } },
    vertexShader: `varying vec2 u;varying float k;attribute float seed;void main(){u=uv;k=seed;vec4 c=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float s=length(instanceMatrix[0].xyz);c.xy+=position.xy*vec2(s,s*.62);gl_Position=projectionMatrix*c;}`,
    fragmentShader: `varying vec2 u;varying float k;uniform float t,time,a;${noise}
void main(){vec2 q=u*2.-1.;float r=length(q*vec2(1.,1.12));float f=fbm(u*3.2+k*31.+time*.012);float al=smoothstep(.98,.2,r+(f-.5)*1.15);
float dusk=exp(-pow((t-.42)/.2,2.)),n=smoothstep(.38,.85,t);float lit=clamp(u.y*1.25-.12+(f-.5)*1.1,0.,1.);
vec3 sh=mix(mix(vec3(.60,.42,.62),vec3(.42,.14,.36),dusk),vec3(.045,.042,.15),n),li=mix(mix(vec3(1.2,.90,.70),vec3(1.5,.62,.36),dusk),vec3(.28,.26,.52),n);
gl_FragColor=vec4(mix(sh,li,lit),al*a*.9);if(gl_FragColor.a<.004)discard;}`,
  });
  const puffs = new THREE.InstancedMesh(geo, cm, n), seed = new Float32Array(n), m4 = new THREE.Matrix4();
  const list = [...Array(n)].map(() => { const a = r() * 6.283, d = 24 + Math.pow(r(), 0.8) * 190; return { x: Math.cos(a) * d, z: Math.sin(a) * d, s: 26 + r() * 40 + d * 0.14, y: (r() - 0.5) * 7 - 2 }; }).sort((p, q) => Math.hypot(q.x, q.z) - Math.hypot(p.x, p.z));
  list.forEach((p, i) => { seed[i] = r(); puffs.setMatrixAt(i, m4.makeScale(p.s, p.s, p.s).setPosition(p.x, p.y, p.z)); });
  geo.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 1)); puffs.frustumCulled = false; puffs.renderOrder = 5;
  return { group, dome, stars, moon, con, lines, pts, puffs, cloudA: cm.uniforms.a };
}

let dotT: THREE.Texture | undefined;
export function softDot() {
  if (dotT) return dotT;
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!, g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, '#fff'); g.addColorStop(0.18, '#fffc'); g.addColorStop(0.45, '#fff3'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return (dotT = new THREE.CanvasTexture(c));
}
