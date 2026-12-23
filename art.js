/* ============================================================
   KNIGHT OF ASHGROVE: ART
   Every model, texture and landscape is made here in code.
   There are no image or model files. Uses three.min.js for 3D.
   1 Helpers  2 Textures  3 Shape tools  4 Knights and witches
   5 Dragon  6 Particles  7 Landscapes
   ============================================================ */

/* ---------- 1. HELPERS ---------- */
const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// fixed "random" numbers, so the world looks the same every time
let seed = 1066;
const fixed = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };
const PERM = new Uint8Array(512);
{ const p = Array.from({ length: 256 }, (_, i) => i); for (let i = 255; i > 0; i--) { const j = Math.floor(fixed() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) PERM[i] = p[i & 255]; }
const GX = [1, -1, 1, -1, 1.4, -1.4, 0, 0], GY = [1, 1, -1, -1, 0, 0, 1.4, -1.4];
// smooth noise from about -1 to 1 that repeats every `wrap` cells, so textures tile without seams
function grain(x, y, wrap = 256) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, m = v => (((v % wrap) + wrap) % wrap) & 255;
  const x0 = m(xi), x1 = m(xi + 1), y0 = m(yi), y1 = m(yi + 1), u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const a = PERM[PERM[x0] + y0] & 7, b = PERM[PERM[x1] + y0] & 7, c = PERM[PERM[x0] + y1] & 7, d = PERM[PERM[x1] + y1] & 7;
  const p = GX[a] * fx + GY[a] * fy, q = GX[b] * (fx - 1) + GY[b] * fy, r = GX[c] * fx + GY[c] * (fy - 1), s = GX[d] * (fx - 1) + GY[d] * (fy - 1);
  return p + u * (q - p) + v * (r - p + u * (p - q - r + s));
}
function layers(x, y, n, wrap = 256) { let sum = 0, amp = 1; for (let i = 0; i < n; i++) { sum += grain(x, y, wrap) * amp; x *= 2; y *= 2; wrap *= 2; amp *= .5; } return sum; }

/* ---------- 2. TEXTURES: painted pixel by pixel ---------- */
// fn(u, v) returns [red, green, blue, height, roughness], each from 0 to 1
function surface(size, fn, repeat = 1) {
  const make = () => { const k = document.createElement('canvas'); k.width = k.height = size; const c = k.getContext('2d'); return { k, c, d: c.createImageData(size, size) }; };
  const col = make(), bump = make(), rough = make();
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const o = fn(x / size, y / size), q = (y * size + x) * 4;
    for (let i = 0; i < 3; i++) { col.d.data[q + i] = clamp(o[i], 0, 1) * 255; bump.d.data[q + i] = clamp(o[3], 0, 1) * 255; rough.d.data[q + i] = clamp(o[4], 0, 1) * 255; }
    col.d.data[q + 3] = bump.d.data[q + 3] = rough.d.data[q + 3] = 255;
  }
  const done = (m, colour) => { m.c.putImageData(m.d, 0, 0); const t = new THREE.CanvasTexture(m.k); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.anisotropy = 4; if (colour) t.encoding = THREE.sRGBEncoding; return t; };
  return { map: done(col, 1), bumpMap: done(bump), roughnessMap: done(rough) };
}
const TEX = {}, MAT = {};
function makeMaterials() {
  TEX.steel = surface(512, (u, v) => { const n = layers(u * 5, v * 5, 5, 5), dent = grain(u * 9, v * 9, 9), s1 = Math.abs(grain(u * 3 + v * 40, v * 6, 256)) < .012 ? 1 : 0, s2 = Math.abs(grain(u * 34, v * 5 + 20, 34)) < .014 ? 1 : 0, rust = smooth(.1, .9, n), k = .9 + n * .05 - rust * .14 + (s1 + s2) * .1; return [k, k * (1 - rust * .05), k * (1 - rust * .12), .5 + dent * .3 + n * .08 - (s1 + s2) * .1, .62 + n * .3 - (s1 + s2) * .15 + rust * .3]; });
  TEX.mail = surface(256, (u, v) => { const N = 16, row = Math.floor(v * N), x = ((u * N + (row % 2) * .5) % 1) - .5, y = ((v * N) % 1) - .5, r = Math.hypot(x, y * .9), ring = Math.exp(-(((r - .34) / .12) ** 2)); const k = .1 + ring * .7; return [k, k, k * 1.02, ring, .55]; }, 3);
  TEX.cloth = surface(256, (u, v) => { const w = Math.sin(u * TAU * 64) * Math.sin(v * TAU * 64), n = layers(u * 4, v * 4, 4, 4), k = .86 + n * .1 + w * .07; return [k, k, k, .5 + w * .3 + n * .1, .95]; }, 2);
  TEX.scale = surface(512, (u, v) => { const N = 14; let best = 9, id = 0, hh = 0; const X = u * N, Y = v * N; for (let j = -1; j < 2; j++) { const r = Math.floor(Y) + j, off = ((r % 2) + 2) % 2 * .5; for (let i = -1; i < 2; i++) { const cx = Math.floor(X - off) + i + .5 + off, cy = r + .5, d = Math.hypot((X - cx) * 1.05, (Y - cy) * .8 + .1); if (d < best) { best = d; id = PERM[(PERM[((Math.floor(cx) % N) + N) % N] + ((r % N) + N) % N) & 255] / 255; hh = Y - cy; } } } const edge = smooth(.62, .36, best), n = layers(u * 6, v * 6, 4, 6), k = .34 + edge * .4 + id * .2 + n * .16; return [k, k, k, edge * (.7 - hh * .5) + n * .1, .62 - edge * .22 + n * .2]; }, 1);
  TEX.wood = surface(256, (u, v) => { const n = grain(u * 26, v * 2, 26) * .5 + layers(u * 8, v * 3, 4, 8) * .4, k = .5 + n * .5; return [k * .62, k * .46, k * .33, .5 + n * .6, .85]; });
  TEX.bark = surface(256, (u, v) => { const r = 1 - Math.abs(grain(u * 9 + grain(u * 5, v * 5, 5) * .5, v * 3, 9)), n = layers(u * 8, v * 8, 4, 8), k = .2 + r * r * .4 + n * .15; return [k, k * .9, k * .8, r, .95]; });
  TEX.wall = surface(512, (u, v) => { const R = 8, C = 4, row = Math.floor(v * R), off = (row % 2) * .5, x = u * C + off, cx = Math.floor(x) % C, fx = x % 1, fy = (v * R) % 1, wob = grain(u * 24, v * 24, 24) * .035, e = Math.min(fx * 2, (1 - fx) * 2, fy, 1 - fy) + wob, face = smooth(.03, .11, e), id = PERM[(PERM[cx + row * 7] + row) & 255] / 255, n = layers(u * 8, v * 8, 5, 8), moss = smooth(.1, .6, layers(u * 4 + 9, v * 4, 4, 4)), k = (.32 + id * .2 + n * .2) * (.45 + face * .55); return [lerp(k * 1.04, k * .62, moss * .6), lerp(k, k * .74, moss * .6), lerp(k * .9, k * .42, moss * .6), face * .75 + n * .25 + id * .1, .92]; });
  const ground = (a, b, c) => (u, v) => { const n = layers(u * 5, v * 5, 5, 5), f = layers(u * 32, v * 32, 3, 32), stone = smooth(.5, .62, grain(u * 58 + 7, v * 58, 58) + f * .12), t = smooth(-.35, .45, n), k = .8 + f * .42 + grain(u * 90, v * 90, 90) * .2; return [0, 1, 2].map(i => lerp(lerp(a[i], b[i], t), c[i], stone * .8) * k).concat([.4 + n * .2 + f * .28 + stone * .4, .95 - stone * .15]); };
  TEX.grass = surface(1024, ground([.26, .21, .14], [.21, .24, .11], [.42, .39, .34]), 12);
  TEX.forest = surface(512, ground([.13, .105, .075], [.12, .15, .085], [.24, .24, .23]), 14);
  TEX.floor = surface(1024, (u, v) => { const N = 10, row = Math.floor(v * N), x = u * N + (row % 2) * .5, cx = Math.floor(x) % N, fx = x % 1, fy = (v * N) % 1, wob = grain(u * 40, v * 40, 40) * .02, e = Math.min(fx, 1 - fx, fy, 1 - fy) + wob, slab = smooth(.012, .045, e), id = PERM[(PERM[cx + row * 11] + row) & 255] / 255, n = layers(u * 10, v * 10, 5, 10), crack = id > .86 && Math.abs(grain(u * 14 + id * 9, v * 14, 14) + n * .12) < .012 ? 1 : 0, k = (.24 + id * .09 + n * .1) * (.35 + slab * .65) * (1 - crack * .5), damp = smooth(0, .7, layers(u * 3 + 4, v * 3, 3, 3)); return [k * 1.02, k * .97, k, slab * .7 + n * .16 + id * .12 - crack * .3, .82 - damp * .42]; }, 13);
  TEX.ash = surface(512, ground([.115, .1, .095], [.18, .155, .14], [.27, .24, .22]), 14);
  const std = (tex, o) => new THREE.MeshStandardMaterial({ ...tex, ...o });
  const steel = (color, roughness, extra) => std(TEX.steel, { color, metalness: 1, roughness, bumpScale: .012, envMapIntensity: 1.35, side: THREE.DoubleSide, ...extra });
  Object.assign(MAT, {
    steel: steel(0xd4d8de, .62), iron: steel(0x8b8f96, .85), black: steel(0x3a3c42, .7), brass: steel(0xc79a4a, .62), gold: steel(0xe0ab4c, .5), blade: steel(0xf4f7fb, .42, { bumpScale: .003, metalness: .82 }),
    mail: std(TEX.mail, { color: 0x9a9ca0, metalness: .8, roughness: .8, bumpScale: .012 }), leather: std(TEX.cloth, { color: 0x4a2f1c, roughness: .8, bumpScale: .006 }),
    red: std(TEX.cloth, { color: 0x64070d, side: THREE.DoubleSide, bumpScale: .006 }), blue: std(TEX.cloth, { color: 0x0e1c36, side: THREE.DoubleSide, bumpScale: .006 }), dark: std(TEX.cloth, { color: 0x0c0a0d, side: THREE.DoubleSide, bumpScale: .006 }),
    robe: std(TEX.cloth, { color: 0x131017, side: THREE.DoubleSide, bumpScale: .01 }), queen: std(TEX.cloth, { color: 0x20060f, side: THREE.DoubleSide, bumpScale: .01 }), hair: std(TEX.cloth, { color: 0x9b9a92, roughness: .7, side: THREE.DoubleSide }), skin: std(TEX.cloth, { color: 0x9aa383, roughness: .75, bumpScale: .008 }),
    wood: std(TEX.wood, { roughness: .9, bumpScale: .01 }), bark: std(TEX.bark, { bumpScale: .05 }), wall: std(TEX.wall, { bumpScale: .06, side: THREE.DoubleSide }), rock: std(TEX.ash, { color: 0xd0c8c0, bumpScale: .05 }), bone: std(TEX.cloth, { color: 0xd8c8a4, roughness: .55 }), hollow: new THREE.MeshBasicMaterial({ color: 0x020203 }),
    eyeGreen: new THREE.MeshBasicMaterial({ toneMapped: false, color: new THREE.Color(.2, 1, .25) }), eyeRed: new THREE.MeshBasicMaterial({ toneMapped: false, color: new THREE.Color(1, .26, .03) })
  });
}
function shieldTexture(field, charge) {         // a painted, battered shield
  const k = document.createElement('canvas'); k.width = k.height = 512; const c = k.getContext('2d'); c.fillStyle = field; c.fillRect(0, 0, 512, 512); c.fillStyle = charge;
  if (field === '#8e1822') { c.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = i % 2 ? 62 : 150; c.lineTo(256 + Math.sin(a) * r, 215 - Math.cos(a) * r); } c.fill(); c.beginPath(); c.arc(256, 215, 58, 0, TAU); c.fillStyle = field; c.fill(); c.beginPath(); c.arc(256, 215, 44, 0, TAU); c.fillStyle = charge; c.fill(); }
  else { c.fillRect(226, 0, 60, 512); c.fillRect(0, 150, 512, 60); }
  for (let i = 0; i < 90; i++) { c.strokeStyle = i % 3 ? '#1a121070' : '#cfc6b060'; c.lineWidth = fixed(.5, 3); const x = fixed(0, 512), y = fixed(0, 512), a = fixed(-1, 1); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * fixed(10, 90), y + Math.sin(a) * fixed(10, 90)); c.stroke(); }
  for (let i = 0; i < 260; i++) { c.fillStyle = i % 2 ? '#20160f38' : '#6b553a50'; c.beginPath(); c.arc(fixed(0, 512), fixed(0, 512), fixed(1, 12), 0, TAU); c.fill(); }
  const t = new THREE.CanvasTexture(k); t.encoding = THREE.sRGBEncoding; return new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: .004, roughness: .55, metalness: .1, side: THREE.DoubleSide });
}

/* ---------- 3. SHAPE TOOLS ---------- */
// A skin stretched over a stack of ovals. Each row: [y, half width, half depth, shift z, shift x, squareness]
function loft(rows, seg = 18, uvx = 2, uvy = 3) {
  const pos = [], uv = [], idx = [], n = rows.length, down = rows[n - 1][0] < rows[0][0];
  for (const [y, rx, rz, z = 0, x = 0, sq = 2] of rows) for (let j = 0; j <= seg; j++) { const a = j / seg * TAU, c = Math.cos(a), s = Math.sin(a), f = v => Math.sign(v) * Math.abs(v) ** (2 / sq); pos.push(x + f(s) * rx, y, z + f(c) * rz); uv.push(j / seg * uvx, y * uvy); }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + 1, c = a + seg + 1, d = c + 1; down ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const N = g.attributes.normal; for (let i = 0; i < n; i++) { const a = i * (seg + 1), b = a + seg, v = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); }
  return g;
}
function tube(points, radii, seg = 8, rings = 4) {          // a bent, tapering tube: horns, branches, tails
  const curve = new THREE.CatmullRomCurve3(points.map(p => V(...p))), n = points.length * rings, g = new THREE.TubeGeometry(curve, n, 1, seg), P = g.attributes.position, c = V();
  for (let i = 0; i <= n; i++) { curve.getPointAt(i / n, c); const f = i / n * (radii.length - 1), k = Math.min(radii.length - 2, Math.floor(f)), r = lerp(radii[k], radii[k + 1], f - k); for (let j = 0; j <= seg; j++) { const q = i * (seg + 1) + j; P.setXYZ(q, c.x + (P.getX(q) - c.x) * r, c.y + (P.getY(q) - c.y) * r, c.z + (P.getZ(q) - c.z) * r); } }
  return g;
}
const ball = (r, w = 16, h = 12) => new THREE.SphereGeometry(r, w, h);
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
function merge(list) {
  const pos = [], nor = [], uv = [], idx = []; let base = 0;
  for (const g of list) { const n = g.attributes.position.count; for (const [a, k, s] of [[pos, 'position', 3], [nor, 'normal', 3], [uv, 'uv', 2]]) { const src = g.attributes[k].array; for (let i = 0; i < n * s; i++) a.push(src[i]); } if (g.index) for (const i of g.index.array) idx.push(i + base); else for (let i = 0; i < n; i++) idx.push(i + base); base += n; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
// A Part collects shapes by material and joins them, so each limb is only a few objects to draw
class Part {
  constructor(name) { this.name = name; this.sets = new Map(); }
  add(mat, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) { geo.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz))); if (!this.sets.has(mat)) this.sets.set(mat, []); this.sets.get(mat).push(geo); return this; }
  build() { const g = new THREE.Group(); g.name = this.name; for (const [m, list] of this.sets) { const mesh = new THREE.Mesh(merge(list), m); mesh.castShadow = mesh.receiveShadow = true; g.add(mesh); } return g; }
}
const _x = V(), _y = V(), _z = V(), _m = new THREE.Matrix4();
function orient(o, pos, down, front) {           // point an object's -y along `down`, with its +z towards `front`
  _y.copy(down).negate().normalize(); _z.copy(front).addScaledVector(_y, -front.dot(_y)); if (_z.lengthSq() < 1e-5) _z.set(.01, 0, 1).addScaledVector(_y, -_y.z); _z.normalize(); _x.crossVectors(_y, _z); _m.makeBasis(_x, _y, _z); o.quaternion.setFromRotationMatrix(_m); o.position.copy(pos);
}
const _d = V(), _k = V(), _p = V(), _t = V();
// Two-bone limb: puts the elbow or knee in the right place so the hand or foot reaches its target
function reach(upper, lower, root, target, A, B, pole) {
  _d.subVectors(target, root); const len = clamp(_d.length(), Math.abs(A - B) + .02, A + B - .004); _d.normalize(); const a = (A * A - B * B + len * len) / (2 * len), h = Math.sqrt(Math.max(0, A * A - a * a));
  _p.copy(pole).addScaledVector(_d, -pole.dot(_d)).normalize(); _k.copy(root).addScaledVector(_d, a).addScaledVector(_p, h); _t.copy(root).addScaledVector(_d, len);
  const knee = _k.clone(), end = _t.clone(), dir = V(); orient(upper, root, dir.subVectors(knee, root), _p); const front = _p.clone(); orient(lower, knee, dir.subVectors(end, knee), front); return end;
}

/* ---------- 4. KNIGHTS AND WITCHES ---------- */
const ARM = [.3, .29], LEG = [.45, .45];
function swordParts(long) {
  const s = new Part('sword'), L = long ? 1.42 : .98, w = long ? .034 : .027, blade = new THREE.CylinderGeometry(w, w * .8, L, 4, 1); blade.rotateY(Math.PI / 4); blade.scale(1.35, 1, .2);
  s.add(MAT.blade, blade.toNonIndexed(), 0, 0, L / 2 + .1, Math.PI / 2); const tip = new THREE.ConeGeometry(w * .8, .14, 4, 1); tip.rotateY(Math.PI / 4); tip.scale(1.35, 1, .2); s.add(MAT.blade, tip.toNonIndexed(), 0, 0, L + .17, Math.PI / 2);
  for (const g of s.sets.get(MAT.blade)) g.computeVertexNormals();
  const guard = tube([[-.13, 0, .1], [-.06, 0, .075], [0, 0, .07], [.06, 0, .075], [.13, 0, .1]], [.013, .012, .015, .012, .013]); if (long === 'fire') { s.add(MAT.eyeRed, box(.011, .017, 1.180), 0, 0, .74); for (let i = 0; i < 6; i++) s.add(MAT.eyeRed, box(.034, .016, .009), 0, 0, .3 + i * .17, 0, i % 2 ? .7 : -.7); } s.add(long ? MAT.iron : MAT.brass, guard); s.add(MAT.leather, new THREE.CylinderGeometry(.014, .016, long ? .34 : .17, 10), 0, 0, long ? -.1 : -.02, Math.PI / 2); s.add(long ? MAT.iron : MAT.brass, ball(.03), 0, 0, long ? -.29 : -.12, 0, 0, 0, 1, .7, 1); return s.build();
}
function shieldPart(mat) {
  const W = 9, H = 12, pos = [], uv = [], idx = []; for (let i = 0; i <= H; i++) for (let j = 0; j <= W; j++) { const v = i / H, u = j / W * 2 - 1, half = .27 * (v < .42 ? 1 : Math.sqrt(Math.max(0, 1 - ((v - .42) / .58) ** 1.900))) + .002; pos.push(u * half, .33 - v * .76, -(u * u) * .085 * (half / .27) + .05 - v * v * .02); uv.push(u * half / .56 + .5, 1 - v * .98); }
  for (let i = 0; i < H; i++) for (let j = 0; j < W; j++) { const a = i * (W + 1) + j, b = a + W + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const rim = []; for (let i = 0; i <= H; i++) rim.push(pos.slice(i * (W + 1) * 3, i * (W + 1) * 3 + 3)); for (let i = H - 1; i >= 0; i--) { const q = (i * (W + 1) + W) * 3; rim.push(pos.slice(q, q + 3)); }
  const s = new Part('shield'); s.add(mat, g); s.add(MAT.iron, tube(rim, [.012, .012], 6)); s.add(MAT.iron, tube(Array.from({ length: W + 1 }, (_, j) => pos.slice(j * 3, j * 3 + 3)), [.012, .012], 6)); s.add(MAT.leather, box(.05, .3, .02), 0, 0, 0); return s.build();
}
function cape(mat, top, bottom, len, name, folds = 5) {     // cloth that swings as the wearer moves
  const g = new THREE.PlaneGeometry(1, 1, 14, 12), P = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < P.count; i++) { const u = P.getX(i) * 2, v = .5 - P.getY(i), w = lerp(top, bottom, v) / 2; P.setXYZ(i, u * w, -v * len, -(1 - u * u) * .04 - Math.cos(u * Math.PI * folds) * .028 * v); uv.setXY(i, u * w * 2, v * len * 2); }
  const m = new THREE.Mesh(g, mat); m.name = name; m.castShadow = m.receiveShadow = true; m.userData.cloth = len; return m;
}
function knightModel(o) {                        // o: { metal, trim, cloth, helm, long, shield, bulk }
  const M = o.metal, T = o.trim, root = new THREE.Group(), parts = [];
  const chest = new Part('chest');
  chest.add(MAT.mail, loft([[-.08, .15, .115], [.1, .15, .115], [.4, .19, .13], [.52, .1, .09], [.6, .075, .08]]));
  chest.add(M, loft([[0, .162, .125], [.015, .166, .13], [.03, .158, .125], [.09, .157, .128, .004], [.2, .184, .155, .012], [.3, .203, .165, .012], [.38, .2, .15, .004], [.45, .165, .122], [.485, .118, .1], [.49, .122, .104]], 28));
  chest.add(M, tube([[0, .02, .134], [0, .16, .164], [0, .28, .182], [0, .4, .148]], [.004, .007, .008, .004], 6));
  chest.add(T, new THREE.TorusGeometry(.122, .008, 6, 28), 0, .488, 0, Math.PI / 2, 0, 0, 1, .86, 1);
  for (let i = 0; i < 4; i++) chest.add(M, loft([[.02 - i * .045, .16 + i * .008, .125 + i * .009], [-.02 - i * .045, .174 + i * .008, .139 + i * .009], [-.03 - i * .045, .177 + i * .008, .142 + i * .009]], 24));
  chest.add(MAT.leather, new THREE.TorusGeometry(.17, .016, 8, 26), 0, .008, 0, Math.PI / 2, 0, 0, 1, .8, 1.200); chest.add(T, box(.05, .045, .02), 0, .008, .145);
  chest.add(M, loft([[.47, .1, .1], [.5, .092, .095], [.55, .085, .088], [.585, .09, .094], [.59, .086, .09]], 22)); parts.push(chest);
  const hips = new Part('hips'); hips.add(MAT.mail, loft([[.1, .15, .12], [0, .17, .13], [-.12, .18, .14], [-.2, .185, .145]])); parts.push(hips);
  // helmets
  const head = new Part('head');
  if (o.helm === 'visor') {
    head.add(MAT.mail, loft([[-.1, .115, .12, -.01], [-.02, .098, .108], [.04, .1, .11]]));
    head.add(M, loft([[-.04, .09, .1, -.005], [0, .1, .112], [.08, .107, .12], [.15, .1, .114, -.004], [.21, .078, .09, -.012], [.255, .045, .053, -.02], [.285, .012, .015, -.026], [.29, .002, .002, -.027]], 26));
    const v = loft([[.02, .093, .088, 0, 0, 2.200], [.06, .078, .078, 0, -.004], [.11, .05, .055, 0, -.012], [.15, .022, .028, 0, -.02], [.16, .006, .008, 0, -.022]], 22); v.rotateX(Math.PI / 2); head.add(M, v, 0, .05, .045); head.add(M, loft([[.105, .112, .124, .006], [.118, .114, .127, .006], [.13, .109, .12, .004]], 26));
    for (const s of [-1, 1]) { head.add(MAT.hollow, box(.062, .012, .02), s * .042, .098, .115, 0, s * .42); head.add(T, ball(.017), s * .107, .1, .02); for (let i = 0; i < 6; i++) head.add(MAT.hollow, ball(.0045, 6, 5), s * (.03 + (i % 3) * .012), .028 + Math.floor(i / 3) * .018, .152 - (i % 3) * .012); }
    for (let i = 0; i < 9; i++) { const a = (i - 4) * .055; head.add(o.cloth, tube([[0, .27, -.02], [a * .16, .37 - Math.abs(a) * .12, -.07], [a * .34, .37 - Math.abs(a) * .2, -.17], [a * .5, .25 - Math.abs(a) * .1, -.27], [a * .7, .08 - i % 3 * .045, -.3 - i % 2 * .04]], [.01, .026, .032, .026, .002], 6)); }
  } else {
    head.add(MAT.mail, loft([[-.1, .12, .125], [0, .11, .115]]));
    head.add(M, loft([[-.05, .098, .115, .01], [0, .108, .124, .008], [.1, .114, .128, .004], [.18, .108, .12], [.215, .094, .104], [.225, .07, .08], [.23, .002, .002]], 26));
    for (const s of [-1, 1]) { head.add(MAT.hollow, box(.075, .013, .02), s * .048, .108, .118, 0, s * .36); if (o.helm !== 'great') head.add(MAT.eyeRed, box(.022, .006, .02), s * .045, .108, .1195, 0, s * .36); for (let i = 0; i < 8; i++) head.add(MAT.hollow, ball(.0045, 6, 5), s * (.028 + (i % 4) * .015), .05 - Math.floor(i / 4) * .022, .131 - (i % 4) ** 2 * .0032); }
    head.add(T, box(.014, .25, .012), 0, .075, .131); head.add(T, loft([[.092, .116, .131, .004], [.096, .119, .135, .004], [.1, .116, .131, .004]], 26)); head.add(T, loft([[.12, .115, .13, .004], [.124, .118, .134, .004], [.128, .115, .13, .004]], 26));
    if (o.helm === 'crown') { head.add(T, loft([[.16, .114, .127], [.175, .125, .138], [.215, .13, .143], [.225, .124, .137]], 30)); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, h = i % 2 ? .1 : i === 0 ? .27 : .19; head.add(T, tube([[Math.sin(a) * .124, .2, Math.cos(a) * .137], [Math.sin(a) * .14, .2 + h * .6, Math.cos(a) * .153], [Math.sin(a) * .152, .22 + h, Math.cos(a) * .165]], [.022, .014, .001], 6)); if (i % 2) head.add(MAT.eyeRed, ball(.012), Math.sin(a) * .131, .195, Math.cos(a) * .144); } }
    if (o.helm === 'horns') for (const s of [-1, 1]) head.add(MAT.bone, tube([[s * .1, .15, 0], [s * .2, .17, .01], [s * .27, .26, .03], [s * .25, .4, .07]], [.032, .028, .018, .002], 10));
  }
  parts.push(head);
  for (const side of ['L', 'R']) {
    const s = side === 'L' ? 1 : -1, ua = new Part('upperArm' + side);
    ua.add(MAT.mail, loft([[.03, .06, .062], [-.15, .054, .056], [-.31, .048, .05]])); ua.add(M, loft([[-.1, .06, .062], [-.12, .063, .066], [-.2, .059, .062], [-.25, .06, .063], [-.255, .054, .056]]));
    for (let i = 0; i < 4; i++) { const p = new THREE.SphereGeometry(.098 - i * .005, 20, 8, 0, TAU, 0, 1.250); ua.add(M, p, s * .012, .012 - i * .036, 0, 0, 0, s * -.32, 1, 1, 1.100); } ua.add(T, new THREE.TorusGeometry(.083, .005, 6, 22), s * -.012, -.085, 0, Math.PI / 2, s * .32, 0, 1, 1.100, 1);
    ua.add(M, ball(.056), 0, -.3, 0, 0, 0, 0, 1, 1, 1); ua.add(M, new THREE.CylinderGeometry(.062, .05, .014, 18), s * .052, -.3, 0, 0, 0, Math.PI / 2);
    const fa = new Part('foreArm' + side); fa.add(M, loft([[-.02, .046, .048], [-.045, .055, .057], [-.09, .055, .058], [-.17, .046, .047], [-.19, .044, .045]])); fa.add(M, loft([[-.14, .068, .07], [-.15, .069, .071], [-.2, .045, .048], [-.225, .043, .047]])); fa.add(T, new THREE.TorusGeometry(.069, .004, 6, 20), 0, -.143, 0, Math.PI / 2);
    fa.add(M, box(.062, .075, .06), 0, -.262, .004); for (let i = 0; i < 4; i++) fa.add(M, tube([[(i - 1.500) * .0155, -.285, .03], [(i - 1.500) * .0155, -.318, .026], [(i - 1.500) * .0155, -.322, -.004], [(i - 1.500) * .0155, -.296, -.02]], [.0095, .009, .009, .008], 6)); fa.add(M, tube([[s * -.032, -.25, .02], [s * -.045, -.28, .035], [s * -.03, -.31, .036]], [.011, .01, .008], 6));
    const th = new Part('thigh' + side); th.add(MAT.mail, loft([[.04, .09, .1], [-.3, .068, .07], [-.45, .056, .058]])); th.add(M, loft([[-.1, .092, .098], [-.115, .096, .102], [-.25, .082, .086], [-.37, .07, .073], [-.4, .072, .076], [-.405, .064, .068]], 20)); th.add(M, loft([[.02, .06, .02, .105, 0, 3], [-.1, .075, .022, .115, 0, 3], [-.19, .06, .018, .108, 0, 3], [-.21, .02, .01, .104]], 16)); th.add(M, ball(.068), 0, -.45, .008, 0, 0, 0, 1, 1.050, 1.050); th.add(M, new THREE.CylinderGeometry(.064, .05, .014, 18), s * .062, -.45, 0, 0, 0, Math.PI / 2);
    const sh = new Part('shin' + side); sh.add(M, loft([[-.02, .058, .06], [-.05, .066, .07], [-.14, .068, .076, -.008], [-.26, .056, .06, -.004], [-.38, .044, .047], [-.42, .05, .054], [-.425, .044, .048]], 20));
    const ft = new Part('foot' + side), f = loft([[-.075, .02, .03, .03], [-.05, .04, .05, .01], [.01, .048, .056, .004], [.07, .047, .042, .018], [.13, .042, .03, .03], [.19, .028, .019, .041], [.225, .008, .008, .052]], 16); f.rotateX(Math.PI / 2); ft.add(M, f, 0, .035, 0); for (let i = 0; i < 3; i++) ft.add(M, new THREE.TorusGeometry(.046 - i * .003, .004, 5, 14, Math.PI), 0, .012 - i * .003, .055 + i * .035, .1);
    parts.push(ua, fa, th, sh, ft);
  }
  for (const p of parts) root.add(p.build()); root.add(swordParts(o.long)); if (o.shield) root.add(shieldPart(o.shield));
  const c = root.getObjectByName('chest'); if (o.cape !== false) { const k = cape(o.cloth, .42, .92, 1.200, 'cape'); k.position.set(0, .47, -.13); c.add(k); } const tab = cape(o.cloth, .2, .24, .52, 'tabard', 2); tab.position.set(0, 0, .155); tab.rotation.y = Math.PI; c.add(tab);
  root.scale.setScalar(o.bulk || 1); return root;
}
function witchModel(o) {                         // o: { robe, crown }
  const root = new THREE.Group(), R = o.robe, parts = [];
  const robe = (rows, folds) => { const g = loft(rows, 48, 6, 3), P = g.attributes.position, y0 = rows[0][0], y1 = rows[rows.length - 1][0]; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), a = Math.atan2(x, z), t = Math.abs((P.getY(i) - y0) / (y1 - y0)), k = 1 + (Math.sin(a * folds) * .09 + Math.sin(a * (folds * 1.700 | 0) + 1) * .05) * t; P.setX(i, x * k); P.setZ(i, z * k); if (t > .98) P.setY(i, P.getY(i) + Math.sin(a * 13) * .04 + Math.sin(a * 23) * .025); } g.computeVertexNormals(); return g; };
  const chest = new Part('chest'); chest.add(R, loft([[-.05, .15, .13], [.1, .15, .13], [.3, .185, .15, -.02], [.42, .17, .14, -.03], [.5, .1, .1, -.02], [.56, .07, .075]], 24)); chest.add(R, robe([[.52, .1, .1], [.44, .22, .17, -.02], [.3, .28, .21, -.03], [.16, .31, .24, -.03]], 7)); chest.add(MAT.leather, new THREE.TorusGeometry(.155, .014, 6, 24), 0, .02, 0, Math.PI / 2, 0, 0, 1, .87, 1); for (let i = 0; i < 3; i++) chest.add(i % 2 ? MAT.bone : MAT.leather, ball(.035), -.12 + i * .11, -.05, .125, 0, 0, 0, 1, 1.300, .8); chest.add(MAT.bone, new THREE.TorusGeometry(.11, .008, 6, 24), 0, .42, .06, 1.200); parts.push(chest);
  const head = new Part('head'), face = loft([[-.1, .012, .012, .075], [-.075, .03, .035, .05], [-.03, .056, .07, .022], [.03, .07, .088, .008], [.09, .073, .09, -.002], [.15, .06, .075, -.01], [.19, .01, .01, -.01]], 20); head.add(MAT.skin, face); head.add(MAT.skin, tube([[0, .06, .085], [0, .03, .118], [0, 0, .14], [0, -.02, .132]], [.012, .015, .017, .004], 8)); for (const s of [-1, 1]) { head.add(MAT.hollow, ball(.018), s * .03, .05, .078, 0, 0, 0, 1, .7, .7); head.add(MAT.eyeGreen, ball(.0065), s * .03, .05, .092); head.add(MAT.skin, ball(.022), s * .042, .015, .07, 0, 0, 0, 1, .7, .8); }
  head.add(MAT.hollow, box(.04, .005, .01), 0, -.042, .088); for (let i = 0; i < 26; i++) { const a = lerp(1.050, TAU - 1.050, i / 25), l = fixed(.28, .5), w = fixed(.95, 1.150); head.add(MAT.hair, tube([[Math.sin(a) * .06, .15, Math.cos(a) * .06], [Math.sin(a) * .09 * w, .04, Math.cos(a) * .095 * w], [Math.sin(a) * .105 * w, -l * .4, Math.cos(a) * .1], [Math.sin(a) * .1 * w + fixed(-.03, .03), -l, Math.cos(a) * .1]], [.012, .016, .013, .001], 5)); }
  if (o.crown) { for (let i = 0; i < 11; i++) { const a = i / 11 * TAU, h = i % 2 ? .16 : .3; head.add(MAT.black, tube([[Math.sin(a) * .082, .1, Math.cos(a) * .09], [Math.sin(a) * .1, .1 + h * .5, Math.cos(a) * .11], [Math.sin(a) * .125, .1 + h, Math.cos(a) * .135]], [.014, .009, .001], 6)); } head.add(MAT.black, new THREE.TorusGeometry(.088, .012, 6, 24), 0, .115, 0, Math.PI / 2, 0, 0, 1, 1.120, 1); }
  else { const brim = loft([[.105, .29, .31, -.01], [.098, .28, .3, -.01], [.12, .16, .175, -.01], [.15, .085, .097, -.01], [.24, .07, .078, -.015], [.33, .054, .058, -.035], [.41, .034, .036, -.075], [.46, .016, .018, -.13], [.47, .002, .002, -.17]], 40, 6), P = brim.attributes.position; for (let i = 0; i < 82; i++) { const a = Math.atan2(P.getX(i), P.getZ(i)); P.setY(i, P.getY(i) + Math.sin(a * 3) * .022 - Math.abs(Math.sin(a)) * .03); } brim.computeVertexNormals(); head.add(R, brim, 0, 0, 0, .06); head.add(MAT.leather, new THREE.TorusGeometry(.084, .012, 6, 24), 0, .165, -.012, Math.PI / 2, 0, 0, 1, 1.120, 1); } parts.push(head);
  for (const side of ['L', 'R']) { const ua = new Part('upperArm' + side); ua.add(R, loft([[.03, .06, .065], [-.15, .058, .06], [-.31, .06, .062]])); const fa = new Part('foreArm' + side); fa.add(R, robe([[.02, .055, .055], [-.1, .075, .085], [-.2, .1, .14, -.03], [-.215, .102, .143, -.03]], 5)); fa.add(MAT.skin, loft([[-.1, .022, .02], [-.24, .018, .016], [-.28, .03, .016], [-.31, .028, .014]], 10)); for (let i = 0; i < 4; i++) fa.add(MAT.skin, tube([[(i - 1.500) * .014, -.3, .004], [(i - 1.500) * .017, -.34, .022], [(i - 1.500) * .017, -.35, .055], [(i - 1.500) * .015, -.335, .078]], [.008, .008, .006, .001], 5)); parts.push(ua, fa); }
  const staff = new Part('sword'); staff.add(MAT.bark, tube([[0, 0, -1.050], [.02, .01, -.5], [-.015, 0, 0], [.02, .01, .45], [0, 0, .72]], [.014, .02, .019, .021, .026], 8)); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; staff.add(MAT.bark, tube([[0, 0, .7], [Math.cos(a) * .075, Math.sin(a) * .075, .79], [Math.cos(a) * .07, Math.sin(a) * .07, .9], [Math.cos(a) * .015, Math.sin(a) * .015, .96]], [.016, .012, .009, .002], 6)); } staff.add(MAT.eyeGreen, ball(.038), 0, 0, .83);
  for (const p of parts) root.add(p.build()); root.add(staff.build());
  const skirt = new THREE.Mesh(robe([[.06, .15, .13], [-.1, .2, .175], [-.4, .3, .28], [-.75, .42, .4], [-.99, .52, .5]], 9), R); skirt.name = 'skirt'; skirt.castShadow = skirt.receiveShadow = true; skirt.userData.cloth = 1; root.getObjectByName('chest').add(skirt); if (o.crown) root.scale.setScalar(1.220); return root;
}

// ---- Poses. Each says where the hands are and which way the sword and shield point (metres; right hand is -x)
const POSE_KEYS = ['hip', 'lean', 'yaw', 'side', 'rx', 'ry', 'rz', 'bx', 'by', 'bz', 'lx', 'ly', 'lz', 'sx', 'sy', 'sz', 'nod'];
const GUARD = { hip: .9, lean: .1, yaw: -.3, side: 0, rx: -.36, ry: 1.080, rz: .3, bx: .1, by: .8, bz: .55, lx: .2, ly: 1.180, lz: .4, sx: .15, sy: .05, sz: 1, nod: 0 };
const pose = o => { const p = { ...GUARD, ...o }; return POSE_KEYS.map(k => p[k]); };
const POSES = {
  guard: pose({}), rest: pose({ lean: .03, yaw: -.1, hip: .93, rx: -.33, ry: .92, rz: .2, by: -.35, bz: .9, bx: -.15, lx: .3, ly: 1, lz: .2, sx: .7, sz: .7 }),
  run: pose({ lean: .24, hip: .88, rx: -.36, ry: 1, rz: .1, by: .2, bz: -.75, bx: -.35, lz: .32 }),
  block: pose({ hip: .84, lean: .16, yaw: -.12, lx: .06, ly: 1.300, lz: .47, sx: 0, sy: .12, rx: -.42, ry: 1.120, rz: .05, by: .75, bz: .6, nod: .08 }),
  a1: pose({ yaw: -.95, lean: 0, rx: -.5, ry: 1.560, rz: -.2, bx: -.35, by: .55, bz: -.8 }), a2: pose({ yaw: 0, lean: .22, hip: .86, rx: -.14, ry: 1.280, rz: .62, bx: -.35, by: .1, bz: 1, lx: .3, lz: .15 }), a3: pose({ yaw: .7, lean: .2, hip: .86, rx: .32, ry: 1, rz: .4, bx: 1, by: -.25, bz: .2, lx: .36, ly: 1.050, lz: -.05, sx: 1, sz: .4 }),
  b1: pose({ yaw: .75, rx: .34, ry: 1.360, rz: .2, bx: .9, by: .3, bz: -.5, lx: .38, ly: 1.050, lz: 0, sx: 1, sz: .3 }), b2: pose({ yaw: 0, lean: .2, rx: -.08, ry: 1.260, rz: .62, bx: .2, by: 0, bz: 1 }), b3: pose({ yaw: -.8, lean: .15, rx: -.62, ry: 1.200, rz: .15, bx: -1, by: -.05, bz: .05 }),
  c1: pose({ yaw: -.3, lean: -.16, hip: .93, rx: -.2, ry: 1.880, rz: -.12, bx: 0, by: .25, bz: -1, lx: .28, ly: 1.350, lz: .35 }), c2: pose({ yaw: .05, lean: .25, hip: .86, rx: -.1, ry: 1.500, rz: .58, bx: 0, by: .5, bz: 1 }), c3: pose({ yaw: .15, lean: .52, hip: .78, rx: -.06, ry: .82, rz: .6, bx: 0, by: -.42, bz: 1, lx: .36, ly: 1, lz: 0, nod: -.25 }),
  hurt: pose({ lean: -.32, yaw: .3, hip: .85, rx: -.5, ry: 1.050, rz: .1, lx: .45, ly: 1.150, lz: .15, nod: -.3 }), stun: pose({ lean: .42, hip: .8, rx: -.4, ry: .72, rz: .25, by: -.5, bz: .8, lx: .38, ly: .75, lz: .15, sy: -.3, nod: .35 }), drink: pose({ lean: -.08, lx: .06, ly: 1.560, lz: .2, sx: 1, sy: 0, sz: .1, nod: -.45, by: -.3, bz: .9, ry: .95 }),
  roll: pose({ hip: .55, lean: 1.100, rx: -.2, ry: .75, rz: .35, lx: .2, ly: .75, lz: .35, by: .3, bz: .9, nod: .6 }), die: pose({ hip: .32, lean: .3, rx: -.6, ry: .5, rz: .2, by: -.1, bz: .5, bx: -.8, lx: .6, ly: .45, lz: .1, nod: .4 }),
  kneel: pose({ hip: .5, lean: .42, yaw: 0, rx: -.08, ry: 1, rz: .52, bx: 0, by: -1, bz: .05, nod: .5 }), rage: pose({ hip: .92, lean: -.24, yaw: -.15, rx: -.42, ry: 1.850, rz: .05, bx: -.25, by: 1, bz: -.1, nod: -.35 }), leap: pose({ hip: .7, lean: .1, yaw: -.1, rx: -.14, ry: 1.900, rz: 0, bx: 0, by: .4, bz: -1 }),
  float: pose({ hip: .98, lean: .16, yaw: -.1, rx: -.4, ry: 1.120, rz: .32, bx: 0, by: 1, bz: .06, lx: .3, ly: 1.060, lz: .35, nod: -.1 }), cast1: pose({ hip: 1.050, lean: -.1, yaw: -.5, rx: -.42, ry: 1.500, rz: .1, bx: -.15, by: 1, bz: -.35, lx: .3, ly: 1.560, lz: .25, nod: -.15 }), cast2: pose({ hip: .98, lean: .35, yaw: .35, rx: -.2, ry: 1.360, rz: .55, bx: 0, by: .45, bz: 1, lx: .3, ly: 1.250, lz: .3 })
};
class Rig {                                      // moves a knight or witch model into its poses
  constructor(proto, o = {}) {
    this.root = proto.clone(true); this.o = o; this.holder = new THREE.Group(); this.holder.add(this.root); this.b = {}; this.cloths = [];
    this.root.traverse(n => { if (n.name) this.b[n.name] = n; if (n.userData.cloth) { n.geometry = n.geometry.clone(); this.cloths.push({ n, base: n.geometry.attributes.position.array.slice(), len: n.userData.cloth }); } });
    this.p = POSES[o.witch ? 'float' : 'guard'].slice(); this.phase = rnd(0, TAU); this.vel = V(); this.feet = [V(), V()]; this.tip = V(); this.grip = V();
  }
  set(target, rate) { const k = 1 - Math.exp(-rate); for (let i = 0; i < target.length; i++) this.p[i] += (target[i] - this.p[i]) * k; }
  // mx, mz: movement in the model's own direction, metres per second
  update(dt, t, mx = 0, mz = 0) {
    const [hip, lean, yaw, side, rx, ry, rz, bx, by, bz, lx, ly, lz, sx, sy, sz, nod] = this.p, B = this.b, speed = Math.hypot(mx, mz), w = this.o.witch, breathe = Math.sin(t * 1.900 + this.phase) * .008;
    this.vel.x += (mx - this.vel.x) * Math.min(1, dt * 6); this.vel.z += (mz - this.vel.z) * Math.min(1, dt * 6); if (speed > .2) this.phase += dt * (3.200 + speed * 1.900);
    const go = Math.min(1, speed / 3), bob = w ? Math.sin(t * 1.500 + this.phase) * .05 + .06 : Math.abs(Math.sin(this.phase)) * .035 * go - .02 * go, y = hip + bob, front = V(0, 0, 1);
    B.chest.position.set(side, y + .06, Math.sin(lean) * .04); B.chest.rotation.set(lean + breathe, yaw + Math.sin(this.phase) * .09 * go, -this.vel.x * .025, 'YXZ'); B.chest.updateMatrix(); if (B.hips) { B.hips.position.set(side, y, 0); B.hips.rotation.set(lean * .3, yaw * .35 - Math.sin(this.phase) * .1 * go, 0); }
    const at = (x, yy, z) => V(x, yy, z).applyMatrix4(B.chest.matrix); B.head.position.copy(at(0, .59, .01)); B.head.rotation.set(nod + lean * .25, yaw * .12, 0);
    const handR = V(rx, ry + bob + breathe * 2, rz), blade = V(bx, by, bz).normalize(); const er = reach(B.upperArmR, B.foreArmR, at(-.235, .43, 0), handR, ...ARM, V(-.7, -.7, -.5));
    B.sword.position.copy(er); B.sword.lookAt(0, 0, 0); B.sword.quaternion.setFromUnitVectors(front, blade); this.blade = blade;
    const handL = this.o.long ? er.clone().addScaledVector(blade, -.2) : V(lx, ly + bob, lz), el = reach(B.upperArmL, B.foreArmL, at(.235, .43, 0), handL, ...ARM, V(.8, -.7, -.4));
    if (B.shield) { const n = V(sx, sy, sz).normalize(), up = V(0, 1, 0); B.shield.position.copy(el).addScaledVector(n, .05); _m.lookAt(n, V(), up); B.shield.quaternion.setFromRotationMatrix(_m); }
    if (!w) for (const i of [0, 1]) {
      const s = i ? -1 : 1, S = i ? 'R' : 'L', a = this.phase + (i ? Math.PI : 0), str = Math.min(.42, speed * .13), dx = speed ? mx / speed : 0, dz = speed ? mz / speed : 0, stand = 1 - go;
      const f = V(s * (.12 + stand * .06) + dx * Math.cos(a) * str + side * .3, .085 + Math.max(0, -Math.sin(a)) * (.06 + str * .3) * go, dz * Math.cos(a) * str + stand * (i ? -.16 : .18)); if (this.o.air) f.set(s * .13, y - .55, .12);
      const hipAt = V(s * .1, y - .02, 0).applyAxisAngle(V(0, 1, 0), yaw * .3).setY(y - .02); hipAt.x += side; const e = reach(B['thigh' + S], B['shin' + S], hipAt, f, ...LEG, V(s * .15, 0, 1)); B['foot' + S].position.copy(e).y -= .06; B['foot' + S].rotation.set(Math.max(0, -Math.sin(a)) * go * .5 * (dz || 0), s * .16 + (stand ? s * .1 : 0), 0);
    }
    for (const c of this.cloths) {               // cloth lags behind movement and ripples
      const P = c.n.geometry.attributes.position, q = c.base, cape = c.n.name === 'cape', tab = c.n.name === 'tabard'; for (let i = 0; i < P.count; i++) { const X = q[i * 3], Y = q[i * 3 + 1], Z = q[i * 3 + 2], d = clamp(-Y / c.len, 0, 1), e = d * d, wave = Math.sin(t * 3.200 + d * 5 + X * 6 + this.phase * .3) * .035 * d * (1 + speed * .5); let ox = -this.vel.x * .09 * e, oz = -this.vel.z * (cape ? .17 : .08) * e + wave, oy = cape ? Math.abs(this.vel.z) * .07 * e : 0; if (cape) oz = Math.min(oz, .02) + lean * .5 * d - .1 * d; if (tab) { oz = -oz; ox = -ox; oz = Math.max(-.03, oz - lean * .4 * d + this.vel.z * .02 * d); } P.setXYZ(i, X + ox, Y + oy, Z + oz); } P.needsUpdate = true; c.n.geometry.computeVertexNormals();
    }
    this.holder.updateMatrixWorld(true); const L = this.o.witch ? .83 : this.o.long ? 1.550 : 1.120; this.tip.set(0, 0, L).applyMatrix4(B.sword.matrixWorld); this.grip.set(0, 0, .35).applyMatrix4(B.sword.matrixWorld);
  }
}

/* ---------- 5. DRAGON ---------- */
// The body is one long skin stretched along a moving spine. Feet plant on the ground and step.
class DragonModel {
  constructor(size, tone) {
    this.size = size; this.holder = new THREE.Group(); this.root = new THREE.Group(); this.root.scale.setScalar(size); this.holder.add(this.root);
    const hide = this.hide = new THREE.MeshStandardMaterial({ ...TEX.scale, color: 0xffffff, vertexColors: true, roughness: .75, metalness: .12, bumpScale: .05, envMapIntensity: 1.200 }), plain = new THREE.MeshStandardMaterial({ ...TEX.scale, color: tone, roughness: .75, metalness: .12, bumpScale: .04 }), skin = new THREE.MeshStandardMaterial({ map: TEX.cloth.map, bumpMap: TEX.cloth.bumpMap, bumpScale: .02, color: new THREE.Color(tone).lerp(new THREE.Color(0x6a2416), .4), roughness: .6, side: THREE.DoubleSide, emissive: 0x120302 }), horn = new THREE.MeshStandardMaterial({ map: TEX.bark.map, bumpMap: TEX.bark.bumpMap, bumpScale: .02, color: 0xb8a890, roughness: .5 });
    this.R = 64; this.S = 20; const n = (this.R + 1) * (this.S + 1), g = this.body = new THREE.BufferGeometry(), idx = [], uv = [], col = []; const back = new THREE.Color(tone), belly = new THREE.Color(tone).lerp(new THREE.Color(0xd8b078), .62), c = new THREE.Color();
    for (let i = 0; i <= this.R; i++) for (let j = 0; j <= this.S; j++) { const a = j / this.S * TAU, under = smooth(.35, .85, -Math.cos(a)); c.copy(back).lerp(belly, under); c.multiplyScalar(.8 + grain(i * .3, j * .4) * .35); col.push(c.r, c.g, c.b); uv.push(j / this.S * 3, i / this.R * 11); if (i < this.R && j < this.S) { const p = i * (this.S + 1) + j, q = p + this.S + 1; idx.push(p, p + 1, q, p + 1, q + 1, q); } }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); this.addMesh(g, hide);
    // a row of spines
    const sp = new THREE.ConeGeometry(.09, .42, 6); sp.scale(.45, 1, 1); sp.translate(0, .16, 0); this.spines = new THREE.InstancedMesh(sp, horn, 40); this.spines.castShadow = true; this.spines.frustumCulled = false; this.root.add(this.spines);
    // head: skull and jaw are skins over ovals running along the snout
    const along = (rows, seg) => { const m = loft(rows, seg, 2, 2); m.rotateX(Math.PI / 2); return m; }, head = new Part('dhead'), jaw = new Part('djaw');
    head.add(plain, along([[-.35, .2, .22, 0], [-.15, .27, .25, -.02], [.08, .29, .24, -.03, 0, 2.400], [.25, .23, .19, .01, 0, 2.600], [.5, .16, .125, .05, 0, 2.600], [.75, .135, .1, .065, 0, 2.600], [.92, .13, .105, .05, 0, 2.400], [1.030, .08, .07, .055], [1.060, .01, .01, .06]], 26));
    jaw.add(plain, along([[-.05, .2, .06, .02], [.15, .2, .075, .02, 0, 2.500], [.45, .13, .055, .01, 0, 2.500], [.8, .1, .05, 0, 0, 2.500], [.95, .05, .035, -.01], [.98, .01, .01, -.01]], 20)); jaw.add(MAT.red, along([[.05, .12, .02, -.05], [.5, .07, .02, -.06], [.8, .02, .012, -.075]], 10));
    for (const s of [-1, 1]) {
      head.add(horn, tube([[s * .15, .17, -.1], [s * .26, .32, -.34], [s * .34, .36, -.68], [s * .32, .5, -1.020]], [.075, .06, .04, .003], 10)); head.add(horn, tube([[s * .24, .02, -.2], [s * .38, .02, -.4], [s * .44, .08, -.62]], [.045, .03, .002], 8)); head.add(horn, tube([[s * .2, -.1, -.1], [s * .32, -.16, -.26], [s * .36, -.16, -.44]], [.035, .024, .002], 8));
      head.add(plain, tube([[s * .1, .15, .36], [s * .2, .2, .2], [s * .27, .19, 0], [s * .27, .13, -.18]], [.02, .055, .05, .02], 8)); head.add(MAT.eyeRed, ball(.042), s * .222, .105, .16, 0, 0, 0, .55, .8, 1); head.add(MAT.hollow, ball(.014), s * .245, .105, .172, 0, 0, 0, .5, 2, .5); head.add(MAT.hollow, ball(.026), s * .07, -.0, .985, 0, 0, 0, 1, .7, 1);
      for (let i = 0; i < 9; i++) { const z = .28 + i * .078, w = lerp(.17, .09, i / 8), h = i === 7 || i === 1 ? .13 : .075; head.add(MAT.bone, new THREE.ConeGeometry(.018, h, 6), s * w, -.13, z, Math.PI); jaw.add(MAT.bone, new THREE.ConeGeometry(.016, h * .85, 6), s * w * .88, .075, z - .03); }
    }
    this.head = head.build(); this.jaw = jaw.build(); this.jaw.position.set(0, -.15, .02); this.head.add(this.jaw); this.root.add(this.head);
    // legs
    this.legs = []; for (const [f, s] of [[1, 1], [1, -1], [0, 1], [0, -1]]) {
      const A = f ? 1 : 1.050, B = f ? 1 : 1.050, up = new Part('u'), lo = new Part('l'), ft = new Part('f'), k = f ? .85 : 1.100; up.add(plain, loft([[.18, .2 * k, .26 * k], [-.1, .27 * k, .36 * k], [-.5, .19 * k, .25 * k], [-A * .92, .12, .14], [-A - .04, .11, .12]], 16)); lo.add(plain, loft([[.08, .11, .13], [-.15, .14, .18, -.03], [-.5, .095, .12], [-B * .95, .08, .09], [-B - .03, .09, .1]], 14)); lo.add(horn, new THREE.ConeGeometry(.05, .3, 6), 0, 0, -.16, -1.900);
      ft.add(plain, ball(.13), 0, .06, 0, 0, 0, 0, 1.100, .7, 1.200); for (let i = -1; i < 2; i++) { ft.add(plain, tube([[i * .06, .06, .05], [i * .13, .09, .22], [i * .17, .03, .36]], [.06, .055, .04], 8)); ft.add(horn, tube([[i * .17, .05, .34], [i * .19, .05, .44], [i * .2, -.02, .53]], [.036, .026, .002], 7)); } ft.add(horn, tube([[0, .06, -.1], [0, .05, -.2], [0, -.01, -.26]], [.035, .022, .002], 7));
      const L = { f, s, A, B, up: up.build(), lo: lo.build(), ft: ft.build(), at: V(), from: V(), to: V(), step: 1, home: V(s * (f ? .62 : .72), .06, f ? 1.250 : -1.150) }; this.root.add(L.up, L.lo, L.ft); this.legs.push(L);
    }
    // wings: a frame of bones with skin between
    this.wings = [1, -1].map(s => { const bones = [[.1, .075], [.075, .05], [.045, .008], [.04, .008], [.036, .008], [.032, .008]].map(([a, b]) => { const c = new THREE.CylinderGeometry(b, a, 1, 8); c.translate(0, .5, 0); const m = new THREE.Mesh(c, plain); m.castShadow = true; this.root.add(m); return m; }), claw = new THREE.Mesh(tube([[0, 0, 0], [0, .16, .06], [0, .26, .2]], [.05, .03, .002], 6), horn); this.root.add(claw); const U = 7, N = 6, g = new THREE.BufferGeometry(), idx = [], uv = []; for (let p = 0; p < 4; p++) for (let i = 0; i <= U; i++) for (let j = 0; j <= N; j++) { uv.push((p + i / U) * .7, j / N * 1.500); if (i < U && j < N) { const a = p * (U + 1) * (N + 1) + i * (N + 1) + j; idx.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1); } } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(4 * (U + 1) * (N + 1) * 3), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); this.addMesh(g, skin); return { s, bones, claw, g, U, N }; });
    this.open = .1; this.flap = 0; this.headAt = V(0, 2.600, 3.200); this.lookAt = V(0, .8, 9); this.gape = 0; this.tail = 0; this.bodyY = 1.750; this.pitch = 0; this.mouth = V(); this.aim = V(0, 0, 1); this.first = true; this.spine = Array.from({ length: 10 }, () => V()); this.curve = new THREE.CatmullRomCurve3(this.spine); this.radii = [.02, .09, .19, .34, .58, .72, .66, .36, .27, .24];
  }
  addMesh(g, m) { const k = new THREE.Mesh(g, m); k.castShadow = k.receiveShadow = true; k.frustumCulled = false; this.root.add(k); return k; }
  update(dt, t, air) {
    const y = this.bodyY + Math.sin(t * 1.600) * .035, S = this.spine, H = this.headAt, sw = Math.sin(t * 1.300) * .35 + this.tail, p = this.pitch;
    S[9].copy(H); S[8].set(H.x * .72, lerp(y + .5, H.y, .72), lerp(1.700, H.z, .66)); S[7].set(H.x * .3, lerp(y + .35, H.y, .3) + .1, lerp(1.500, H.z, .27)); S[6].set(0, y + .12 + p * .9, 1.050); S[5].set(0, y + .02, .1); S[4].set(0, y - .08 - p * .8, -.95); S[3].set(sw * .25, y * .84 - p, -1.900); S[2].set(sw * .9, lerp(.55, y - .5, air), -3.100); S[1].set(sw * 1.800, lerp(.3, y - .6 + Math.sin(t * 2) * .3, air), -4.400); S[0].set(sw * 2.300, lerp(.28, y - .4 + Math.sin(t * 2 - 1) * .5, air), -5.700);
    const P = this.body.attributes.position, N = this.body.attributes.normal, c = V(), T = V(), U = V(), X = V(), last = V(); let q = 0, spine = 0; const mat = new THREE.Matrix4(), scl = V();
    for (let i = 0; i <= this.R; i++) {
      const u = i / this.R; this.curve.getPoint(u, c); this.curve.getTangent(u, T); X.set(T.z, 0, -T.x).normalize(); U.crossVectors(T, X).normalize(); const f = u * 9, k = Math.min(8, Math.floor(f)), r = lerp(this.radii[k], this.radii[k + 1], smooth(0, 1, f - k)) * (1 + (k > 3 && k < 7 ? Math.sin(t * 1.600) * .02 : 0));
      for (let j = 0; j <= this.S; j++) { const a = j / this.S * TAU, sx = Math.sin(a), cy = Math.cos(a), ry = cy > 0 ? 1.120 : 1; P.setXYZ(q, c.x + (X.x * sx * .88 + U.x * cy * ry) * r, c.y + (X.y * sx * .88 + U.y * cy * ry) * r, c.z + (X.z * sx * .88 + U.z * cy * ry) * r); N.setXYZ(q, X.x * sx + U.x * cy, X.y * sx + U.y * cy, X.z * sx + U.z * cy); q++; }
      if (i % 2 && i < 62 && spine < 40) { const z = .35 + r * 1.450; mat.makeBasis(X, U, T); mat.setPosition(c.x + U.x * r * 1.080, c.y + U.y * r * 1.080, c.z + U.z * r * 1.080); mat.scale(scl.set(z, z * (.8 + (i % 4) * .15), z)); this.spines.setMatrixAt(spine++, mat); } last.copy(c);
    }
    this.spines.count = spine; this.spines.instanceMatrix.needsUpdate = true; P.needsUpdate = N.needsUpdate = true;
    // head looks at its target
    const dir = V().subVectors(this.lookAt, H).normalize(); this.aim.lerp(dir, Math.min(1, dt * 7)).normalize(); this.head.position.copy(H).addScaledVector(this.aim, .16); this.head.quaternion.setFromRotationMatrix(_m.lookAt(this.aim, V(), V(0, 1, 0))); this.jaw.rotation.x = .06 + this.gape * .62;
    // feet
    this.holder.updateMatrixWorld(true); const inv = this.root.matrixWorld.clone().invert(); let busy = this.legs.some(l => l.step < 1);
    for (const l of this.legs) {
      const home = l.home.clone().applyMatrix4(this.root.matrixWorld); home.y = .05 * this.size; if (this.first) { l.at.copy(home); l.step = 1; } let target;
      if (air > .3) { target = V(l.s * .55, y - .95, l.f ? 1.150 : -1.500); l.at.copy(home); l.step = 1; } else { if (l.step >= 1 && !busy && l.at.distanceTo(home) > .5 * this.size) { l.from.copy(l.at); l.to.copy(home).addScaledVector(V().subVectors(home, l.at), .45); l.step = 0; busy = true; } if (l.step < 1) { l.step = Math.min(1, l.step + dt * 3.600); l.at.lerpVectors(l.from, l.to, smooth(0, 1, l.step)); l.at.y += Math.sin(l.step * Math.PI) * .32 * this.size; if (l.step >= 1) this.onStep?.(l.at); } target = l.at.clone().applyMatrix4(inv); target.y += .06; }
      const hip = V(l.s * (l.f ? .42 : .4), y - (l.f ? .1 : .2) + (l.f ? p * .9 : -p * .8), l.f ? .95 : -.95), e = reach(l.up, l.lo, hip, target, l.A, l.B, V(l.s * .35, 0, l.f ? -1 : 1)); l.ft.position.copy(e).y -= .08; l.ft.rotation.set(air > .3 ? .9 : 0, l.s * .15, 0);
    }
    this.first = false; for (const w of this.wings) this.moveWing(w, y, t, p);
    this.holder.updateMatrixWorld(true); this.mouth.set(0, -.08, 1).applyMatrix4(this.head.matrixWorld);
  }
  moveWing(w, y, t, pitch) {
    const o = this.open, s = w.s, base = V(s * .42, y + .55 + pitch * .7, .75), a = this.flap * o + (1 - o) * .02, mix = (A, B) => { const x = lerp(A[0], B[0], o), yy = lerp(A[1], B[1], o), z = lerp(A[2], B[2], o), bend = a * (.6 + x * .1); return V(base.x + s * (x * Math.cos(bend) - yy * Math.sin(bend) * .4), base.y + yy + x * Math.sin(bend), base.z + z); };
    const elbow = mix([.55, .55, -1.050], [1.400, .5, -.25]), wrist = mix([.75, 1.050, .35], [2.700, .75, .45]), tips = [mix([.95, -.1, -3], [5.900, .3, -.2]), mix([.85, -.25, -2.800], [5.300, 0, -1.900]), mix([.75, -.35, -2.500], [4.200, -.15, -2.900]), mix([.62, -.4, -2.100], [2.900, -.2, -3.200])], hipAt = V(s * .35, y + .15, -1.250);
    const bone = (m, A, B) => { m.position.copy(A); const d = V().subVectors(B, A); m.scale.set(1, d.length(), 1); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); }; bone(w.bones[0], base, elbow); bone(w.bones[1], elbow, wrist); tips.forEach((p, i) => bone(w.bones[2 + i], wrist, p)); w.claw.position.copy(wrist);
    const P = w.g.attributes.position, edge = [...tips, hipAt], A = V(), B = V(), C = V(); let q = 0;
    for (let p = 0; p < 4; p++) for (let i = 0; i <= w.U; i++) for (let j = 0; j <= w.N; j++) { const u = i / w.U, v = j / w.N, r0 = wrist, r1 = p === 3 ? elbow : wrist; A.lerpVectors(r0, r1, p === 3 ? u : 0); if (p === 3 && u > .5) A.lerpVectors(elbow, base, (u - .5) * 2); else if (p === 3) A.lerpVectors(wrist, elbow, u * 2); B.lerpVectors(edge[p], edge[p + 1], u); C.lerpVectors(B, A, Math.sin(u * Math.PI) * .2); C.sub(A).multiplyScalar(v).add(A); const sag = Math.sin(u * Math.PI) * v * (.1 + o * .16); P.setXYZ(q++, C.x, C.y - sag + Math.sin(t * 5 + u * 4 + p) * .02 * v, C.z); }
    P.needsUpdate = true; w.g.computeVertexNormals();
  }
}

/* ---------- 6. PARTICLES: fire, smoke, sparks, embers, magic ---------- */
class Particles {
  constructor(scene, max, additive) {
    this.max = max; this.n = 0; this.list = []; const g = this.g = new THREE.BufferGeometry(); this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 4); this.dat = new Float32Array(max * 3); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('tint', new THREE.BufferAttribute(this.col, 4)); g.setAttribute('dat', new THREE.BufferAttribute(this.dat, 3));
    const k = document.createElement('canvas'); k.width = 256; k.height = 128; const c = k.getContext('2d'), d = c.createImageData(256, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 256; x++) { const sx = x % 128, r = Math.hypot(sx - 64, y - 64) / 64, v = x < 128 ? clamp((layers(sx / 26 + 3, y / 26, 4) * .75 + .82 - r * 1.150) * 1.300, 0, 1) : Math.max(0, 1 - r) ** 2.200; d.data.set([255, 255, 255, v * 255], (y * 256 + x) * 4); } c.putImageData(d, 0, 0);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { map: { value: new THREE.CanvasTexture(k) }, h: { value: 500 } },
      vertexShader: 'attribute vec4 tint;attribute vec3 dat;uniform float h;varying vec4 c;varying vec2 k;void main(){c=tint;k=dat.yz;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(dat.x*h/-p.z,420.);}',
      fragmentShader: 'uniform sampler2D map;varying vec4 c;varying vec2 k;void main(){vec2 p=gl_PointCoord-.5;float s=sin(k.x),o=cos(k.x);p=mat2(o,-s,s,o)*p;if(max(abs(p.x),abs(p.y))>.5)discard;vec4 t=texture2D(map,vec2((p.x+.5+k.y)*.5,p.y+.5));gl_FragColor=vec4(c.rgb,c.a*t.a);\n' + (additive ? '' : '#include <tonemapping_fragment>\n#include <encodings_fragment>\n') + '}' });
    this.mat = m; this.points = new THREE.Points(g, m); this.points.frustumCulled = false; this.points.renderOrder = additive ? 3 : 2; scene.add(this.points);
  }
  // p: x y z, vx vy vz, life, a (size), b (end size), c [r,g,b], d (end colour), alpha, up (lift), spark
  add(p) { if (this.list.length >= this.max) this.list.shift(); this.list.push({ vx: 0, vy: 0, vz: 0, life: 1, a: .3, b: .6, c: [1, 1, 1], alpha: 1, up: 0, drag: 1, spark: 0, t: 0, rot: rnd(0, TAU), spin: rnd(-1.500, 1.500), ...p }); }
  update(dt) {
    let i = 0; const L = this.list; for (let r = 0; r < L.length; r++) { const p = L[r]; p.t += dt; if (p.t >= p.life) continue; L[i] = p; const u = p.t / p.life, k = Math.exp(-p.drag * dt); p.vx *= k; p.vz *= k; p.vy = p.vy * k + p.up * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.spark && p.y < .03) { p.y = .03; p.vy *= -.4; }
      this.pos.set([p.x, p.y, p.z], i * 3); const e = p.d || p.c, f = Math.min(1, u * 10) * (1 - u); this.col.set([lerp(p.c[0], e[0], u), lerp(p.c[1], e[1], u), lerp(p.c[2], e[2], u), p.alpha * f], i * 4); this.dat.set([lerp(p.a, p.b, Math.sqrt(u)), p.rot + p.spin * p.t, p.spark ? 1 : 0], i * 3); i++; }
    L.length = i; this.g.setDrawRange(0, i); for (const k of ['position', 'tint', 'dat']) this.g.attributes[k].needsUpdate = true;
  }
}

/* ---------- 7. LANDSCAPES ---------- */
// `sun` is the direction the light comes from. The camera always looks towards -z.
const PLACES = {
  castle: { ground: 'grass', sun: [-.6, .56, -.5], light: 0xffc48c, power: 5, sky: [[.07, .13, .28], [.62, .36, .24], [1, .55, .24]], cloud: .6, fog: 0x7a5a4c, thick: .017, fill: [0x8d9fc0, 0x40301f, 1.500], grass: 0x4a5a22, env: 1 },
  forest: { ground: 'forest', sun: [.45, .62, -.62], light: 0xa9c0ea, power: 3.200, sky: [[.014, .024, .055], [.075, .12, .17], [.6, .75, 1]], cloud: .5, fog: 0x18242c, thick: .042, fill: [0x5f7a9c, 0x1c241c, 1.500], grass: 0x2c4028, env: 1.600, moon: 1 },
  pass: { ground: 'ash', sun: [.68, .4, -.6], light: 0xffa06a, power: 4.500, sky: [[.045, .03, .04], [.48, .13, .05], [1, .42, .14]], cloud: .85, fog: 0x3a1c14, thick: .022, fill: [0x86707c, 0x4a1c0c, 1.500], grass: 0x5a4a34, env: 1.200, lava: 1 },
  throne: { ground: 'floor', sun: [-.3, .62, -.72], light: 0xffb4a0, power: 3.400, sky: [[.018, .014, .03], [.2, .05, .05], [1, .36, .24]], cloud: .55, fog: 0x1c1016, thick: .026, fill: [0x7a7296, 0x2c1a1a, 1.600], grass: 0x3a3a26, env: 1.500, moon: 1, flat: 1 }
};
const hill = (x, z) => { const r = Math.hypot(x, z), far = smooth(15, 44, r); return layers(x / 9 + 40, z / 9 + 40, 3) * .05 + far * (3 + layers(x / 26 + 70, z / 26 + 50, 4) * 6); };
function buildPlace(name, renderer) {
  const K = PLACES[name], scene = new THREE.Scene(), sun = V(...K.sun).normalize(); seed = 4242 + name.length * 99; scene.fog = new THREE.FogExp2(K.fog, K.thick);
  // sky, painted once onto the inside of a cube
  const c3 = a => new THREE.Vector3(...a), sky = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, toneMapped: false, uniforms: { top: { value: c3(K.sky[0]) }, low: { value: c3(K.sky[1]) }, glow: { value: c3(K.sky[2]) }, sun: { value: sun }, cover: { value: K.cloud }, moon: { value: K.moon ? 1 : 0 }, lava: { value: K.lava ? 1 : 0 } },
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 top,low,glow,sun;uniform float cover,moon,lava;
      float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
      void main(){vec3 v=normalize(d);float y=max(v.y,0.);float s=max(dot(v,sun),0.);
        vec3 c=mix(low,top,pow(smoothstep(0.,.75,y),.6));c+=glow*(pow(s,7.)*.55+pow(s,48.)*.9)*(moon>.5?.22:1.);
        if(moon>.5){vec2 q=v.xz/(y+.2)*60.;float st=step(.9975,h(floor(q)));c+=st*.6*smoothstep(.1,.5,y);float m=smoothstep(.9986,.9989,s);c+=m*glow*3.6*(.7+.5*fb(v.xy*22.));}
        else c+=glow*smoothstep(.9990,.9996,s)*9.;
        vec2 p=v.xz/(y+.13);float w=fb(p*1.1+fb(p*.7)*1.3);float a=smoothstep(1.-cover-.12,1.-cover+.28,w)*smoothstep(0.,.13,y);float lit=fb((p+sun.xz*.22)*1.1+fb(p*.7)*1.3);
        vec3 dark=mix(low*.42,top*.9,.45)+.01,bright=low*.95+glow*(.2+pow(s,4.)*1.2)*(moon>.5?.25:1.);c=mix(c,mix(bright,dark,smoothstep(.25,.7,lit)),a*.93);
        c=mix(c,low*.1+vec3(.012,.01,.008),smoothstep(.0,-.12,v.y));gl_FragColor=vec4(c,1.);}` })), skyScene = new THREE.Scene(); skyScene.add(sky);
  const cube = new THREE.WebGLCubeRenderTarget(768, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); new THREE.CubeCamera(1, 100, cube).update(renderer, skyScene); scene.background = cube.texture; const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromCubemap(cube.texture).texture;
  // light
  const key = new THREE.DirectionalLight(K.light, K.power); key.position.copy(sun).multiplyScalar(40); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -19, right: 19, top: 17, bottom: -17, near: 1, far: 90 }); key.shadow.bias = -.0006; key.shadow.normalBias = .035; key.shadow.radius = 3; scene.add(key, key.target); scene.add(new THREE.HemisphereLight(...K.fill));
  const rim = new THREE.DirectionalLight(K.moon ? 0x7f9cc8 : 0xa8b8d8, 1.300); rim.position.set(5, 7, 12); scene.add(rim);
  // ground
  const g = new THREE.PlaneGeometry(150, 150, 150, 150); g.rotateX(-Math.PI / 2); const P = g.attributes.position, col = []; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); P.setY(i, hill(x, z)); const w = smooth(13, 6, Math.hypot(x, z)) * .35, t = 1 + layers(x / 11, z / 11, 3) * .4; col.push(t * (1 + w * .4), t * (1 + w * .1), t * (1 - w * .1)); } g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const gm = new THREE.MeshStandardMaterial({ ...TEX[K.ground], vertexColors: true, bumpScale: .09, roughness: 1, envMapIntensity: .5 });
  if (K.lava) { const e = surface(512, (u, v) => { const r = 1 - Math.abs(grain(u * 5 + grain(u * 12, v * 12, 12) * .3, v * 5, 5)) * 1.900, k = smooth(.95, 1, r) * smooth(-.05, .35, grain(u * 3 + 5, v * 3, 3)); return [k, k * .22, k * .03, 0, 0]; }, 5); gm.emissiveMap = e.map; gm.emissive = new THREE.Color(2.600, 2.600, 2.600); }
  const land = new THREE.Mesh(g, gm); land.receiveShadow = true; scene.add(land);
  const put = (geo, mat, list, shadow = true) => { const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(); list.forEach((p, i) => { o.position.set(p.x, p.y ?? hill(p.x, p.z), p.z); o.rotation.set(p.rx || 0, p.ry ?? fixed(0, TAU), p.rz || 0); o.scale.set(p.s || 1, (p.s || 1) * (p.t || 1), p.s || 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (p.c) m.setColorAt(i, p.c); }); m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m; };
  // grass that moves in the wind
  const blades = []; for (let i = 0; i < 6; i++) { const b = new THREE.PlaneGeometry(.022, .34, 1, 2), q = b.attributes.position, l = fixed(.6, 1), lean = fixed(.05, .16); for (let j = 0; j < q.count; j++) { const h = (q.getY(j) + .17) / .34; q.setXYZ(j, q.getX(j) * (1 - h * .92), h * .34 * l, h * h * lean); } b.computeVertexNormals(); b.applyMatrix4(new THREE.Matrix4().makeRotationY(fixed(0, TAU)).setPosition(fixed(-.13, .13), 0, fixed(-.13, .13))); blades.push(b); }
  const gmat = new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide, roughness: .9, envMapIntensity: .6 }), wind = { value: 0 }; gmat.onBeforeCompile = s => { s.uniforms.wind = wind; s.vertexShader = 'uniform float wind;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 ip=instanceMatrix*vec4(0.,0.,0.,1.);float sway=sin(wind*1.8+ip.x*.6+ip.z*.4)*.05+sin(wind*3.7+ip.x*2.)*.018;transformed.x+=sway*position.y*position.y*14.;transformed.z+=sway*position.y*4.;'); };
  const tufts = [], base = new THREE.Color(K.grass); for (let i = 0; i < 26000 && tufts.length < (K.flat ? 260 : K.lava ? 1300 : 11000); i++) { const a = fixed(0, TAU), r = Math.sqrt(fixed()) * 34, x = Math.sin(a) * r, z = Math.cos(a) * r, d = layers(x / 5 + 20, z / 5, 2) + smooth(5, 16, r) * .75; if (z > 13 || d < .22 + fixed(0, .3)) continue; tufts.push({ x, z, s: fixed(.5, 1.100) * (r < 12 ? .6 : 1), c: base.clone().offsetHSL(fixed(-.03, .03), fixed(-.1, .05), fixed(-.07, .07)) }); } put(merge(blades), gmat, tufts, false);
  // rocks
  const rockGeo = () => { const r = new THREE.IcosahedronGeometry(1, 3), q = r.attributes.position, a = fixed(0, 50); for (let i = 0; i < q.count; i++) { const v = V().fromBufferAttribute(q, i).normalize(), k = 1 + layers(v.x * 1.300 + a, v.y * 1.300 + v.z * 1.700 + a, 4) * .38; q.setXYZ(i, v.x * k, v.y * k * .8, v.z * k); } r.computeVertexNormals(); return r; }, ring = (n, a, b, s0, s1, extra) => Array.from({ length: n }, () => { const t = fixed(0, TAU), r = fixed(a, b); return { x: Math.sin(t) * r, z: Math.cos(t) * r, s: fixed(s0, s1), rx: fixed(-.3, .3), ...extra?.() }; }).filter(p => p.z < 12 || p.s < .5);
  put(rockGeo(), MAT.rock, ring(60, 13.500, 34, .15, .7)); put(rockGeo(), MAT.rock, ring(name === 'pass' ? 34 : 10, 17, 40, 1, name === 'pass' ? 3.600 : 1.700, () => ({ t: fixed(.8, name === 'pass' ? 2.600 : 1.200) })));
  // bare, twisted trees
  const tree = () => { const list = [], grow = (p, d, len, r, lvl) => { const pts = [p.toArray()], q = p.clone(), dir = d.clone(); for (let i = 0; i < 3; i++) { dir.x += fixed(-.24, .24); dir.z += fixed(-.24, .24); dir.y += lvl ? .06 : 0; dir.normalize(); q.addScaledVector(dir, len / 3); pts.push(q.toArray()); } list.push(tube(pts, [r, r * .84, r * .7, r * .5], lvl < 2 ? 8 : lvl < 3 ? 5 : 3, lvl < 2 ? 2 : 1)); if (lvl < 4) for (let i = 0, n = lvl < 1 ? 4 : lvl < 3 ? 3 : 2; i < n; i++) { const a = fixed(0, TAU), nd = dir.clone().multiplyScalar(.75).add(V(Math.sin(a) * .8, fixed(.05, .5), Math.cos(a) * .8)).normalize(); grow(V(...pts[i ? 2 + (i % 2) : 3]), nd, len * fixed(.52, .74), r * fixed(.42, .58), lvl + 1); } }; grow(V(0, -.2, 0), V(fixed(-.1, .1), 1, fixed(-.1, .1)), 3, .28, 0); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; list.push(tube([[0, .5, 0], [Math.sin(a) * .35, .12, Math.cos(a) * .35], [Math.sin(a) * .9, -.15, Math.cos(a) * .9]], [.2, .14, .03], 6)); } return merge(list); };
  const T = name === 'forest' ? 38 : name === 'castle' ? 8 : K.flat ? 0 : 12; for (let i = 0; i < 3 && T; i++) put(tree(), MAT.bark, ring(Math.ceil(T / 3 * 1.300), name === 'forest' ? 14.500 : 18, name === 'forest' ? 34 : 38, .8, 1.500));
  // walls, towers and pillars
  const block = (w, h, d) => { const b = box(w, h, d), u = b.attributes.uv, n = b.attributes.normal; for (let i = 0; i < u.count; i++) { const X = Math.abs(n.getX(i)) > .5, Y = Math.abs(n.getY(i)) > .5; u.setXY(i, u.getX(i) * (X ? d : w) / 2.600, u.getY(i) * (Y ? d : h) / 2.600); } return b; }, stone = new Part('stone');
  const tower = (x, z, r, h) => { const t = new THREE.CylinderGeometry(r, r * 1.080, h, 28, 1), u = t.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * r * 2.200, u.getY(i) * h / 2.600); stone.add(MAT.wall, t, x, h / 2 - 1, z); const c = new THREE.CylinderGeometry(r * 1.140, r * 1.020, .8, 28); stone.add(MAT.wall, c, x, h - .8, z); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; stone.add(MAT.wall, block(r * .4, .9, .4), x + Math.sin(a) * r * 1.050, h, z + Math.cos(a) * r * 1.050, 0, a); } for (let i = 0; i < 3; i++) stone.add(MAT.hollow, box(.22, 1.200, .1), x + (i - 1) * .1, h * (.3 + i * .22), z + r * 1.040); };
  const wall = (x, z, w, h, ry) => { stone.add(MAT.wall, block(w, h, 1.500), x, h / 2 - .6, z, 0, ry); for (let i = 0; i < w / 1.500; i++) if (fixed() > .18) stone.add(MAT.wall, block(.85, .9, .5), x + Math.cos(ry) * (i * 1.500 - w / 2 + .6), h - .2, z - Math.sin(ry) * (i * 1.500 - w / 2 + .6), 0, ry); };
  if (name === 'castle') { tower(-14, -21, 3, 12); tower(15, -22, 3.400, 15); tower(3.400, -25, 1.700, 9.500); tower(-3.400, -25, 1.700, 9.500); wall(-9, -23, 9, 7, .12); wall(9, -23.500, 9, 7.500, -.08); stone.add(MAT.wall, block(5.400, 3.400, 2), 0, 6.800, -25); stone.add(MAT.hollow, box(4.200, 6, .3), 0, 2.200, -26); for (let i = 0; i < 6; i++) stone.add(MAT.black, box(.12, 5, .12), -1.700 + i * .68, 3, -25.200); for (let i = 0; i < 4; i++) stone.add(MAT.black, box(4.200, .12, .1), 0, 1.500 + i * 1.050, -25.200); wall(-20, -13, 14, 6, 1.300); wall(21, -13, 13, 5, -1.300); tower(-23, -4, 2.600, 8); tower(24, -5, 2.600, 6); tower(6, -46, 6, 30); tower(-11, -50, 4.500, 24); wall(-2, -48, 20, 15, 0); }
  if (name === 'throne') {                        // a roofless hall: pillars, arches, a great window and the throne
    for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) { const z = 5 - i * 5, h = s > 0 && i === 2 ? 4.500 : s < 0 && i === 4 ? 6 : 10, c = new THREE.CylinderGeometry(.75, .8, h, 20), u = c.attributes.uv; for (let k = 0; k < u.count; k++) u.setXY(k, u.getX(k) * 2, u.getY(k) * h / 2.600); stone.add(MAT.wall, c, s * 14.500, h / 2, z); stone.add(MAT.wall, block(2.200, .7, 2.200), s * 14.500, .3, z); if (h > 9) { stone.add(MAT.wall, block(2, .6, 2), s * 14.500, h, z); if (i < 5 && !(s < 0 && i === 3) && !(s > 0 && i === 1)) stone.add(MAT.wall, tube([[s * 14.500, h, z], [s * 14.500, h + 2.200, z - .9], [s * 14.500, h + 3.500, z - 2.500], [s * 14.500, h + 2.200, z - 4.100], [s * 14.500, h, z - 5]], [.5, .5], 6)); } }
      wall(s * 11.500, -23, 13, 13, 0); wall(s * 19, -8, 34, 7, Math.PI / 2); stone.add(MAT.iron, tube([[s * 5.500, 11, -21.900], [s * 5.500, 11, -21.900], [s * 8.500, 11, -21.900]], [.06, .06], 6)); const b = cape(MAT.red, 2.500, 2.400, 7.500, 'flag', 4); b.position.set(s * 7, 11, -21.900); b.rotation.y = Math.PI; scene.add(b); }
    stone.add(MAT.wall, block(10.500, 3.500, 1.600), 0, 1.700, -23); stone.add(MAT.wall, block(10.500, 2.500, 1.600), 0, 13.400, -23); stone.add(MAT.wall, new THREE.TorusGeometry(4.300, .75, 10, 48), 0, 7.700, -23); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI; stone.add(MAT.black, box(.16, 8.200, .16), 0, 7.700, -23, 0, 0, a); } stone.add(MAT.black, new THREE.TorusGeometry(1.500, .12, 8, 32), 0, 7.700, -23); stone.add(MAT.black, new THREE.TorusGeometry(3, .1, 8, 40), 0, 7.700, -23);
    const paint = document.createElement('canvas'); paint.width = paint.height = 256; const pc = paint.getContext('2d'); for (let r = 3; r > 0; r--) for (let i = 0; i < 16; i++) { pc.fillStyle = ['#5c1010', '#8a2a12', '#3a1030', '#a0521a'][(i + r) % 4]; pc.beginPath(); pc.moveTo(128, 128); pc.arc(128, 128, r * 42, i / 16 * TAU, (i + 1) / 16 * TAU); pc.fill(); } const glassTex = new THREE.CanvasTexture(paint); glassTex.encoding = THREE.sRGBEncoding; const pane = new THREE.Mesh(new THREE.CircleGeometry(4.200, 40), new THREE.MeshBasicMaterial({ map: glassTex, color: 0x6a5a5a, fog: false })); pane.position.set(0, 7.700, -23.100); scene.add(pane);
    for (let i = 0; i < 4; i++) stone.add(MAT.wall, block(9 - i * 1.300, .34, 6 - i * 1.100), 0, .17 + i * .34, -17.500 - i * .4); stone.add(MAT.black, block(2.200, .9, 1.500), 0, 1.850, -19); stone.add(MAT.black, block(2.300, 4.600, .4), 0, 3.600, -19.800); for (const s of [-1, 1]) { stone.add(MAT.black, block(.35, 1.500, 1.600), s * 1.100, 2.300, -18.900); stone.add(MAT.gold, ball(.2), s * 1.100, 3.100, -18.150); } for (let i = 0; i < 7; i++) stone.add(MAT.gold, new THREE.ConeGeometry(.11, 1.700 - Math.abs(i - 3) * .3, 6), (i - 3) * .34, 6.500 - Math.abs(i - 3) * .15, -19.800);
  } else if (name !== 'castle') { const spots = name === 'forest' ? [[-8, -15.500, 5], [-4.500, -17, 3], [5, -16.500, 5.500], [8.500, -14.800, 2.200], [-13.500, -8, 1.500], [14, -7, 3.500]] : [[-9, -16, 4], [10, -16, 5.500], [14.500, -9, 2.400]]; for (const [x, z, h] of spots) { const c = new THREE.CylinderGeometry(.5, .58, h, 18), u = c.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 1.300, u.getY(i) * h / 2.600); stone.add(MAT.wall, c, x, h / 2, z, fixed(-.05, .05), 0, fixed(-.06, .06)); stone.add(MAT.wall, block(1.500, .5, 1.500), x, .2, z, 0, fixed(-.2, .2)); if (h > 4) stone.add(MAT.wall, block(1.400, .4, 1.400), x, h + .1, z); } stone.add(MAT.wall, block(4, .6, .8), name === 'forest' ? -6.200 : 3, .45, -14.500, .1, .5, .14); if (name === 'pass') { tower(-20, -30, 3.500, 17); tower(22, -34, 4, 12); } }
  scene.add(stone.build());
  // distant mountains
  const mt = new THREE.CylinderGeometry(118, 112, 1, 420, 14, true), q = mt.attributes.position, haze = [], near = new THREE.Color(...K.sky[1]).multiplyScalar(.55), high = new THREE.Color(...K.sky[0]).lerp(near, .35).multiplyScalar(.8), hc = new THREE.Color();
  for (let i = 0; i < q.count; i++) { const v = q.getY(i) + .5, a = Math.atan2(q.getX(i), -q.getZ(i)), k = 1 - Math.abs(layers(a * 1.700 + 30, 4, 5)), h = (name === 'pass' ? 8 + k * k * 44 : 2 + k * k * 27); q.setY(i, v * h - 5); const crag = layers(a * 16 + 20, v * 4, 4), rr = 1 + crag * .05 - v * .05; q.setX(i, q.getX(i) * rr); q.setZ(i, q.getZ(i) * rr); hc.copy(near).lerp(high, smooth(0, .8, v)).multiplyScalar(1 + crag * .35 * v); haze.push(hc.r, hc.g, hc.b); }
  mt.setAttribute('color', new THREE.Float32BufferAttribute(haze, 3)); scene.add(new THREE.Mesh(mt, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false })));
  // braziers and moving lights
  const fires = [[-6.500, -11.500], [6.500, -11.500]].map(([x, z]) => { const b = new Part('brazier'); b.add(MAT.iron, loft([[1, .12, .12], [1.080, .3, .3], [1.350, .4, .4], [1.360, .36, .36], [1.120, .2, .2]], 14)); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; b.add(MAT.iron, tube([[Math.sin(a) * .1, 1.050, Math.cos(a) * .1], [Math.sin(a) * .14, .5, Math.cos(a) * .14], [Math.sin(a) * .4, 0, Math.cos(a) * .4]], [.03, .025, .03], 6)); } const m = b.build(); m.position.set(x, 0, z); scene.add(m); const col = name === 'forest' ? 0x6dff7a : K.flat ? 0x6aa8ff : 0xff8a3a, l = new THREE.PointLight(col, 26, 17, 2); l.position.set(x, 2.100, z); scene.add(l); return { x, y: 1.350, z, l, green: name === 'forest' ? 1 : K.flat ? 'blue' : 0 }; });
  const spell = [0, 1].map(() => { const l = new THREE.PointLight(0xff7a30, 0, 14, 2); scene.add(l); return l; });
  return { name, scene, key, wind, fires, spell, K };
}
