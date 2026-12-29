import * as THREE from 'three';
import { EffectComposer, RenderPass, EffectPass, BloomEffect, ToneMappingEffect, ToneMappingMode, VignetteEffect, SMAAEffect, HueSaturationEffect, BrightnessContrastEffect } from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
import { C, Kit, box, chhatri, cyl, fine, flowerPot, gate, ground, hills, house, paint, rng, soft, streetStrings, uniforms } from './all';
import { governor, refresh, thin } from './cells';
import { loadWild } from './nature';
import { fountains, grove, plan, planting, type Tree } from './garden';
import { balloon, elephant, flock, lampTower, people, stall } from './life';
import data from '../app/github.json';
import { hoops, instruments, spots } from './instruments';
import { entrance, mirror } from './entrance';
import { turf, wet } from './city';
import { buildDepth, uStop } from './kit';
import { makeCar } from './car';
import { makeSky, skyU, softDot } from './sky';
import { clamp, lerp, smooth, state } from './state';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const wait = () => new Promise(r => setTimeout(r, 0));

/* The road, and where the car waits at each stop */
const road = new THREE.CatmullRomCurve3([[0, 96], [0, 74], [0, 50], [0, 24], [0, 4], [0, -18], [0, -36], [-3, -50], [-4.4, -62], [0, -75], [4.4, -87], [0, -99], [-4.4, -111], [0, -123], [4.4, -135], [0, -147], [-3.6, -158], [-2, -172], [2, -184], [0, -202], [-4, -218], [-3, -234], [1, -248], [2, -270]].map(([x, z]) => V(x, 0, z)), false, 'centripetal');
type Stop = { z: number; cam: THREE.Vector3; look: THREE.Vector3; side: number; sun: [number, number]; low?: number };
/* side: -1 panel left, 1 panel right, 0 none. sun: azimuth, height in degrees (azimuth 0 = straight down the road) */
const stops: Stop[] = [
  { z: 53, cam: V(-6.4, 1.7, 69), look: V(2.4, 6.3, 24), side: -0.62, sun: [-24, 12] },
  { z: 0, cam: V(-3.6, 2.2, 13), look: V(1.8, 4.2, -14), side: -0.9, sun: [6, 21] },
  { z: -54, cam: V(15, 4.6, -46), look: V(-12, 3.6, -62), side: 1, sun: [52, 30] },
  { z: -78, cam: V(-14, 5, -69), look: V(12, 4, -86), side: -1, sun: [-60, 32] },
  { z: -102, cam: V(15, 5.2, -92), look: V(-12, 3.6, -110), side: 1, sun: [54, 30] },
  { z: -126, cam: V(-11.5, 4.4, -115), look: V(13.5, 5.2, -134), side: 0, low: 1.75, sun: [-58, 26] },
  { z: -149, cam: V(17, 3.6, -139), look: V(-14, 6.8, -159), side: 1, sun: [64, 28] },
  { z: -181, cam: V(-17, 4.6, -169), look: V(9, 7.4, -198), side: 0, low: 0.5, sun: [-10, 38] },
  { z: -225, cam: V(11, 8.2, -210), look: V(-15, 1.6, -232), side: 1, sun: [48, 24] },
  { z: -247, cam: V(-7, 3.4, -231), look: V(12, 7.4, -262), side: -1, sun: [60, 22] },
  { z: -262, cam: V(12, 51, -304), look: V(0, 39, -250), side: -1, sun: [150, 17] },
  { z: -262, cam: V(-4, 43, -318), look: V(0, 52.5, -262), side: 0, sun: [186, 8] },
];

/* The first leg is a small scene of its own: roll up, wait while the doors part, drive through. */
const arrive: [number, number][] = [[0, 53], [0.27, 37.5], [0.52, 32.5], [0.9, 0], [1, 0]];
/* Other scripted legs: wait for the elephant, thread Hydra's rings, roll to the balloon */
const legs: Record<number, [number, number][]> = { 0: arrive, 1: [[0, 0], [0.3, -26], [0.46, -32.5], [0.64, -34], [1, -54]], 5: [[0, -126], [0.2, -128.5], [0.8, -146.5], [1, -149]], 9: [[0, -247], [0.3, -258], [1, -262]] };
const HOLD = -45.5, SKY = 36, SKY2 = 50;
function track(p: [number, number][], f: number) {
  let i = 0; while (i < p.length - 2 && f > p[i + 1][0]) i++;
  const d = (k: number) => (p[k + 1][1] - p[k][1]) / (p[k + 1][0] - p[k][0]), m = (k: number) => { if (k === 0 || k === p.length - 1) return 0; const a = d(k - 1), b = d(k); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); };
  const w = p[i + 1][0] - p[i][0], t = clamp((f - p[i][0]) / w), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * p[i][1] + (t3 - 2 * t2 + t) * w * m(i) + (3 * t2 - 2 * t3) * p[i + 1][1] + (t3 - t2) * w * m(i + 1);
}

export async function createWorld(canvas: HTMLCanvasElement, progress: (p: number) => void) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
  const small = innerWidth < 800 || matchMedia('(pointer:coarse)').matches;
  /* phone screens are held close and packed with pixels, so they need a finer picture than a laptop to look sharp */
  const sharp = (small ? [2.25, 2, 1.75, 1.5] : [1.5, 1.3, 1.15, 1]).map(q => Math.min(devicePixelRatio, q)); let ratio = sharp[0], tier = 0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const fixed = new Set<THREE.Object3D>(), rest = <T extends THREE.Object3D>(o: T) => { fixed.add(o); return o; };
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, 0.3, 1200);
  scene.fog = new THREE.Fog(0xffffff, 40, 330);
  const matte = paint({}, { grain: !small }), brass = new THREE.MeshStandardMaterial({ color: '#e9ad4f', metalness: 1, roughness: 0.22, emissive: '#ff9b45', emissiveIntensity: 0 });
  const wilds = loadWild().catch(() => null); progress(0.08); await wait();
  /* road position lookup */
  const table = [...Array(601)].map((_, i) => road.getPointAt(i / 600).z), uAt = (z: number) => { let i = 0; while (i < 599 && table[i + 1] > z) i++; return (i + clamp((table[i] - z) / (table[i] - table[i + 1] || 1))) / 600; };

  const sky = makeSky(small); scene.add(sky.group); scene.add(sky.puffs);
  const floor = ground(!small); scene.add(floor.mesh); progress(0.16); await wait();

  /* gate and bazaar */
  const kg = new Kit(); kg.at(0, 0, 24, 0, 1, () => gate(kg));
  for (const s of [-1, 1]) { kg.add(box(26, 6.4, 1.6), '#d46d57', s * 25.5, 3.2, 24); for (let i = 0; i < 26; i++) kg.add(soft(0.62, 0.8, 1.7, 0.2), i % 2 ? '#d46d57' : C.trim, s * (13.2 + i), 6.8, 24); kg.add(soft(26, 0.18, 2, 0.05), C.trim, s * 25.5, 6.35, 24); }
  scene.add(rest(kg.meshes(matte))); progress(0.28); await wait();
  const r = rng(21);
  for (const s of [-1, 1]) {
    const k = new Kit(); let z = 15; for (let i = 0; i < 6; i++) { const w = 7.2 + r() * 2.6; k.at(s * 8.6, 0, z - w / 2, -s * Math.PI / 2, 1, () => house(k, w, 2 + Math.floor(r() * 2.2), i * 7 + (s > 0 ? 50 : 3))); z -= w + 0.05; }
    k.add(soft(1.7, 0.2, 52, 0.05), C.trim, s * 7.75, 0.1, -10.5); scene.add(rest(k.meshes(matte))); progress(0.36 + (s > 0 ? 0.12 : 0)); await wait();
  }
  /* houses outside the wall, seen from the start */
  const ko = new Kit();
  for (const [x, z, ry, w, f, sd] of [[-24, 40, 0.75, 8, 2, 91], [-33, 49, 0.95, 9, 3, 92], [25, 41, -0.8, 9, 3, 93], [35, 51, -1, 8, 2, 94], [-19, 30, 0.3, 8, 2, 95], [20, 31, -0.35, 8, 2, 96]]) ko.at(x, 0, z, ry, 1, () => house(ko, w, f, sd));
  scene.add(rest(ko.meshes(matte))); progress(0.54); await wait();
  /* the wider city: simple houses ringed around the gardens */
  const kc = new Kit(); fine.n = 8;
  for (let i = 0; i < (small ? 44 : 78); i++) { const s = i % 2 ? 1 : -1, z = 6 - Math.floor(i / 2) * 7.6 + r() * 3, x = s * (43 + r() * 18), w = 7 + r() * 6; kc.at(x, 0, z, -s * Math.PI / 2 + (r() - 0.5) * 0.4, 1, () => house(kc, w, 1 + Math.floor(r() * 4), 200 + i, 0)); }
  for (let i = 0; i < 16; i++) kc.at(-54 + i * 7.4, 0, -288 - r() * 12, 0, 1, () => house(kc, 7.2, 1 + Math.floor(r() * 4), 400 + i, 0));
  scene.add(rest(kc.meshes(matte, 32))); fine.n = 18; const far = hills(); scene.add(far.group); progress(0.66); await wait();

  /* the char bagh: lawns, borders, canals and pools */
  const pools: [number, number][] = [[24, -62], [-25, -86], [24, -110], [-25, -134], [24, -160], [-26, -200]];
  const beds = plan(road, [[spots.baton.x, spots.baton.z, 9], [spots.llm.x, spots.llm.z, 8.2], [spots.mini.x, spots.mini.z, 9.4], [spots.hydra.x, spots.hydra.z, 8.4], [spots.jaipur.x + 3, spots.jaipur.z, 11], [spots.samrat.x, spots.samrat.z, 13.5], [spots.pins.x, spots.pins.z, 13], [spots.tower.x, spots.tower.z, 8.4]], pools, [[-34, HOLD, 34, HOLD]]); turf.uPlan.value = beds.tex;
  const roadX = (z: number) => road.getPointAt(uAt(z)).x; const wild = await wilds, greens = planting(beds, roadX, small, wild); scene.add(rest(greens.group)); progress(0.7); await wait();
  /* gardens: trees, marigold pots, lamps along the road */
  const kt = new Kit(), lampPts: number[] = [], free = (x: number, z: number) => Math.abs(x) > 8 && Object.values(spots).every(p => Math.hypot(p.x - x, p.z - z) > 14.5) && stops.every(q => { const dx = q.look.x - q.cam.x, dz = q.look.z - q.cam.z, k = clamp(((x - q.cam.x) * dx + (z - q.cam.z) * dz) / (dx * dx + dz * dz)); return Math.hypot(q.cam.x + dx * k - x, q.cam.z + dz * k - z) > 7.5 && Math.hypot(q.cam.x - x, q.cam.z - z) > 10; });
  const trees: Tree[] = []; const far2 = (x: number, z: number, d: number) => trees.every(t => Math.hypot(t.x - x, t.z - z) > d);
  for (let i = 0, n = 0; i < 1600 && n < (small ? 62 : 118); i++) { const x = (r() - 0.5) * 80, z = -49 - r() * 232, q = r(), kind = (q < 0.3 ? 0 : q < 0.58 ? 1 : q < 0.76 ? 2 : 3) as Tree['kind']; const g = beds.at(x, z); if ((g[0] > 0.5 || g[1] > 0.5) && free(x, z) && far2(x, z, kind === 3 ? 2.6 : 4.2)) { trees.push({ kind, x, z, s: kind === 0 ? 1.35 + r() * 0.7 : kind === 1 ? 1.05 + r() * 0.5 : kind === 2 ? 1.3 + r() * 0.45 : 1 + r() * 0.6, r: r() * 6 }); n++; } }
  for (const [kind, x, z, s] of [[0, -17, 45, 2], [0, 17, 48, 2.1], [3, -11.5, 31, 1.5], [3, 12, 31, 1.5], [0, 27, 62, 2.2], [2, 21, 38, 1.7], [2, -22, 37, 1.6], [1, 14.6, 34, 1.5], [1, -14.6, 34, 1.5]]) trees.push({ kind: kind as Tree['kind'], x, z, s, r: x });
  const wood = grove(trees, matte, small, wild); scene.add(rest(wood));
  const p = V(0, 0, 0), tan = V(0, 0, 0);
  for (let i = 0; i < 74; i++) { const u = 0.075 + (i / 74) * 0.87; road.getPointAt(u, p); road.getTangentAt(u, tan); for (const s of [-1, 1]) { const x = p.x + s * tan.z * 4.4, z = p.z - s * tan.x * 4.4; if (z > 20 && z < 28) continue; if (z > 18 || z < -38) { kt.add(cyl(0.16, 0.22, 0.34, 10), C.trim, x, 0.17, z); kt.add(new THREE.SphereGeometry(0.12, 10, 8), '#ffe3ae', x, 0.42, z, [0, 0, 0], { glow: 9 }); lampPts.push(x, 0.45, z); } if (i % 3 === 0 && (z > 28 || z < -36)) flowerPot(kt, x + s * tan.z * 0.8, z - s * tan.x * 0.8, i); } }
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) flowerPot(kt, s * 7.1, 12 - i * 5.6, i * 3 + 1);
  for (let i = 0; i < 7; i++) streetStrings(kt, 13 - i * 7.4, 8.2, 8.4);
  /* garden kiosks */
  for (const [x, z] of [[-10.5, -41], [10.5, -41]]) { kt.add(cyl(1.9, 2.1, 1, 8), C.pinks[0], x, 0.5, z); chhatri(kt, x, 1, z, 1.5); }
  scene.add(fountains(kt, pools, small));
  /* market stalls and the people who came for them */
  type Folk = Parameters<typeof people>[0]; const folk: Folk = [], any = () => Math.floor(r() * 4);
  for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, z = (s > 0 ? 8 : 3.5) - Math.floor(i / 2) * 7.1; if (z < -34) continue; stall(kt, s * 6, z, (-s * Math.PI) / 2, (i * 2 + (s > 0 ? 1 : 0)) % 5, i + 60); folk.push({ kind: i % 3 ? 0 : 1, x: s * 7.15, z: z + 0.3, ry: (-s * Math.PI) / 2, walk: 0 }); if (!small || i % 2) folk.push({ kind: any(), x: s * (4.35 + r() * 0.3), z: z + (r() - 0.5) * 1.5, ry: (s * Math.PI) / 2 + (r() - 0.5) * 0.6, walk: 0 }); if (!small && i % 3 === 0) folk.push({ kind: any(), x: s * 4.5, z: z + 1.1, ry: (s * Math.PI) / 2 - 0.5, walk: 0 }); }
  for (let i = 0; i < (small ? 7 : 15); i++) { const s = i % 2 ? 1 : -1; folk.push({ kind: any(), x: s * (3.05 + r() * 0.65), z: 17 - r() * 50, ry: r() > 0.5 ? 0 : Math.PI, walk: 0.75 + r() * 0.4, lo: -36, hi: 18 }); }
  for (const [kind, x, z, ry] of [[1, 6.7, 29.6, 2.6], [2, 7.8, 30.4, -2.4], [0, -7.2, 29.4, 0.6], [3, -6.3, 30, 0.9], [0, 9.6, 33.5, -2.7], [1, -9.4, 34, 1.2], [0, 6.4, -39.5, 2.8], [1, 7.4, -39.8, 2.9], [3, 6.9, -40.4, 3], [2, -6.6, -39.7, -2.9], [0, -7.6, -40, 3]]) folk.push({ kind, x, z, ry, walk: 0 });
  for (const [k, q, R] of [['baton', 5, 9.4], ['llm', 5, 8.6], ['mini', 5, 9.4], ['hydra', 5, 8.7], ['jaipur', 7, 7], ['samrat', 7, 11], ['pins', 6, 11.6], ['tower', 7, 6]] as const) for (let i = 0; i < (small ? 3 : q); i++) { const c = spots[k], to = Math.atan2(roadX(c.z) - c.x, 0.001) + (i % 2 ? 1 : -1) * (0.62 + r() * 0.75), d = R + r() * 1.2, x = c.x + Math.sin(to) * d, z = c.z + Math.cos(to) * d; if (Math.abs(x - roadX(z)) < 3.4 || stops.some(q => Math.hypot(q.cam.x - x, q.cam.z - z) < 9)) continue; folk.push({ kind: any(), x, z, ry: Math.atan2(c.x - x, c.z - z) + (r() - 0.5) * 0.7, walk: 0 }); }
  const bazaar = people(folk.filter(q => q.z > -43)), garden = people(folk.filter(q => q.z <= -43)); scene.add(bazaar.group, garden.group);
  const flocks = [flock(small ? 24 : 46, 0, -21, 3.4), flock(small ? 14 : 28, roadX(-118), -118, 3)], flockZ = [-21, -118]; flocks.forEach(o => scene.add(o.mesh));
  const tusker = elephant(matte); scene.add(tusker.root); const hot = balloon(matte); scene.add(hot.group);
  const trims = kt.meshes(matte); scene.add(rest(trims)); /* whatever the closed gate hides */ const behind = [...wood.children, ...trims.children].filter(o => { const b = (o as THREE.InstancedMesh).boundingSphere ?? (o as THREE.Mesh).geometry.boundingSphere!; return b.center.z < -30; }); progress(0.78); await wait();

  const ki = new Kit(), { tick, live, tags } = instruments(ki, scene, matte, brass, small), order: [number, number][] = [[spots.baton.z, 2], [spots.llm.z, 3], [spots.mini.z, 4], [spots.hydra.z, 5], [spots.jaipur.z, 6], [spots.samrat.z, 7], [spots.pins.z, 8], [spots.tower.z, 9]], tower = lampTower(ki, spots.tower.x, spots.tower.z, data.repos, brass); scene.add(tower.mesh); ki.tagStops(z => order.reduce((a, b) => (Math.abs(b[0] - z) < Math.abs(a[0] - z) ? b : a))[1]); scene.add(rest(ki.meshes(paint({}, { builds: true, grain: !small }), 24, 5, buildDepth()))); const door = entrance(scene, matte, brass, small); progress(0.88); await wait();
  const car = makeCar(paint({}, { grain: false })); car.root.scale.setScalar(1.18); scene.add(car.root);

  /* kites by day, sky lanterns by night */
  const kites = new THREE.Group(); scene.add(kites);
  const kiteTex = (a: string, b: string, text?: string) => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!; x.fillStyle = a; x.fillRect(0, 0, 256, 256); x.fillStyle = b; x.beginPath(); x.moveTo(0, 0); x.lineTo(256, 0); x.lineTo(128, 128); x.fill(); x.beginPath(); x.moveTo(0, 256); x.lineTo(256, 256); x.lineTo(128, 128); x.fill(); if (text) { x.save(); x.translate(128, 128); x.rotate(Math.PI / 4); x.fillStyle = a; x.beginPath(); x.arc(0, 0, 74, 0, 7); x.fill(); x.fillStyle = '#fff7e8'; x.font = '800 104px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 0, 7); x.restore(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const kiteList = [...Array(small ? 12 : 20)].map((_, i) => { const cs = [['#c2253a', '#ffcf4a'], ['#1f8a83', '#fbe9d2'], ['#e8762c', '#7a1f45'], ['#7a3f8f', '#ffcf4a'], ['#fbe9d2', '#c2253a']][i % 5]; const g = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 4, 4), new THREE.MeshStandardMaterial({ map: kiteTex(cs[0], cs[1], i === 0 ? 'HK' : undefined), side: 2, transparent: true, roughness: 0.75, emissive: '#ffffff', emissiveMap: null, emissiveIntensity: 0 })); { const q = m.geometry.attributes.position; for (let j = 0; j < q.count; j++) q.setZ(j, -0.35 * (q.getX(j) ** 2 + q.getY(j) ** 2)); m.geometry.computeVertexNormals(); } m.rotation.z = Math.PI / 4; g.add(m); const tl = new THREE.Line(new THREE.BufferGeometry().setFromPoints([...Array(14)].map((_, j) => V(Math.sin(j * 0.8) * 0.12, -0.7 - j * 0.17, 0))), new THREE.LineBasicMaterial({ color: cs[1], transparent: true })); g.add(tl); kites.add(g); const s = i ? 2.6 + r() * 2.8 : 10; g.scale.setScalar(s); return { g, m, tl, x: i ? (r() - 0.5) * 92 : -17, y: i ? 56 + r() * 30 : 63, z: i ? -250 + r() * 50 : -254, k: r() * 6 }; });
  const lan = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.62, 0.44, 1.05, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.35, 0.42), transparent: true, opacity: 0, fog: false }), small ? 60 : 130), ls = [...Array(lan.count)].map(() => [(r() - 0.5) * 130, r() * 62, -285 + r() * 130, 0.6 + r() * 1.1, r() * 6]); lan.frustumCulled = false; scene.add(lan);

  /* birds */
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.3, 0, 0, -0.3, 0.9, 0.05, -0.12, 0, 0, 0.3, -0.9, 0.05, -0.12, 0, 0, -0.3], 3));
  const birds = new THREE.InstancedMesh(bg, new THREE.ShaderMaterial({ side: 2, uniforms: { time: skyU.time, a: { value: 1 } }, vertexShader: 'uniform float time;void main(){vec3 p=position;float k=instanceMatrix[3].x*3.1+instanceMatrix[3].z;p.y+=abs(p.x)*sin(time*9.+k)*.75;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(.16,.09,.16,1.);}' }), 34), bs = [...Array(34)].map(() => [r() * 26 - 13, r() * 7, r() * 18 - 9, r() * 6]); birds.frustumCulled = false; scene.add(birds);

  const dots = (a: number[], size: number, color: number, op: number) => { const q = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(a, 3)), new THREE.PointsMaterial({ size, map: softDot(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: op })); q.frustumCulled = false; scene.add(q); return q; };
  const halos = dots(lampPts, 2.6, 0xff8a3c, 0), moteN = small ? 120 : 260, motes = dots([...Array(moteN * 3)].map((_, i) => (i % 3 === 1 ? r() * 9 : (r() - 0.5) * 46)), 0.11, 0xffe0b0, 0.8);

  /* light */
  const key = new THREE.DirectionalLight(0xffffff, 4); key.castShadow = true; key.shadow.mapSize.setScalar(small ? 1280 : 2048); Object.assign(key.shadow.camera, { left: -40, right: 40, top: 34, bottom: -30, near: 1, far: 190 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.07; key.shadow.radius = 3.2; scene.add(key, key.target);
  const hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1), fill = new THREE.DirectionalLight(0xffffff, 0.5); scene.add(hemi, fill, fill.target);
  /* reflections come from the same sky */
  const pm = new THREE.PMREMGenerator(renderer), envScene = new THREE.Scene(), envDome = new THREE.Mesh(sky.dome.geometry, sky.dome.material); envDome.scale.setScalar(0.1); envScene.add(envDome); const envFloor = new THREE.Mesh(new THREE.CircleGeometry(80, 24), new THREE.MeshBasicMaterial({ color: '#c98468' })); envFloor.rotation.x = -Math.PI / 2; envFloor.position.y = -2; envScene.add(envFloor); let env: THREE.WebGLRenderTarget | undefined, envT = -9;
  const refreshEnv = () => { const old = env; env = pm.fromScene(envScene, 0.02, 0.1, 200); scene.environment = env.texture; old?.dispose(); envT = state.t; };

  /* headlamps you can see in the air */
  const beamMat = new THREE.ShaderMaterial({ uniforms: { a: { value: 0 } }, transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, vertexShader: 'varying float d;varying vec3 n,v;void main(){d=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying float d;varying vec3 n,v;uniform float a;void main(){float e=pow(clamp(abs(dot(n,v))/max(length(n)*length(v),.001),0.,1.),1.6);gl_FragColor=vec4(vec3(1.,.72,.4)*pow(clamp(d,0.,1.),2.6)*e*a,1.);}' });
  for (const sx of [-0.42, 0.42]) { const g = new THREE.CylinderGeometry(0.1, 1.5, 9, 28, 1, true); g.translate(0, -4.5, 0); g.rotateX(-Math.PI / 2 + 0.06); const q = new THREE.Mesh(g, beamMat); q.position.set(sx, 0.86, 2); car.body.add(q); }
  const glass = small ? null : mirror(scene, floor.mesh, [sky.puffs, greens.group, bazaar.group, garden.group, motes, halos]); if (glass) { wet.uMirror.value = glass.texture; wet.uMM.value = glass.matrix; }

  /* finishing */
  const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: small ? 0 : 2 }); composer.addPass(new RenderPass(scene, camera));
  let ao: any;
  if (!small) { ao = new N8AOPostPass(scene, camera, 1, 1); Object.assign(ao.configuration, { aoRadius: 2.2, distanceFalloff: 1.1, intensity: 3.1, halfRes: true, gammaCorrection: false }); ao.configuration.color = new THREE.Color('#3a1230'); ao.setQualityMode('Medium'); ao.autoDetectTransparency = false; ao.configuration.autoDetectTransparency = false; ao.configuration.transparencyAware = false; composer.addPass(ao); }
  const bloom = new BloomEffect({ intensity: 0.6, luminanceThreshold: 1, luminanceSmoothing: 0.35, mipmapBlur: true, radius: 0.72 });
  const fx = [bloom, new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }), new HueSaturationEffect({ saturation: 0.1 }), new BrightnessContrastEffect({ contrast: 0.04 }), new VignetteEffect({ offset: 0.28, darkness: 0.42 })];
  composer.addPass(new EffectPass(camera, ...fx)); if (small) composer.addPass(new EffectPass(camera, new SMAAEffect()));

  let w = 1, h = 1;
  let was = '';
  const size = () => { w = canvas.clientWidth || innerWidth; h = canvas.clientHeight || innerHeight; const now = `${w} ${h} ${ratio}`; if (now === was) return; was = now; /* a sliding address bar changes nothing here */ renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); composer.setSize(w, h, false); glass?.size(w * ratio, h * ratio); camera.aspect = w / h; };
  size(); addEventListener('resize', size);

  /* near things first, then the paving, then the sky, so nothing hidden is painted */
  sky.dome.renderOrder = 20; floor.mesh.renderOrder = 10;
  const still: { o: THREE.Object3D; x: number; y: number; z: number; r: number }[] = [];
  scene.updateMatrixWorld(true); scene.children.forEach(top => top.traverse(o => { const m = o as THREE.InstancedMesh, b = m.isMesh ? (m.isInstancedMesh ? m.boundingSphere : m.geometry.boundingSphere) : null; if (!b || o.parent === null || !fixed.has(top)) return; o.matrixAutoUpdate = false; const c = b.center.clone().applyMatrix4(o.matrixWorld); still.push({ o, x: c.x, y: c.y, z: c.z, r: b.radius * 0.6 }); }));
  const sortNear = () => { const e = camera.position; for (const q of still) if (q.o.visible) q.o.userData.d = Math.hypot(q.x - e.x, q.y - e.y, q.z - e.z) - q.r; };
  renderer.setOpaqueSort((a: any, b: any) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || (a.object.userData.d ?? 0) - (b.object.userData.d ?? 0) || a.id - b.id);

  const stopU = stops.map(s => uAt(s.z)), dayC = { a: new THREE.Color(), b: new THREE.Color() }, col = (o: THREE.Color, a: string, b: string, t: number) => o.set(a).lerp(dayC.a.set(b), t);
  const openAt = (q: number) => (state.reduced ? (q >= 0.5 ? 1 : 0) : smooth(0.27, 0.62, q));
  let mirrorOn = true, s = state.section, u = stopU[0], spin = 0, speed = 0, sm = 0, mxs = 0, mys = 0, az = stops[0].sun[0], el = stops[0].sun[1], mile = 0.7, first = true, last = performance.now(), t0 = last, running = true, halved = false, odd = false;
  /* quality steps, gentlest first; a fast screen would rather run at an even 60 than give up more than sharpness */
  let goal = 16.7; const floorR = Math.min(devicePixelRatio, 1), lower = (slow = true): boolean => {
    if (goal < 12 && tier >= 2) return false;
    if (tier < sharp.length - 1) { ratio = sharp[++tier]; if (ratio >= sharp[tier - 1] - 1e-3) return lower(slow); } else if (ao?.enabled) { ao.enabled = false; return true; } else if (mirrorOn && glass) { mirrorOn = false; return true; } else if (ratio > (small && !slow ? Math.min(devicePixelRatio, 1.3) : floorR * 0.72)) ratio = Math.max(floorR * 0.7, ratio - 0.15); else return false;
    size(); return true; };
  const best0 = () => { tier = 0; ratio = sharp[0]; if (ao) ao.enabled = true; mirrorOn = true; size(); }, gov = governor(slow => lower(slow), () => { halved = true; goal = 16.7; best0(); }, best0);
  const cam = V(0, 0, 0), look = V(0, 0, 0), cc = V(0, 0, 0), cl = V(0, 0, 0), sunD = V(0, 0, 0), moonD = V(0, 0, 0), m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), e0 = new THREE.Euler(), one = V(1, 1, 1), P = V(0, 0, 0), T = V(0, 0, 0), cp = V(0, 0, 0);
  const targetU = (i: number, f: number) => (legs[i] ? uAt(track(legs[i], f)) : lerp(stopU[i], stopU[i + 1], smooth(0.06, 0.9, f)));
  const home = V(0, 0, 0), relA = V(0, 0, 0), relB = V(0, 0, 0), pv = V(0, 0, 0);
  const near = (i: number) => first || Math.abs(s - i) < 1.35;
  const damp = (a: number, b: number, k: number, dt: number) => lerp(a, b, state.reduced ? 1 : 1 - Math.exp(-k * dt));

  function frame(now: number) {
    const ms = now - last, dt = Math.min(0.05, ms / 1000); last = now;
    if (!document.hidden) gov.add(ms);
    const time = state.reduced ? 0 : now / 1000, t = state.t; uniforms.uNight.value = smooth(0.3, 0.8, t); uniforms.uTime.value = time; skyU.time.value = time; skyU.t.value = t; car.flagTime.value = time;
    s = damp(s, state.reduced ? Math.round(state.section) : state.section, 3.2, dt);
    const i = Math.min(stops.length - 2, Math.floor(s)), f = clamp(s - i), A = stops[i], B = stops[i + 1];
    const narrow = camera.aspect < 0.85;

    /* car: eases away and arrives before the camera settles */
    const target = targetU(i, f), before = u; u = first ? target : damp(u, target, 6, dt);
    road.getPointAt(clamp(u, 0, 0.999), P); road.getTangentAt(clamp(u, 0, 0.999), T); const lift = i === 9 ? SKY * smooth(0.3, 1, f) : i === 10 ? lerp(SKY, SKY2, smooth(0, 1, f)) : 0, fillB = i === 9 ? smooth(0.03, 0.33, f) : i > 9 ? 1 : 0; P.y = lift + (lift > 1 ? Math.sin(time * 0.5) * 0.35 : 0); const len = road.getLength(), v = ((u - before) * len) / Math.max(dt, 0.001); speed = damp(speed, v, 5, dt); spin += ((u - before) * len) / 0.49;
    car.root.position.copy(P); car.root.lookAt(cc.copy(P).add(T)); road.getTangentAt(clamp(u + 0.012, 0, 0.999), cp); const steer = clamp(Math.atan2(cp.x, cp.z) - Math.atan2(T.x, T.z), -0.5, 0.5) * 2.4;
    car.wheels.forEach(q => { q.w.rotation.x = spin; if (q.front) q.steer.rotation.y = steer; }); car.body.position.y = Math.sin(time * 23) * 0.004 * clamp(Math.abs(speed) * 0.2) + Math.sin(time * 7) * 0.012 * clamp(Math.abs(speed) * 0.12); car.body.rotation.x = clamp(-speed * 0.0007, -0.012, 0.012); car.body.rotation.z = steer * clamp(speed * 0.05, -1, 1) * 0.05;

    /* camera: each stop is composed; in between it drops in behind the car */
    const g = smooth(0, 1, f); cam.lerpVectors(A.cam, B.cam, g); look.lerpVectors(A.look, B.look, g);
    const chase = i < 9 && !state.reduced ? (i === 0 ? smooth(0.0, 0.27, f) * (1 - smooth(0.76, 1, f)) : smooth(0.04, 0.34, f) * (1 - smooth(0.62, 0.96, f))) : 0, awe = i === 0 ? 1 - smooth(0.5, 0.74, f) : 0;
    if (chase) { cc.copy(P).addScaledVector(T, lerp(-8.2, narrow ? -13 : -12, awe)); cc.y = lerp(3.1, 2.7, awe); cc.x += T.z * lerp(0.9, narrow ? 2.4 : 4.6, awe); cl.copy(P).addScaledVector(T, 9); cl.y = lerp(2.5, 4.1, awe); cl.x += awe * (narrow ? 0 : 0.8); cam.lerp(cc, chase); look.lerp(cl, chase); }
    if (i === 9 && !state.reduced) { /* circle the balloon as it climbs */
      road.getPointAt(stopU[9], home); relA.copy(A.cam).sub(home); road.getPointAt(stopU[10], home); home.y = SKY; relB.copy(B.cam).sub(home); const a0 = Math.atan2(relA.x, relA.z), a1 = Math.atan2(relB.x, relB.z), q = smooth(0.06, 1, f), a = lerp(a0, a1 < a0 ? a1 : a1 - Math.PI * 2, q), rr = lerp(Math.hypot(relA.x, relA.z), Math.hypot(relB.x, relB.z), q) + Math.sin(q * Math.PI) * 9;
      cam.set(P.x + Math.sin(a) * rr, P.y + lerp(relA.y, relB.y, q) - Math.sin(q * Math.PI) * 1.5, P.z + Math.cos(a) * rr); cam.y = Math.max(2.2, cam.y); cl.copy(P); cl.y += 6; look.copy(A.look).lerp(cl, smooth(0.04, 0.3, f)).lerp(B.look, smooth(0.66, 1, f)); }
    if (narrow) cam.y = Math.max(cam.y, 1.6);
    if (s < 1) { const intro = state.reduced ? 1 : 1 - Math.pow(1 - clamp((now - t0) / 3600), 3); cam.y += (1 - intro) * 7; cam.z += (1 - intro) * 13; look.y += (1 - intro) * 5; }
    mxs = damp(mxs, state.mx, 2.4, dt); mys = damp(mys, state.my, 2.4, dt); cam.x += mxs * 0.7; cam.y = Math.max(0.9, cam.y - mys * 0.4 + (state.reduced ? 0 : Math.sin(time * 0.5) * 0.05));
    camera.position.copy(cam); camera.lookAt(look); camera.fov = (narrow ? 58 : 38) + chase * 7;
    const side = lerp(A.side, B.side, g) * (1 - chase); sm = side; if (narrow) camera.setViewOffset(w, h, 0, h * lerp(i === 0 ? lerp(0.1, 0.25, g) : 0.25, 0.06, chase), w, h); else camera.setViewOffset(w, h, side * w * 0.19, h * (0.05 * chase + 0.13 * lerp(A.low ?? 0, B.low ?? 0, g) * (1 - chase)), w, h); camera.updateProjectionMatrix();

    /* sun and moon */
    az = lerp(A.sun[0], B.sun[0], g); el = lerp(A.sun[1], B.sun[1], g); mile = damp(mile, state.mile / 10, 2.6, dt); const jw = 1 - clamp(Math.abs(s - 7) * 1.4); az = lerp(az, lerp(-62, 58, mile), jw); el = lerp(el, 14 + 30 * Math.sin(Math.PI * (0.12 + mile * 0.76)), jw);
    const dir = (o: THREE.Vector3, a: number, b: number) => { const q = (a * Math.PI) / 180, y = (b * Math.PI) / 180; return o.set(Math.sin(q) * Math.cos(y), Math.sin(y), -Math.cos(q) * Math.cos(y)); };
    dir(sunD, az, lerp(el, -16, smooth(0, 0.6, t))); dir(moonD, lerp(az * 0.7 + 14, az + 12, smooth(9, 10, s)), lerp(-14, Math.max(24, el + 6), smooth(0.4, 1, t))); skyU.sun.value.copy(sunD); skyU.moon.value.copy(moonD);
    sky.group.position.copy(camera.position); sky.moon.position.copy(moonD).multiplyScalar(700); sky.moon.quaternion.copy(camera.quaternion); (sky.moon.material as THREE.MeshBasicMaterial).opacity = smooth(0.42, 0.75, t);
    const n = smooth(0.35, 0.85, t), dusk = Math.exp(-(((t - 0.42) / 0.2) ** 2)), day = t < 0.5, L = day ? sunD : moonD;
    /* the light comes over the viewer's shoulder more than the painted sun does, so faces stay readable */
    cp.set(L.x * 1.15, Math.max(0.3, L.y + 0.16), L.z * 0.5 + lerp(0.12, -0.24, smooth(9.3, 10, s))).normalize(); const fx0 = lerp(P.x, look.x, 0.4), fz = lerp(P.z, look.z, s < 1.5 ? 0.25 : 0.4); key.target.position.set(fx0, 0, fz); key.position.copy(key.target.position).addScaledVector(cp, 95); const up = day ? smooth(-0.16, 0.12, sunD.y) : smooth(0, 0.35, moonD.y);
    col(key.color, '#ffd3a0', '#ff6a30', dusk); if (!day) key.color.set('#8f9dff'); key.intensity = up * (day ? 4.7 : 1.7);
    col(hemi.color, '#a9b0ff', '#7a6cff', n); hemi.color.lerp(dayC.b.set('#c67ab0'), dusk * 0.5); col(hemi.groundColor, '#e59a86', '#3a2352', n); hemi.intensity = lerp(1.95, 0.62, n);
    fill.target.position.copy(P); fill.position.copy(camera.position); fill.position.y += 14; col(fill.color, '#ffc9b0', '#6f6ad6', n); fill.intensity = lerp(0.75, 0.3, n); scene.environmentIntensity = lerp(0.42, 0.3, n);
    col((scene.fog as THREE.Fog).color, '#f0b596', '#e0603c', dusk); (scene.fog as THREE.Fog).color.lerp(dayC.b.set('#1f1838'), n); far.mats.forEach((q, k) => q.color.copy((scene.fog as THREE.Fog).color).lerp(dayC.b.set(n > 0.5 ? '#0d0a24' : '#8a4a78'), k ? 0.34 : 0.17)); const high = smooth(10.3, 11, s); (scene.fog as THREE.Fog).far = lerp(330, 640, smooth(9.2, 10, s)); (scene.fog as THREE.Fog).near = lerp(40, 80, smooth(9.2, 10, s)); 
    if (first || (Math.abs(t - envT) > 0.12) || (Math.abs(t - envT) > 0.001 && (t === 0 || t === 1))) refreshEnv();

    sky.stars.forEach((q, k) => ((q.material as THREE.PointsMaterial).opacity = smooth(0.55, 0.95, t) * (k ? 0.8 + 0.2 * Math.sin(time * 1.7) : 0.9)));
    const ho = smooth(0.7, 1, t) * Math.max(1 - clamp(s * 2.2), smooth(10.3, 11, s)); (sky.lines.material as THREE.LineBasicMaterial).opacity = ho * 0.6; (sky.pts.material as THREE.PointsMaterial).opacity = ho;
    cl.copy(look).sub(camera.position).normalize(); const ca = Math.atan2(cl.x, -cl.z) + (s < 5 ? -0.12 : 0), ce = s < 5 ? 0.5 : Math.asin(cl.y) + 0.17; sky.con.position.set(Math.sin(ca) * Math.cos(ce), Math.sin(ce), -Math.cos(ca) * Math.cos(ce)).multiplyScalar(650); sky.con.lookAt(0, 0, 0); sky.con.scale.setScalar(s < 5 ? 0.72 : 1);
    sky.puffs.visible = high > 0.01; sky.cloudA.value = high; sky.puffs.position.set(0, 24, -236); sky.puffs.rotation.y = 0;

    /* the gate, and instruments that put themselves together as you arrive */
    { const open = openAt(s) > 0.001; if (behind[0].visible !== open) behind.forEach(o => (o.visible = open)); greens.group.visible = open; } uStop.value = state.reduced ? 99 : s; door.update(camera.position, s, openAt(s), n, dusk, time, state.reduced); live.forEach(o => { const k = state.reduced ? 1 : smooth(o.stop - 0.3, o.stop - 0.04, s); o.g.visible = k > 0.001; o.g.scale.setScalar(Math.max(0.001, k)); });
    /* the elephant crosses, pigeons scatter, the rings swing over the road, the balloon fills */
    const ex = lerp(26, -23, clamp((s - 1.1) / 0.66)); tusker.root.visible = s > 0.4 && s < 2.8; if (tusker.root.visible) { tusker.root.position.set(ex, 0, HOLD); tusker.root.rotation.y = -Math.PI / 2; tusker.pose(-ex * 0.95, time); }
    flocks.forEach((o, k) => o.tick(state.reduced ? 1 : clamp((12 - (P.z - flockZ[k])) / 26), time));
    bazaar.group.visible = s < 3.1; if (bazaar.group.visible) bazaar.tick(time); garden.group.visible = s > 0.27 && s < 10.2; if (garden.group.visible) garden.tick(time); thin(greens.grass, camera.position, 16, 66); thin(greens.tufts, camera.position, 20, 78); thin(greens.flowers, camera.position, 34, 120, 0.3);
    hoops.k = state.reduced ? 0 : i === 5 ? smooth(0.03, 0.2, f) * (1 - smooth(0.84, 0.99, f)) : 0; if (hoops.k > 0) hoops.at.forEach((o, k) => { const hu = uAt(-133 - k * 4.6); road.getPointAt(hu, o.p); o.p.y = 3.3; road.getTangentAt(hu, o.d); o.hit = Math.exp(-(((P.z - o.p.z) / 1.6) ** 2)); });
    hot.tick(fillB, time); hot.group.position.copy(P);
    tower.mesh.visible = s > 7.6 && s < 10.6; if (tower.mesh.visible) tower.tick(state.repo, smooth(8.55, 9, s), time, dt);
    state.speed = Math.abs(speed); state.gate = s < 1.2 ? openAt(s) : 1; state.lift = i === 9 ? fillB * (1 - smooth(0.9, 1, f)) : 0; state.bells = s > 1.02 && s < 2 ? Math.exp(-((ex / 13) ** 2)) : 0; state.ring = hoops.k > 0 ? Math.max(...hoops.at.map(o => o.hit)) : 0;
    beamMat.uniforms.a.value = n * 0.16; beamMat.visible = n > 0.02;

    /* small life */
    car.lamp.intensity = n * lerp(70, 420, smooth(0.5, 0.75, s)) * (1 - 0.86 * smooth(0, 0.5, state.bells)); bloom.luminanceMaterial.threshold = lerp(1.35, 1, n); halos.material.opacity = n * 0.6; brass.emissiveIntensity = n * 0.22; motes.position.set(camera.position.x, Math.sin(time * 0.3) * 0.3, camera.position.z - 14); motes.rotation.y = time * 0.01; motes.material.opacity = lerp(0.75, 0.45, n) * (1 - high);
    kites.visible = s > 10.2; if (kites.visible) kiteList.forEach(o => { const a = time * 0.55 + o.k; o.g.position.set(o.x + Math.sin(a) * 2.2, o.y + Math.cos(a * 0.8) * 1.4, o.z); o.g.lookAt(camera.position); o.g.rotateZ(Math.sin(a * 0.9) * 0.24); const op = smooth(10.25, 10.8, s) * (1 - n); o.m.material.opacity = op; o.tl.material.opacity = op; });
    lan.visible = s > 9.5 && n > 0.01; if (lan.visible) { (lan.material as THREE.MeshBasicMaterial).opacity = n * smooth(9.6, 10.4, s) * 0.95; ls.forEach((o, k) => { const y = (o[1] + time * o[3] * 0.5) % 62; m4.compose(cp.set(o[0] + Math.sin(time * 0.3 + o[4]) * 1.5, 24 + y, o[2]), q0.setFromEuler(e0.set(Math.sin(time * 0.6 + o[4]) * 0.12, 0, Math.cos(time * 0.5 + o[4]) * 0.12)), one); lan.setMatrixAt(k, m4); }); lan.instanceMatrix.needsUpdate = true; }
    birds.visible = n < 0.6 && s < 2.5; if (birds.visible) { bs.forEach((o, k) => { const a = time * 0.16 + o[3] * 0.09, cx = Math.sin(a) * 26 + o[0], cz = 2 + Math.cos(a) * 20 + o[2]; m4.compose(cp.set(cx, 21 + o[1] + Math.sin(time * 0.7 + o[3]) * 0.8, cz), q0.setFromEuler(e0.set(0, a + Math.PI / 2, 0)), one); birds.setMatrixAt(k, m4); }); birds.instanceMatrix.needsUpdate = true; }
    bloom.intensity = lerp(0.55, 1.15, n); tick(time, dt, near); const w8 = mirrorOn && glass ? n * (1 - smooth(9.3, 9.6, s)) : 0; wet.uWet.value = w8; sortNear(); if (w8 > 0.01) glass!.render(renderer, camera); composer.render(dt); first = false;
    /* names for the parts of each building, placed by the page */
    const ls2 = state.labels; ls2.length = 0; const here = Math.round(s), op = state.reduced ? 1 : 1 - smooth(0.1, 0.3, Math.abs(s - here)); if (op > 0.01) for (const q of tags) if (q.stop === here) for (const l of q.get()) { pv.copy(l.p).project(camera); if (pv.z < 1) ls2.push({ t: l.t, x: (pv.x * 0.5 + 0.5) * w, y: (0.5 - pv.y * 0.5) * h, o: op }); }
  }
  /* draw everything once behind the loader, so nothing has to be prepared in the middle of the drive */
  frame(performance.now()); { const was: [THREE.Object3D, boolean, boolean][] = []; scene.traverse(o => { was.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; }); renderer.setRenderTarget(composer.inputBuffer); await renderer.compileAsync(scene, camera).catch(() => {}); renderer.setRenderTarget(null); glass?.render(renderer, camera); composer.render(0); was.forEach(([o, v, c]) => { o.visible = v; o.frustumCulled = c; }); }
  { /* time a few real frames before the curtain rises and start at a level this device can hold */
    const beat = await refresh(), gl = renderer.getContext(), px = new Uint8Array(4), cost = () => { const a = performance.now(); for (let k = 0; k < 3; k++) { if (mirrorOn && glass && uniforms.uNight.value > 0.1) glass.render(renderer, camera); composer.render(0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return (performance.now() - a) / 3; };
    goal = Math.min(16.7, beat); const stop = () => { removeEventListener('resize', size); composer.dispose(); renderer.dispose(); renderer.forceContextLoss(); throw new Error('This device draws 3D too slowly'); };
    if (cost() > 700) stop(); cost(); /* the first frames are always slow, so they do not count */
    let ms = Math.min(cost(), cost()); for (let k = 0; k < 9 && ms > goal * 0.72; k++, cost(), ms = cost()) if (!lower(ms > 28)) { if (goal > 12) break; halved = true; goal = 16.7; best0(); }
    if (cost() > 75) stop(); gov.goal(beat > 20 ? beat : goal); }
  last = performance.now(); progress(1); void sm;
  renderer.setAnimationLoop(now => { if (!running) return; if (halved && (odd = !odd)) return; frame(now); });
  /* phones may take the 3D away while another app is open: show the still picture, then pick up again */
  const lost = (e: Event) => { e.preventDefault(); running = false; document.documentElement.classList.add('nogl'); }, back = () => { document.documentElement.classList.remove('nogl'); refreshEnv(); running = !document.hidden; last = performance.now(); gov.reset(); };
  canvas.addEventListener('webglcontextlost', lost); canvas.addEventListener('webglcontextrestored', back);
  const vis = () => { running = !document.hidden; last = performance.now(); gov.reset(); }; document.addEventListener('visibilitychange', vis);
  return { start() { t0 = performance.now(); }, snap() { s = state.section; const i = Math.min(stops.length - 2, Math.floor(s)); u = targetU(i, clamp(s - i)); }, info: renderer.info, debug: { renderer, scene, composer, camera, frame, key, get ao() { return ao; }, get ratio() { return ratio; }, get halved() { return halved; } }, dispose() { canvas.removeEventListener('webglcontextlost', lost); canvas.removeEventListener('webglcontextrestored', back); renderer.setAnimationLoop(null); removeEventListener('resize', size); document.removeEventListener('visibilitychange', vis); glass?.dispose(); composer.dispose(); renderer.dispose(); } };
}
