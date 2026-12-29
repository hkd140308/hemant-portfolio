import * as THREE from 'three';
import { C, Kit, archFace, archFrame, archPoints, cyl, soft } from './all';
import { clamp, lerp, smooth } from './state';

/* The main gate: two painted doors with a brass sun split between them, the light that
   spills through the gap, and the marigold petals that fall as they swing open. */
export const GATE_Z = 24;
const HINGE = 3.5, H = 8.9, Z = GATE_Z - 2.2;

export function entrance(scene: THREE.Scene, matte: THREE.Material, brass: THREE.Material, small: boolean) {
  const leaf = new Kit(), metal = new Kit(), gold = '#f0c469', teal = '#1d7f7c', deep = '#125a63';
  const halfAt = (y: number) => { const sp = H * 0.56, ry = H * 0.91 - sp; return y < sp ? HINGE : HINGE * Math.sqrt(Math.max(0, 1 - ((y - sp) / ry) ** 2)); };
  const outline = archPoints(HINGE * 2, H).filter(p => p.x <= 0.001).map(p => new THREE.Vector2(p.x + HINGE, p.y));
  const top = outline[outline.length - 1]; if (top.x < HINGE) outline.push(new THREE.Vector2(HINGE, top.y)); outline.push(new THREE.Vector2(HINGE - 0.015, 0));
  leaf.add(new THREE.ExtrudeGeometry(new THREE.Shape(outline), { depth: 0.2, bevelEnabled: false }), teal, 0, 0, -0.1);
  for (const face of [0, Math.PI]) leaf.at(face ? HINGE : 0, 0, 0, face, 1, () => {
    const f = 0.1;
    for (const y of [0.22, 2.28, 3.5, 6.72]) { const w = y > 5 ? halfAt(y) - 0.1 : 3.4; leaf.add(soft(w, 0.16, 0.08, 0.03), gold, face ? w / 2 + 0.04 : HINGE - w / 2 - 0.04, y, f); }
    for (const x of [0.16, HINGE - 0.12]) leaf.add(soft(0.16, x < 1 ? 4.6 : 7.9, 0.08, 0.03), gold, x, x < 1 ? 2.4 : 4, f);
    for (let i = 0; i < 3; i++) { const x = 0.72 + i * 1.02;
      leaf.add(archFrame(0.74, 1.62, 0.07, 0.07), gold, x, 0.42, f); leaf.add(archFace(0.74, 1.62), i % 2 ? C.rose : deep, x, 0.42, f + 0.012);
      leaf.add(cyl(0.16, 0.16, 0.05, 20), C.saffron, x, 1.05, f + 0.03, [Math.PI / 2, 0, 0]);
      leaf.add(new THREE.TorusGeometry(0.33, 0.045, 8, 32), gold, x, 2.9, f + 0.02); leaf.add(new THREE.CircleGeometry(0.31, 28), i % 2 ? deep : C.rose, x, 2.9, f + 0.012); for (let k = 0; k < 8; k++) leaf.add(new THREE.SphereGeometry(0.06, 8, 6), C.trim, x + Math.cos(k * 0.785) * 0.17, 2.9 + Math.sin(k * 0.785) * 0.17, f + 0.02);
    }
  });
  /* half a sun each */
  const cy = 5.1;
  metal.add(new THREE.CylinderGeometry(0.86, 0.94, 0.14, 40, 1, false, Math.PI, Math.PI), '#fff', HINGE - 0.02, cy, 0.17, [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 9; i++) { const a = Math.PI / 2 + ((i + 0.5) / 9) * Math.PI, long = i % 2 ? 1.32 : 1.5, s = new THREE.Shape([[1.02, -0.13], [long, 0], [1.02, 0.13]].map(p => new THREE.Vector2(p[0], p[1]))); metal.add(new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: false }), '#fff', HINGE - 0.02, cy, 0.1, [0, 0, a]); }
  for (const y of [0.22, 2.28, 3.5, 6.72]) for (let x = 0.42; x < 3.3; x += 0.48) if (HINGE - x < halfAt(y) - 0.2) metal.add(new THREE.SphereGeometry(0.07, 12, 8), '#fff', x, y, 0.15);
  metal.add(new THREE.TorusGeometry(0.2, 0.035, 10, 32), '#fff', HINGE - 0.36, 2.72, 0.2);
  const lg = leaf.geometry(), mg = metal.geometry();
  const doors = [-1, 1].map(s => { const side = new THREE.Group(), hinge = new THREE.Group(); side.scale.x = -s; side.position.set(s * HINGE, 0, Z); for (const [g, m] of [[lg, matte], [mg, brass]] as const) { const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; hinge.add(q); } side.add(hinge); scene.add(side); return hinge; });

  /* marigold toran and lanterns across the arch */
  const kit = new Kit(), cols = ['#f39a1d', '#ffb52e', '#e8702a'];
  const bloom = (x: number, y: number, z: number, i: number, r = 0.13) => kit.add(new THREE.IcosahedronGeometry(r, 1), cols[i % 3], x, y, z, [i, i * 2, 0]);
  for (let j = 0; j < 4; j++) for (let i = 0; i <= 12; i++) { const t = i / 12, x = -3.9 + (j + t) * 1.95; bloom(x, 7.55 - Math.sin(t * Math.PI) * 0.75, GATE_Z + 2.12, i + j); }
  for (let j = 0; j < 5; j++) { const x = -3.9 + j * 1.95, n = j === 0 || j === 4 ? 17 : 5; for (let i = 0; i < n; i++) bloom(x, 7.5 - i * 0.22, GATE_Z + 2.16, i, 0.125); kit.add(new THREE.ConeGeometry(0.13, 0.32, 8), '#5f8f4a', x, 7.42 - n * 0.22, GATE_Z + 2.16, [Math.PI, 0, 0]); }
  for (const s of [-1, 1]) { const x = s * 4.35, y = 5.3, z = GATE_Z + 2.35; kit.add(cyl(0.02, 0.02, 0.9, 6), '#8a5a2a', x, y + 0.9, z); kit.add(cyl(0.06, 0.34, 0.2, 8), '#c98a35', x, y + 0.42, z); kit.add(cyl(0.27, 0.2, 0.62, 8), '#ffd48a', x, y, z, [0, 0, 0], { glow: 5 }); kit.add(cyl(0.22, 0.1, 0.12, 8), '#c98a35', x, y - 0.36, z); }
  scene.add(kit.mesh(matte));

  /* light through the gap: thin slices of lit dust */
  const n = small ? 9 : 16, slice = new THREE.BufferGeometry(), pos: number[] = [];
  for (let i = 0; i < n; i++) { const z = Z + 0.5 + (i / (n - 1)) * 17, a = [-13, 0, z], b = [15, 0, z], c = [15, 9, z], d = [-13, 9, z]; pos.push(...a, ...b, ...c, ...a, ...c, ...d); }
  slice.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const bu = { open: { value: 0 }, power: { value: 0 }, shear: { value: 0.4 }, tint: { value: new THREE.Color() }, time: { value: 0 } };
  const beams = new THREE.Mesh(slice, new THREE.ShaderMaterial({ uniforms: bu, transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 w;uniform float open,power,shear,time;uniform vec3 tint;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){float d=w.z-${Z.toFixed(2)},x=w.x-d*shear*.55,half_=3.1*open+.02,soft_=.05+d*.07;
float a=smoothstep(half_+soft_,half_-soft_*.6,abs(x)),top=8.1-d*.27-pow(abs(x)/3.2,2.)*2.2;
a*=smoothstep(top+.4+d*.05,top-.5,w.y);a*=exp(-d*.13);
a*=.45+.75*n(vec2(x*3.2,time*.07))+.35*n(vec2(x*9.,3.));a*=.7+.5*n(vec2(x*.8+time*.12,w.y*.7-time*.1+d*.4));
gl_FragColor=vec4(tint*a*power,1.);}` }));
  beams.frustumCulled = false; scene.add(beams);

  const glow = new THREE.PointLight(0xffb066, 0, 30, 1.7); glow.position.set(0, 4.8, GATE_Z + 3.6); scene.add(glow);

  /* petals: where each one is depends only on time, how many show depends on the doors */
  const pn = small ? 90 : 210, pg = new THREE.CircleGeometry(0.075, 9); { const p = pg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setXYZ(i, x * (0.72 + y * 3), y * 1.35, (x * x + y * y) * 6); } pg.computeVertexNormals(); }
  const petals = new THREE.InstancedMesh(pg, new THREE.MeshStandardMaterial({ side: 2, roughness: 0.7, emissive: '#ff8a1c', emissiveIntensity: 0.12 }), pn), pc = new THREE.Color();
  const seeds = [...Array(pn)].map((_, i) => { const r = (k: number) => Math.abs(Math.sin((i + 1) * k) * 43758.5453) % 1; petals.setColorAt(i, pc.set(i % 7 === 0 ? '#c92c4c' : cols[i % 3])); return [(r(12.9) - 0.5) * 9.5, r(78.2), GATE_Z - 4 + r(39.4) * 13, 0.7 + r(93.9) * 0.8, r(27.1) * 6.28]; });
  petals.frustumCulled = false; scene.add(petals);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();

  return {
    /* s: scroll stop, open: 0..1, night: 0..1 */
    update(eye: THREE.Vector3, s: number, open: number, night: number, dusk: number, time: number, still: boolean) {
      const swing = open * 1.86 + Math.sin(open * Math.PI) * 0.04; doors[0].rotation.y = swing; doors[1].rotation.y = swing * 0.985;
      const live = 1 - smooth(0.72, 1, s); beams.visible = live > 0.01; bu.open.value = clamp(open * 1.15); bu.time.value = time;
      bu.power.value = live * (small ? 1.6 : 1) * lerp(0.03, 0.022, night) * smooth(0, 0.1, open) * lerp(1.7, 0.72, open); bu.shear.value = lerp(0.42, 0.06, night); bu.tint.value.set('#ffd08a').lerp(pc.set('#ff7a3a'), dusk * 0.6).lerp(pc.set('#ffa04a'), night);
      glow.intensity = lerp(3, 15, night) + open * lerp(1, 9, night); if (s >= 2) glow.intensity = 0;
      const fall = still ? 0 : smooth(0.12, 0.45, open) * (1 - smooth(0.86, 1.08, s)); petals.visible = fall > 0.01;
      if (petals.visible) { seeds.forEach((o, i) => { const t = (time * 0.13 * o[3] + o[1]) % 1, y = 8.4 * (1 - t), k = smooth(0, 0.06, t) * clamp(fall * pn - i * 0.9); m.compose(v.set(o[0] + Math.sin(time * 1.1 * o[3] + o[4]) * 0.6, y + 0.02, o[2] + Math.cos(time * 0.8 + o[4]) * 0.4), q.setFromEuler(e.set(time * 1.7 * o[3] + o[4], time * 1.1 + o[4], time * 0.9)), sc.setScalar(Math.max(k * smooth(2, 5, v.distanceTo(eye)), 0.0001))); petals.setMatrixAt(i, m); }); petals.instanceMatrix.needsUpdate = true; }
    },
  };
}

/* A half-size mirror of the scene for the washed street at night. */
export function mirror(scene: THREE.Scene, floor: THREE.Object3D, hide: THREE.Object3D[]) {
  const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 0 }), cam = new THREE.PerspectiveCamera(), at = new THREE.Vector3(), f = new THREE.Vector3(), matrix = new THREE.Matrix4();
  return { texture: rt.texture, matrix, size(w: number, h: number) { rt.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1)); }, dispose() { rt.dispose(); },
    render(renderer: THREE.WebGLRenderer, view: THREE.PerspectiveCamera) {
      view.updateMatrixWorld(); view.getWorldDirection(f); cam.position.set(view.position.x, -view.position.y, view.position.z); at.set(cam.position.x + f.x, cam.position.y - f.y, cam.position.z + f.z);
      cam.up.set(0, -1, 0); cam.lookAt(at); cam.updateMatrixWorld(); cam.projectionMatrix.copy(view.projectionMatrix); cam.projectionMatrix.elements[8] *= -1; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      matrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      const seen = hide.map(o => o.visible), auto = renderer.shadowMap.autoUpdate; floor.visible = false; hide.forEach(o => (o.visible = false)); renderer.shadowMap.autoUpdate = false;
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(null);
      floor.visible = true; hide.forEach((o, i) => (o.visible = seen[i])); renderer.shadowMap.autoUpdate = auto;
    } };
}
