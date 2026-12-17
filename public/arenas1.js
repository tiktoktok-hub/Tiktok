/* Karsilasma sahalari 1: saha, salon, buz, halat cekme, bowling, dart.  Her saha: {FW, tick(dt,st,t), cam(cm,w,st,t), hit(s,p), goal(s), reset()} dondurur */
(() => {
if (!window.HK) return;
const K = HK, { S, mat, box, cyl, sph, cone, mk, grp, scene, person, walk, glow, tex } = K, PI = Math.PI, A = K.A;
const L = (w, d, x, z, c = 0xffffff, y = .04) => box(w, .04, d, mat(c, { roughness: .5 }), x, y, z);
const ring = (r0, r1, x, z, c = 0xffffff) => { const m = mk(new THREE.RingGeometry(r0, r1, 40), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }), x, .05, z, null, 0); m.rotation.x = -PI / 2; return m; };
const netTex = () => tex(64, 32, (g, w, h) => { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1; for (let i = 0; i <= 16; i++) { g.beginPath(); g.moveTo(i * 4, 0); g.lineTo(i * 4, h); g.stroke(); } for (let j = 0; j <= 8; j++) { g.beginPath(); g.moveTo(0, j * 4); g.lineTo(w, j * 4); g.stroke(); } });
const netPlane = (w, h, x, y, z, ry = PI / 2, op = 1) => { const m = mk(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: netTex(), transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false }), x, y, z, null, 0); m.rotation.y = ry; return m; };
const tpal = X => [X.T[0].c, X.T[1].c];
/* kamera: dikey ekranda saha ekseni boyunca (sahanin ucundan), yatayda yandan */
const endCam = (cm, w, st, t, FW, FD, hp = 15, hl = 12, ex = 0) => w < 1 ? (cm ? [-FW - 11 - ex, 7.5 + ex * .4, -3 + Math.sin(t * .2) * 3, st.bv * FW * .55 + 8, 1.2, 0] : [-FW - 21 - ex - Math.sin(t * .2) * 2, hp + ex * .5, 0, st.bv * FW * .4 + 4, .5, 0])
  : (cm ? [-FW - 3, 8, FD + 5 + Math.sin(t * .2) * 2, st.bv * FW * .6, 1, 0] : [st.bv * 6, hl, FD + 20, st.bv * FW * .5, 0, 0]);
/* ortak takim animasyonu */
function squad(P, st, t, dt, tgt, o = {}) {
  P.forEach((arr, s) => arr.forEach((p, i) => { const g = p.g, q = tgt(s, i), ph = t * 9 + i * 1.3, run = o.run ?? Math.min(1, Math.abs(st.bv - st.bx) * 3 + .25), m = Math.min(1, dt * 2.2);
    g.position.x += (q[0] - g.position.x) * m; g.position.z += (q[1] - g.position.z) * m; walk(p, ph, run); g.position.y = (o.y || 0) + Math.abs(Math.sin(ph)) * .08 * run;
    if (st.cele === s) { g.position.y = Math.abs(Math.sin(t * 8 + i)) * .7; p.arms[0].rotation.x = p.arms[1].rotation.x = -2.8; }
    if (st.kick && st.kick.s === s && st.kick.i === i) p.legs[1].rotation.x = -1.4 * Math.sin(Math.min(st.kick.t / .45, 1) * PI); }));
}
const squadMake = (X, s, n, o, pos) => { const a = []; for (let i = 0; i < n; i++) { const p = person(X.T[s].c, Object.assign({ stripe: X.T[1 - s].c, sc: 1.15 }, o || {})); p.g.rotation.y = s ? -PI / 2 : PI / 2; const q = pos(i); p.g.position.set(q[0], 0, q[1]); scene.add(p.g); p.base = q; a.push(p); } return a; };
const ballTex = () => tex(128, 64, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#222'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(10 + i * 22, 18 + (i % 2) * 28, 8, 0, 6.3); g.fill(); } });

/* ===== SAHA: futbol / ragbi / hokey / beyzbol ===== */
A.field = (th, X) => {
  const v = th[2], FW = 17, FD = 9, T = X.T;
  K.gnd(FW * 2 + 16, FD * 2 + 12, 0, 0, g => { for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#2d8a38' : '#3aa347'; g.fillRect(i * 21.4, 0, 22, 256); } K.noise(g, 600); }, .9, [1, 1]);
  if (v === 'baseball') { const d = mk(new THREE.CircleGeometry(7, 32), new THREE.MeshStandardMaterial({ color: 0xb98a55, roughness: 1 }), 0, .02, 0, null, 0); d.rotation.x = -PI / 2; [[0, 7], [0, -7], [7, 0], [-7, 0]].forEach(([x, z]) => box(.9, .12, .9, mat(0xffffff), x * .7, .08, z * .7)); }
  else { [[FW * 2, .2, 0, FD], [FW * 2, .2, 0, -FD], [.2, FD * 2, FW, 0], [.2, FD * 2, -FW, 0], [.2, FD * 2, 0, 0]].forEach(a => L(...a)); ring(3, 3.2, 0, 0); if (v === 'soccer' || v === 'hockey') [-1, 1].forEach(s => { L(.2, 11, s * (FW - 5.5), 0); L(5.5, .2, s * (FW - 2.75), 5.5); L(5.5, .2, s * (FW - 2.75), -5.5); }); }
  [-1, 1].forEach(s => { const x = s * FW, m = mat(0xffffff, { roughness: .3 });
    if (v === 'rugby') { [-2.8, 2.8].forEach(z => cyl(.1, .1, 8.5, m, x, 4.2, z)); box(.18, .18, 5.6, m, x, 3.2, 0); }
    else if (v === 'baseball') { box(.5, 2.4, FD * 2, mat(0x1f6f3a), x + s * 1, 1.2, 0); box(.6, .15, FD * 2, mat(0xffd23f), x + s * 1, 2.45, 0); }
    else { const gw = v === 'hockey' ? 2.4 : 3.6, gh = v === 'hockey' ? 1.8 : 2.6, gd = 2.2; [-gw, gw].forEach(z => cyl(.1, .1, gh, m, x, gh / 2, z)); box(.18, .18, gw * 2, m, x, gh, 0); [-gw, gw].forEach(z => box(gd, .08, .08, m, x + s * gd / 2, gh * .5, z));
      netPlane(gw * 2, gh, x + s * gd, gh / 2, 0, PI / 2, .7); [-gw, gw].forEach(z => netPlane(gd, gh, x + s * gd / 2, gh / 2, z, 0, .55)); } });
  K.stands(-FW - 2, FW + 2, FD + 3.5, 1, 4, { team: tpal(X), roof: 1 }); K.stands(-FW - 2, FW + 2, FD + 3.5, -1, 4, { team: tpal(X), roof: 1 }); K.ads(-FW, FW, FD + 1.4, 1); K.ads(-FW, FW, FD + 1.4, -1);
  K.towers([[-FW - 5, -FD - 12], [FW + 5, -FD - 12], [-FW - 5, FD + 12], [FW + 5, FD + 12]]);
  K.board(FW + 10, 9, 0, 14, 4.4, -PI / 2); const draw = () => K.drawBoard(T, X.score, th[0]); draw();
  const P = [0, 1].map(s => squadMake(X, s, 5, v === 'hockey' ? { pants: 0x222222 } : {}, i => [(s ? 1 : -1) * (i === 4 ? FW - 1.4 : 2.5 + i * 2.8), i === 4 ? 0 : (i - 1.5) * 3.2]));
  P.forEach((arr, s) => arr.forEach(p => { if (v === 'hockey') cyl(.04, .04, 1.7, mat(0x8a5a2b), 0, -.2, .3, p.arms[1]).rotation.x = .5; if (v === 'baseball') { const c = cyl(.3, .3, .1, mat(T[s].c), 0, 2.28, .05, p.g); box(.4, .05, .3, mat(T[s].c), 0, 2.25, .3, p.g); } }));
  const br = v === 'soccer' ? .6 : v === 'rugby' ? .55 : v === 'hockey' ? .32 : .3, ball = mk(new THREE.SphereGeometry(br, 20, 16), mat(v === 'hockey' ? 0xff7a1a : v === 'rugby' ? 0x8b4513 : 0xffffff, { roughness: .4, map: v === 'soccer' ? ballTex() : null }), 0, br, 0);
  if (v === 'rugby') ball.scale.set(1.5, .95, .95);
  return { FW, FD, draw, ball, hit() {}, goal() { draw(); }, reset() { draw(); }, tick(dt, st, t) { ball.position.set(st.bv * (FW - 1.8), br + Math.sin(st.arc * PI) * st.karc, st.bv * 2 * Math.sin(t)); ball.rotation.z -= (st.bv - (this.pb || 0)) * 40; this.pb = st.bv;
      squad(P, st, t, dt, (s, i) => i === 4 ? [(s ? 1 : -1) * (FW - 1.4), Math.sin(t * .8 + s) * 1.8] : [(s ? 1 : -1) * (2.5 + i * 2.8) + st.bv * 5, (i - 1.5) * 3.2 + Math.sin(t * .6 + i) * .8]); },
    cam: (cm, w, st, t) => endCam(cm, w, st, t, FW, FD) };
};
/* ===== SALON: basketbol / voleybol / tenis / masa tenisi ===== */
A.court = (th, X) => {
  const v = th[2], FW = v === 'pingpong' ? 15 : 16, FD = 8, T = X.T, wood = v === 'basket' || v === 'volley', pp = v === 'pingpong';
  K.gnd(FW * 2 + 14, FD * 2 + 12, 0, 0, g => { if (wood) { g.fillStyle = '#c98a48'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#bd7e3d' : '#d39552'; g.fillRect(0, i * 16, 256, 16); } } else if (v === 'tennis') { g.fillStyle = '#2f6fb5'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#3b7fc7'; g.fillRect(40, 40, 176, 176); } else { g.fillStyle = '#3a3f4a'; g.fillRect(0, 0, 256, 256); } K.noise(g, 500); }, .6, [1, 1]);
  if (!pp) { [[FW * 2, .2, 0, FD], [FW * 2, .2, 0, -FD], [.2, FD * 2, FW, 0], [.2, FD * 2, -FW, 0], [.2, FD * 2, 0, 0]].forEach(a => L(...a)); if (v === 'basket') { ring(2.4, 2.6, 0, 0); [-1, 1].forEach(s => { L(5, .2, s * (FW - 2.5), 3); L(5, .2, s * (FW - 2.5), -3); L(.2, 6, s * (FW - 5), 0); }); } if (v === 'tennis') { L(FW * 2, .2, 0, 5); L(FW * 2, .2, 0, -5); [-1, 1].forEach(s => L(.2, 10, s * (FW - 6), 0)); } }
  if (v === 'basket') [-1, 1].forEach(s => { const bx = s * (FW - .5); box(.15, 1.8, 2.8, mat(0xffffff, { roughness: .3 }), bx, 3.5, 0); box(.05, .9, 1.4, mat(0xff5a1f), bx - s * .1, 3.3, 0); cyl(.1, .1, 3.2, mat(0x333344), bx + s * .8, 1.6, 0); const r = mk(new THREE.TorusGeometry(.5, .05, 6, 18), mat(0xff5a1f), bx - s * .85, 3.05, 0); r.rotation.x = PI / 2; const n = cone(.5, .8, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .45, side: THREE.DoubleSide }), bx - s * .85, 2.6, 0, null, 10); n.rotation.x = PI; });
  if (v === 'volley' || v === 'tennis') { const nh = v === 'volley' ? 2.4 : 1.1; [-1, 1].forEach(s => cyl(.1, .1, nh + .4, mat(0xdddddd), 0, (nh + .4) / 2, s * (FD + .6))); netPlane(FD * 2 + 1.2, nh * .45, 0, nh - nh * .225, 0, PI / 2, 1); box(.08, .1, FD * 2 + 1.2, mat(0xffffff), 0, nh, 0); }
  let tbl = null; if (pp) { tbl = grp(0, 0, 0); box(FW * 1.9, .35, FD * 1.1, mat(0x1d5fb8, { roughness: .4 }), 0, 2.6, 0, tbl); L(FW * 1.9, .12, 0, 0, 0xffffff, 2.8); [-1, 1].forEach(a => [-1, 1].forEach(b => box(.5, 2.5, .5, mat(0x222233), a * FW * .85, 1.25, b * FD * .45, tbl))); box(.1, .8, FD * 1.1, mat(0xffffff, { transparent: true, opacity: .8 }), 0, 3.2, 0, tbl); }
  K.stands(-FW - 2, FW + 2, FD + 3.5, 1, 4, { team: tpal(X), roof: 1 }); K.stands(-FW - 2, FW + 2, FD + 3.5, -1, 4, { team: tpal(X), roof: 1 }); K.ads(-FW, FW, FD + 1.4, 1); K.ads(-FW, FW, FD + 1.4, -1);
  K.towers([[-FW - 5, -FD - 12], [FW + 5, -FD - 12], [-FW - 5, FD + 12], [FW + 5, FD + 12]], 11); K.board(FW + 10, 9, 0, 14, 4.4, -PI / 2); const draw = () => K.drawBoard(T, X.score, th[0]); draw();
  const n = pp ? 1 : 5, P = [0, 1].map(s => squadMake(X, s, n, pp ? { sc: 1.5 } : {}, i => pp ? [(s ? 1 : -1) * (FW + 3), 0] : [(s ? 1 : -1) * (3 + i * 2.7), (i - 2) * 3]));
  P.forEach((arr, s) => arr.forEach(p => { if (pp) { const d = cyl(.9, .9, .12, mat(s ? 0x111111 : 0xd62828), 0, -.9, .5, p.arms[1]); d.rotation.x = PI / 2; cyl(.08, .08, .8, mat(0x8a5a2b), 0, -.5, .2, p.arms[1]); } else if (v === 'tennis') { const d = cyl(.45, .45, .08, mat(0xdddddd), 0, -1.1, .2, p.arms[1]); d.rotation.x = PI / 2; cyl(.05, .05, .9, mat(0x222222), 0, -.7, .1, p.arms[1]); } }));
  const br = pp ? .28 : v === 'tennis' ? .3 : .55, ball = mk(new THREE.SphereGeometry(br, 18, 14), mat(wood ? (v === 'basket' ? 0xe66a1f : 0xf5f5dc) : v === 'tennis' ? 0xd4e157 : 0xffffff, { roughness: .5 }), 0, br, 0), by = pp ? 3 : 0;
  return { FW, FD, draw, ball, hit() {}, goal() { draw(); }, reset() { draw(); }, tick(dt, st, t) { const e = Math.abs(st.bv), hoop = v === 'basket' && e > .8 ? (e - .8) / .2 * 2.4 : 0, hi = v === 'volley' || pp ? 1.5 : 1;
      ball.position.set(st.bv * (FW - (v === 'basket' ? 2.4 : 2)), by + br + Math.sin(st.arc * PI) * st.karc * hi + hoop, pp ? Math.sin(t * 3) * 2 : 0);
      squad(P, st, t, dt, (s, i) => pp ? [(s ? 1 : -1) * (FW + 3), st.bv * 2 + Math.sin(t * 2 + s) * 1.5] : [(s ? 1 : -1) * (3 + i * 2.7) + st.bv * 4, (i - 2) * 3 + Math.sin(t * .8 + i) * .8], pp ? { run: .35 } : {});
      if (pp) P.forEach((arr, s) => arr[0].arms[1].rotation.x = -1.2 - (st.kick && st.kick.s === s ? Math.sin(Math.min(st.kick.t / .3, 1) * PI) * 1.2 : 0)); },
    cam: (cm, w, st, t) => endCam(cm, w, st, t, FW, FD, 14, 11, pp ? 9 : 0) };
};
/* ===== BUZ PISTI: buz hokeyi ===== */
A.ice = (th, X) => {
  const FW = 17, FD = 8, T = X.T; K.gnd(FW * 2 + 6, FD * 2 + 6, 0, 0, g => { g.fillStyle = '#dff1ff'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#cfe8fb'; for (let i = 0; i < 40; i++) g.fillRect(Math.random() * 256, Math.random() * 256, 40, 1); }, .15, [1, 1]);
  const m = mat(0xffffff, { roughness: .4 }), gl = new THREE.MeshBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: .22, side: THREE.DoubleSide });
  [FD + .3, -FD - .3].forEach(z => { box(FW * 2 + .6, 1.1, .5, m, 0, .55, z); mk(new THREE.PlaneGeometry(FW * 2, 1.3), gl, 0, 1.75, z * 1.0, null, 0); }); [FW + .3, -FW - .3].forEach(x => { box(.5, 1.1, FD * 2 + .6, m, x, .55, 0); const p = mk(new THREE.PlaneGeometry(FD * 2, 1.3), gl, x, 1.75, 0, null, 0); p.rotation.y = PI / 2; });
  L(.3, FD * 2, 0, 0, 0xd62828); [-1, 1].forEach(s => L(.3, FD * 2, s * 6, 0, 0x2a6adb)); ring(2.8, 3, 0, 0, 0x2a6adb); [-1, 1].forEach(s => { ring(2.4, 2.55, s * 10, -4.5, 0xd62828); ring(2.4, 2.55, s * 10, 4.5, 0xd62828); L(.2, 8, s * (FW - 1.5), 0, 0xd62828); });
  [-1, 1].forEach(s => { const x = s * (FW - 1.5), r = mat(0xd62828); [-2, 2].forEach(z => cyl(.1, .1, 1.7, r, x, .85, z)); box(.18, .18, 4, r, x, 1.7, 0); netPlane(4, 1.7, x + s * 1.4, .85, 0, PI / 2, .7); [-2, 2].forEach(z => netPlane(1.4, 1.7, x + s * .7, .85, z, 0, .5)); });
  K.stands(-FW - 2, FW + 2, FD + 3.5, 1, 4, { team: tpal(X), roof: 1 }); K.stands(-FW - 2, FW + 2, FD + 3.5, -1, 4, { team: tpal(X), roof: 1 }); K.towers([[-FW - 5, -FD - 12], [FW + 5, -FD - 12], [-FW - 5, FD + 12], [FW + 5, FD + 12]], 11);
  K.board(FW + 10, 9, 0, 14, 4.4, -PI / 2); const draw = () => K.drawBoard(T, X.score, th[0]); draw();
  const P = [0, 1].map(s => squadMake(X, s, 5, { pants: 0x1a1a24, sleeve: T[s].c }, i => [(s ? 1 : -1) * (i === 4 ? FW - 2.5 : 3 + i * 2.7), i === 4 ? 0 : (i - 1.5) * 3]));
  P.forEach((arr, s) => arr.forEach(p => { sph(.3, mat(T[s].c, { roughness: .3 }), 0, 2.08, 0, p.g, 1.1, .8, 1.1); cyl(.04, .04, 1.9, mat(0x222222), 0, -.2, .35, p.arms[1]).rotation.x = .6; box(.5, .04, .1, mat(0x222222), 0, -1.15, .6, p.arms[1]); }));
  const puck = cyl(.4, .4, .18, mat(0x111111), 0, .1, 0);
  return { FW, FD, draw, ball: puck, hit() {}, goal() { draw(); }, reset() { draw(); }, tick(dt, st, t) { puck.position.set(st.bv * (FW - 2.2), .1 + Math.sin(st.arc * PI) * st.karc * .35, Math.sin(t * 2.3 + st.bv * 4) * 1.2); puck.rotation.y += dt * 9;
      squad(P, st, t, dt, (s, i) => i === 4 ? [(s ? 1 : -1) * (FW - 2.5), Math.sin(t * .8 + s) * 1.2] : [(s ? 1 : -1) * (3 + i * 2.7) + st.bv * 5, (i - 1.5) * 3 + Math.sin(t * .6 + i) * 1], { run: .5 }); },
    cam: (cm, w, st, t) => endCam(cm, w, st, t, FW, FD, 15, 11) };
};
/* ===== HALAT CEKME ===== */
A.tug = (th, X) => {
  const FW = 14, T = X.T; K.gnd(80, 40, 0, 0, g => { g.fillStyle = '#6f9b3a'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#7aa842'; for (let i = 0; i < 10; i++) g.fillRect(i * 26, 0, 13, 256); K.noise(g, 600); }, .95, [1, 1]);
  const pit = box(7, .08, 7, mat(0x5a3d22, { roughness: 1 }), 0, .04, 0); [-1, 1].forEach(s => { L(.3, 12, s * 5, 0, 0xffffff); L(.3, 12, s * 12, 0, 0xffd23f); });
  const rope = cyl(.13, .13, FW * 2 + 6, mat(0xb08a4f, { roughness: 1 }), 0, 1.3, 0, null, 8); rope.rotation.z = PI / 2;
  const flag = grp(0, 1.3, 0); box(.1, 1.8, .1, mat(0x333333), 0, 1, 0, flag); const fl = box(1.6, .9, .06, mat(0xe63946, { side: THREE.DoubleSide }), .85, 1.5, 0, flag);
  for (let s = -1; s <= 1; s += 2) for (let k = 0; k < 4; k++) { const x = s * (FW + 4), z = (k - 1.5) * 6; cyl(.12, .12, 5, mat(0x8a5a2b), x, 2.5, z); }
  for (let k = 0; k < 7; k++) { const z = -9 + k * 3; const c = K.rnd([0xe63946, 0xffb703, 0x2a9d8f, 0x6a4c93]); for (let q = 0; q < 8; q++) box(.9, .6, .04, mat(K.rnd([0xe63946, 0xffb703, 0x2a9d8f, 0x6a4c93]), { side: THREE.DoubleSide }), -17 + q * 4.8, 5 - Math.sin(q / 7 * PI) * .6 - .3, z * 1.3); }
  K.stands(-FW - 4, FW + 4, 11, 1, 3, { team: tpal(X) }); K.stands(-FW - 4, FW + 4, 11, -1, 3, { team: tpal(X) }); K.towers([[-FW - 8, -17], [FW + 8, -17], [-FW - 8, 17], [FW + 8, 17]], 10);
  const P = [0, 1].map(s => squadMake(X, s, 5, { pants: 0x2a2f3a, sc: 1.2 }, i => [(s ? 1 : -1) * (3 + i * 2.4), (i % 2 ? .35 : -.35)]));
  return { FW, hit() {}, goal() {}, reset() {}, tick(dt, st, t) { const sh = st.bv * 5; flag.position.x = -sh; rope.position.x = 0;
      P.forEach((arr, s) => arr.forEach((p, i) => { const g = p.g, dir = s ? 1 : -1, pull = .35 + (st.kick && st.kick.s === s ? Math.sin(Math.min(st.kick.t / .5, 1) * PI) * .25 : 0), lost = st.cele === (1 - s);
        g.position.x += (dir * (3 + i * 2.4) - sh * (s ? -1 : -1) * 1 - g.position.x) * Math.min(1, dt * 3); g.position.z = (i % 2 ? .35 : -.35); g.rotation.z = lost ? -dir * 1.2 : dir * -pull * -1; g.rotation.z = lost ? dir * 1.25 : -dir * pull; g.position.y = lost ? .2 : 0;
        p.arms[0].rotation.x = p.arms[1].rotation.x = -1.5; p.legs[0].rotation.x = Math.sin(t * 7 + i) * .25; p.legs[1].rotation.x = -Math.sin(t * 7 + i) * .25; if (st.cele === s) { g.rotation.z = 0; g.position.y = Math.abs(Math.sin(t * 8 + i)) * .7; p.arms[0].rotation.x = p.arms[1].rotation.x = -2.8; } })); },
    cam: (cm, w, st, t) => w < 1 ? (cm ? [-FW - 8, 6, -5 + Math.sin(t * .2) * 3, 4, 1.5, 0] : [-FW - 18, 12, 0, 3, .5, 0]) : (cm ? [-FW - 2, 7, 10, 0, 1.5, 0] : [st.bv * 3, 10, 22, 0, 1, 0]) };
};
/* ===== BOWLING ===== */
A.bowling = (th, X) => {
  const FW = 15, T = X.T, LZ = [-3.2, 3.2]; K.gnd(FW * 2 + 20, 30, 0, 0, g => { g.fillStyle = '#2a1f3a'; g.fillRect(0, 0, 256, 256); K.noise(g, 300); }, .8, [1, 1]);
  LZ.forEach((z, s) => { K.gnd(FW * 2, 4.4, 0, z, g => { g.fillStyle = '#d9a35c'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 24; i++) { g.fillStyle = i % 2 ? '#cf9650' : '#e0ae6a'; g.fillRect(0, i * 10.7, 256, 10.7); } }, .3, [1, 1]).position.y = .03; box(FW * 2, .06, .5, mat(0x222), 0, .05, z - 2.5); box(FW * 2, .06, .5, mat(0x222), 0, .05, z + 2.5); });
  box(FW * 2 + 2, .9, 1, mat(0x3a2a4a), 0, .45, -9.5); box(FW * 2 + 2, .9, 1, mat(0x3a2a4a), 0, .45, 9.5);
  for (let k = 0; k < 5; k++) { box(.2, .15, 30, glow(k % 2 ? 0xff2ad4 : 0x20e0ff, 1.4), -FW + 4 + k * 7, 8, 0); }
  box(.5, 10, 30, mat(0x15121f), FW + 3, 5, 0); const pins = [[], []], dum = [];
  const pinGeo = () => { const g = grp(); cyl(.15, .22, .55, mat(0xffffff), 0, .3, 0, g, 10); cyl(.22, .15, .5, mat(0xffffff), 0, .8, 0, g, 10); sph(.17, mat(0xffffff), 0, 1.15, 0, g); cyl(.2, .2, .08, mat(0xd62828), 0, .95, 0, g, 10); return g; };
  [0, 1].forEach(s => { let k = 0; for (let r = 0; r < 4; r++) for (let c = 0; c <= r; c++) { const p = pinGeo(); p.scale.setScalar(1.5); const x = FW - 3 + r * .75, z = LZ[s] + (c - r / 2) * .8; p.position.set(x, 0, z); p.userData = { x, z, v: [0, 0, 0], fall: 0 }; pins[s].push(p); } });
  const balls = [], bm = [0, 1].map(s => mat(T[s].c, { roughness: .2, metalness: .3 }));
  const P = [0, 1].map(s => { const a = squadMake(X, s, 3, { sc: 1.15 }, i => [-FW + 2.5 - i * 1.5, LZ[s] + (i ? (i === 1 ? -2.4 : 2.4) : 0)]); return a; });
  box(8, 3.2, .3, mat(0x15121f), FW + 2, 7.5, 0); const draw = () => K.drawBoard(T, X.score, th[0]); K.board(FW + 2.9, 7.5, 0, 12, 3.6, -PI / 2); draw();
  return { FW, hit(s, p) { const b = mk(new THREE.SphereGeometry(.55, 14, 10), bm[s], -FW + 3, .6, LZ[s]); balls.push({ m: b, s, t: 0 }); }, goal(s) { draw(); }, reset() { draw(); pins.forEach(a => a.forEach(p => { p.userData.fall = 0; })); },
    tick(dt, st, t) { for (let i = balls.length - 1; i >= 0; i--) { const b = balls[i]; b.t += dt; const u = Math.min(b.t / 1.1, 1); b.m.position.x = -FW + 3 + u * (FW * 2 - 6); b.m.rotation.z -= dt * 12; if (u >= 1) { scene.remove(b.m); balls.splice(i, 1); K.burst(FW - 2, 1, LZ[b.s], 24, 5, [0xffffff, T[b.s].c]); } }
      [0, 1].forEach(s => { const prog = Math.max(0, s ? -st.bx : st.bx), nd = Math.round(prog * 10), arr = pins[s]; arr.forEach((p, i) => { const u = p.userData, down = i < nd; if (down && !u.fall) { u.fall = 1; u.v = [3 + Math.random() * 3, 3 + Math.random() * 2, (Math.random() - .5) * 6]; } if (!down) u.fall = 0;
          if (u.fall) { u.v[1] -= 14 * dt; p.position.x += u.v[0] * dt; p.position.y = Math.max(0, p.position.y + u.v[1] * dt); p.position.z += u.v[2] * dt; p.rotation.z -= dt * 6; if (p.position.y <= 0) { u.v[1] = 0; u.v[0] *= .9; } } else { p.position.x += (u.x - p.position.x) * Math.min(1, dt * 4); p.position.y += (0 - p.position.y) * Math.min(1, dt * 4); p.position.z += (u.z - p.position.z) * Math.min(1, dt * 4); p.rotation.z *= .9; } }); });
      P.forEach((arr, s) => arr.forEach((p, i) => { const th2 = i === 0 && st.kick && st.kick.s === s ? Math.sin(Math.min(st.kick.t / .6, 1) * PI) : 0; walk(p, t * 3 + i, .15); p.arms[1].rotation.x = -.4 - th2 * 1.6; p.g.position.x = -FW + 2.5 - i * 1.5 + th2 * 1.2; if (st.cele === s) { p.g.position.y = Math.abs(Math.sin(t * 8 + i)) * .7; p.arms[0].rotation.x = p.arms[1].rotation.x = -2.8; } else p.g.position.y = 0; })); },
    cam: (cm, w, st, t) => w < 1 ? (cm ? [-FW - 9, 6, Math.sin(t * .3) * 3, 4, 1, 0] : [-FW - 20, 12, 0, 4, 0, 0]) : (cm ? [-FW - 2, 5, 6, 0, 1, 0] : [-FW - 6, 8, 12, 4, 0, 0]) };
};
/* ===== DART ===== */
A.dart = (th, X) => {
  const FW = 14, T = X.T, BX = FW - 1; K.gnd(60, 40, 0, 0, g => { g.fillStyle = '#4a2f1d'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#3f2819' : '#53361f'; g.fillRect(0, i * 21.3, 256, 21.3); } K.noise(g, 400); }, .6, [1, 1]);
  box(.4, 16, 36, mat(0x3a2415), BX + 2, 8, 0); [-14, 14].forEach(z => box(.5, 12, 5, mat(0x2a1a10), BX + 1.5, 6, z)); box(.4, .1, 36, glow(0xffb703, 1), BX + 1.7, 14, 0);
  const bd = grp(BX, 6.5, 0), btex = tex(256, 256, (g) => { const c = 128; for (let i = 0; i < 20; i++) { const a0 = i / 20 * 6.2832 - .1571, a1 = (i + 1) / 20 * 6.2832 - .1571; [[120, 14, 1], [105, 4, 0], [85, 16, 1], [68, 4, 0]].forEach(([r, w, k]) => {}); }
    for (let i = 0; i < 20; i++) { const a0 = i / 20 * 6.2832 - 1.7279, a1 = (i + 1) / 20 * 6.2832 - 1.7279, dk = i % 2; [[126, dk ? '#111' : '#f1e3c0'], [100, dk ? '#c0392b' : '#1e8a4a'], [92, dk ? '#111' : '#f1e3c0'], [66, dk ? '#c0392b' : '#1e8a4a'], [58, dk ? '#111' : '#f1e3c0']].forEach(([r, col]) => { g.fillStyle = col; g.beginPath(); g.moveTo(c, c); g.arc(c, c, r, a0, a1); g.fill(); }); }
    g.fillStyle = '#1e8a4a'; g.beginPath(); g.arc(c, c, 16, 0, 6.3); g.fill(); g.fillStyle = '#c0392b'; g.beginPath(); g.arc(c, c, 8, 0, 6.3); g.fill(); });
  const face = mk(new THREE.CircleGeometry(5.2, 48), new THREE.MeshBasicMaterial({ map: btex }), 0, 0, 0, bd, 0); face.rotation.y = -PI / 2; cyl(5.5, 5.5, .35, mat(0x111111), .2, 0, 0, bd, 32).rotation.z = PI / 2;
  const glowRing = mk(new THREE.RingGeometry(5.3, 5.8, 48), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0, side: THREE.DoubleSide }), -.1, 0, 0, bd, 0); glowRing.rotation.y = -PI / 2;
  const darts = [], P = [0, 1].map(s => squadMake(X, s, 2, { sc: 1.2 }, i => [-FW + 3 - i * 2, (s ? 1 : -1) * (3.5 + i * 2)]));
  const dmesh = c => { const g = grp(); cyl(.04, .04, 1.2, mat(0xcccccc), .5, 0, 0, g, 6).rotation.z = PI / 2; cone(.18, .5, mat(c), -.3, 0, 0, g, 6).rotation.z = PI / 2; cone(.28, .5, mat(c), -.2, 0, 0, g, 4).rotation.z = PI / 2; return g; };
  return { FW, hit(s, p) { const prog = Math.max(0, s ? -X.st.bx : X.st.bx), r = Math.max(.3, 4.6 * (1 - prog) * (.4 + Math.random() * .6)), a = Math.random() * 6.283, m = dmesh(T[s].c), from = P[s][0].g.position; scene.add(m);
      darts.push({ m, t: 0, s, to: [BX - .4, 6.5 + Math.sin(a) * r, Math.cos(a) * r], from: [from.x + .8, 2.4, from.z] }); }, goal(s) { glowRing.material.opacity = 1; K.burst(BX - 1, 6.5, 0, 280, 11, [0xffd23f, T[s].c, 0xffffff]); }, reset() { darts.forEach(d => d.t >= 1 && scene.remove(d.m)); darts.length = 0; glowRing.material.opacity = 0; },
    tick(dt, st, t) { glowRing.material.opacity = Math.max(0, glowRing.material.opacity - dt * .35); darts.forEach(d => { if (d.t < 1) { d.t = Math.min(1, d.t + dt * 1.8); const u = d.t, e = 1 - Math.pow(1 - u, 2); d.m.position.set(d.from[0] + (d.to[0] - d.from[0]) * u, d.from[1] + (d.to[1] - d.from[1]) * u + Math.sin(u * PI) * 1.6, d.from[2] + (d.to[2] - d.from[2]) * u); d.m.rotation.z = -(1 - u) * .6 + (d.s ? .2 : -.2) * 0; } });
      while (darts.length > 26) { const d = darts.shift(); scene.remove(d.m); }
      P.forEach((arr, s) => arr.forEach((p, i) => { walk(p, t * 3 + i, .1); const th2 = i === 0 && st.kick && st.kick.s === s ? Math.sin(Math.min(st.kick.t / .45, 1) * PI) : 0; p.arms[1].rotation.x = -.5 - th2 * 1.7; p.g.position.y = st.cele === s ? Math.abs(Math.sin(t * 8 + i)) * .7 : 0; if (st.cele === s) p.arms[0].rotation.x = p.arms[1].rotation.x = -2.8; })); },
    cam: (cm, w, st, t) => w < 1 ? (cm ? [-FW + 1, 4.5, Math.sin(t * .3) * 2, BX, 6, 0] : [-FW - 6, 8, 0, BX, 5, 0]) : (cm ? [-FW, 5, 8, BX, 5.5, 0] : [-FW - 4, 7, 0, BX, 5.5, 0]) };
};
})();
