import * as THREE from 'three';

/* Trees, flowers and grass modelled by Quaternius (Stylized Nature MegaKit, CC0), packed by scripts/nature.mjs */
type Part = { name: string; mat: string; n: number; tris: number; s: number; p: number; q: number; u: number; i: number };
export type Wild = { geo(name: string, mat: string): THREE.BufferGeometry; tex: Record<'crown' | 'flowers' | 'leaves' | 'grass', THREE.Texture> };
export async function loadWild(): Promise<Wild> {
  const get = async (f: string) => { const r = await fetch('/nature/' + f); if (!r.ok) throw new Error(f); return r; };
  const image = async (f: string) => { const t = await new THREE.TextureLoader().loadAsync('/nature/' + f + '.webp'); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const [head, bin, crown, flowers, leaves, grass] = await Promise.all([get('plants.json').then(r => r.json() as Promise<Part[]>), get('plants.bin').then(r => r.arrayBuffer()), image('crown'), image('flowers'), image('leaves'), image('grass')]);
  return { tex: { crown, flowers, leaves, grass }, geo(name, mat) {
    const h = head.find(q => q.name === name && q.mat.startsWith(mat))!, g = new THREE.BufferGeometry(), P = new Int16Array(bin, h.p, h.n * 3), pos = new Float32Array(h.n * 3), Q = new Int8Array(bin, h.q, h.n * 4), nor = new Float32Array(h.n * 3), col = new Float32Array(h.n * 3); let top = 0;
    for (let i = 0; i < pos.length; i++) pos[i] = (P[i] / 32767) * h.s; for (let i = 0; i < h.n; i++) { for (let k = 0; k < 3; k++) nor[i * 3 + k] = Q[i * 4 + k] / 127; top = Math.max(top, pos[i * 3 + 1]); }
    /* a soft gradient, dark inside and low, bright on top */
    for (let i = 0; i < h.n; i++) { const l = 0.55 + 0.65 * Math.max(0, pos[i * 3 + 1] / top) + 0.12 * nor[i * 3 + 1]; col.fill(l, i * 3, i * 3 + 3); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(bin, h.u, h.n * 2), 2)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin, h.i, h.tris), 1)); return g;
  } };
}
