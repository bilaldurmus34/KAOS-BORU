import fs from 'fs';
import path from 'path';

fs.mkdirSync('public/models', { recursive: true });

function createBoxGlb(sx, sy, sz, r, g, b) {
  const hx = sx / 2;
  const hy = sy / 2;
  const hz = sz / 2;
  const pos = new Float32Array([
    -hx, -hy, hz,  hx, -hy, hz,  hx, hy, hz, -hx, hy, hz,
     hx, -hy,-hz, -hx, -hy,-hz, -hx, hy,-hz,  hx, hy,-hz,
    -hx,  hy, hz,  hx,  hy, hz,  hx, hy,-hz, -hx, hy,-hz,
    -hx, -hy,-hz,  hx, -hy,-hz,  hx,-hy, hz, -hx,-hy, hz,
     hx, -hy, hz,  hx, -hy,-hz,  hx, hy,-hz,  hx, hy, hz,
    -hx, -hy,-hz, -hx, -hy, hz, -hx, hy, hz, -hx, hy,-hz
  ]);
  const idx = new Uint16Array([
    0, 1, 2, 0, 2, 3,
    4, 5, 6, 4, 6, 7,
    8, 9, 10, 8, 10, 11,
    12, 13, 14, 12, 14, 15,
    16, 17, 18, 16, 18, 19,
    20, 21, 22, 20, 22, 23
  ]);
  const binLen = pos.byteLength + idx.byteLength;
  const binBuf = Buffer.alloc(binLen);
  Buffer.from(pos.buffer).copy(binBuf, 0);
  Buffer.from(idx.buffer).copy(binBuf, pos.byteLength);

  const gltf = {
    asset: { version: '2.0', generator: 'KAOS-BORU-GLB' },
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 }, indices: 1, material: 0 }] }],
    materials: [{ pbrMetallicRoughness: { baseColorFactor: [r, g, b, 1], roughnessFactor: 0.65 } }],
    buffers: [{ byteLength: binLen }],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: pos.byteLength, target: 34962 },
      { buffer: 0, byteOffset: pos.byteLength, byteLength: idx.byteLength, target: 34963 }
    ],
    accessors: [
      { bufferView: 0, componentType: 5126, count: 24, type: 'VEC3', min: [-hx, -hy, -hz], max: [hx, hy, hz] },
      { bufferView: 1, componentType: 5123, count: 36, type: 'SCALAR' }
    ]
  };
  let jsonStr = JSON.stringify(gltf);
  while (jsonStr.length % 4 !== 0) jsonStr += ' ';
  const jsonBuf = Buffer.from(jsonStr, 'utf8');
  const totalLen = 12 + 8 + jsonBuf.length + 8 + binBuf.length;
  const out = Buffer.alloc(totalLen);
  out.writeUInt32LE(0x46546C67, 0);
  out.writeUInt32LE(2, 4);
  out.writeUInt32LE(totalLen, 8);
  out.writeUInt32LE(jsonBuf.length, 12);
  out.writeUInt32LE(0x4E4F534A, 16);
  jsonBuf.copy(out, 20);
  const bOff = 20 + jsonBuf.length;
  out.writeUInt32LE(binBuf.length, bOff);
  out.writeUInt32LE(0x004E4942, bOff + 4);
  binBuf.copy(out, bOff + 8);
  return out;
}

const manifest = [];
const categories = [
  { prefix: 'building_tower', count: 30, sx: 0.5, sy: 1.0, sz: 0.5, r: 0.65, g: 0.70, b: 0.78 },
  { prefix: 'tree_pine', count: 30, sx: 0.6, sy: 1.0, sz: 0.6, r: 0.12, g: 0.36, b: 0.16 },
  { prefix: 'rock_boulder', count: 30, sx: 1.0, sy: 0.7, sz: 1.0, r: 0.42, g: 0.44, b: 0.46 },
  { prefix: 'vehicle_jeep', count: 30, sx: 0.5, sy: 0.4, sz: 1.0, r: 0.22, g: 0.28, b: 0.18 }
];

for (const cat of categories) {
  for (let i = 0; i < cat.count; i++) {
    const file = `${cat.prefix}_${i + 1}.glb`;
    const buf = createBoxGlb(cat.sx, cat.sy, cat.sz, cat.r, cat.g, cat.b);
    fs.writeFileSync(path.join('public/models', file), buf);
    manifest.push(file);
  }
}

fs.writeFileSync('public/models/manifest.json', JSON.stringify(manifest, null, 2));
console.log('Uretilen GLB sayisi:', manifest.length);
