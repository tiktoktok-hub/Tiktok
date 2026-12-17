/* Halay Studio - oyun cekirdegi: karsilasma (vs) ve yaris (rc) mantigi, olaylar, kamera */
(() => {
if (!window.HK) return;
const K = HK, S = K.S, $ = K.$, PI = Math.PI, { scene, cam, E, TH, mode, CH, hue } = K, rnd = K.rnd;
const TP = [['Kırmızı', 0xe63946, '#ff5a66', 'Mavi', 0x3a86ff, '#5aa0ff'], ['Altın', 0xffb703, '#ffc933', 'Mor', 0x8338ec, '#b07bff'], ['Yeşil', 0x2ecc71, '#5eea98', 'Turuncu', 0xff7b00, '#ffa04d'], ['Pembe', 0xff4d8d, '#ff80ad', 'Turkuaz', 0x00c2ff, '#5ad8ff'], ['Beyaz', 0xf0f0f0, '#ffffff', 'Siyah', 0x2a2a35, '#9a9ab0']], tp = TP[K.hi % 5];
const T = [{ n: tp[0], c: tp[1], h: tp[2] }, { n: tp[3], c: tp[4], h: tp[5] }]; K.T0 = T[0].c; K.T1 = T[1].c;
const champ = u => S.tour && S.tour.on && S.tour.champ === u;
let cp = null, lk = null;
const camGo = (c, dt) => { let hold = 0; if (K.camHold && K.camHold.t > 0) { K.camHold.t -= K.rdt; c = K.camHold.c; hold = 1; } if (!cp) { cp = c.slice(0, 3); lk = c.slice(3, 6); } const k = Math.min(1, K.rdt * (hold ? 3.4 : 1.6)); for (let i = 0; i < 3; i++) { cp[i] += (c[i] - cp[i]) * k; lk[i] += (c[i + 3] - lk[i]) * k; }
  const f = S.fly(); cam.position.set(cp[0], cp[1] + f * 14, cp[2] + f * 20); cam.lookAt(lk[0], lk[1], lk[2]); };
if (mode === 'vs') {
  const st = { bx: 0, bv: 0, arc: 0, karc: 1.2, kick: null, cele: -1 }, score = [0, 0], team = {}, tot = [0, 0], X = { T, st, score }, ar = K.A[TH[1]](TH, X); K.ar = ar; K.ico3.visible = false;
  const hud = () => $('#score').innerHTML = '<span style="color:' + T[0].h + '">' + T[0].n + '</span> ' + score[0] + ' – ' + score[1] + ' <span style="color:' + T[1].h + '">' + T[1].n + '</span>'; hud();
  const chartVs = () => CH.bars(T.map((x, i) => ({ l: x.n, v: tot[i], c: x.h })).sort((a, b) => b.v - a.v));
  K.reset = () => { score[0] = score[1] = 0; st.bx = 0; hud(); ar.reset(); };
  const tOf = u => u in team ? team[u] : (team[u] = [...u].reduce((a, c) => a + c.charCodeAt(0), 0) % 2);
  function goal(s) { S.sfx.play('goal'); score[s]++; st.bx = 0; hud(); K.say('GOOOL! ' + T[s].n, 2.5); st.cele = s; K.exc = 1.8; K.burst(st.bv * ar.FW * .9, 2, 0, 240, 10); ar.goal(s); const gx = (s ? -1 : 1) * ar.FW * .9; K.ts = .28; K.shake = 1.1; K.punchV = 9; K.flash(T[s].h, .5); K.ring(gx, 0, T[s].c, 24); K.ring(gx, 0, 0xffffff, 14); K.fireworks(gx, 0, 7, 20); K.popEl($('#score')); K.camHold = { t: 2.4, c: [gx * .55 + (s ? 11 : -11), 5, 7, gx, 2.5, 0] }; if (score[s] >= 5) { K.win = T[s].n; S.sfx.play('win'); K.say(S.ico('trophy', 54) + ' ' + T[s].n + ' kazandı!', 6); K.fireworks(0, 0, 22, 40); K.goldRain(0, 0, 12); K.vignette(3000); K.camHold = { t: 4.5, c: [-14, 12, 18, 0, 3, 0] }; } }
  Studio.on(m => {
    if (m.type === 'chat') { const x = m.text.toLowerCase(), s = x.includes(T[0].n.toLowerCase()) || /k[ıi]rm[ıi]z[ıi]/.test(x) ? 0 : x.includes(T[1].n.toLowerCase()) || /mavi/.test(x) ? 1 : -1; if (s >= 0) team[m.user] = s; return; }
    if (K.win) return;
    if (m.type === 'like') { const sd = tOf(m.user), c = Math.min(m.count || 1, 50); K.exc = Math.min(2, K.exc + c * .01); S.sfx.play('like'); st.bx += (sd ? -1 : 1) * c * .0015; return; }
    if (m.type === 'follow' || m.type === 'share') { const sd = tOf(m.user), f = m.type === 'follow'; st.bx += (sd ? -1 : 1) * (f ? .08 : .06); st.arc = 1; st.karc = 2.2; K.burst(st.bv * ar.FW * .9, 2, 0, f ? 90 : 60, 7); K.exc = Math.min(2, K.exc + .3); S.sfx.play(m.type);
      K.feed(S.avHtml(m.pfp, 16) + ' ' + S.ico(f ? 'user' : 'send', 14) + ' ' + T[sd].n + ' · ' + S.esc(m.user) + (f ? ' takip etti' : ' paylaştı')); if (st.bx >= 1) goal(0); else if (st.bx <= -1) goal(1); return; }
    if (m.type !== 'gift') return; const s = tOf(m.user), p = (.05 + Math.min(m.diamonds, 1000) / 1000 * .4) * (champ(m.user) ? 1.5 : 1);
    st.bx += s ? -p : p; st.arc = 1; st.karc = 1 + p * 8; st.kick = { s, i: Math.random() * 5 | 0, t: 0 }; tot[s] += m.diamonds; S.flow(m.diamonds); chartVs(); S.sfx.play(m.diamonds >= 500 ? 'big' : 'gift'); K.exc = Math.min(2, K.exc + .3); ar.hit(s, p); K.mega(m.diamonds, st.bv * ar.FW * .6, 0, T[s].c);
    K.feed(S.avHtml(m.pfp, 16) + ' ' + S.ico(m.icon || 'gift', 14) + ' ' + T[s].n + ' · ' + S.esc(m.user) + ' ' + S.esc(m.gift) + ' +' + m.diamonds + ' ' + S.ico('gem', 13)); if (st.bx >= 1) goal(0); else if (st.bx <= -1) goal(1);
  });
  K.upd = dt => { st.bx -= st.bx * .05 * dt; st.bv += (st.bx - st.bv) * Math.min(1, dt * 4); st.arc = Math.max(0, st.arc - dt * 1.3); if (st.kick) st.kick.t += dt; ar.tick(dt, st, K.t); if (K.msgT <= 0) st.cele = -1;
    K.sun.position.set(st.bv * 4 - 18, 30, 14); K.sun.target.position.set(st.bv * 4, 0, 0); camGo(ar.cam(Math.floor(K.t / 22) % 2, innerWidth / innerHeight, st, K.t), dt); };
} else {
  const TL = 100, LN = 8, SP = 2.2, model = TH[1], kind = K.R.kind(model), R = [], base = kind === 'sky' ? 3.2 : 0; let hudT = 9; K.R.track(kind, TL, LN, SP);
  K.reset = () => R.forEach(r => { r.x = 0; r.b = 0; });
  const chartRc = () => CH.bars(R.slice().sort((a, b) => b.d - a.d).slice(0, 5).map(r => ({ l: r.u, v: r.d, c: 'hsl(' + hue(r.u) + ',70%,55%)' })));
  Studio.on(m => {
    if (K.win) return;
    if (m.type === 'like') { const q = R.find(a => a.u === m.user); if (q) q.b += Math.min(m.count || 1, 50) * .004; K.exc = Math.min(2, K.exc + Math.min(m.count || 1, 50) * .01); S.sfx.play('like'); return; }
    if (m.type === 'follow' || m.type === 'share') { const q = R.find(a => a.u === m.user), f = m.type === 'follow'; if (q) { q.b += f ? .3 : .2; K.burst(q.o.g.position.x, 2, q.o.g.position.z, 40, 6); } else K.burst(K.fx + 8, 3, 0, 60, 8); K.exc = Math.min(2, K.exc + .3); S.sfx.play(m.type);
      K.feed(S.avHtml(m.pfp, 16) + ' ' + S.ico(f ? 'user' : 'send', 14) + ' ' + S.esc(m.user) + (f ? ' takip etti' : ' paylaştı')); return; }
    if (m.type !== 'gift') return; let r = R.find(a => a.u === m.user);
    if (!r) { if (R.length >= LN) { R.sort((a, b) => a.x - b.x); scene.remove(R.shift().o.g); } const o = K.R.make(model, new THREE.Color().setHSL(hue(m.user) / 360, .7, .5)); scene.add(o.g); r = { u: m.user, x: champ(m.user) ? .05 : 0, b: 0, d: 0, ph: 0, v: 0, o };
      if (champ(m.user)) { const cr = S.sprite('crown', 1.4, '#ffd23f'); cr.position.y = 5; o.g.add(cr); } R.push(r); }
    r.b += .15 + Math.min(m.diamonds, 1000) / 1000 * .5; r.d += m.diamonds; S.flow(m.diamonds); chartRc(); S.sfx.play(m.diamonds >= 500 ? 'big' : 'gift'); K.exc = Math.min(2, K.exc + .3); if (r.l) r.o.g.remove(r.l); r.pfp = m.pfp || r.pfp; r.l = K.lbl(r.u, r.d, r.pfp); r.l.position.y = 4.6 + (kind === 'sky' ? .6 : 0); r.o.g.add(r.l);
    K.feed(S.avHtml(m.pfp, 16) + ' ' + S.ico(m.icon || 'gift', 14) + ' ' + S.esc(r.u) + ' ' + S.esc(m.gift) + ' +' + m.diamonds + ' ' + S.ico('gem', 13)); K.burst(r.o.g.position.x, 2, r.o.g.position.z, 30, 5); K.mega(m.diamonds, r.o.g.position.x, r.o.g.position.z, new THREE.Color().setHSL(hue(m.user) / 360, .8, .6).getHex()); });
  K.upd = dt => { let lx = 0;
    R.forEach((r, i) => { if (!K.win) { r.b *= Math.pow(.5, dt); r.v = .012 + r.b * .12; r.x += r.v * dt; if (r.x >= 1) { r.x = 1; K.win = r.u; S.sfx.play('win'); K.say(S.ico('flag', 54) + ' ' + S.esc(r.u) + ' kazandı!', 6); K.burst(TL, 3, 0, 300, 12); K.ts = .3; K.shake = 1; K.flash('#ffffff', .6); K.fireworks(TL, 0, 20, 36); K.goldRain(TL, 0, 10); K.ring(TL, 0, 0xffd23f, 30); K.vignette(3000); K.camHold = { t: 5, c: [TL - 12, 5, 12, TL, 2, 0] }; } }
      r.ph += dt * (5 + r.v * 60); const o = r.o, g = o.g, ph = r.ph; g.position.set(r.x * TL, base, (i - LN / 2 + .5) * SP); g.rotation.set(0, 0, 0); lx = Math.max(lx, r.x * TL);
      (o.legs || []).forEach((l, k) => l.rotation.z = Math.sin(ph + k * 1.6) * .7); (o.wheels || []).forEach(w => w.rotation.z -= dt * r.v * TL * 2.2);
      if (o.legs && o.legs.length === 4) g.position.y += o.hop ? Math.abs(Math.sin(ph * .7)) * .9 : Math.abs(Math.sin(ph)) * .12; if (o.runner) K.walk(o.runner, ph * 1.3, 1); if (o.waddle) g.rotation.x = Math.sin(ph) * .14;
      if (o.spin) o.spin.rotation[o.spinAxis || 'x'] += dt * 30; if (o.flame) o.flame.scale.set(1, .75 + Math.random() * .6, 1); if (o.wings) o.wings.forEach((w, k) => w.rotation.x = Math.sin(ph * 1.5) * .6 * (k ? -1 : 1));
      if (o.bob) g.position.y += Math.sin(ph * .5) * o.bob; if (o.leap) { g.position.y += Math.abs(Math.sin(ph * .35)) * 2.2; g.rotation.z = Math.cos(ph * .35) * .5; }
      if (o.swimmer) o.swimmer.arms.forEach((a, k) => a.rotation.x = Math.sin(ph * 1.4 + k * PI) * 2.2 - 1.2); if (o.rider && o.pedal) o.rider.legs.forEach((l, k) => l.rotation.x = Math.sin(ph * 1.5 + k * PI) * .9); if (o.skier) g.rotation.z = Math.sin(ph * .6) * .06;
      if (Math.random() < dt * r.v * 160 * (K.S.lite ? .4 : 1)) K.burst(g.position.x - 1.2, kind === 'sky' ? g.position.y : .25, g.position.z, 1, 1.3, kind === 'snow' || kind === 'water' || kind === 'sky' ? [0xffffff, 0xdff1ff] : kind === 'road' ? [0x999999, 0xbbbbbb] : [0xb08a5a, 0x8a6a3a]);
      if (o.smoke && Math.random() < dt * 3) K.burst(g.position.x + 1.6, 3.2, g.position.z, 2, 1, [0xdddddd, 0xaaaaaa]); if (o.wake && Math.random() < dt * 8) K.burst(g.position.x - 1.8, .3, g.position.z, 2, 2, [0xffffff, 0xbfe6ff]); });
    let mv = 0; R.forEach(r => mv = Math.max(mv, r.v)); K.fovAdd += (Math.min(16, Math.max(0, mv - .02) * 190) - K.fovAdd) * Math.min(1, dt * 3); K.speed((mv - .03) * 9); K.fx += (lx - K.fx) * Math.min(1, dt * 2); K.ico3.position.x = K.fx + 18; K.ico3.position.y = 13; const w = innerWidth / innerHeight;
    camGo(w < 1 ? [K.fx - 46, 21, 0, K.fx + 14, 1, 0] : [K.fx - 9, 8, 26, K.fx + 8, 1, 0], dt); K.sun.position.set(K.fx - 18, 30, 14); K.sun.target.position.set(K.fx, 0, 0);
    if ((hudT += K.rdt) > .5) { hudT = 0; $('#score').innerHTML = R.slice().sort((a, b) => b.x - a.x).slice(0, 3).map((r, i) => '<b style="color:' + ['#ffd23f', '#d0d6e0', '#e0915a'][i] + '">' + (i + 1) + '</b> ' + S.esc(r.u)).join(' &nbsp; ') || 'Hediye at, yarışa katıl!'; } };
}
const EV = [['flame', 'Seyirci coştu!'], ['gift', 'Hediye at, takımını öne geçir!'], ['star', 'Alkış zamanı!'], ['users', 'Yoruma takımının adını yaz!'], ['bolt', 'Heyecan zirvede!']];
setInterval(() => { if (K.win) return; K.exc = 2; K.burst(K.fx, 3, 0, 120, 8); const v = rnd(EV); K.say(S.ico(v[0], 40) + ' ' + v[1], 2.2); }, 22000);
K.beams(); K.motes(); if (mode === 'vs' && K.ar && K.ar.ball) { K.trails = [K.trail(K.ar.ball, '#ffffff', 14)]; }
Studio.demo(); K.loop();
})();
