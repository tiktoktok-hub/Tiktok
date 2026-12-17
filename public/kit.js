/* Halay Studio - ortak 3B arac seti (HK). index.html#vs-i-e / #rc-i-e icin sahne, gokyuzu, isik, insan, tribun, projektor, parcacik. */
(() => {
if (!/^(vs|rc)-\d+-\d+$/.test(location.hash.slice(1))) return;
const S = Studio, $ = s => document.querySelector(s), H = location.hash.slice(1).split('-'), mode = H[0], E = ENV[+H[2] || 0] || ENV[0], LST = mode === 'vs' ? VS : RC, TH = LST[+H[1] || 0] || LST[0];
const K = window.HK = { S, $, mode, E, TH, hi: +H[1] || 0, A: {}, R: {}, t: 0, exc: .3, msgT: 0, win: null, fx: 0, crowds: [], upd: () => {}, reset: () => {}, shots: [] };
K.rnd = a => a[Math.random() * a.length | 0]; K.hue = s => [...s].reduce((a, c) => a + c.charCodeAt(0) * 7, 0) % 360; K.R2 = (a, b) => a + Math.random() * (b - a);
const night = !!E.lights, dull = E.fog > .02;
K.night = night;
/* ---- renderer / sahne / kamera ---- */
const ren = K.ren = new THREE.WebGLRenderer({ antialias: !S.lite }); ren.setPixelRatio(Math.min(devicePixelRatio, S.lite ? 1 : 2)); S.watch(ren);
ren.shadowMap.enabled = !S.lite; ren.shadowMap.type = THREE.PCFSoftShadowMap; ren.toneMapping = THREE.ACESFilmicToneMapping; ren.outputEncoding = THREE.sRGBEncoding; document.body.prepend(ren.domElement);
const scene = K.scene = new THREE.Scene(), cam = K.cam = new THREE.PerspectiveCamera(50, 1, .1, 600), sky = new THREE.Color(E.sky); scene.fog = new THREE.FogExp2(sky, E.fog);
const size = () => { ren.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }; size(); addEventListener('resize', size);
/* ---- yardimcilar: malzeme ve parcalar ---- */
const mat = K.mat = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .7 }, o || {}));
K.glow = (c, i = 1) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: .4 });
const mk = K.mk = (geo, m, x = 0, y = 0, z = 0, p, sh = 1) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); if (sh) o.castShadow = o.receiveShadow = true; (p || scene).add(o); return o; };
K.box = (w, h, d, m, x, y, z, p) => mk(new THREE.BoxGeometry(w, h, d), m, x, y, z, p);
K.cyl = (rt, rb, h, m, x, y, z, p, sg = 12) => mk(new THREE.CylinderGeometry(rt, rb, h, sg), m, x, y, z, p);
K.sph = (r, m, x, y, z, p, sx = 1, sy = 1, sz = 1) => { const o = mk(new THREE.SphereGeometry(r, 14, 10), m, x, y, z, p); o.scale.set(sx, sy, sz); return o; };
K.cone = (r, h, m, x, y, z, p, sg = 10) => mk(new THREE.ConeGeometry(r, h, sg), m, x, y, z, p);
K.grp = (x = 0, y = 0, z = 0, p) => { const g = new THREE.Group(); g.position.set(x, y, z); (p || scene).add(g); return g; };
const tex = (w, h, fn, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; };
K.tex = tex;
/* gokyuzu: gradyan kubbe + gunes/ay + bulutlar + yildizlar */
{ scene.add(new THREE.Mesh(new THREE.SphereGeometry(400, 16, 16), new THREE.MeshBasicMaterial({ map: tex(2, 128, (g) => { const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#' + sky.clone().multiplyScalar(night ? .35 : .55).getHexString()); gr.addColorStop(.55, '#' + sky.getHexString()); gr.addColorStop(1, '#' + sky.clone().lerp(new THREE.Color(1, 1, 1), night ? .12 : .4).getHexString()); g.fillStyle = gr; g.fillRect(0, 0, 2, 128); }), side: THREE.BackSide, fog: false })));
  const spr = (c, w, h, x, y, z, o = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(128, 128, c), transparent: true, opacity: o, fog: false, depthWrite: false })); s.scale.set(w, h, 1); s.position.set(x, y, z); scene.add(s); return s; };
  K.spr = spr;
  if (!dull) spr((g) => { const r = g.createRadialGradient(64, 64, 4, 64, 64, 64); const c = night ? '230,235,255' : '255,235,190'; r.addColorStop(0, 'rgba(' + c + ',1)'); r.addColorStop(.25, 'rgba(' + c + ',.9)'); r.addColorStop(.3, 'rgba(' + c + ',.25)'); r.addColorStop(1, 'rgba(' + c + ',0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }, night ? 40 : 90, night ? 40 : 90, -120, 70, -260, 1);
  const cl = (g) => { for (let i = 0; i < 9; i++) { const x = 20 + i * 11, y = 70 + Math.sin(i * 1.7) * 10, r = 18 + (i % 3) * 7, gr = g.createRadialGradient(x, y, 2, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); } };
  K.clouds = []; if (!night) for (let i = 0; i < (dull ? 5 : 9); i++) { const s = spr(cl, 120 + Math.random() * 90, 60 + Math.random() * 30, -260 + i * 70 + Math.random() * 40, 55 + Math.random() * 40, -230 - Math.random() * 60, dull ? .85 : .75); if (dull) s.material.color.setHex(0x8a949c); K.clouds.push(s); }
  if (night) { const n = S.lite ? 160 : 450, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = 250 + Math.random() * 30, y = 30 + Math.random() * 190; p.set([Math.cos(a) * r * (Math.random() < .5 ? -1 : 1), y, -Math.abs(Math.sin(a)) * r - 20], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); scene.add(Object.assign(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.3, fog: false })), { frustumCulled: false })); } }
/* ---- isiklar ---- */
scene.add(new THREE.HemisphereLight(E.sun, 0x223322, E.hi));
const sun = K.sun = new THREE.DirectionalLight(E.sun, E.si); sun.position.set(-18, 30, 14); sun.castShadow = !S.lite; sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 100 }); scene.add(sun, sun.target);
const L1 = K.L1 = new THREE.PointLight(E.neon ? 0xff2ad4 : 0xfff0d0, E.lights ? 1.4 : 0, 90), L2 = K.L2 = new THREE.PointLight(E.neon ? 0x20e0ff : 0xfff0d0, E.lights ? 1.4 : 0, 90); scene.add(L1, L2);
/* ---- zemin ---- */
K.gnd = (w, d, cx, cz, fn, rough = .9, rep) => { const t = tex(256, 256, fn, rep || [w / 10, d / 10]); const f = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: t, color: new THREE.Color().setScalar(E.gr), roughness: rough })); f.rotation.x = -Math.PI / 2; f.position.set(cx || 0, 0, cz || 0); f.receiveShadow = true; scene.add(f); return f; };
K.noise = (g, n, a = .05) => { for (let i = 0; i < n; i++) { g.fillStyle = 'rgba(' + (Math.random() < .5 ? '255,255,255' : '0,0,0') + ',' + a + ')'; g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); } };
K.flat = (c1, c2) => (g, w, h) => { g.fillStyle = c1; g.fillRect(0, 0, w, h); if (c2) { g.fillStyle = c2; g.fillRect(0, 0, w / 2, h); } K.noise(g, 700); };
const out = K.gnd(900, 900, 0, 0, K.flat('#3b4a3a', '#42533f'), .95, [90, 90]); out.position.y = -.05;
/* ---- insan ---- */
const SKIN = [0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0xffdbac], HAIR = [0x1a1a1a, 0x3b2a1a, 0x6b4a2b, 0xc9a227, 0x2a2a2a, 0x8a3a1a];
K.person = (col, o = {}) => {
  const g = new THREE.Group(), sk = mat(o.skin ?? K.rnd(SKIN), { roughness: o.oil ? .15 : .8, metalness: o.oil ? .3 : 0 }), ad = (geo, m, x, y, z, p) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.castShadow = true; (p || g).add(q); return q; };
  const top = mat(col, { roughness: .55 }), pants = mat(o.pants ?? o.shorts ?? 0x20242e), lc = o.pants != null ? pants : sk;
  const torso = ad(new THREE.BoxGeometry(.66, .8, .38), top, 0, 1.3, 0); if (o.stripe != null) ad(new THREE.BoxGeometry(.68, .15, .4), mat(o.stripe), 0, 1.28, 0);
  ad(new THREE.BoxGeometry(.64, .3, .38), pants, 0, .88, 0); const head = ad(new THREE.SphereGeometry(.27, 12, 10), sk, 0, 1.98, 0);
  if (!o.bald) ad(new THREE.SphereGeometry(.285, 12, 8, 0, 6.3, 0, 1.4), mat(o.hair ?? K.rnd(HAIR)), 0, 2.02, -.01);
  const legs = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * .17, .78, 0); g.add(p); ad(new THREE.CylinderGeometry(.115, .1, .72, 8), lc, 0, -.36, 0, p); ad(new THREE.BoxGeometry(.2, .13, .36), mat(o.shoe ?? 0xf0f0f0), 0, -.75, .05, p); return p; });
  const arms = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * .44, 1.62, 0); g.add(p); ad(new THREE.CylinderGeometry(.09, .08, .66, 8), o.sleeve != null ? mat(o.sleeve) : sk, 0, -.31, 0, p); ad(new THREE.SphereGeometry(.1, 8, 6), o.glove != null ? mat(o.glove) : sk, 0, -.66, 0, p).scale.setScalar(o.glove != null ? 1.5 : 1); return p; });
  g.scale.setScalar((o.sc || 1) * (.96 + Math.random() * .1)); return { g, legs, arms, head, torso };
};
/* yuruyus/kosu animasyonu */
K.walk = (p, ph, run) => { p.legs[0].rotation.x = Math.sin(ph) * .8 * run; p.legs[1].rotation.x = -Math.sin(ph) * .8 * run; p.arms[0].rotation.x = -Math.sin(ph) * .7 * run; p.arms[1].rotation.x = Math.sin(ph) * .7 * run; };
/* ---- parcacik ---- */
const NP = 900, pp = new Float32Array(NP * 3).fill(-100), pv = new Float32Array(NP * 3), pc = new Float32Array(NP * 3), pl = new Float32Array(NP), pg = new THREE.BufferGeometry(); let pi = 0;
pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('color', new THREE.BufferAttribute(pc, 3));
scene.add(Object.assign(new THREE.Points(pg, new THREE.PointsMaterial({ size: .28, vertexColors: true, transparent: true, depthWrite: false })), { frustumCulled: false }));
K.burst = (x, y, z, n, pw, pal) => { for (let k = 0; k < n; k++) { const i = pi++ % NP, a = Math.random() * 6.283, u = Math.random() * 2 - 1, s = pw * (.4 + Math.random()), r = Math.sqrt(1 - u * u), c = pal ? new THREE.Color(K.rnd(pal)) : new THREE.Color().setHSL(Math.random(), 1, .6);
  pp.set([x, y, z], i * 3); pv.set([Math.cos(a) * r * s, u * s + pw * .6, Math.sin(a) * r * s], i * 3); pc.set([c.r, c.g, c.b], i * 3); pl[i] = 1.4 + Math.random() * 1.2; } };
K.partTick = dt => { for (let i = 0; i < NP; i++) if (pl[i] > 0) { pl[i] -= dt; pv[i * 3 + 1] -= 12 * dt; pp[i * 3] += pv[i * 3] * dt; pp[i * 3 + 1] += pv[i * 3 + 1] * dt; pp[i * 3 + 2] += pv[i * 3 + 2] * dt; if (pp[i * 3 + 1] < 0) { pp[i * 3 + 1] = 0; pv[i * 3 + 1] *= -.3; } if (pl[i] <= 0) pp[i * 3 + 1] = -100; } pg.attributes.position.needsUpdate = pg.attributes.color.needsUpdate = true; };
/* hava durumu */
const NR = S.lite ? 300 : 900; let pr = null;
if (E.rain || E.snow) { const a = new Float32Array(NR * 3); for (let i = 0; i < NR; i++) a.set([Math.random() * 70 - 35, Math.random() * 30, Math.random() * 70 - 35], i * 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
  pr = new THREE.Points(g, new THREE.PointsMaterial({ color: E.rain ? 0xaaccff : 0xffffff, size: E.rain ? .1 : .2, transparent: true, opacity: .75 })); pr.frustumCulled = false; pr.userData.a = a; scene.add(pr); }
K.weather = dt => { if (!pr) return; const a = pr.userData.a, v = E.rain ? 35 : 3; for (let i = 0; i < NR; i++) { a[i * 3 + 1] -= v * dt; if (a[i * 3 + 1] < 0) a[i * 3 + 1] = 30; if (E.snow) a[i * 3] += Math.sin(K.t + i) * dt; } pr.geometry.attributes.position.needsUpdate = true; pr.position.set(cam.position.x, 0, cam.position.z * .3); };
/* ---- tribun: kademeli basamaklar + seyirciler ---- */
const dum = new THREE.Object3D(), PAL = [0xd9534f, 0x4f8ad9, 0xe8c547, 0x58b368, 0xb36ad9, 0xe88a3a, 0xeeeeee, 0x4fc3c3];
K.stands = (x0, x1, zb, side, rows, o = {}) => {
  const sp = o.sp || 1.1, cols = Math.floor((x1 - x0) / sp), n = cols * rows, bm = new THREE.InstancedMesh(new THREE.BoxGeometry(.5, .75, .36), mat(0xffffff), n), hm = new THREE.InstancedMesh(new THREE.SphereGeometry(.17, 8, 6), mat(0xffffff), n), inf = [], c = new THREE.Color(), rh = o.rh || .7, rd = o.rd || 1.15;
  for (let r = 0; r < rows; r++) { const z = side * (zb + r * rd), y = rh * (r + 1); K.box(x1 - x0 + 2, y, rd, mat(r % 2 ? 0x59596b : 0x4a4a5c), (x0 + x1) / 2, y / 2, z);
    for (let k = 0; k < cols; k++) { const i = inf.length; inf.push([x0 + k * sp + sp / 2 + (Math.random() - .5) * .3, y + .5, z, Math.random() * 6.3]);
      bm.setColorAt(i, c.setHex(Math.random() < (o.team ? .45 : .2) && o.team ? K.rnd(o.team) : K.rnd(PAL)).multiplyScalar(.85)); hm.setColorAt(i, c.setHex(K.rnd(SKIN))); } }
  const back = K.box(x1 - x0 + 2, rh * rows + 3, .6, mat(0x2d2d3a), (x0 + x1) / 2, (rh * rows + 3) / 2, side * (zb + rows * rd + .4)); if (o.roof) K.box(x1 - x0 + 4, .25, rd * rows + 1.5, mat(0x3a3a48), (x0 + x1) / 2, rh * rows + 3.2, side * (zb + rows * rd / 2));
  bm.frustumCulled = hm.frustumCulled = false; scene.add(bm, hm);
  K.crowds.push(tt => { inf.forEach((p, j) => { const y = p[1] + Math.abs(Math.sin(tt * 4 + p[3] + p[0] * .5)) * K.exc * .5; dum.position.set(p[0], y, p[2]); dum.updateMatrix(); bm.setMatrixAt(j, dum.matrix); dum.position.y = y + .56; dum.updateMatrix(); hm.setMatrixAt(j, dum.matrix); }); bm.instanceMatrix.needsUpdate = hm.instanceMatrix.needsUpdate = true; });
};
/* projektor kuleleri */
K.towers = (list, h = 13) => list.forEach(([x, z]) => { const g = K.grp(x, 0, z); K.cyl(.22, .32, h, mat(0x8a8f99, { metalness: .5 }), 0, h / 2, 0, g, 8); const hd = K.box(3.2, 1.8, .5, K.glow(0xfff4d0, night ? 2.2 : .6), 0, h + .6, 0, g); hd.rotation.y = Math.atan2(-x, -z) + Math.PI; hd.rotation.x = .25;
  if (night) { const s = K.spr(gc => { const r = gc.createRadialGradient(64, 64, 2, 64, 64, 64); r.addColorStop(0, 'rgba(255,244,210,.95)'); r.addColorStop(1, 'rgba(255,244,210,0)'); gc.fillStyle = r; gc.fillRect(0, 0, 128, 128); }, 9, 9, x, h + .6, z, .8); } });
/* reklam panolari */
K.ads = (x0, x1, z, side, h = 1) => { const n = Math.floor((x1 - x0) / 4), cols = [0xe63946, 0x1d3557, 0xffb703, 0x2a9d8f, 0xf1faee, 0x6a4c93]; for (let i = 0; i < n; i++) K.box(3.8, h, .2, K.glow(cols[i % 6], .35), x0 + 2 + i * 4, h / 2, z * side); };
/* skor tabelasi */
K.board = (x, y, z, w, h, ry = 0) => { const c = document.createElement('canvas'); c.width = 512; c.height = 160; const t = new THREE.CanvasTexture(c); const m = mk(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, fog: false }), x, y, z, null, 0); m.rotation.y = ry; K.box(w + .5, h + .5, .3, mat(0x15151c), x, y, z + (ry ? 0 : -.2) , null); K.bc = c; K.bt = t; K.bm = m; return m; };
K.drawBoard = (T, sc, extra) => { const c = K.bc; if (!c) return; const g = c.getContext('2d'); g.fillStyle = '#0b0f1a'; g.fillRect(0, 0, 512, 160); g.textAlign = 'center'; g.font = 'bold 38px system-ui,sans-serif';
  g.fillStyle = T[0].h; g.fillText(T[0].n.toUpperCase(), 100, 52); g.fillStyle = T[1].h; g.fillText(T[1].n.toUpperCase(), 412, 52); g.fillStyle = '#fff'; g.font = 'bold 92px system-ui,sans-serif'; g.fillText(sc[0] + ' : ' + sc[1], 256, 128); if (extra) { g.font = '600 20px system-ui'; g.fillStyle = '#ffb703'; g.fillText(extra, 256, 24); } K.bt.needsUpdate = true; };
/* HP cubugu (3B sprite) */
K.hpbar = (w = 5, col = '#4cd964') => { const c = document.createElement('canvas'); c.width = 128; c.height = 20; const t = new THREE.CanvasTexture(c), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false })); s.scale.set(w, w * 20 / 128, 1);
  s.renderOrder = 5; s.set = v => { const g = c.getContext('2d'); g.clearRect(0, 0, 128, 20); g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, 0, 128, 20); g.fillStyle = v > .5 ? col : v > .25 ? '#ffb703' : '#ff3b30'; g.fillRect(3, 3, Math.max(0, 122 * v), 14); g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(1, 1, 126, 18); t.needsUpdate = true; }; s.set(1); return s; };
/* oyuncu etiketi (yarisci) */
K.lbl = (s, d, pfp) => { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'), sh = pfp ? 16 : 0; g.fillStyle = 'rgba(10,5,25,.72)'; g.fillRect(0, 0, 256, 64); g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = 'bold 26px system-ui,sans-serif'; g.fillText(s.length > 13 ? s.slice(0, 12) + '…' : s, 128 + sh, 28);
  g.fillStyle = '#ffb703'; g.font = 'bold 20px system-ui,sans-serif'; const w = g.measureText(String(d)).width; g.fillText(String(d), 139 + sh, 54); S.drawIco(g, 'gem', 128 - w / 2 - 12 + sh, 41, 20, '#7df9ff', 2.2);
  const tx = new THREE.CanvasTexture(c), sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthTest: false })); sp.renderOrder = 6; sp.scale.set(3.4, .85, 1); if (pfp) S.avImg(pfp, im => { S.drawAv(g, im, 7, 9, 46); tx.needsUpdate = true; }); return sp; };
/* HUD yardimcilari */
const feedEl = $('#feed'), msgEl = $('#msg');
K.feed = s => { const d = document.createElement('div'); d.className = 'glass'; d.innerHTML = s; feedEl.appendChild(d); while (feedEl.children.length > 5) feedEl.firstChild.remove(); setTimeout(() => d.remove(), 5000); };
K.say = (s, sec) => { msgEl.innerHTML = s; msgEl.style.opacity = 1; K.msgT = sec; msgEl.classList.remove('pop'); void msgEl.offsetWidth; msgEl.classList.add('pop'); };
K.CH = S.chart(); $('#ttl').innerHTML = S.ico(TH[TH.length - 1], 18) + ' ' + TH[0] + (mode === 'rc' ? ' Yarışı' : '') + ' · ' + E.n; S.intro(TH[0] + (mode === 'rc' ? ' Yarışı' : ''), TH[TH.length - 1], E.n);
const ico3 = S.sprite(TH[TH.length - 1], 6, '#ffffff'); ico3.position.set(0, 12, -20); scene.add(ico3); K.ico3 = ico3;
/* ===== ULTRA FX: sarsinti, agir cekim, fov vurusu, sok dalgasi, havai fisek, isik huzmesi, ucusan toz, ekran isigi, hiz cizgileri ===== */
{ const st = document.createElement('style'); st.textContent = '#fxo{position:fixed;inset:0;pointer-events:none;z-index:3;overflow:hidden}.fx-flash{position:absolute;inset:0;opacity:0;mix-blend-mode:screen}.fx-vig{position:absolute;inset:0;opacity:0;background:radial-gradient(circle,transparent 42%,rgba(0,0,0,.7));transition:opacity .5s}' +
  '.fx-speed{position:absolute;inset:-25%;opacity:0;transition:opacity .3s;background:repeating-conic-gradient(from 0deg at 50% 50%,rgba(255,255,255,0) 0 2.6deg,rgba(255,255,255,.26) 2.6deg 3.3deg);-webkit-mask:radial-gradient(circle at 50% 50%,transparent 34%,#000 80%);mask:radial-gradient(circle at 50% 50%,transparent 34%,#000 80%);animation:fxsp .5s linear infinite}@keyframes fxsp{0%{transform:rotate(0) scale(1)}100%{transform:rotate(3.3deg) scale(1.06)}}' +
  '#score.pop{animation:stPop .55s cubic-bezier(.2,1.6,.4,1)}@keyframes stPop{0%{scale:1.5}100%{scale:1}}#msg.pop{animation:stMsg .6s cubic-bezier(.2,1.7,.4,1)}@keyframes stMsg{0%{scale:.2;opacity:0}100%{scale:1;opacity:1}}#feed>div{animation:stSl .4s cubic-bezier(.2,1.3,.4,1) both}@keyframes stSl{0%{translate:-40px 0;opacity:0}100%{translate:0 0;opacity:1}}';
  document.head.appendChild(st); }
const fxo = document.createElement('div'); fxo.id = 'fxo'; fxo.innerHTML = '<div class="fx-flash"></div><div class="fx-vig"></div><div class="fx-speed"></div>'; document.body.appendChild(fxo);
const eFlash = fxo.children[0], eVig = fxo.children[1], eSpeed = fxo.children[2];
K.ts = 1; K.shake = 0; K.punchV = 0; K.fovAdd = 0; K.camHold = null; K.rdt = .016;
K.flash = (col, a = .5) => { eFlash.style.transition = 'none'; eFlash.style.background = col; eFlash.style.opacity = a; void eFlash.offsetWidth; eFlash.style.transition = 'opacity .7s'; eFlash.style.opacity = 0; };
K.vignette = ms => { eVig.style.opacity = 1; setTimeout(() => eVig.style.opacity = 0, ms || 1800); }; K.speed = v => { eSpeed.style.opacity = Math.max(0, Math.min(1, v)); };
K.popEl = el => { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); };
const rings = []; for (let i = 0; i < 8; i++) { const m = mk(new THREE.RingGeometry(.92, 1, 44), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }), 0, .12, 0, null, 0); m.rotation.x = -Math.PI / 2; m.visible = false; rings.push({ m, t: 9, R: 10 }); }
K.ring = (x, z, col, R = 12, y = .12) => { const r = rings.find(q => q.t >= 1) || rings[0]; r.t = 0; r.R = R; r.m.position.set(x, y, z); r.m.material.color.set(col); r.m.visible = true; };
const gl = []; for (let i = 0; i < 10; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(64, 64, g => { const r = g.createRadialGradient(32, 32, 1, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false, fog: false })); s.visible = false; scene.add(s); gl.push({ s, t: 9 }); }
K.glowAt = (x, y, z, col, sz = 16) => { const q = gl.find(g => g.t >= 1) || gl[0]; q.t = 0; q.sz = sz; q.s.position.set(x, y, z); q.s.material.color.set(col); q.s.visible = true; };
K.fireworks = (x, z, n = 10, span = 16) => { for (let i = 0; i < n; i++) setTimeout(() => { const px = x + (Math.random() - .5) * span, pz = z + (Math.random() - .5) * span, py = 9 + Math.random() * 10, c = K.rnd([0xff3b30, 0xffd23f, 0x2ecc71, 0x20e0ff, 0xb06bff, 0xff6bd6]); K.burst(px, py, pz, S.lite ? 60 : 120, 9, [c, 0xffffff, c]); K.glowAt(px, py, pz, c, 20); }, i * 170 + Math.random() * 90); };
K.goldRain = (x, z, n = 8) => { for (let i = 0; i < n; i++) setTimeout(() => K.burst(x + (Math.random() - .5) * 24, 15, z + (Math.random() - .5) * 14, 70, 2.5, [0xffd23f, 0xffe680, 0xffffff]), i * 160); };
K.mega = (dia, x, z, col = 0xffffff) => {
  if (dia >= 100) { K.ring(x, z, col, 10); K.shake = Math.max(K.shake, .2); }
  if (dia >= 300) { K.flash('#' + new THREE.Color(col).getHexString(), .3); K.punchV = Math.max(K.punchV, 4); K.ring(x, z, 0xffffff, 16); }
  if (dia >= 1000) { K.ts = .3; K.shake = Math.max(K.shake, .9); K.flash('#ffffff', .55); K.fireworks(x, z, 6, 18); K.ring(x, z, 0xffd23f, 26); S.sfx.play('cheer'); K.popEl($('#score')); }
  if (dia >= 5000) { K.fireworks(x, z, 16, 34); K.goldRain(x, z); K.ring(x, z, 0xff4d8d, 40); K.vignette(2600); K.punchV = 8; }
};
K.beams = () => { if (!K.night) return; const arr = [], cols = E.neon ? [0xff2ad4, 0x20e0ff, 0xff2ad4, 0x20e0ff] : [0xffffff, 0xffeec0, 0xffffff, 0xffeec0]; for (let i = 0; i < 4; i++) { const m = mk(new THREE.CylinderGeometry(.15, 3.4, 40, 14, 1, true), new THREE.MeshBasicMaterial({ color: cols[i], transparent: true, opacity: .1, side: THREE.DoubleSide, depthWrite: false }), (i < 2 ? -1 : 1) * 14, 20, (i % 2 ? 1 : -1) * 12, null, 0); arr.push(m); } K.beamsT = t => arr.forEach((m, i) => { m.rotation.z = Math.sin(t * .7 + i * 1.7) * .5 + (m.position.x > 0 ? .3 : -.3); m.rotation.x = Math.cos(t * .6 + i) * .5; }); };
K.motes = () => { if (E.rain || E.snow) return; const n = S.lite ? 40 : 110, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set([(Math.random() - .5) * 70, Math.random() * 14, (Math.random() - .5) * 50], i * 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = Object.assign(new THREE.Points(g, new THREE.PointsMaterial({ color: night ? (E.neon ? 0xff7ae6 : 0xd6ff7a) : 0xfff3c4, size: night ? .28 : .14, transparent: true, opacity: night ? .9 : .6, depthWrite: false })), { frustumCulled: false }); scene.add(m);
  K.motesT = (t, dt) => { for (let i = 0; i < n; i++) { p[i * 3] += Math.sin(t * .5 + i) * dt * .8; p[i * 3 + 1] += Math.cos(t * .7 + i * 2) * dt * .5; p[i * 3 + 2] += Math.sin(t * .4 + i * 3) * dt * .6; if (p[i * 3 + 1] < 0) p[i * 3 + 1] = 12; } g.attributes.position.needsUpdate = true; m.position.x = cam.position.x * .8; }; };
K.trail = (obj, col = '#ffffff', n = 14) => { const sp = [], pos = []; for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(32, 32, g => { const r = g.createRadialGradient(16, 16, 1, 16, 16, 16); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); }), color: col, transparent: true, depthWrite: false, opacity: 0 })); scene.add(s); sp.push(s); pos.push([0, -50, 0]); }
  return () => { pos.unshift([obj.position.x, obj.position.y, obj.position.z]); pos.pop(); sp.forEach((s, i) => { s.position.set(pos[i][0], pos[i][1], pos[i][2]); const f = 1 - i / n; s.material.opacity = f * .5; s.scale.set(1.4 * f + .2, 1.4 * f + .2, 1); }); }; };
K.loop = () => { const clk = new THREE.Clock(); (function L() { requestAnimationFrame(L); const rdt = Math.min(clk.getDelta(), .05); K.rdt = rdt; K.ts += (1 - K.ts) * Math.min(1, rdt * 1.3); const dt = rdt * K.ts; K.t += dt; K.exc += (.3 - K.exc) * dt * .5; K.upd(dt); K.crowds.forEach(f => f(K.t));
  L1.position.set(K.fx - 14, 16, 10); L2.position.set(K.fx + 14, 16, -10); K.weather(dt); K.partTick(dt); (K.clouds || []).forEach((c, i) => { c.position.x += dt * (1 + i * .1); if (c.position.x > 340) c.position.x = -340; });
  rings.forEach(r => { if (r.t < 1) { r.t += rdt * 1.2; const s = 1 + r.t * r.R; r.m.scale.set(s, s, 1); r.m.material.opacity = Math.max(0, 1 - r.t) * .9; } else r.m.visible = false; }); gl.forEach(q => { if (q.t < 1) { q.t += rdt * 1.6; q.s.scale.set(q.sz * (.4 + q.t), q.sz * (.4 + q.t), 1); q.s.material.opacity = 1 - q.t; } else q.s.visible = false; });
  if (K.beamsT) K.beamsT(K.t); if (K.motesT) K.motesT(K.t, dt); if (K.trails) K.trails.forEach(f => f());
  ico3.position.y = 12 + Math.sin(K.t * 2) * .6; K.msgT -= rdt; if (K.msgT <= 0) { msgEl.style.opacity = 0; if (K.win) { K.win = null; K.reset(); } }
  if (K.shake > .01) { cam.position.x += (Math.random() - .5) * K.shake * 1.2; cam.position.y += (Math.random() - .5) * K.shake; cam.position.z += (Math.random() - .5) * K.shake * 1.2; K.shake *= Math.pow(.04, rdt); }
  K.punchV *= Math.pow(.05, rdt); const fv = 50 + K.punchV + K.fovAdd; if (Math.abs(cam.fov - fv) > .05) { cam.fov = fv; cam.updateProjectionMatrix(); } ren.render(scene, cam); })(); };
})();
