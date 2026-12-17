/* mini-three: gercek three.js'in kullandigimiz alt kumesi icin 2D tuval uzerinde yaklasik onizleme cizici (yalniz test/onizleme icin). */
(() => {
const T = window.THREE = {};
const M = { mul(a, b) { const o = new Float64Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; },
  id() { const o = new Float64Array(16); o[0] = o[5] = o[10] = o[15] = 1; return o; } };
class V { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } setScalar(s) { return this.set(s, s, s); } clone() { return new V(this.x, this.y, this.z); } copy(v) { return this.set(v.x, v.y, v.z); } }
T.Vector3 = V;
class Color { constructor(r, g, b) { this.r = this.g = this.b = 1; if (r !== undefined) this.set(r, g, b); } set(r, g, b) { if (g === undefined) { if (r && r.isColor) return this.copy(r); return this.setHex(r); } this.r = r; this.g = g; this.b = b; return this; } copy(c) { this.r = c.r; this.g = c.g; this.b = c.b; return this; }
  setHex(h) { if (typeof h === 'string') h = parseInt(h.replace('#', ''), 16); this.r = (h >> 16 & 255) / 255; this.g = (h >> 8 & 255) / 255; this.b = (h & 255) / 255; return this; } setScalar(s) { this.r = this.g = this.b = s; return this; }
  setHSL(h, s, l) { const f = n => { const k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; this.r = f(0); this.g = f(8); this.b = f(4); return this; }
  clone() { return new Color(this.r, this.g, this.b); } multiplyScalar(s) { this.r *= s; this.g *= s; this.b *= s; return this; } lerp(c, t) { this.r += (c.r - this.r) * t; this.g += (c.g - this.g) * t; this.b += (c.b - this.b) * t; return this; }
  getHex() { const f = v => Math.round(Math.max(0, Math.min(1, v)) * 255); return f(this.r) << 16 | f(this.g) << 8 | f(this.b); }
  getHexString() { return [this.r, this.g, this.b].map(v => ('0' + Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16)).slice(-2)).join(''); } }
Color.prototype.isColor = true; T.Color = Color;
class Obj { constructor() { this.position = new V(); this.rotation = new V(); this.scale = new V(1, 1, 1); this.children = []; this.parent = null; this.visible = true; this.matrix = M.id(); this.matrixWorld = M.id(); this.userData = {}; }
  add(...o) { o.forEach(c => { if (c.parent) c.parent.remove(c); c.parent = this; this.children.push(c); }); return this; } remove(c) { const i = this.children.indexOf(c); if (i >= 0) { this.children.splice(i, 1); c.parent = null; } return this; }
  updateMatrix() { const { x: a, y: b, z: c } = this.rotation, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
    const Rx = [1, 0, 0, 0, 0, ca, sa, 0, 0, -sa, ca, 0, 0, 0, 0, 1], Ry = [cb, 0, -sb, 0, 0, 1, 0, 0, sb, 0, cb, 0, 0, 0, 0, 1], Rz = [cc, sc, 0, 0, -sc, cc, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    const R = M.mul(M.mul(Rx, Ry), Rz), s = this.scale, m = this.matrix; for (let i = 0; i < 3; i++) { m[i] = R[i] * s.x; m[4 + i] = R[4 + i] * s.y; m[8 + i] = R[8 + i] * s.z; m[3 + i * 4] = 0; } m[12] = this.position.x; m[13] = this.position.y; m[14] = this.position.z; m[15] = 1; m[3] = m[7] = m[11] = 0; }
  updateWorld(p) { this.updateMatrix(); this.matrixWorld = p ? M.mul(p, this.matrix) : this.matrix.slice(); this.children.forEach(c => c.updateWorld(this.matrixWorld)); } }
T.Object3D = Obj; T.Group = class extends Obj {}; T.Scene = class extends Obj {};
const cull = {}; 
class Geo { constructor() { this.p = []; this.i = []; this.uv = null; } }
const finish = g => { // dis yuze bakacak sekilde sarimi duzelt (kapali sekiller icin)
  const p = g.p, n = p.length / 3; let cx = 0, cy = 0, cz = 0; for (let k = 0; k < n; k++) { cx += p[k * 3]; cy += p[k * 3 + 1]; cz += p[k * 3 + 2]; } cx /= n; cy /= n; cz /= n; let s = 0;
  for (let t = 0; t < g.i.length; t += 3) { const [a, b, c] = [g.i[t] * 3, g.i[t + 1] * 3, g.i[t + 2] * 3], ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; s += nx * (p[a] - cx) + ny * (p[a + 1] - cy) + nz * (p[a + 2] - cz); }
  if (s < 0) for (let t = 0; t < g.i.length; t += 3) { const x = g.i[t + 1]; g.i[t + 1] = g.i[t + 2]; g.i[t + 2] = x; } return g; };
const grid = (rows, cols, f) => { const g = new Geo(); for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) g.p.push(...f(r / rows, c / cols)); const w = cols + 1;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const a = r * w + c, b = a + 1, d = a + w, e = d + 1; g.i.push(a, d, b, b, d, e); } return g; };
T.BoxGeometry = function (w, h, d) { const g = new Geo(), x = w / 2, y = h / 2, z = d / 2; g.p = [-x, -y, -z, x, -y, -z, x, y, -z, -x, y, -z, -x, -y, z, x, -y, z, x, y, z, -x, y, z];
  g.i = [0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 3, 7, 6, 3, 6, 2, 0, 4, 7, 0, 7, 3, 1, 2, 6, 1, 6, 5]; return finish(g); };
T.SphereGeometry = function (r, ws = 12, hs = 8, ps = 0, pl = Math.PI * 2, ts = 0, tl = Math.PI) { ws = Math.max(5, Math.min(ws, 12)); hs = Math.max(4, Math.min(hs, 8));
  const g = grid(hs, ws, (v, u) => { const ph = ps + u * pl, th = ts + v * tl; return [-r * Math.cos(ph) * Math.sin(th), r * Math.cos(th), r * Math.sin(ph) * Math.sin(th)]; }); return finish(g); };
T.CylinderGeometry = function (rt, rb, h, seg = 10) { seg = Math.max(5, Math.min(seg, 12)); const g = grid(1, seg, (v, u) => { const a = u * Math.PI * 2, r = rt + (rb - rt) * v; return [r * Math.sin(a), h / 2 - v * h, r * Math.cos(a)]; });
  const n = g.p.length / 3; g.p.push(0, h / 2, 0, 0, -h / 2, 0); for (let c = 0; c < seg; c++) { g.i.push(n, c, c + 1); g.i.push(n + 1, seg + 1 + c + 1, seg + 1 + c); } return finish(g); };
T.ConeGeometry = function (r, h, seg = 8) { return T.CylinderGeometry(0.001, r, h, seg); };
T.PlaneGeometry = function (w, h) { const g = new Geo(); g.p = [-w / 2, -h / 2, 0, w / 2, -h / 2, 0, w / 2, h / 2, 0, -w / 2, h / 2, 0]; g.i = [0, 1, 2, 0, 2, 3]; g.uv = [0, 1, 1, 1, 1, 0, 0, 0]; g.flat = 1; return g; };
T.CircleGeometry = function (r, seg = 24) { const g = new Geo(); g.p.push(0, 0, 0); for (let k = 0; k <= seg; k++) { const a = k / seg * Math.PI * 2; g.p.push(r * Math.cos(a), r * Math.sin(a), 0); } for (let k = 1; k <= seg; k++) g.i.push(0, k, k + 1); g.flat = 1; return g; };
T.RingGeometry = function (ri, ro, seg = 24) { const g = new Geo(); for (let k = 0; k <= seg; k++) { const a = k / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); g.p.push(ri * c, ri * s, 0, ro * c, ro * s, 0); } for (let k = 0; k < seg; k++) { const a = k * 2; g.i.push(a, a + 1, a + 3, a, a + 3, a + 2); } g.flat = 1; return g; };
T.TorusGeometry = function (R, r, rs = 6, ts = 12) { return finish(grid(rs, ts, (v, u) => { const a = u * Math.PI * 2, b = v * Math.PI * 2; return [(R + r * Math.cos(b)) * Math.cos(a), (R + r * Math.cos(b)) * Math.sin(a), r * Math.sin(b)]; })); };
T.OctahedronGeometry = function (r) { const g = new Geo(); g.p = [r, 0, 0, -r, 0, 0, 0, r, 0, 0, -r, 0, 0, 0, r, 0, 0, -r]; g.i = [0, 2, 4, 4, 2, 1, 1, 2, 5, 5, 2, 0, 0, 4, 3, 4, 1, 3, 1, 5, 3, 5, 0, 3]; return finish(g); };
T.DodecahedronGeometry = function (r) { return T.SphereGeometry(r, 6, 4); };
T.BufferGeometry = class { constructor() { this.attributes = {}; } setAttribute(n, a) { this.attributes[n] = a; } };
T.BufferAttribute = class { constructor(a, n) { this.array = a; this.itemSize = n; } };
T.InstancedBufferAttribute = T.BufferAttribute;
const mk = (extra) => function (o = {}) { Object.assign(this, { color: new Color(1, 1, 1), opacity: 1, transparent: false, side: 0, map: null, emissive: new Color(0, 0, 0), emissiveIntensity: 1 }, extra, o); if (typeof this.color === 'number' || typeof this.color === 'string') this.color = new Color(this.color); if (!this.color.isColor) this.color = new Color(1, 1, 1);
  if (typeof this.emissive === 'number') this.emissive = new Color(this.emissive); };
T.MeshStandardMaterial = mk({ lit: 1 }); T.MeshBasicMaterial = mk({ lit: 0 }); T.SpriteMaterial = mk({ lit: 0 }); T.PointsMaterial = mk({ size: 1, vertexColors: false });
T.MeshLambertMaterial = T.MeshStandardMaterial; T.MeshPhongMaterial = T.MeshStandardMaterial;
T.FrontSide = 0; T.BackSide = 1; T.DoubleSide = 2; T.RepeatWrapping = 1000; T.PCFSoftShadowMap = 2; T.ACESFilmicToneMapping = 4; T.sRGBEncoding = 3001;
T.CanvasTexture = class { constructor(c) { this.image = c; this.repeat = new V(1, 1); } };
T.Mesh = class extends Obj { constructor(g, m) { super(); this.geometry = g; this.material = m; this.isMesh = 1; } };
T.InstancedMesh = class extends Obj { constructor(g, m, n) { super(); this.geometry = g; this.material = m; this.count = n; this.isMesh = 1; this.inst = []; this.instanceMatrix = { needsUpdate: false }; this.colors = []; }
  setMatrixAt(i, m) { this.inst[i] = Float64Array.from(m.matrix ? m.matrix : m); } setColorAt(i, c) { this.colors[i] = c.clone(); } };
T.Sprite = class extends Obj { constructor(m) { super(); this.material = m; this.isSprite = 1; } };
T.Points = class extends Obj { constructor(g, m) { super(); this.geometry = g; this.material = m; this.isPoints = 1; } };
T.FogExp2 = class { constructor(c, d) { this.color = c; this.density = d; } };
T.HemisphereLight = class extends Obj { constructor(s, g, i) { super(); this.color = new Color(s); this.ground = new Color(g); this.intensity = i; this.isHemi = 1; } };
T.DirectionalLight = class extends Obj { constructor(c, i) { super(); this.color = new Color(c); this.intensity = i; this.target = new Obj(); this.shadow = { mapSize: new V(), camera: {} }; this.isDir = 1; } };
T.PointLight = class extends Obj { constructor(c, i) { super(); this.intensity = i; } };
T.PerspectiveCamera = class extends Obj { constructor(f, a) { super(); this.fov = f; this.aspect = a; this._look = new V(0, 0, 0); } updateProjectionMatrix() {} lookAt(x, y, z) { this._look = x.x !== undefined ? x : new V(x, y, z); } };
T.Clock = class { constructor() { this.elapsedTime = 0; } getDelta() { this.elapsedTime += .016; return .016; } };
T.WebGLRenderer = class { constructor() { this.domElement = document.createElement('canvas'); this.shadowMap = {}; this.W = 300; this.H = 150; this.last = 0; }
  setPixelRatio() {} setSize(w, h) { this.W = this.domElement.width = w; this.H = this.domElement.height = h; this.domElement.style.width = w + 'px'; this.domElement.style.height = h + 'px'; }
  render(scene, cam) { const now = performance.now(); if (now - this.last < (window.__fast ? 0 : 400)) return; this.last = now; window.__frames = (window.__frames || 0) + 1; draw(this, scene, cam); } };
const avg = t => { if (t._avg) return t._avg; const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d'); try { g.drawImage(t.image, 0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data; t._avg = [d[0] / 255, d[1] / 255, d[2] / 255]; } catch { t._avg = [.5, .5, .5]; } return t._avg; };
function draw(R, scene, cam) {
  const W = R.W, H = R.H, g = R.domElement.getContext('2d'); scene.updateWorld(null); cam.updateWorld(null);
  const f = H / 2 / Math.tan(cam.fov * Math.PI / 360), ex = cam.position.x, ey = cam.position.y, ez = cam.position.z, L = cam._look;
  let fz = [L.x - ex, L.y - ey, L.z - ez]; let n = Math.hypot(...fz) || 1; fz = fz.map(v => v / n); let rx = [fz[2] * 0 - fz[1] * 0, 0, 0]; rx = [-fz[2], 0, fz[0]]; n = Math.hypot(...rx) || 1; rx = rx.map(v => v / n);
  const up = [rx[1] * fz[2] - rx[2] * fz[1], rx[2] * fz[0] - rx[0] * fz[2], rx[0] * fz[1] - rx[1] * fz[0]];
  const view = (x, y, z) => { x -= ex; y -= ey; z -= ez; return [x * rx[0] + y * rx[1] + z * rx[2], x * up[0] + y * up[1] + z * up[2], x * fz[0] + y * fz[1] + z * fz[2]]; };
  let hemi = null, sun = null, fog = scene.fog, sky = null; const all = [], walk = o => { if (!o.visible) return; all.push(o); o.children.forEach(walk); }; walk(scene);
  all.forEach(o => { if (o.isHemi) hemi = o; if (o.isDir) sun = o; if (o.isMesh && o.material && o.material.side === 1 && o.material.map) sky = o.material.map; });
  let sd = [0, 1, 0]; if (sun) { sd = [sun.matrixWorld[12] - sun.target.matrixWorld[12], sun.matrixWorld[13] - sun.target.matrixWorld[13], sun.matrixWorld[14] - sun.target.matrixWorld[14]]; const q = Math.hypot(...sd) || 1; sd = sd.map(v => v / q); }
  if (sky) g.drawImage(sky.image, 0, 0, sky.image.width, sky.image.height, 0, 0, W, H); else { g.fillStyle = '#222'; g.fillRect(0, 0, W, H); }
  const tris = [], sprites = [], pts = [];
  const light = (nx, ny, nz, mat, inst) => { const c = inst || mat.color; let k = 1;
    if (mat.lit) { const hi = hemi ? hemi.intensity : .6, sk = hemi ? hemi.color : { r: 1, g: 1, b: 1 }, gr = hemi ? hemi.ground : { r: .3, g: .3, b: .3 }, t = ny * .5 + .5, lam = Math.max(0, nx * sd[0] + ny * sd[1] + nz * sd[2]) * (sun ? sun.intensity : 0);
      const r = c.r * ((gr.r + (sk.r - gr.r) * t) * hi + lam * (sun ? sun.color.r : 1)) * .85 + mat.emissive.r * mat.emissiveIntensity, gg = c.g * ((gr.g + (sk.g - gr.g) * t) * hi + lam * (sun ? sun.color.g : 1)) * .85 + mat.emissive.g * mat.emissiveIntensity, b = c.b * ((gr.b + (sk.b - gr.b) * t) * hi + lam * (sun ? sun.color.b : 1)) * .85 + mat.emissive.b * mat.emissiveIntensity; return [r, gg, b]; }
    return [c.r, c.g, c.b]; };
  const addTris = (o, wm, inst, ic) => { const geo = o.geometry, mat = o.material; if (!geo.p || !mat) return; if (mat.side === 1 && mat.map) return; let col = mat.color, av = null; if (mat.map && !(geo.uv && mat.map.repeat.x <= 1.01)) { const a = avg(mat.map); col = { r: col.r * a[0], g: col.g * a[1], b: col.b * a[2] }; }
    const m = { ...mat, color: col, lit: mat.lit, emissive: mat.emissive, emissiveIntensity: mat.emissiveIntensity }; const P = geo.p, nv = P.length / 3, w = new Float64Array(nv * 3);
    for (let k = 0; k < nv; k++) { const x = P[k * 3], y = P[k * 3 + 1], z = P[k * 3 + 2]; w[k * 3] = wm[0] * x + wm[4] * y + wm[8] * z + wm[12]; w[k * 3 + 1] = wm[1] * x + wm[5] * y + wm[9] * z + wm[13]; w[k * 3 + 2] = wm[2] * x + wm[6] * y + wm[10] * z + wm[14]; }
    for (let t = 0; t < geo.i.length; t += 3) { const ia = geo.i[t], ib = geo.i[t + 1], ic2 = geo.i[t + 2], A = [w[ia * 3], w[ia * 3 + 1], w[ia * 3 + 2]], B = [w[ib * 3], w[ib * 3 + 1], w[ib * 3 + 2]], C = [w[ic2 * 3], w[ic2 * 3 + 1], w[ic2 * 3 + 2]];
      let nx = (B[1] - A[1]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[1] - A[1]), ny = (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]), nz = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); const q = Math.hypot(nx, ny, nz) || 1; nx /= q; ny /= q; nz /= q;
      const cx = (A[0] + B[0] + C[0]) / 3 - ex, cy = (A[1] + B[1] + C[1]) / 3 - ey, cz = (A[2] + B[2] + C[2]) / 3 - ez, facing = nx * cx + ny * cy + nz * cz;
      if (mat.side === 0 && facing > 0) continue; if (mat.side !== 0 && facing > 0) { nx = -nx; ny = -ny; nz = -nz; }
      const a = view(...A), b = view(...B), c = view(...C); if (a[2] < .3 || b[2] < .3 || c[2] < .3) continue; const dep = (a[2] + b[2] + c[2]) / 3;
      let rgb = light(nx, ny, nz, m, ic); if (fog) { const fd = 1 - Math.exp(-Math.pow(fog.density * dep, 2)); rgb = rgb.map((v, i) => v + ((i === 0 ? fog.color.r : i === 1 ? fog.color.g : fog.color.b) - v) * fd); }
      const sp = v => [W / 2 + v[0] / v[2] * f, H / 2 - v[1] / v[2] * f]; tris.push({ d: dep, p: [sp(a), sp(b), sp(c)], c: rgb, a: mat.transparent ? mat.opacity : 1, map: geo.uv && mat.map && mat.map.repeat.x <= 1.01 ? mat.map : null, uv: geo.uv ? [geo.uv[ia * 2], geo.uv[ia * 2 + 1], geo.uv[ib * 2], geo.uv[ib * 2 + 1], geo.uv[ic2 * 2], geo.uv[ic2 * 2 + 1]] : null, tint: col }); } };
  all.forEach(o => {
    if (o.isMesh && o.inst) { o.inst.forEach((im, i) => { if (!im || i >= o.count) return; const wm = M.mul(o.matrixWorld, im); const oo = { geometry: o.geometry, material: o.material }; addTris(oo, wm, null, o.colors[i]); }); }
    else if (o.isMesh) addTris(o, o.matrixWorld);
    else if (o.isSprite && o.material.map) { const v = view(o.matrixWorld[12], o.matrixWorld[13], o.matrixWorld[14]); if (v[2] > .3) sprites.push({ d: v[2], x: W / 2 + v[0] / v[2] * f, y: H / 2 - v[1] / v[2] * f, w: o.matrixWorld[0] !== undefined ? Math.hypot(o.matrixWorld[0], o.matrixWorld[1], o.matrixWorld[2]) * f / v[2] : 1, h: Math.hypot(o.matrixWorld[4], o.matrixWorld[5], o.matrixWorld[6]) * f / v[2], m: o.material }); }
    else if (o.isPoints) { const a = o.geometry.attributes, p = a.position.array, cl = a.color && o.material.vertexColors ? a.color.array : null; for (let k = 0; k < p.length / 3; k++) { if (p[k * 3 + 1] < -50) continue; const v = view(p[k * 3] + o.matrixWorld[12], p[k * 3 + 1] + o.matrixWorld[13], p[k * 3 + 2] + o.matrixWorld[14]); if (v[2] < .3) continue; pts.push({ d: v[2], x: W / 2 + v[0] / v[2] * f, y: H / 2 - v[1] / v[2] * f, s: Math.max(1.5, o.material.size * f / v[2]), c: cl ? [cl[k * 3], cl[k * 3 + 1], cl[k * 3 + 2]] : [o.material.color.r, o.material.color.g, o.material.color.b], a: o.material.opacity }); } } });
  const items = [...tris.map(t => ({ d: t.d, t })), ...sprites.map(s => ({ d: s.d - .01, s })), ...pts.map(p => ({ d: p.d, p }))].sort((a, b) => b.d - a.d);
  const css = c => 'rgb(' + c.map(v => Math.round(Math.max(0, Math.min(1, v)) * 255)).join(',') + ')';
  for (const it of items) {
    if (it.t) { const t = it.t, [p0, p1, p2] = t.p; g.globalAlpha = t.a; g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); g.lineTo(p2[0], p2[1]); g.closePath();
      if (t.map && t.uv) { g.save(); g.clip(); const im = t.map.image, iw = im.width, ih = im.height, [u0, v0, u1, v1, u2, v2] = t.uv, x0 = u0 * iw, y0 = v0 * ih, x1 = u1 * iw, y1 = v1 * ih, x2 = u2 * iw, y2 = v2 * ih;
        const dd = x0 * (y1 - y2) + x1 * (y2 - y0) + x2 * (y0 - y1); if (Math.abs(dd) > 1e-6) { const a = (p0[0] * (y1 - y2) + p1[0] * (y2 - y0) + p2[0] * (y0 - y1)) / dd, b = (p0[1] * (y1 - y2) + p1[1] * (y2 - y0) + p2[1] * (y0 - y1)) / dd, c = (p0[0] * (x2 - x1) + p1[0] * (x0 - x2) + p2[0] * (x1 - x0)) / dd, d = (p0[1] * (x2 - x1) + p1[1] * (x0 - x2) + p2[1] * (x1 - x0)) / dd, e = (p0[0] * (x1 * y2 - x2 * y1) + p1[0] * (x2 * y0 - x0 * y2) + p2[0] * (x0 * y1 - x1 * y0)) / dd, ff = (p0[1] * (x1 * y2 - x2 * y1) + p1[1] * (x2 * y0 - x0 * y2) + p2[1] * (x0 * y1 - x1 * y0)) / dd; g.transform(a, b, c, d, e, ff); g.drawImage(im, 0, 0); } g.restore(); }
      else { g.fillStyle = css(t.c); g.fill(); g.strokeStyle = css(t.c); g.lineWidth = .7; g.stroke(); } g.globalAlpha = 1; }
    else if (it.s) { const s = it.s, im = s.m.map.image; g.globalAlpha = s.m.opacity; g.drawImage(im, s.x - s.w / 2, s.y - s.h / 2, s.w, s.h); g.globalAlpha = 1; }
    else { const p = it.p; g.globalAlpha = p.a; g.fillStyle = css(p.c); g.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); g.globalAlpha = 1; } }
}
})();
