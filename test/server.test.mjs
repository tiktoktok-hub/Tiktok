/* Sunucu testi: node test/server.test.mjs   (sahte TikTok kutuphanesi ile, internet gerekmez) */
import { spawn } from 'child_process';
import fs from 'fs'; import os from 'os'; import path from 'path';
import { fileURLToPath } from 'url';
import WebSocket from 'ws';

const D = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0; const bad = [];
const ok = (c, name) => { if (c) pass++; else { fail++; bad.push(name); } console.log((c ? '  OK   ' : '  HATA ') + name); };

function boot(port, ctl, extra = {}, dir) {
  const data = dir || fs.mkdtempSync(path.join(os.tmpdir(), 'halay-'));
  const gf = path.join(data, 'gifts.json'); if (!fs.existsSync(gf)) fs.copyFileSync(path.join(D, 'gifts.json'), gf);
  const p = spawn('node', ['server.js'], { cwd: D, env: { ...process.env, PORT: port, ADMIN_KEY: 'k1', DATA_DIR: data, TIKTOK_LIB: 'test/fake-tiktok.mjs', FAKE_CTL_PORT: ctl, GIFTS_FILE: gf, RETRY_MS: 150, AVATAR_ALLOW: '^127\\.0\\.0\\.1$', TOUR_GAP_MS: 400, TOUR_FINAL_MS: 700, ...extra }, stdio: 'ignore' });
  return { p, data, port, ctl, stop: () => p.kill() };
}
const H = s => 'http://127.0.0.1:' + s.port, C = s => 'http://127.0.0.1:' + s.ctl;
async function up(s) { for (let i = 0; i < 60; i++) { try { if ((await fetch(H(s) + '/api/ping')).ok) return; } catch {} await sleep(100); } throw new Error('sunucu açılmadı'); }
const post = (s, p, b, key = 'k1') => fetch(H(s) + p, { method: 'POST', headers: { 'content-type': 'application/json', 'x-key': key }, body: typeof b === 'string' ? b : JSON.stringify(b || {}) });
const st = async s => (await fetch(H(s) + '/api/state')).json();
const emit = (s, user, ev, data) => fetch(C(s) + '/emit?user=' + user, { method: 'POST', body: JSON.stringify({ ev, data }) });
const ctl = (s, path2, user) => fetch(C(s) + path2 + '?user=' + (user || ''), { method: 'POST' }).then(r => r.json());
function client(s, u) {
  const ws = new WebSocket('ws://127.0.0.1:' + s.port + '/ws' + (u ? '?u=' + u : '')), c = { msgs: [], ws };
  ws.on('message', d => c.msgs.push(JSON.parse(d)));
  c.ready = new Promise(r => ws.on('open', r));
  c.of = t => c.msgs.filter(m => m.type === t);
  return c;
}
async function until(f, ms = 3000) { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return true; await sleep(50); } return false; }
const gift = (name, dia, extra = {}) => ({ giftDetails: { giftName: name, diamondCount: dia, giftType: 0 }, repeatCount: 1, repeatEnd: true, user: { uniqueId: 'fan1' }, ...extra });

/* ===== 1) ana sunucu ===== */
const S = boot(3911, 3912); await up(S);
console.log('\n[Statik dosyalar ve güvenlik]');
let r = await fetch(H(S) + '/'); ok(r.status === 200 && (await r.text()).includes('Halay Studio'), 'ana sayfa açılıyor');
r = await fetch(H(S) + '/shared.js'); ok(r.status === 200 && r.headers.get('content-type').includes('javascript'), 'shared.js doğru MIME');
r = await fetch(H(S) + '/%2e%2e/server.js'); ok(r.status === 404, 'klasör dışına çıkış engelli (..)');
r = await fetch(H(S) + '/..%2fserver.js'); ok(r.status === 404, 'klasör dışına çıkış engelli (%2f)');
r = await fetch(H(S) + '/music/OKU.txt', { headers: { range: 'bytes=0-4' } }); ok(r.status === 206 && (await r.text()).length === 5, 'Range isteği (müzik için) çalışıyor');
r = await post(S, '/api/connect', { user: 'x' }, ''); ok(r.status === 401, 'anahtarsız bağlanma reddedilir');
r = await post(S, '/api/connect', { user: 'x' }, 'yanlis'); ok(r.status === 401, 'yanlış anahtar reddedilir');
r = await post(S, '/api/connect', { user: '!!!' }); ok(r.status === 400, 'geçersiz kullanıcı adı reddedilir');
r = await post(S, '/api/connect', '{bozuk json'); ok(r.status === 400, 'bozuk JSON 400 döner');
r = await post(S, '/api/auth'); ok(r.status === 200, 'doğru anahtar kabul edilir');

console.log('\n[Çoklu hesap]');
r = await (await post(S, '/api/connect', { user: '@Alice' })).json();
ok(r.accounts.length === 1 && r.accounts[0].user === 'alice' && r.accounts[0].live, '1. hesap (@Alice -> alice) bağlandı');
r = await (await post(S, '/api/connect', { user: 'bob' })).json();
ok(r.accounts.length === 2 && r.accounts.every(a => a.live), '2. hesap aynı anda bağlandı');
const A = client(S, 'alice'), A2 = client(S, 'alice'), B = client(S, 'bob'), N = client(S), X = client(S, 'nobody');
await Promise.all([A, A2, B, N, X].map(c => c.ready)); await sleep(100);

await emit(S, 'alice', 'gift', gift('Rose', 1));
await until(() => A.of('gift').length && N.of('gift').length); await sleep(150);
ok(A.of('gift').length === 1 && A2.of('gift').length === 1, 'alice hediyesi alice sayfalarına (aynı şablon 2 sekme) gitti');
ok(B.of('gift').length === 0 && X.of('gift').length === 0, 'alice hediyesi bob ve başkasına SIZMADI');
ok(N.of('gift').length === 1, 'hesapsız sayfa ilk hesabı (varsayılan) izliyor');
const g1 = A.of('gift')[0]; ok(g1.gift === 'Gül' && g1.icon === 'star' && g1.diamonds === 1 && g1.user === 'fan1', 'Rose -> Gül, ikon, elmas, kullanıcı doğru');

await emit(S, 'bob', 'gift', gift('Corgi', 299, { user: { uniqueId: 'fan2' } }));
await until(() => B.of('gift').length); await sleep(150);
ok(B.of('gift').length === 1 && A.of('gift').length === 1 && N.of('gift').length === 1, 'bob hediyesi yalnız bob sayfasına gitti');
ok(B.of('gift')[0].role === 'zurna', 'Corgi -> zurnacı rolü');

console.log('\n[Hediye mantığı]');
await emit(S, 'bob', 'gift', gift('Mystery Box', 120, { user: { uniqueId: 'fan3' } })); await until(() => B.of('gift').length === 2);
const m = B.of('gift')[1]; ok(m.gift === 'Mystery Box' && m.diamonds === 120 && m.role === 'saz', 'bilinmeyen hediye: gerçek adı + elmas eşiğine göre rol');
await emit(S, 'bob', 'gift', gift('Rose', 10, { giftDetails: { giftName: 'Rose', diamondCount: 10, giftType: 1 }, repeatEnd: false, repeatCount: 3 })); await sleep(250);
ok(B.of('gift').length === 2, 'seri hediye devam ederken sayılmaz');
await emit(S, 'bob', 'gift', gift('Rose', 10, { giftDetails: { giftName: 'Rose', diamondCount: 10, giftType: 1 }, repeatEnd: true, repeatCount: 5 })); await until(() => B.of('gift').length === 3);
ok(B.of('gift')[2].diamonds === 50, 'seri bitince elmas x tekrar (10x5=50)');
await emit(S, 'bob', 'chat', { user: { uniqueId: 'fan2' }, comment: 'mavi' }); await until(() => B.of('chat').length);
ok(B.of('chat')[0].text === 'mavi' && B.of('chat')[0].user === 'fan2', 'yorum iletiliyor (takım seçimi için)');

console.log('\n[Test API (yönetim paneli)]');
await post(S, '/api/gift', { room: 'bob', i: 5 }); await until(() => B.of('gift').length === 4);
ok(B.of('gift')[3].gift === 'Davulcu' && A.of('gift').length === 1, 'test hediyesi seçilen hesaba gitti');
await post(S, '/api/gift', {}); await until(() => A.of('gift').length === 2);
ok(A.of('gift')[1].gift === 'Gül' && N.of('gift').length === 2, 'hesap verilmezse varsayılan (ilk) hesaba gider');
await post(S, '/api/chat', { room: 'alice', text: 'kırmızı', user: 'tester' }); await until(() => A.of('chat').length);
ok(A.of('chat')[0].text === 'kırmızı', 'test yorumu geliyor');
await post(S, '/api/song', { room: 'alice', file: '../../etc/x.mp3' }); await until(() => A.of('song').length >= 2);
ok(A.of('song').at(-1).file === 'x.mp3', 'şarkı adı güvenli hale getirilir (path.basename)');
ok(B.of('song').every(s => s.file === null), 'şarkı yalnız seçilen hesapta çalar');
const A3 = client(S, 'alice'); await A3.ready; await sleep(150); ok(A3.of('song')[0].file === 'x.mp3', 'sonradan açılan sayfa mevcut şarkıyı alır');
await post(S, '/api/demo', { room: 'bob', on: true }); ok(await until(() => B.of('gift').length >= 6, 4000), 'sunucu demo modu hediye üretiyor');
await post(S, '/api/demo', { room: 'bob', on: false }); await sleep(300); const nb = B.of('gift').length; await sleep(1700);
ok(B.of('gift').length === nb, 'demo kapatılınca durur');

console.log('\n[Kopma / yeniden bağlanma]');
await ctl(S, '/drop', 'alice');
ok(await until(async () => (await st(S)).accounts.find(a => a.user === 'alice').status.includes('koptu'), 2000), 'kopma algılanır');
ok(await until(async () => (await st(S)).accounts.find(a => a.user === 'alice').live, 4000), 'otomatik yeniden bağlanır');
const before = A.of('gift').length; await emit(S, 'alice', 'gift', gift('Rose', 1)); ok(await until(() => A.of('gift').length === before + 1), 'yeniden bağlandıktan sonra hediyeler akıyor');
await ctl(S, '/offline', 'carol');
r = await (await post(S, '/api/connect', { user: 'carol' })).json();
ok(/yayın kapalı/.test(r.accounts.find(a => a.user === 'carol').status), 'yayın kapalıyken bağlan: hata değil, bekleme durumu');
await ctl(S, '/online', 'carol');
ok(await until(async () => (await st(S)).accounts.find(a => a.user === 'carol').live, 4000), 'yayın açılınca kendi kendine bağlanır');

console.log('\n[Beğeni / takip / paylaşım olayları]');
await emit(S, 'alice', 'follow', { user: { uniqueId: 'takipci1' } }); await until(() => A.of('follow').length);
ok(A.of('follow')[0].user === 'takipci1' && B.of('follow').length === 0, 'takip olayı iletildi (yalnız kendi hesabına)');
await emit(S, 'alice', 'share', { user: { uniqueId: 'payla1' } }); await until(() => A.of('share').length); ok(A.of('share').length === 1, 'paylaşım olayı iletildi');
for (let i = 0; i < 5; i++) await emit(S, 'alice', 'like', { likeCount: 3, totalLikeCount: 100 + i, user: { uniqueId: 'begeni1' } });
await until(() => A.of('like').length); await sleep(700);
ok(A.of('like').length >= 1 && A.of('like').length <= 2 && A.of('like').reduce((n, m) => n + m.count, 0) === 15, 'beğeniler toplu gönderiliyor (15 beğeni, birkaç mesaj)');
await post(S, '/api/event', { room: 'alice', type: 'follow', user: 'tst' }); await until(() => A.of('follow').length === 2); ok(A.of('follow').length === 2, 'panelden test olayı gönderilebiliyor');
r = await post(S, '/api/event', { room: 'alice', type: 'hack' }); ok(r.status === 400, 'geçersiz olay türü reddedilir');

console.log('\n[Sahne (uzaktan şablon değiştirme)]');
const A4 = client(S, 'alice'), B2 = client(S, 'bob'); await Promise.all([A4.ready, B2.ready]);
await post(S, '/api/scene', { room: 'alice', scene: { mode: 'vs', i: 7, env: 3 } }); await until(() => A.of('scene').length && A4.of('scene').length);
ok(A.of('scene').at(-1).scene.mode === 'vs' && A.of('scene').at(-1).scene.i === 7 && A4.of('scene').length === 1, 'sahne alice sayfalarına gitti (açık sayfa + yeni sayfa kopyası)');
ok(B.of('scene').length === 0, 'sahne bob sayfalarına gitmedi');
await post(S, '/api/scene', { room: 'alice', scene: { mode: 'rc', i: 500, env: 99 } }); await until(() => A.of('scene').length === 2);
ok(A.of('scene').at(-1).scene.i === 99 && A.of('scene').at(-1).scene.env === 9, 'sahne değerleri sınırlandı (i<=99, env<=9)');
r = await post(S, '/api/scene', { room: 'alice', scene: { mode: 'hack' } }); ok(r.status === 400, 'geçersiz sahne reddedilir');
const A5 = client(S, 'alice'); await A5.ready; await sleep(200); ok(A5.of('scene')[0]?.scene.mode === 'rc', 'sonradan açılan sayfa mevcut sahneyi alır (OBS yenilense bile)');
await post(S, '/api/scene', { room: 'alice', scene: null }); await until(() => A.of('scene').length === 3); ok(A.of('scene').at(-1).scene === null, 'otomatik moda dönüş (sahne = null)');
ok((await st(S)).accounts.find(a => a.user === 'alice').scene === null, 'durum sahneyi gösteriyor');

console.log('\n[Kalıcı liderlik]');
await post(S, '/api/gift', { room: 'bob', i: 0, user: 'test_kullanici', diamonds: 500 });
const top0 = await (await fetch(H(S) + '/api/top?room=bob&p=day')).json(); ok(!top0.some(x => x.user === 'test_kullanici'), 'test hediyeleri liderliğe SAYILMAZ');
await emit(S, 'bob', 'gift', gift('Galaxy', 1000, { user: { uniqueId: 'sampiyon' } })); await emit(S, 'bob', 'gift', gift('Rose', 2, { user: { uniqueId: 'ikinci' } })); await emit(S, 'bob', 'gift', gift('Rose', 5, { user: { uniqueId: 'sampiyon' } }));
await sleep(300);
const day = await (await fetch(H(S) + '/api/top?room=bob&p=day')).json(), all = await (await fetch(H(S) + '/api/top?room=bob&p=all')).json();
ok(day[0].user === 'sampiyon' && day[0].dia === 1005 && day.find(x => x.user === 'ikinci').dia === 2, 'günlük liste doğru toplanıyor (sampiyon 1005)');
ok(all[0].user === 'sampiyon', 'tüm zamanlar listesi var');
await until(() => B.of('top').length >= 1 && B.of('top').at(-1).day[0]?.user === 'sampiyon', 4000); ok(B.of('top').at(-1).day[0].user === 'sampiyon', 'liderlik canlı olarak sayfalara itiliyor');
await sleep(5200); ok(JSON.parse(fs.readFileSync(path.join(S.data, 'leaderboard.json'), 'utf8')).bob.a.sampiyon === 1005, 'liderlik dosyaya kaydedildi');
await post(S, '/api/top/reset', { room: 'bob', p: 'day' }); ok((await (await fetch(H(S) + '/api/top?room=bob&p=day')).json()).length === 0, 'günlük liste sıfırlanabiliyor');

console.log('\n[Hediye tablosu düzenleme]');
const cur = await (await fetch(H(S) + '/api/gifts')).json();
r = await post(S, '/api/gifts', { gifts: [] }); ok(r.status === 400, 'boş tablo reddedilir');
r = await post(S, '/api/gifts', { gifts: [{ name: '' , min: 1 }] }); ok(r.status === 400, 'adsız hediye reddedilir');
r = await post(S, '/api/gifts', { gifts: [{ match: 'Rose', name: 'Çiçek', icon: 'heart', min: 1 }, { name: 'Büyük', icon: '<script>', min: 50, role: 'davul' }, { match: 'Lion', name: 'Aslan', icon: 'crown', min: 500, role: 'hack' }] });
ok(r.status === 200, 'geçerli tablo kaydedildi');
const nw = await (await fetch(H(S) + '/api/gifts')).json(); ok(nw.length === 3 && nw[1].icon === 'gift' && !nw[2].role && nw[0].name === 'Çiçek', 'tablo temizlenerek kaydedildi (zararlı ikon/rol atıldı)');
const bef = B.of('gift').length; await emit(S, 'bob', 'gift', gift('Rose', 1, { user: { uniqueId: 'x1' } })); await until(() => B.of('gift').length === bef + 1);
ok(B.of('gift').at(-1).gift === 'Çiçek' && B.of('gift').at(-1).icon === 'heart', 'yeni tablo yeniden başlatmadan hemen geçerli');
await post(S, '/api/gifts', { gifts: cur }); 
r = await (await post(S, '/api/tiktok-gifts', { room: 'bob' })).json(); ok(Array.isArray(r) && r[0].name === 'Rose' && r[1].dia === 29999, 'TikTok hediye listesi getirilebiliyor');
r = await post(S, '/api/tiktok-gifts', { room: 'carol-yok' }); ok(r.status === 400, 'bağlı olmayan hesapta anlamlı hata');

console.log('\n[Avatar vekili]');
r = await fetch(H(S) + '/api/avatar?url=' + encodeURIComponent('http://127.0.0.1:3912/img.png')); ok(r.status === 200 && r.headers.get('content-type') === 'image/png', 'izinli adresten avatar alınır');
r = await fetch(H(S) + '/api/avatar?url=' + encodeURIComponent('http://127.0.0.1:3912/text')); ok(r.status === 502, 'görsel olmayan içerik reddedilir');
r = await fetch(H(S) + '/api/avatar?url=' + encodeURIComponent('http://169.254.169.254/latest')); ok(r.status === 400, 'izin listesi dışı adres (SSRF) reddedilir');
r = await fetch(H(S) + '/api/avatar?url=' + encodeURIComponent('file:///etc/passwd')); ok(r.status === 400, 'file:// adresi reddedilir');
await post(S, '/api/gift', { room: 'bob', i: 0, user: 'avatarli', pfp: 'http://127.0.0.1:3912/img.png' }); await until(() => B.of('gift').at(-1)?.user === 'avatarli'); ok(B.of('gift').at(-1).pfp.endsWith('img.png'), 'hediye mesajı avatar adresini taşıyor');

console.log('\n[Turnuva]');
const T = client(S, 'bob'); await T.ready;
r = await (await post(S, '/api/tour', { room: 'bob', on: true, rounds: 2, minutes: 0.03 })).json();
ok(r.accounts.find(a => a.user === 'bob').tour.on && r.accounts.find(a => a.user === 'bob').tour.round === 1, 'turnuva başladı (tur 1/2)');
await until(() => T.of('scene').length >= 1); ok(T.of('scene').at(-1).scene.mode === 'vs' || T.of('scene').at(-1).scene.mode === 'rc', 'tur 1 için sahne seçildi');
await post(S, '/api/gift', { room: 'bob', i: 5, user: 'tur1_birinci' }); await post(S, '/api/gift', { room: 'bob', i: 0, user: 'tur1_ikinci' });
ok(await until(() => T.of('tour').some(m => m.event === 'roundEnd'), 4000), 'tur süresi bitince tur sonu mesajı gelir');
const re = T.of('tour').find(m => m.event === 'roundEnd'); ok(re.winner === 'tur1_birinci' && re.standings[0].pts === 1000, 'tur birincisi doğru: tur1_birinci (1000 puan)');
ok(await until(() => T.of('tour').some(m => m.event === 'round' && m.round === 2), 3000), 'ara sonrası tur 2 başladı');
ok(T.of('tour').find(m => m.event === 'round' && m.round === 2).champ === 'tur1_birinci', 'tur 2 mesajı önceki turun şampiyonunu taşıyor (taç/bonus için)');
await post(S, '/api/gift', { room: 'bob', i: 4, user: 'tur2_kazanan' });
ok(await until(() => T.of('tour').some(m => m.event === 'final'), 4000), 'son tur bitince final mesajı gelir');
const fin = T.of('tour').find(m => m.event === 'final'); ok(fin.winner === 'tur1_birinci' && fin.standings.length >= 2, 'turnuva şampiyonu toplam puana göre: ' + fin.winner);
ok(await until(() => T.of('scene').at(-1)?.scene === null, 3000), 'final sonrası otomatik moda dönülür');
await post(S, '/api/tour', { room: 'bob', on: true, rounds: 5, minutes: 5 }); await post(S, '/api/tour', { room: 'bob', on: false });
ok(await until(() => T.of('tour').some(m => m.event === 'stop'), 2000), 'turnuva durdurulabiliyor');
const T2 = client(S, 'bob'); await T2.ready; await post(S, '/api/tour', { room: 'bob', on: true, rounds: 3, minutes: 5 }); const T3 = client(S, 'bob'); await T3.ready; await sleep(250);
ok(T3.of('tour').some(m => m.on && m.round === 1), 'sonradan açılan sayfa turnuva durumunu alır'); await post(S, '/api/tour', { room: 'bob', on: false });

console.log('\n[Hesap kaldırma ve kalıcılık]');
await post(S, '/api/disconnect', { user: 'bob' }); const nb2 = B.of('gift').length;
ok(!(await st(S)).accounts.some(a => a.user === 'bob'), 'hesap listeden kalktı');
ok((await (await fetch(C(S) + '/conns')).json()).users.includes('bob') === false, 'bob bağlantısı gerçekten kapatıldı');
ok(JSON.parse(fs.readFileSync(path.join(S.data, 'accounts.json'), 'utf8')).join() === 'alice,carol', 'hesap listesi dosyaya kaydedildi');
S.stop(); await sleep(400);
const S2 = boot(3911, 3912, {}, S.data); await up(S2);
ok(await until(async () => { const s = await st(S2); return s.accounts.length === 2 && s.accounts.every(a => a.live); }, 5000), 'sunucu yeniden başlayınca hesaplar kendiliğinden bağlanır');
console.log('\n[Brute-force koruması]');
let last; for (let i = 0; i < 12; i++) last = (await post(S2, '/api/auth', {}, 'x' + i)).status;
ok(last === 429, '10 yanlış denemeden sonra 429');
S2.stop();

/* ===== 2) kutuphane kurulu degil + rastgele anahtar ===== */
console.log('\n[tiktok-live-connector kurulu değilse]');
const S3 = boot(3913, 3914, { TIKTOK_LIB: '/yok/yok.mjs', ADMIN_KEY: '' }); await up(S3);
const key = fs.readFileSync(path.join(S3.data, 'admin.key'), 'utf8').trim();
ok(/^[0-9a-f]{8}$/.test(key), 'ADMIN_KEY verilmezse rastgele anahtar üretilir ve saklanır');
r = await (await post(S3, '/api/connect', { user: 'zed' }, key)).json();
ok(r.lib === false && /kurulu değil/.test(r.accounts[0].status), 'kütüphane yoksa sunucu çökmez, net hata gösterir');
const Z = client(S3, 'zed'); await Z.ready; await post(S3, '/api/demo', { room: 'zed', on: true }, key);
ok(await until(() => Z.of('gift').length >= 1, 3000), 'kütüphane olmasa da demo/test çalışır');
S3.stop();

console.log(`\nSONUÇ: ${pass} başarılı, ${fail} hatalı`); if (bad.length) console.log('Hatalar:\n - ' + bad.join('\n - '));
process.exit(fail ? 1 : 0);
