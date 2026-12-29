import * as THREE from 'three';
import { Kit, box, cyl, soft } from './kit';

type V3 = [number, number, number];
/* Skin a run of rounded cross-sections. Each row: z, half width, bottom, top, squareness. */
function loft(rows: number[][], seg = 40) {
  const P: number[] = [], I: number[] = [];
  rows.forEach(([z, w, b, t, e]) => { for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); P.push(Math.sign(c) * Math.pow(Math.abs(c), e) * w, (b + t) / 2 + (Math.sign(s) * Math.pow(Math.abs(s), e) * (t - b)) / 2, z); } });
  const n = seg + 1;
  for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < seg; i++) { const a = r * n + i, b = a + 1, c = a + n, d = c + 1; I.push(a, b, c, b, d, c); }
  for (const [r, flip] of [[0, true], [rows.length - 1, false]] as const) { const m = P.length / 3; P.push(0, (rows[r][2] + rows[r][3]) / 2, rows[r][0]); for (let i = 0; i < seg; i++) flip ? I.push(m, r * n + i + 1, r * n + i) : I.push(m, r * n + i, r * n + i + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/* A crowned ribbon along a side-view curve: fenders and running boards. */
function wing(path: number[][], width: number, crown = 0.07, thick = 0.045) {
  const curve = new THREE.CatmullRomCurve3(path.map(([z, y]) => new THREE.Vector3(0, y, z)), false, 'centripetal'), n = 90, m = 10, P: number[] = [], I: number[] = [];
  for (let i = 0; i <= n; i++) {
    const p = curve.getPointAt(i / n), t = curve.getTangentAt(i / n), ny = Math.abs(t.z) < 1e-4 ? 0 : t.z, nz = -t.y, sgn = ny < 0 ? -1 : 1;
    for (let side = 0; side < 2; side++) for (let j = 0; j <= m; j++) { const q = side ? 1 - j / m : j / m, u = q * 2 - 1, h = crown * (1 - Math.pow(Math.abs(u), 2.6)) - side * thick; P.push(u * width * 0.5, p.y + ny * sgn * h, p.z + nz * sgn * h); }
  }
  const r = (m + 1) * 2;
  for (let i = 0; i < n; i++) for (let j = 0; j < r; j++) { const a = i * r + j, b = i * r + ((j + 1) % r), c = a + r, d = b + r; I.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const tube = (p: V3[], r: number, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(...q)), closed), 40, r, 8, closed);

/* An open 1930s tourer in maroon, ivory and brass. Forward is +z. */
export function makeCar(matte: THREE.Material) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const M = '#6d0f26', I = '#f4e6cd', K = '#241a20', T = '#a35a36';
  const lacquer = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.36, clearcoat: 1, clearcoatRoughness: 0.07, side: THREE.DoubleSide });
  const brass = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 0.2 });
  const L = new Kit(), B = new Kit(), S = new Kit(), g = '#eab65c', r90: V3 = [Math.PI / 2, 0, 0], rz: V3 = [0, 0, Math.PI / 2];

  /* body: bonnet, scuttle, tub, boat tail */
  L.add(loft([[1.78, 0.29, 0.5, 1.12, 0.6], [1.7, 0.31, 0.47, 1.14, 0.6], [1.2, 0.36, 0.45, 1.16, 0.6], [0.62, 0.46, 0.44, 1.19, 0.58], [0.4, 0.56, 0.43, 1.2, 0.5]]), M);
  L.add(loft([[0.4, 0.56, 0.42, 1.12, 0.42], [0.1, 0.64, 0.42, 1.08, 0.36], [-0.8, 0.68, 0.42, 1.08, 0.36], [-1.35, 0.66, 0.44, 1.1, 0.42], [-1.75, 0.54, 0.5, 1.03, 0.55], [-2.02, 0.32, 0.6, 0.88, 0.75]]), M);
  /* ivory flash along each side, brass beading */
  for (const s of [-1, 1]) {
    L.add(tube([[s * 0.33, 0.98, 1.72], [s * 0.47, 0.99, 0.62], [s * 0.665, 0.95, 0], [s * 0.695, 0.94, -0.8], [s * 0.665, 0.94, -1.36], [s * 0.4, 0.9, -1.9]], 0.028), I);
    B.add(tube([[s * 0.6, 1.1, 0.3], [s * 0.665, 1.085, -0.2], [s * 0.675, 1.09, -0.9], [s * 0.62, 1.12, -1.35]], 0.018), g);
    for (let i = 0; i < 9; i++) S.add(box(0.012, 0.3, 0.022), K, s * (0.365 + i * 0.009), 0.76, 1.42 - i * 0.08, [0.25, s * -0.14, 0]);
    B.add(box(0.03, 0.03, 0.12), g, s * 0.69, 0.88, -0.28); 
    /* swept wings and running board */
    L.add(wing([[2.02, 0.52], [1.9, 0.78], [1.55, 0.98], [1.2, 0.9], [0.86, 0.6], [0.5, 0.42], [0, 0.38], [-0.5, 0.39], [-0.78, 0.52], [-1.0, 0.82], [-1.34, 0.97], [-1.7, 0.84], [-1.9, 0.52]], 0.36), I, s * 0.74, 0, 0);
    B.add(box(0.3, 0.012, 0.9), g, s * 0.74, 0.468, 0.06);
    /* headlamps */
    B.add(new THREE.SphereGeometry(0.17, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2), g, s * 0.42, 0.94, 1.82, [-Math.PI / 2, 0, 0]); B.add(new THREE.TorusGeometry(0.168, 0.02, 10, 32), g, s * 0.42, 0.94, 1.83);
    S.add(new THREE.CircleGeometry(0.155, 28), '#fff1d0', s * 0.42, 0.94, 1.836, [0, 0, 0], { glow: 11 });
    B.add(cyl(0.025, 0.025, 0.3, 8), g, s * 0.4, 0.7, 1.78);
    /* tail lamps */
    B.add(cyl(0.06, 0.06, 0.07, 18), g, s * 0.62, 0.83, -1.9, r90); S.add(cyl(0.048, 0.048, 0.02, 18), '#d3203a', s * 0.62, 0.83, -1.945, r90, { glow: 7 });
    /* pennants on the front wings */
    B.add(cyl(0.009, 0.009, 0.46, 6), g, s * 0.74, 1.24, 1.62);
  }
  /* radiator, badge, bumper bars */
  const shell = new THREE.Shape(); shell.moveTo(-0.3, 0); shell.lineTo(0.3, 0); shell.lineTo(0.31, 0.5); shell.quadraticCurveTo(0.29, 0.66, 0, 0.72); shell.quadraticCurveTo(-0.29, 0.66, -0.31, 0.5); shell.closePath();
  B.add(new THREE.ExtrudeGeometry(shell, { depth: 0.09, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3 }), g, 0, 0.47, 1.77);
  S.add(new THREE.ShapeGeometry(shell).scale(0.84, 0.82, 1), K, 0, 0.52, 1.888);
  for (let i = -5; i <= 5; i++) B.add(box(0.009, 0.5 - Math.abs(i) * 0.012, 0.012), g, i * 0.043, 0.78, 1.892);
  for (let i = 0; i < 12; i++) B.add(new THREE.ConeGeometry(0.014, 0.1, 5), g, Math.sin(i * 0.5236) * 0.085, 1.3 + Math.cos(i * 0.5236) * 0.085, 1.82, [0, 0, -i * 0.5236]);
  B.add(cyl(0.055, 0.055, 0.03, 20), g, 0, 1.3, 1.82, r90); B.add(cyl(0.02, 0.03, 0.08, 10), g, 0, 1.22, 1.82);
  B.add(cyl(0.026, 0.026, 1.5, 10), g, 0, 0.45, 2.1, rz); B.add(cyl(0.026, 0.026, 1.4, 10), g, 0, 0.5, -2.14, rz);
  for (const s of [-0.34, 0.34]) { B.add(box(0.04, 0.05, 0.36), g, s, 0.46, 1.95); B.add(box(0.04, 0.05, 0.34), g, s, 0.5, -2.0); }
  /* windscreen */
  B.add(tube([[-0.56, 1.14, 0.36], [-0.55, 1.5, 0.22], [-0.5, 1.56, 0.19], [0.5, 1.56, 0.19], [0.55, 1.5, 0.22], [0.56, 1.14, 0.36]], 0.018), g);
  /* cabin: cockpit well, tan seats, folded hood */
  S.add(soft(1.14, 0.06, 1.66, 0.03), K, 0, 1.075, -0.5);
  for (const z of [-0.22, -1.06]) { S.add(soft(1.1, 0.16, 0.44, 0.07), T, 0, 1.11, z); S.add(soft(1.12, 0.42, 0.15, 0.07), T, 0, 1.27, z - 0.27, [-0.16, 0, 0]); for (let i = -4; i <= 4; i++) S.add(soft(0.1, 0.36, 0.05, 0.024), '#b56b43', i * 0.118, 1.29, z - 0.19, [-0.16, 0, 0]); }
  for (let i = 0; i < 4; i++) S.add(tube([[-0.68, 1.12, -1.2 + i * 0.02], [-0.67, 1.2 + i * 0.045, -1.5], [0, 1.24 + i * 0.05, -1.62], [0.67, 1.2 + i * 0.045, -1.5], [0.68, 1.12, -1.2 + i * 0.02]], 0.05), i % 2 ? '#e6d3b4' : I);
  /* wheel and chauffeur in a saffron safa, always seen from behind */
  S.add(new THREE.TorusGeometry(0.17, 0.016, 8, 30), K, 0.27, 1.32, 0.1, [-0.5, 0, 0]); S.add(cyl(0.016, 0.016, 0.34, 8), K, 0.27, 1.2, 0.22, [0.95, 0, 0]);
  S.add(soft(0.42, 0.46, 0.25, 0.11), '#f3ead9', 0.27, 1.37, -0.24); S.add(new THREE.SphereGeometry(0.115, 20, 16), '#8a5a3c', 0.27, 1.69, -0.22);
  for (let i = 0; i < 5; i++) S.add(new THREE.TorusGeometry(0.105 - i * 0.012, 0.042, 8, 22), i % 2 ? '#f3a52e' : '#e58a1c', 0.27, 1.735 + i * 0.026, -0.23, [Math.PI / 2 + 0.14, 0.16 * (i % 2 ? 1 : -1), 0]);
  S.add(soft(0.1, 0.34, 0.03, 0.015), '#e58a1c', 0.27, 1.56, -0.385, [0.1, 0, 0]);
  for (const s of [-1, 1]) S.add(cyl(0.05, 0.04, 0.36, 10), '#f3ead9', 0.27 + s * 0.2, 1.38, -0.07, [1.2, 0, s * -0.1]);
  /* number plate */
  const c = document.createElement('canvas'); c.width = 320; c.height = 92; const x = c.getContext('2d')!; x.fillStyle = '#241a20'; x.fillRect(0, 0, 320, 92); x.strokeStyle = '#eab65c'; x.lineWidth = 5; x.strokeRect(6, 6, 308, 80); x.fillStyle = '#f4e6cd'; x.font = '700 60px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('HEMANT', 160, 49);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.144), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.5 })); plate.position.set(0, 0.62, -2.18); plate.rotation.y = Math.PI; body.add(plate);

  /* wire wheels with ivory walls; the spare rides on the tail */
  const wr = new Kit(), wb = new Kit(), wheel = (a: Kit, b: Kit, x0: number, y0: number, z0: number, ry: number) => {
    a.at(x0, y0, z0, ry, 1, () => { a.add(new THREE.TorusGeometry(0.33, 0.085, 14, 40), '#2b2429', 0, 0, 0, [0, Math.PI / 2, 0]); for (const s of [-0.062, 0.062]) a.add(new THREE.TorusGeometry(0.315, 0.034, 6, 40), I, s, 0, 0, [0, Math.PI / 2, 0]); });
    b.at(x0, y0, z0, ry, 1, () => { b.add(new THREE.TorusGeometry(0.262, 0.022, 8, 40), g, 0, 0, 0, [0, Math.PI / 2, 0]); b.add(cyl(0.062, 0.062, 0.2, 18), g, 0, 0, 0, rz); for (let i = 0; i < 20; i++) { const a2 = (i / 20) * Math.PI * 2; b.add(cyl(0.006, 0.006, 0.25, 4), g, i % 2 ? 0.04 : -0.04, Math.cos(a2) * 0.145, Math.sin(a2) * 0.145, [a2, 0, 0]); } });
  };
  wheel(wr, wb, 0, 0, 0, 0); wheel(S, B, 0, 0.98, -2.02, Math.PI / 2);
  body.add(L.mesh(lacquer), B.mesh(brass), S.mesh(matte));
  const rg = wr.geometry(), bg = wb.geometry();
  const wheels = ([[-0.74, 1.46], [0.74, 1.46], [-0.74, -1.36], [0.74, -1.36]] as const).map(([wx, wz], i) => { const steer = new THREE.Group(), w = new THREE.Group(); w.add(new THREE.Mesh(rg, matte), new THREE.Mesh(bg, brass)); w.children.forEach(o => (o.castShadow = true)); steer.add(w); steer.position.set(wx, 0.415, wz); root.add(steer); return { w, steer, front: i < 2 }; });
  /* cloth pennants */
  const fg = new THREE.PlaneGeometry(0.34, 0.17, 10, 2); fg.translate(0.17, 0, 0); { const p = fg.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * (1 - p.getX(i) * 2.3)); }
  const flagTime = { value: 0 }, fm = new THREE.MeshStandardMaterial({ color: '#f0a02c', side: 2, roughness: 0.8 });
  fm.onBeforeCompile = s => { s.uniforms.ft = flagTime; s.vertexShader = 'uniform float ft;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z+=sin(position.x*16.-ft*9.)*position.x*.16;'); };
  for (const s of [-1, 1]) { const f = new THREE.Mesh(fg, fm); f.position.set(s * 0.74, 1.38, 1.62); f.rotation.y = Math.PI / 2; body.add(f); }
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.4), new THREE.MeshStandardMaterial({ color: 0xdff2f0, transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.3, side: 2 })); glass.position.set(0, 1.35, 0.275); glass.rotation.x = -0.36; body.add(glass);
  const lamp = new THREE.SpotLight(0xffd59a, 0, 40, 0.52, 0.8, 1.25); lamp.position.set(0, 0.95, 1.95); lamp.target.position.set(0, 0, 11); body.add(lamp, lamp.target);
  return { root, body, wheels, lamp, flagTime };
}
