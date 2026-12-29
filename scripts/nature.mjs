/* Packs a few models from Quaternius' Stylized Nature MegaKit (CC0) into one small file.
   Use: node scripts/nature.mjs <folder with the pack's glTF files> */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
const src = process.argv[2]; if (!src) throw new Error('Give the folder that holds the glTF files');
const out = 'public/nature'; mkdirSync(out, { recursive: true });
const want = ['CommonTree_3', 'CommonTree_5', 'Bush_Common_Flowers', 'Flower_3_Single', 'Flower_4_Single', 'Grass_Common_Short', 'Plant_7'], head = [], chunks = []; let at = 0;
const put = a => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = Buffer.alloc((4 - (b.length % 4)) % 4), o = at; chunks.push(b, pad); at += b.length + pad.length; return o; };
for (const name of want) {
  const g = JSON.parse(readFileSync(join(src, name + '.gltf'))), bin = readFileSync(join(src, g.buffers[0].uri)), T = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const read = i => { const a = g.accessors[i], v = g.bufferViews[a.bufferView], A = T[a.componentType], n = N[a.type], o = (v.byteOffset ?? 0) + (a.byteOffset ?? 0); if (v.byteStride && v.byteStride !== n * A.BYTES_PER_ELEMENT) throw new Error('interleaved'); return new A(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + a.count * n * A.BYTES_PER_ELEMENT)); };
  for (const p of g.meshes[0].primitives) {
    const P = read(p.attributes.POSITION), Q = read(p.attributes.NORMAL), U = read(p.attributes.TEXCOORD_0), I = Uint16Array.from(read(p.indices)), s = Math.max(...P.map(Math.abs)), n = P.length / 3;
    head.push({ name, mat: g.materials[p.material].name, n, tris: I.length, s, p: put(Int16Array.from(P, v => Math.round((v / s) * 32767))), q: put(Int8Array.from({ length: n * 4 }, (_, i) => (i % 4 === 3 ? 0 : Math.round(Q[((i / 4) | 0) * 3 + (i % 4)] * 127)))), u: put(Float32Array.from(U)), i: put(I) });
  }
}
writeFileSync(join(out, 'plants.bin'), Buffer.concat(chunks)); writeFileSync(join(out, 'plants.json'), JSON.stringify(head));
for (const [f, to, w] of [['Leaves_NormalTree_C', 'crown', 512], ['Flowers', 'flowers', 512], ['Leaves', 'leaves', 512], ['Grass', 'grass', 256]]) console.log(to, (await sharp(join(src, f + '.png')).resize(w).webp({ quality: 82, alphaQuality: 90 }).toFile(join(out, to + '.webp'))).size);
console.log('plants.bin', at, head.map(h => `${h.name}/${h.mat} ${h.tris / 3}`).join(', '));
