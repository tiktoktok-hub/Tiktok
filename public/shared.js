/* Halay Studio - ortak cekirdek: websocket (hesaba ozel oda), muzik, acilis animasyonu, grafik, demo.
   Yukleme sirasi: three.js -> themes.js -> icons.js -> shared.js */
(() => {
const S = window.Studio, Q = new URLSearchParams(location.search);
S.acc = (Q.get('u') || '').replace(/^@/, '').toLowerCase().replace(/[^a-z0-9_.]/g, '');
S.embedded = self !== top;               // auto.html icindeki iframe mi?
S.clean = S.embedded || Q.has('clean');  // yayinda gorunmemesi gereken dugmeleri gizle
S.gifts = []; S.h = []; S.live = false; S.song = null; S.t0 = performance.now(); S.audio = new Audio();
S.on = f => S.h.push(f);
S.emit = m => S.h.forEach(f => { try { f(m); } catch (e) { console.error(e); } });
S.fly = () => Math.pow(1 - Math.min((performance.now() - S.t0) / 2800, 1), 3); // kamera giris ucusu 1 -> 0

/* hafif mod: ?lite (acik) / ?lite=0 (kapali); belirtilmezse zayif mobil cihazda otomatik */
S.mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
const lq = Q.get('lite'); S.lite = lq !== null ? lq !== '0' : (S.mobile && (navigator.hardwareConcurrency || 8) <= 6);
/* otomatik kalite: FPS dusukse cozunurlugu kademeli dusur, toparlanirsa geri yukselt */
S.watch = ren => {
  let pr = Math.min(devicePixelRatio || 1, S.lite ? 1 : 2); const base = pr; let n = 0, t0 = performance.now(); S.pr = pr;
  const f = () => {
    requestAnimationFrame(f); n++; const t = performance.now(); if (t - t0 < 3000) return;
    const fps = n * 1000 / (t - t0); n = 0; t0 = t; S.fps = Math.round(fps); if (document.hidden) return;
    if (fps < 28 && pr > .55) { pr = Math.max(.55, pr * .8); ren.setPixelRatio(pr); ren.setSize(innerWidth, innerHeight); S.pr = pr; }
    else if (fps > 56 && pr < base) { pr = Math.min(base, pr * 1.15); ren.setPixelRatio(pr); ren.setSize(innerWidth, innerHeight); S.pr = pr; }
  };
  requestAnimationFrame(f);
};

/* ses efektleri (WebAudio ile uretilir, dosya gerekmez). ?sfx=0 kapatir, ?vol=0-1 */
const SX = S.sfx = { on: Q.get('sfx') !== '0', vol: Math.min(1, Math.max(0, +(Q.get('vol') || .6))), ctx: null, last: {}, n: 0 };
const actx = () => { if (!SX.on) return null; try { if (!SX.ctx) SX.ctx = new (window.AudioContext || window.webkitAudioContext)(); if (SX.ctx.state === 'suspended') SX.ctx.resume(); return SX.ctx; } catch { return null; } };
addEventListener('pointerdown', actx);
const gEnv = (g, t, a, d, v) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, v * SX.vol), t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
const tone = (c, f, t, d, type, v, f2) => { const o = c.createOscillator(), g = c.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); gEnv(g, t, .01, d, v); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + .05); };
const noise = (c, t, d, v, fc, q) => { const n = c.sampleRate * d | 0, b = c.createBuffer(1, n, c.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1;
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = fc; f.Q.value = q || 1; gEnv(g, t, d * .35, d * .65, v); s.connect(f); f.connect(g); g.connect(c.destination); s.start(t); };
SX.play = n => {
  const c = actx(); if (!c) return; const t = c.currentTime, now = performance.now();
  if (SX.last[n] !== undefined && now - SX.last[n] < (n === 'like' ? 250 : 90)) return; SX.last[n] = now; SX.n++;
  switch (n) {
    case 'gift': tone(c, 660, t, .12, 'triangle', .25, 990); break;
    case 'big': [523, 659, 784, 1047].forEach((f, i) => tone(c, f, t + i * .07, .35, 'sawtooth', .16)); noise(c, t, .5, .12, 2500, .7); break;
    case 'goal': noise(c, t, 1.6, .5, 900, .6); tone(c, 220, t, .9, 'sawtooth', .25, 330); tone(c, 330, t + .05, .9, 'square', .12); break;
    case 'win': [523, 659, 784, 1047, 1319].forEach((f, i) => tone(c, f, t + i * .11, .5, 'triangle', .22)); noise(c, t + .2, 1.4, .35, 1200, .5); break;
    case 'cheer': noise(c, t, 1.1, .3, 1400, .5); break;
    case 'follow': tone(c, 880, t, .1, 'sine', .2); tone(c, 1320, t + .09, .18, 'sine', .2); break;
    case 'share': tone(c, 740, t, .1, 'sine', .2); tone(c, 988, t + .08, .1, 'sine', .2); tone(c, 1480, t + .16, .2, 'sine', .2); break;
    case 'like': tone(c, 1200, t, .05, 'square', .06); break;
    case 'whoosh': noise(c, t, .7, .25, 600, .8); tone(c, 180, t, .6, 'sine', .12, 700); break;
  }
};

/* avatarlar: sunucu vekili uzerinden (tuval/CORS sorunu olmaz) */
S.avUrl = u => u ? '/api/avatar?url=' + encodeURIComponent(u) : '';
S.avImg = (u, cb) => {
  if (!u) return; const c = S._av || (S._av = {});
  if (c[u]) { if (c[u].complete && c[u].naturalWidth) cb(c[u]); else c[u].addEventListener('load', () => cb(c[u])); return; }
  const im = new Image(); im.onload = () => cb(im); im.src = S.avUrl(u); c[u] = im;
};
S.avHtml = (u, sz = 18) => u ? '<img class="st-av" width="' + sz + '" height="' + sz + '" src="' + S.esc(S.avUrl(u)) + '" alt="" onerror="this.remove()">' : S.ico('user', sz - 2);
S.drawAv = (g, im, x, y, sz) => { g.save(); g.beginPath(); g.arc(x + sz / 2, y + sz / 2, sz / 2, 0, 6.283); g.clip(); g.drawImage(im, x, y, sz, sz); g.restore();
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2; g.beginPath(); g.arc(x + sz / 2, y + sz / 2, sz / 2, 0, 6.283); g.stroke(); };
S.top = null; S.tour = { on: false };

const css = document.createElement('style');
css.textContent = `
.ico{display:inline-block;vertical-align:-.2em;flex:none}
.st-av{border-radius:50%;vertical-align:-.3em;object-fit:cover;border:1px solid rgba(255,255,255,.5)}
.st-ov{position:fixed;inset:0;z-index:55;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;background:radial-gradient(circle at 50% 45%,rgba(75,29,143,.9),rgba(8,4,20,.95));color:#fff;font-family:system-ui,sans-serif;text-align:center;pointer-events:none;animation:stO .5s ease-out both;perspective:800px}
.st-ov.out{opacity:0;transition:opacity .6s}
@keyframes stO{0%{opacity:0;transform:scale(1.15)}100%{opacity:1;transform:none}}
.st-ov .big{font-weight:900;font-size:clamp(26px,8vw,54px);animation:stT 1.2s ease-out both;padding:0 14px}
.st-ov .sm{font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#ffb703;font-size:14px}
.st-ov .lst{font-size:16px;opacity:.9;line-height:1.7}
.st-ov .ic{animation:stI 1s cubic-bezier(.2,1.4,.4,1) both;filter:drop-shadow(0 0 18px #ffb703);color:#ffd23f}
.st-conf{position:absolute;top:-20px;width:10px;height:16px;border-radius:2px;animation:stF linear forwards}
@keyframes stF{to{transform:translateY(110vh) rotate(720deg)}}
.clean #back{display:none!important}
.st-conn{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 70px);transform:translateX(-50%);padding:6px 14px;border-radius:99px;background:rgba(20,10,40,.8);color:#ffb703;font:700 13px system-ui,sans-serif;opacity:0;transition:opacity .4s;pointer-events:none;z-index:40}
.st-chart{position:fixed;right:12px;top:calc(env(safe-area-inset-top,0px) + 64px);width:180px;height:145px;pointer-events:none;opacity:0;transition:opacity .5s;z-index:5}
.st-chart canvas{position:static!important;inset:auto!important;display:block!important;width:100%!important;height:100%!important}
.st-intro{position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:radial-gradient(circle at 50% 45%,rgba(75,29,143,.93),rgba(8,4,20,.98));pointer-events:none;perspective:800px;transition:opacity .8s}
.st-intro.out{opacity:0}
.st-ring{position:absolute;width:120px;height:120px;border-radius:50%;border:3px solid rgba(255,77,141,.9);opacity:0;animation:stR 1.7s ease-out forwards}
.st-ring.r2{border-color:rgba(255,183,3,.9);animation-delay:.25s}
@keyframes stR{0%{transform:scale(.2) rotateX(70deg);opacity:.9}100%{transform:scale(7) rotateX(70deg);opacity:0}}
.st-ic{color:#fff;filter:drop-shadow(0 0 18px #ff4d8d);animation:stI 1.1s cubic-bezier(.2,1.4,.4,1) both}
@keyframes stI{0%{transform:rotateY(-180deg) scale(.1);opacity:0}100%{transform:none;opacity:1}}
.st-t{font:900 clamp(24px,7vw,48px) system-ui,sans-serif;color:#fff;text-align:center;padding:0 16px;animation:stT 1.3s .25s ease-out both}
.st-s{font:700 13px system-ui,sans-serif;color:#ffb703;letter-spacing:.14em;text-transform:uppercase;animation:stT 1.3s .5s ease-out both}
@keyframes stT{0%{letter-spacing:.6em;opacity:0;transform:translateZ(-200px)}100%{letter-spacing:.04em;opacity:1;transform:none}}`;
document.head.appendChild(css);
if (S.clean) document.documentElement.classList.add('clean');

/* acilis animasyonu: halkalar + 3B donen ikon + baslik */
S.intro = (title, icon, sub) => {
  const d = document.createElement('div'); d.className = 'st-intro';
  d.innerHTML = '<div class="st-ring"></div><div class="st-ring r2"></div><div class="st-ic">' + S.ico(icon, 72, '#fff') + '</div><div class="st-t">' +
    S.esc(title) + '</div><div class="st-s">' + S.esc(sub || '') + '</div>';
  document.body.appendChild(d); SX.play('whoosh'); setTimeout(() => d.classList.add('out'), 1900); setTimeout(() => d.remove(), 2800);
};

/* tam ekran bilgi katmani (tur sonu, turnuva sampiyonu) */
S.overlay = (html, ms, confetti) => {
  if (S.embedded) return;
  const d = document.createElement('div'); d.className = 'st-ov'; d.innerHTML = html;
  if (confetti) for (let i = 0; i < 70; i++) { const c = document.createElement('i'); c.className = 'st-conf'; c.style.cssText = 'left:' + Math.random() * 100 + '%;background:hsl(' + Math.random() * 360 + ',90%,60%);animation-duration:' + (2.5 + Math.random() * 3) + 's;animation-delay:' + Math.random() * 1.5 + 's'; d.appendChild(c); }
  document.body.appendChild(d); setTimeout(() => d.classList.add('out'), ms - 600); setTimeout(() => d.remove(), ms);
};
S.tourSet = m => {
  const was = S.tour; S.tour = { ...m, endAt: performance.now() + (m.left || 0) * 1000 };
  const st = (m.standings || []).slice(0, 3).map((x, i) => (i + 1) + '. ' + S.esc(x.user) + ' · ' + x.pts).join('<br>');
  if (m.event === 'roundEnd') { SX.play('cheer'); S.overlay('<div class="sm">Tur ' + m.round + ' / ' + m.rounds + ' bitti</div><div class="ic">' + S.ico('crown', 80) + '</div><div class="big">' + (m.winner ? S.esc(m.winner) : 'Kazanan yok') + '</div><div class="lst">' + st + '</div><div class="sm">Sonraki tur birazdan</div>', 4500); }
  if (m.event === 'final') { SX.play('win'); S.overlay('<div class="sm">Turnuva şampiyonu</div><div class="ic">' + S.ico('trophy', 96) + '</div><div class="big">' + (m.winner ? S.esc(m.winner) : 'Kazanan yok') + '</div><div class="lst">' + st + '</div>', 12000, true); }
};

/* hediye akisi (son 60 sn, 5 sn'lik kovalar) -> grafik */
S.flowD = new Array(12).fill(0); S.flowAcc = 0;
S.flow = d => { S.flowAcc += +d || 0; };
setInterval(() => { S.flowD.push(S.flowAcc); S.flowAcc = 0; S.flowD.shift(); }, 5000);

const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
/* canli grafik paneli: en cok hediye (cubuk) + hediye akisi (cizgi) */
S.chart = () => {
  const el = document.createElement('div'); el.className = 'st-chart';
  const cv = document.createElement('canvas'); cv.width = 360; cv.height = 290; el.appendChild(cv); document.body.appendChild(el);
  const g = cv.getContext('2d'); let rows = [], cur = [];
  const mmss = v => { v = Math.max(0, v | 0); return String(v / 60 | 0).padStart(2, '0') + ':' + String(v % 60).padStart(2, '0'); };
  const draw = () => {
    requestAnimationFrame(draw);
    const live = S.flowD.slice(), T = S.tour, tourOn = T && T.on; live[live.length - 1] += S.flowAcc;
    const champ = tourOn && T.champ ? { n: T.champ, v: null, tag: 'TUR ŞAMPİYONU' } : (S.top && S.top.day && S.top.day[0] ? { n: S.top.day[0].user, v: S.top.day[0].dia, tag: 'GÜNÜN ŞAMPİYONU' } : null);
    if (!rows.length && !live.some(v => v > 0) && !champ && !tourOn) { el.style.opacity = 0; return; }
    el.style.opacity = 1; g.clearRect(0, 0, 360, 290);
    g.fillStyle = 'rgba(15,8,32,.66)'; rr(g, 0, 0, 360, 290, 22); g.fill();
    g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = '700 16px system-ui,sans-serif'; g.fillStyle = 'rgba(255,255,255,.7)'; g.fillText('EN ÇOK HEDİYE', 16, 24);
    if (tourOn) { g.textAlign = 'right'; g.fillStyle = '#ffb703'; g.fillText('TUR ' + T.round + '/' + T.rounds + '  ' + (T.gap ? 'ARA' : mmss((T.endAt - performance.now()) / 1000)), 344, 24); g.textAlign = 'left'; }
    if (champ) {
      S.drawIco(g, 'crown', 16, 35, 20, '#ffd23f', 2.2); g.font = '700 14px system-ui,sans-serif'; g.fillStyle = '#ffd23f';
      g.fillText(champ.tag, 42, 45); g.textAlign = 'right'; g.fillStyle = '#fff'; const nm = champ.n.length > 11 ? champ.n.slice(0, 10) + '…' : champ.n; g.fillText(nm + (champ.v ? '  ' + champ.v : ''), 344, 45); g.textAlign = 'left';
    }
    const mx = Math.max(1, ...rows.map(r => r.v));
    rows.slice(0, 5).forEach((r, i) => {
      cur[i] = (cur[i] || 0) + (r.v - (cur[i] || 0)) * .12;
      const y = 66 + i * 27, w = 44 + (cur[i] / mx) * 284;
      g.fillStyle = 'rgba(255,255,255,.08)'; rr(g, 16, y, 328, 22, 11); g.fill();
      g.fillStyle = r.c || '#ff4d8d'; rr(g, 16, y, Math.min(328, w), 22, 11); g.fill();
      const nm = r.l.length > 12 ? r.l.slice(0, 11) + '…' : r.l;
      g.font = '700 14px system-ui,sans-serif'; g.fillStyle = '#fff'; g.textAlign = 'left'; g.fillText(nm, 26, y + 12);
      g.textAlign = 'right'; g.fillText(String(r.v), 334, y + 12); g.textAlign = 'left';
    });
    const mf = Math.max(1, ...live), x0 = 16, x1 = 344, y0 = 280, h = 38;
    g.beginPath(); live.forEach((v, i) => { const x = x0 + i * (x1 - x0) / 11, y = y0 - v / mf * h; i ? g.lineTo(x, y) : g.moveTo(x, y); });
    g.lineTo(x1, y0); g.lineTo(x0, y0); g.closePath(); g.fillStyle = 'rgba(255,183,3,.28)'; g.fill();
    g.beginPath(); live.forEach((v, i) => { const x = x0 + i * (x1 - x0) / 11, y = y0 - v / mf * h; i ? g.lineTo(x, y) : g.moveTo(x, y); });
    g.strokeStyle = '#ffb703'; g.lineWidth = 3; g.lineJoin = 'round'; g.stroke();
  };
  draw();
  return { bars: r => { rows = r; } };
};

/* muzik (yalnizca ust sayfada calar; iframe'ler sessiz kalir) */
S.play = f => {
  if (S.embedded) return;
  if (!f) { S.audio.pause(); S.song = null; return; }
  S.song = f; S.audio.loop = true; S.audio.src = '/music/' + encodeURIComponent(f); S.audio.play().catch(() => {});
};
fetch('/api/gifts').then(r => r.json()).then(g => S.gifts = g).catch(() => {});
addEventListener('pointerdown', () => { if (S.song && S.audio.paused) S.audio.play().catch(() => {}); });

/* baglanti durumu rozeti (yalnizca ust sayfada) */
const pill = document.createElement('div'); pill.className = 'st-conn'; pill.textContent = 'Sunucuya bağlanılıyor…';
if (!S.embedded) document.body.appendChild(pill);
let pt; const pillUpd = () => { clearTimeout(pt); if (S.live || Q.has('demo')) pill.style.opacity = 0; else pt = setTimeout(() => pill.style.opacity = 1, 2500); };

if (location.protocol.startsWith('http')) {
  const go = () => {
    const ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws' + (S.acc ? '?u=' + encodeURIComponent(S.acc) : ''));
    ws.onopen = () => { S.live = true; pillUpd(); };
    ws.onmessage = e => { try { const m = JSON.parse(e.data); if (m.type === 'song') S.play(m.file); else { if (m.type === 'top') S.top = m; else if (m.type === 'tour') S.tourSet(m); S.emit(m); } } catch (_) {} };
    ws.onclose = () => { S.live = false; pillUpd(); setTimeout(go, 2000); };
    ws.onerror = () => { try { ws.close(); } catch (_) {} };
  };
  go(); pillUpd();
}

/* test akisi: sayfa linkine ?demo ekle (ornek: index.html?demo#vs-0-2) */
S.demo = () => {
  if (!Q.has('demo')) return;
  const N = ['Ayşe', 'Mehmet', 'Fatma', 'Ahmet', 'Elif', 'Mustafa', 'Zeynep', 'Emre'], pool = [],
    G = [['star', 'Gül', 1], ['heart', 'Kalp', 5], ['donut', 'Donut', 30], ['horn', 'Zurnacı', 299], ['crown', 'Aslan', 5000]];
  setInterval(() => {
    const g = G[Math.random() ** 3 * 5 | 0];
    const u = pool.length > 6 && Math.random() < .6 ? pool[Math.random() * pool.length | 0] : N[Math.random() * 8 | 0] + '_' + (10 + Math.random() * 89 | 0);
    if (!pool.includes(u)) pool.push(u);
    S.emit({ type: 'gift', user: u, icon: g[0], gift: g[1], diamonds: g[2] });
    if (Math.random() < .3) S.emit({ type: 'chat', user: u, text: Math.random() < .5 ? 'kırmızı' : 'mavi' });
  }, 900);
};
})();
