/* Halay Studio sunucusu - cok hesapli (her TikTok hesabi ayri "oda"), bagimlilik: ws + tiktok-live-connector */
import http from 'http';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath, pathToFileURL } from 'url';
import { WebSocketServer } from 'ws';

const D = path.dirname(fileURLToPath(import.meta.url));
const PUB = path.join(D, 'public');
const DATA = process.env.DATA_DIR || path.join(D, 'data');
const PORT = +process.env.PORT || 3000;
const GIFTS_FILE = process.env.GIFTS_FILE || path.join(D, 'gifts.json');
const RETRY = +process.env.RETRY_MS || 5000;
fs.mkdirSync(DATA, { recursive: true });

process.on('unhandledRejection', e => console.error('[hata]', e?.message || e));
process.on('uncaughtException', e => console.error('[hata]', e?.message || e));

/* ---- yonetici anahtari: ADMIN_KEY yoksa bir kez rastgele uretilir ve saklanir ---- */
let KEY = process.env.ADMIN_KEY;
const keyFile = path.join(DATA, 'admin.key');
if (!KEY) { try { KEY = fs.readFileSync(keyFile, 'utf8').trim(); } catch {} }
if (!KEY) { KEY = crypto.randomBytes(4).toString('hex'); fs.writeFileSync(keyFile, KEY); }
const sameKey = k => { const a = Buffer.from(String(k || '')), b = Buffer.from(KEY); return a.length === b.length && crypto.timingSafeEqual(a, b); };

/* ---- hediye tablosu (gifts.json) ---- */
let gCache = null, gTime = 0;
const gifts = () => {
  const f = GIFTS_FILE;
  try { const t = fs.statSync(f).mtimeMs; if (!gCache || t !== gTime) { gCache = JSON.parse(fs.readFileSync(f, 'utf8')).sort((a, b) => a.min - b.min); gTime = t; } } catch (e) { if (!gCache) gCache = []; }
  return gCache;
};
const resolveGift = (name, dia) => {
  const g = gifts(), n = String(name || '').toLowerCase();
  const ex = g.find(x => x.match && x.match.toLowerCase() === n);
  return { g: ex || [...g].reverse().find(x => dia >= x.min) || g[0] || { name: 'Hediye', icon: 'gift', min: 0 }, exact: !!ex };
};
const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const norm = s => String(s || '').trim().replace(/^@/, '').toLowerCase().replace(/[^a-z0-9_.]/g, '').slice(0, 40);

/* ---- odalar: hesap -> baglanti ---- */
const rooms = new Map();            // kullanici adi -> { name, conn, status, tries, off, gen, retry, demo }
const songs = new Map();            // oda -> sarki dosyasi
const primary = () => rooms.keys().next().value || '';
const saveAcc = () => { try { fs.writeFileSync(path.join(DATA, 'accounts.json'), JSON.stringify([...rooms.keys()])); } catch {} };
const getRoom = n => { let r = rooms.get(n); if (!r) rooms.set(n, r = { name: n, conn: null, status: 'hazır', tries: 0, off: false, gen: 0, retry: null, demo: null }); return r; };
const target = n => norm(n) || primary();   // hesap verilmediyse ilk hesap (yoksa hesapsiz sayfalar)

const wss = new WebSocketServer({ noServer: true });
/* odaya gonder: u=hesap isteyen sayfalar yalniz kendi hesabini, u'suz sayfalar ilk hesabi (varsayilan) alir */
const send = (room, m) => {
  const s = JSON.stringify({ ...m, room }), p = primary();
  for (const c of wss.clients) if (c.readyState === 1 && (c.room ? c.room === room : room === p || room === '')) c.send(s);
};
const clientsOf = room => { let n = 0; const p = primary(); for (const c of wss.clients) if (c.readyState === 1 && (c.room ? c.room === room : room === p)) n++; return n; };

/* ---- kalici liderlik: gunluk / haftalik / tum zamanlar (yalniz gercek hediyeler) ---- */
const lbFile = path.join(DATA, 'leaderboard.json'); let LB = readJson(lbFile, {}), lbDirty = false;
const TZN = process.env.TZ_NAME || 'Europe/Istanbul';
const dayKey = () => new Date().toLocaleDateString('sv-SE', { timeZone: TZN });
const weekKey = () => { const d = new Date(dayKey() + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return d.toISOString().slice(0, 10); };
const lbRoom = room => { const l = LB[room] || (LB[room] = { day: '', week: '', d: {}, w: {}, a: {} }), dk = dayKey(), wk = weekKey(); if (l.day !== dk) { l.day = dk; l.d = {}; } if (l.week !== wk) { l.week = wk; l.w = {}; } return l; };
const topOf = (o, n, k = 'dia') => Object.entries(o || {}).sort((a, b) => b[1] - a[1]).slice(0, n).map(([user, v]) => ({ user, [k]: v }));
const lbTop = (room, p, n = 10) => topOf(lbRoom(room)[p], n);
const lbAdd = (room, user, dia) => { const l = lbRoom(room); for (const k of ['d', 'w', 'a']) l[k][user] = (l[k][user] || 0) + dia; lbDirty = true; };
const lbSave = () => { if (!lbDirty) return; lbDirty = false; try { for (const l of Object.values(LB)) if (Object.keys(l.a).length > 3000) l.a = Object.fromEntries(topOf(l.a, 2000).map(x => [x.user, x.dia])); fs.writeFileSync(lbFile + '.tmp', JSON.stringify(LB)); fs.renameSync(lbFile + '.tmp', lbFile); } catch {} };
setInterval(lbSave, 5000).unref(); process.on('exit', lbSave);
const topTimers = new Map();
const topMsg = room => ({ type: 'top', day: lbTop(room, 'd', 5), week: lbTop(room, 'w', 5) });
const topPush = room => { if (topTimers.has(room)) return; topTimers.set(room, setTimeout(() => { topTimers.delete(room); send(room, topMsg(room)); }, 1500)); };

/* ---- sahne (uzaktan sablon degistirme) ---- */
const sceneFile = path.join(DATA, 'scenes.json'); const scenes = new Map(Object.entries(readJson(sceneFile, {})));
const saveScenes = () => { try { fs.writeFileSync(sceneFile, JSON.stringify(Object.fromEntries(scenes))); } catch {} };
const envN = v => Math.max(0, Math.min(9, +v | 0));
function cleanScene(b) {
  const m = String(b?.mode || ''); if (!['auto', 'halay', 'vs', 'rc'].includes(m)) return null;
  const o = { mode: m };
  if (m === 'vs' || m === 'rc') { o.i = Math.max(0, Math.min(99, +b.i | 0)); o.env = envN(b.env); }
  if (m === 'auto') {
    if (+b.dk > 0) o.dk = Math.min(60, Math.max(.5, +b.dk));
    if (b.only) o.only = String(b.only).split(',').filter(k => ['vs', 'rc', 'halay'].includes(k)).join(',');
    if (b.env !== undefined && b.env !== '' && b.env !== null) o.env = envN(b.env);
  }
  o.t = Date.now(); return o;
}
const setScene = (room, sc) => { if (sc) scenes.set(room, sc); else scenes.delete(room); saveScenes(); send(room, { type: 'scene', scene: sc || null }); };

/* ---- turnuva: N tur, her tur bir sablon; tur birincisi sonraki turda "sampiyon" ---- */
const tours = new Map(), GAP = +process.env.TOUR_GAP_MS || 5000, FINAL = +process.env.TOUR_FINAL_MS || 14000;
const tourPub = t => t ? { on: !!t.on, round: t.round, rounds: t.rounds, minutes: t.minutes, gap: !!t.gap, left: t.on && !t.gap ? Math.max(0, Math.round((t.endsAt - Date.now()) / 1000)) : 0, champ: t.champ || null, standings: topOf(t.pts, 5, 'pts'), roundTop: topOf(t.rp, 3, 'pts'), finished: !!t.finished } : { on: false };
const tourAdd = (room, user, dia) => { const t = tours.get(room); if (t && t.on && !t.gap) { t.pts[user] = (t.pts[user] || 0) + dia; t.rp[user] = (t.rp[user] || 0) + dia; } };
function tourRound(room, t) {
  if (!t.on) return;
  t.round++; t.gap = false; t.rp = {}; t.endsAt = Date.now() + t.minutes * 60000;
  const k = t.kinds[Math.random() * t.kinds.length | 0];
  setScene(room, cleanScene({ mode: k, i: Math.random() * 50 | 0, env: Math.random() * 10 | 0 }));
  send(room, { type: 'tour', ...tourPub(t), event: 'round' });
  t.timer = setTimeout(() => tourEnd(room, t), t.minutes * 60000);
}
function tourEnd(room, t) {
  clearTimeout(t.timer); const w = topOf(t.rp, 1, 'pts')[0]; t.champ = w ? w.user : null; t.gap = true;
  if (t.round >= t.rounds) {
    const f = topOf(t.pts, 1, 'pts')[0]; t.finished = true; t.on = false;
    send(room, { type: 'tour', ...tourPub(t), event: 'final', winner: f ? f.user : null });
    setTimeout(() => { if (tours.get(room) === t) setScene(room, null); }, FINAL); return;
  }
  send(room, { type: 'tour', ...tourPub(t), event: 'roundEnd', winner: t.champ });
  t.timer = setTimeout(() => tourRound(room, t), GAP);
}
function tourStart(room, b) {
  const old = tours.get(room); if (old) { old.on = false; clearTimeout(old.timer); }
  const kinds = (Array.isArray(b.kinds) ? b.kinds : ['vs', 'rc']).filter(k => k === 'vs' || k === 'rc'), t = { on: true, round: 0, rounds: Math.max(1, Math.min(20, +b.rounds | 0 || 5)), minutes: Math.max(.02, Math.min(30, +b.minutes || 4)), kinds: kinds.length ? kinds : ['vs', 'rc'], pts: {}, rp: {}, champ: null, gap: false, finished: false };
  tours.set(room, t); tourRound(room, t); return t;
}
function tourStop(room) { const t = tours.get(room); if (!t) return; t.on = false; clearTimeout(t.timer); tours.delete(room); send(room, { type: 'tour', on: false, event: 'stop' }); setScene(room, null); }

/* hediye cikisi: oda + (gercekse) liderlik + turnuva */
function pushGift(room, m, real) { send(room, m); if (real) { lbAdd(room, m.user, m.diamonds); topPush(room); } tourAdd(room, m.user, m.diamonds); }
const pfpOf = d => d.user?.profilePictureUrl ?? d.profilePictureUrl ?? d.user?.profilePicture?.url?.[0] ?? d.user?.avatarThumb?.urlList?.[0] ?? null;
const roomInit = room => { const out = []; const sc = scenes.get(room); if (sc) out.push({ type: 'scene', scene: sc }); const t = tours.get(room); if (t) out.push({ type: 'tour', ...tourPub(t), event: 'state' }); out.push(topMsg(room)); return out; };

/* ---- avatar vekili (CORS/tuval sorunu olmasin diye) ---- */
const AV_OK = new RegExp(process.env.AVATAR_ALLOW || '(^|\\.)(tiktokcdn(-us|-eu)?\\.com|ibytedtos\\.com|ibyteimg\\.com|byteimg\\.com|tiktokv\\.(com|us)|muscdn\\.com)$', 'i');
const avCache = new Map();
async function avatar(res, raw) {
  let u; try { u = new URL(String(raw)); } catch { return json(res, 400, { error: 'adres geçersiz' }); }
  if (!(u.protocol === 'https:' || (u.protocol === 'http:' && process.env.AVATAR_ALLOW)) || !AV_OK.test(u.hostname)) return json(res, 400, { error: 'adres izinli değil' });
  let hit = avCache.get(u.href);
  if (!hit) {
    try {
      const r = await fetch(u, { redirect: 'manual', signal: AbortSignal.timeout(4000) }), ct = r.headers.get('content-type') || '';
      if (!r.ok || !ct.startsWith('image/')) return json(res, 502, { error: 'görsel alınamadı' });
      const buf = Buffer.from(await r.arrayBuffer()); if (buf.length > 400000) return json(res, 502, { error: 'görsel çok büyük' });
      hit = { ct, buf }; avCache.set(u.href, hit); if (avCache.size > 300) avCache.delete(avCache.keys().next().value);
    } catch { return json(res, 502, { error: 'görsel alınamadı' }); }
  }
  res.writeHead(200, { 'content-type': hit.ct, 'cache-control': 'public, max-age=86400', 'content-length': hit.buf.length }); res.end(hit.buf);
}

/* ---- hediye tablosu dogrulama + yazma ---- */
function cleanGifts(a) {
  if (!Array.isArray(a) || a.length < 1 || a.length > 60) throw new Error('1 ile 60 arası hediye olmalı');
  return a.map(x => {
    const name = String(x?.name || '').trim().slice(0, 24); if (!name) throw new Error('hediye adı boş olamaz');
    const o = { icon: /^[a-z0-9]{2,20}$/.test(x.icon) ? x.icon : 'gift', name, min: Math.max(0, Math.min(1e7, +x.min || 0)) };
    if (x.match && String(x.match).trim()) o.match = String(x.match).trim().slice(0, 40);
    if (['saz', 'zurna', 'davul'].includes(x.role)) o.role = x.role; return o;
  });
}

/* ---- TikTok kutuphanesi (kurulu degilse sunucu yine calisir, test/demo kullanilabilir) ---- */
let lib = null, libErr = '';
async function loadLib() {
  if (lib !== null) return lib;
  const spec = process.env.TIKTOK_LIB ? pathToFileURL(path.resolve(process.env.TIKTOK_LIB)).href : 'tiktok-live-connector';
  try { const m = await import(spec); lib = m.TikTokLiveConnection ? m : (m.default || m); } catch (e) { lib = false; libErr = e.message; }
  return lib;
}
const killConn = r => { try { r.conn?.disconnect(); } catch {} r.conn = null; };
const later = r => {
  if (r.off) return;
  clearTimeout(r.retry); r.tries++;
  r.retry = setTimeout(() => open(r), Math.min(60000, RETRY * r.tries));
};

function onGift(r, d) {
  const gt = d.giftDetails?.giftType ?? d.giftType;
  if (gt === 1 && !d.repeatEnd) return;                      // seri hediyede yalniz bitisi say
  const dia = (d.giftDetails?.diamondCount ?? d.diamondCount ?? 1) * Math.max(1, d.repeatCount || 1);
  const raw = d.giftDetails?.giftName ?? d.giftName, { g, exact } = resolveGift(raw, dia);
  pushGift(r.name, { type: 'gift', user: d.user?.uniqueId ?? d.uniqueId ?? 'anonim', pfp: pfpOf(d),
    gift: exact ? g.name : (raw || g.name), icon: g.icon || 'gift', role: g.role || null, diamonds: dia }, true);
}

async function open(r) {
  const L = await loadLib();
  if (!L || !L.TikTokLiveConnection) { r.status = 'hata: tiktok-live-connector kurulu değil'; return false; }
  if (process.env.EULER_KEY && L.SignConfig) L.SignConfig.apiKey = process.env.EULER_KEY;
  killConn(r);
  const gen = ++r.gen, c = new L.TikTokLiveConnection(r.name, process.env.EULER_KEY ? { signApiKey: process.env.EULER_KEY } : {});
  r.conn = c; r.status = 'bağlanıyor';
  const on = (names, fn) => [...new Set(names.filter(Boolean))].forEach(n => c.on(n, d => { if (r.gen === gen) fn(d); }));
  on([L.WebcastEvent?.GIFT, 'gift'], d => onGift(r, d));
  on([L.WebcastEvent?.CHAT, 'chat'], d => send(r.name, { type: 'chat', user: d.user?.uniqueId ?? d.uniqueId, text: d.comment }));
  on([L.WebcastEvent?.LIKE, 'like'], d => {          // begeniler seri gelir: 0.5 sn'de bir toplu gonder
    r.likeAcc = (r.likeAcc || 0) + (+d.likeCount || 1); r.likeUser = d.user?.uniqueId ?? d.uniqueId ?? r.likeUser;
    if (!r.likeT) r.likeT = setTimeout(() => { r.likeT = null; send(r.name, { type: 'like', user: r.likeUser, count: r.likeAcc, total: d.totalLikeCount ?? null }); r.likeAcc = 0; }, 500);
  });
  on([L.WebcastEvent?.FOLLOW, 'follow'], d => send(r.name, { type: 'follow', user: d.user?.uniqueId ?? d.uniqueId ?? 'anonim', pfp: pfpOf(d) }));
  on([L.WebcastEvent?.SHARE, 'share'], d => send(r.name, { type: 'share', user: d.user?.uniqueId ?? d.uniqueId ?? 'anonim', pfp: pfpOf(d) }));
  on(['social'], d => { const t = String(d.displayType || d.label || ''); const k = /follow/i.test(t) ? 'follow' : /share/i.test(t) ? 'share' : null; if (k) send(r.name, { type: k, user: d.user?.uniqueId ?? d.uniqueId ?? 'anonim', pfp: pfpOf(d) }); });
  on([L.ControlEvent?.DISCONNECTED, L.WebcastEvent?.DISCONNECTED, 'disconnected'], () => { r.status = 'bağlantı koptu, yeniden deneniyor'; later(r); });
  on([L.WebcastEvent?.STREAM_END, 'streamEnd'], () => { r.status = 'yayın bitti, yeni yayın beklenir'; });
  on([L.ControlEvent?.ERROR, L.WebcastEvent?.ERROR, 'error'], e => { if (process.env.DEBUG) console.error('[' + r.name + ']', e?.message || e); });
  try { await c.connect(); if (r.gen !== gen) return false; r.status = 'bağlandı'; r.tries = 0; return true; }
  catch (e) { if (r.gen === gen) { r.status = 'yayın kapalı, açılınca otomatik bağlanır'; r.err = String(e?.message || e).slice(0, 160); later(r); } return false; }
}

function startDemo(r) {
  if (r.demo) return;
  const N = ['Ayşe', 'Mehmet', 'Fatma', 'Ahmet', 'Elif', 'Mustafa', 'Zeynep', 'Emre'], pool = [];
  r.demo = setInterval(() => {
    const g = gifts(), x = g[Math.random() ** 3 * g.length | 0];
    const u = pool.length > 6 && Math.random() < .6 ? pool[Math.random() * pool.length | 0] : N[Math.random() * 8 | 0] + '_' + (10 + Math.random() * 89 | 0);
    if (!pool.includes(u)) pool.push(u);
    pushGift(r.name, { type: 'gift', user: u, gift: x.name, icon: x.icon, role: x.role || null, diamonds: x.min }, false);
    if (Math.random() < .3) send(r.name, { type: 'chat', user: u, text: Math.random() < .5 ? 'kırmızı' : 'mavi' });
  }, 1200);
}
const stopDemo = r => { clearInterval(r.demo); r.demo = null; };
const demoRooms = new Map();        // hesapsiz (varsayilan) oda icin demo

const state = () => ({
  lib: lib !== false, libErr, primary: primary() || null, version: '2.0.0',
  accounts: [...rooms.values()].map(r => ({ user: r.name, status: r.status, live: r.status === 'bağlandı', demo: !!r.demo, song: songs.get(r.name) || null, clients: clientsOf(r.name), err: r.err || null, scene: scenes.get(r.name) || null, tour: tourPub(tours.get(r.name)) })),
});

/* ---- HTTP ---- */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8' };
function serve(req, res, p) {
  let f; try { f = decodeURIComponent(p); } catch { res.writeHead(400); return res.end('bad'); }
  if (f.endsWith('/')) f += 'index.html';
  const full = path.join(PUB, f);
  if (full !== PUB && !full.startsWith(PUB + path.sep)) { res.writeHead(404); return res.end('yok'); }
  fs.stat(full, (e, st) => {
    if (e || !st.isFile()) { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); return res.end('bulunamadı'); }
    const ext = path.extname(full).toLowerCase(), h = { 'content-type': MIME[ext] || 'application/octet-stream', 'accept-ranges': 'bytes', 'cache-control': /\.(html|js)$/.test(ext) ? 'no-cache' : 'public, max-age=3600' };
    const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    if (m && (m[1] || m[2])) {
      let a = m[1] ? +m[1] : Math.max(0, st.size - +m[2]), b = m[1] && m[2] ? Math.min(+m[2], st.size - 1) : st.size - 1;
      if (a > b || a >= st.size) { res.writeHead(416, { 'content-range': 'bytes */' + st.size }); return res.end(); }
      res.writeHead(206, { ...h, 'content-range': `bytes ${a}-${b}/${st.size}`, 'content-length': b - a + 1 });
      return fs.createReadStream(full, { start: a, end: b }).pipe(res);
    }
    res.writeHead(200, { ...h, 'content-length': st.size });
    fs.createReadStream(full).pipe(res);
  });
}

const fails = new Map();
const body = req => new Promise((ok, no) => {
  let s = '', n = 0;
  req.on('data', c => { n += c.length; if (n > 20000) { no(new Error('çok büyük')); req.destroy(); } else s += c; });
  req.on('end', () => { try { ok(s ? JSON.parse(s) : {}); } catch { no(new Error('geçersiz JSON')); } });
  req.on('error', no);
});
const json = (res, code, o) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(o)); };

async function api(req, res, p, U) {
  const GET = req.method === 'GET';
  if (GET && p === '/api/ping') return json(res, 200, { ok: true });
  if (GET && p === '/api/gifts') return json(res, 200, gifts());
  if (GET && p === '/api/state') return json(res, 200, state());
  if (GET && p === '/api/top') { const room = norm(U.searchParams.get('room')) || primary(), per = { day: 'd', week: 'w', all: 'a' }[U.searchParams.get('p')] || 'd'; return json(res, 200, lbTop(room, per, Math.min(50, +U.searchParams.get('n') || 10))); }
  if (GET && p === '/api/avatar') return await avatar(res, U.searchParams.get('url'));
  if (GET && p === '/api/songs') return json(res, 200, fs.readdirSync(path.join(PUB, 'music')).filter(f => /\.(mp3|ogg|wav|m4a)$/i.test(f)));
  if (req.method !== 'POST') return json(res, 404, { error: 'yok' });
  const ip = req.socket.remoteAddress, f = fails.get(ip) || { n: 0, t: Date.now() };
  if (Date.now() - f.t > 60000) { f.n = 0; f.t = Date.now(); }
  if (f.n >= 10) return json(res, 429, { error: 'çok fazla yanlış deneme, 1 dakika bekle' });
  if (!sameKey(req.headers['x-key'])) { f.n++; fails.set(ip, f); return json(res, 401, { error: 'yönetici anahtarı yanlış' }); }
  let b; try { b = await body(req); } catch (e) { return json(res, 400, { error: e.message }); }
  if (p === '/api/auth') return json(res, 200, { ok: true });
  if (p === '/api/connect') {
    const n = norm(b.user); if (!n) return json(res, 400, { error: 'kullanıcı adı geçersiz' });
    const r = getRoom(n); r.off = false; r.tries = 0; saveAcc(); await open(r); return json(res, 200, state());
  }
  if (p === '/api/disconnect') {
    const n = norm(b.user), r = rooms.get(n); if (!r) return json(res, 404, { error: 'hesap yok' });
    r.off = true; clearTimeout(r.retry); r.gen++; killConn(r); stopDemo(r); if (tours.has(n)) tourStop(n); rooms.delete(n); songs.delete(n); saveAcc(); return json(res, 200, state());
  }
  const t = target(b.room);
  if (p === '/api/song') { const f2 = b.file ? path.basename(String(b.file)) : null; if (f2) songs.set(t, f2); else songs.delete(t); send(t, { type: 'song', file: f2 }); return json(res, 200, state()); }
  if (p === '/api/gift') {
    const g = gifts()[+b.i] || gifts()[0]; if (!g) return json(res, 400, { error: 'gifts.json boş' });
    pushGift(t, { type: 'gift', user: String(b.user || 'Test_' + (10 + Math.random() * 89 | 0)).slice(0, 30), pfp: b.pfp ? String(b.pfp).slice(0, 300) : null, gift: g.name, icon: g.icon, role: g.role || null, diamonds: +b.diamonds > 0 ? +b.diamonds : g.min }, !!b.real);
    return json(res, 200, { ok: true });
  }
  if (p === '/api/chat') { send(t, { type: 'chat', user: String(b.user || 'Test_' + (10 + Math.random() * 89 | 0)).slice(0, 30), text: String(b.text || '').slice(0, 200) }); return json(res, 200, { ok: true }); }
  if (p === '/api/event') {
    const k = ['like', 'follow', 'share'].includes(b.type) ? b.type : null; if (!k) return json(res, 400, { error: 'tür geçersiz' });
    send(t, { type: k, user: String(b.user || 'Test_' + (10 + Math.random() * 89 | 0)).slice(0, 30), count: Math.max(1, Math.min(1000, +b.count || 20)), pfp: b.pfp ? String(b.pfp).slice(0, 300) : null }); return json(res, 200, { ok: true });
  }
  if (p === '/api/scene') { const sc = b.scene ? cleanScene(b.scene) : null; if (b.scene && !sc) return json(res, 400, { error: 'sahne geçersiz' }); setScene(t, sc); return json(res, 200, state()); }
  if (p === '/api/tour') { if (b.on) tourStart(t, b); else tourStop(t); return json(res, 200, state()); }
  if (p === '/api/gifts') {
    let g; try { g = cleanGifts(b.gifts); } catch (e) { return json(res, 400, { error: e.message }); }
    const f = GIFTS_FILE; fs.writeFileSync(f + '.tmp', JSON.stringify(g, null, 1)); fs.renameSync(f + '.tmp', f); gCache = null; return json(res, 200, { ok: true, count: g.length });
  }
  if (p === '/api/tiktok-gifts') {
    const c = rooms.get(t)?.conn; if (!c || typeof c.fetchAvailableGifts !== 'function') return json(res, 400, { error: 'önce hesabı bağla (ve yayın açık olsun)' });
    try { const l = await c.fetchAvailableGifts(); return json(res, 200, (l || []).map(x => ({ name: x.name, dia: x.diamond_count ?? x.diamondCount ?? x.diamonds ?? 0 })).filter(x => x.name).sort((a, b) => a.dia - b.dia).slice(0, 500)); }
    catch (e) { return json(res, 502, { error: 'liste alınamadı: ' + String(e.message || e).slice(0, 80) }); }
  }
  if (p === '/api/top/reset') { const l = lbRoom(t), per = { day: 'd', week: 'w', all: 'a' }[b.p]; if (!per) return json(res, 400, { error: 'dönem geçersiz' }); l[per] = {}; lbDirty = true; lbSave(); send(t, topMsg(t)); return json(res, 200, { ok: true }); }
  if (p === '/api/demo') {
    let r = rooms.get(t) || demoRooms.get(t);
    if (!r && b.on) { r = { name: t, demo: null }; demoRooms.set(t, r); }
    if (r) { if (b.on) startDemo(r); else stopDemo(r); }
    return json(res, 200, state());
  }
  return json(res, 404, { error: 'yok' });
}

const srv = http.createServer(async (req, res) => {
  try {
    const U = new URL(req.url, 'http://x'), p = U.pathname;
    if (p.startsWith('/api/')) return await api(req, res, p, U);
    return serve(req, res, p);
  } catch (e) { try { res.writeHead(500); res.end('hata'); } catch {} }
});
srv.on('upgrade', (req, sock, head) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname !== '/ws') return sock.destroy();
  wss.handleUpgrade(req, sock, head, ws => {
    ws.room = norm(u.searchParams.get('u')); ws.alive = true;
    ws.on('pong', () => ws.alive = true); ws.on('error', () => {});
    const rm = ws.room || primary(), s = songs.get(rm); ws.send(JSON.stringify({ type: 'song', file: s || null })); roomInit(rm).forEach(m => ws.send(JSON.stringify({ ...m, room: rm })));
    wss.emit('connection', ws, req);
  });
});
setInterval(() => wss.clients.forEach(c => { if (!c.alive) return c.terminate(); c.alive = false; try { c.ping(); } catch {} }), 25000).unref();

srv.listen(PORT, '0.0.0.0', () => {
  console.log('Halay Studio hazır:  http://localhost:' + PORT);
  console.log('Yönetim paneli:      http://localhost:' + PORT + '/admin.html');
  console.log('Yönetici anahtarı:   ' + KEY);
  loadLib().then(L => { if (!L) console.log('UYARI: tiktok-live-connector yüklenemedi -> ' + libErr + '  (demo/test çalışır, canlı bağlantı çalışmaz)'); });
  const saved = (() => { try { return JSON.parse(fs.readFileSync(path.join(DATA, 'accounts.json'), 'utf8')); } catch { return []; } })();
  const boot = [...new Set([...saved, ...String(process.env.TIKTOK_USER || '').split(',')].map(norm).filter(Boolean))];
  (async () => { for (const n of boot) { const r = getRoom(n); await open(r); } })();
});
