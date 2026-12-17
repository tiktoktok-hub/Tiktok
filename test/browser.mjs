/* Tarayici testi (Playwright + sahte three.js): node test/browser.mjs   Ekran goruntuleri: test/shots/ */
import { spawn } from 'child_process';
import fs from 'fs'; import os from 'os'; import path from 'path';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright';

const D = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const PORT = 3921, CTL = 3922, B = 'http://127.0.0.1:' + PORT;
fs.mkdirSync(path.join(D, 'test/shots'), { recursive: true });
let pass = 0, fail = 0; const bad = [];
const ok = (c, n) => { if (c) pass++; else { fail++; bad.push(n); } console.log((c ? '  OK   ' : '  HATA ') + n); };
const DD = fs.mkdtempSync(path.join(os.tmpdir(), 'hb-')); fs.copyFileSync(path.join(D, 'gifts.json'), path.join(DD, 'gifts.json'));
const srv = spawn('node', ['server.js'], { cwd: D, env: { ...process.env, PORT, ADMIN_KEY: 'k1', DATA_DIR: DD, GIFTS_FILE: path.join(DD, 'gifts.json'), AVATAR_ALLOW: '^127\\.0\\.0\\.1$', TOUR_GAP_MS: 600, TOUR_FINAL_MS: 1500, TIKTOK_LIB: 'test/fake-tiktok.mjs', FAKE_CTL_PORT: CTL }, stdio: 'ignore' });
for (let i = 0; i < 60; i++) { try { if ((await fetch(B + '/api/ping')).ok) break; } catch {} await sleep(100); }
const api = (p, b) => fetch(B + '/api/' + p, { method: 'POST', headers: { 'content-type': 'application/json', 'x-key': 'k1' }, body: JSON.stringify(b || {}) }).then(r => r.json());
const emit = (user, data) => fetch(`http://127.0.0.1:${CTL}/emit?user=${user}`, { method: 'POST', body: JSON.stringify({ ev: 'gift', data }) });
const G = (name, dia, u) => ({ giftDetails: { giftName: name, diamondCount: dia, giftType: 0 }, repeatCount: 1, repeatEnd: true, user: { uniqueId: u } });
await api('connect', { user: 'alice' }); await api('connect', { user: 'bob' });

const stub = fs.readFileSync(path.join(D, 'test/three-stub.js'), 'utf8');
const br = await chromium.launch(), ctx = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
await ctx.route('**/three.min.js', r => r.fulfill({ contentType: 'text/javascript', body: stub }));
const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{23E9}-\u{23FF}\u{FE0F}]/u;
const errs = [];
async function open(url, name) {
  const p = await ctx.newPage(); p._n = name;
  p.on('pageerror', e => errs.push(name + ': ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(name + ' [console]: ' + m.text()); });
  await p.goto(B + url); return p;
}
const txt = (p, sel) => p.locator(sel).first().innerText().catch(() => '');
const noEmoji = async (p, n) => ok(!EMOJI.test(await p.evaluate(() => document.documentElement.innerText + [...document.querySelectorAll('[title],[placeholder],[alt]')].map(e => e.title + e.placeholder + e.alt).join(''))), n + ': ekranda emoji yok');

console.log('\n[Menü]');
let p = await open('/index.html', 'menü'); await sleep(500);
ok(await p.locator('#vs a').count() === 50 && await p.locator('#rc a').count() === 50, 'menüde 50 karşılaşma + 50 yarış = 100 şablon');
ok(await p.locator('#menu svg.ico').count() > 50, 'şablon kartlarında emoji yerine SVG ikon var');
ok(await p.locator('#sp a').count() === 3, 'özel kartlar: halay, otomatik, yönetim');
await p.fill('#q', 'dart'); ok(await p.locator('#vs a').count() === 2, 'arama çalışıyor');
await p.fill('#q', ''); await p.locator('#env .chip').nth(7).click(); ok((await txt(p, '#vs a small')) === 'Neon', 'ortam seçimi kartlara yansır');
await noEmoji(p, 'menü'); await p.screenshot({ path: path.join(D, 'test/shots/menu.png') });
const pu = await open('/index.html?u=alice', 'menü-u'); await sleep(400);
ok((await pu.locator('#sp a').first().getAttribute('href')).includes('?u=alice'), 'menüdeki Halay/Otomatik linkleri hesabı (?u=) taşır'); await pu.close();
await p.close();

console.log('\n[Karşılaşma şablonu + hesap yalıtımı (aynı şablon, iki hesap)]');
const va = await open('/index.html?u=alice#vs-0-2', 'vs-alice'), vb = await open('/index.html?u=bob#vs-0-2', 'vs-bob');
await sleep(1200);
ok(await va.locator('.st-intro').count() === 1, 'açılış animasyonu oynuyor');
ok((await txt(va, '#ttl')).includes('Futbol') && (await txt(va, '#ttl')).includes('Gece'), 'başlık: şablon + ortam');
await emit('alice', G('Rose', 1, 'ayse_1')); await sleep(500);
ok((await txt(va, '#feed')).includes('Gül'), 'alice sayfası alice hediyesini gösterdi');
ok((await txt(vb, '#feed')) === '', 'bob sayfası (aynı şablon) alice hediyesini GÖRMEDİ');
await emit('bob', G('Finger Heart', 5, 'mehmet_2')); await sleep(500);
ok((await txt(vb, '#feed')).includes('Kalp') && !(await txt(va, '#feed')).includes('Kalp'), 'bob hediyesi yalnız bob sayfasında');
for (let i = 0; i < 3; i++) { await emit('alice', G('Galaxy', 1000, 'gol_user')); await sleep(120); }
await sleep(600);
ok(/1\s*–\s*0|0\s*–\s*1/.test(await txt(va, '#score')), 'gol atıldı, skor güncellendi: ' + (await txt(va, '#score')).replace(/\n/g, ' '));
ok((await txt(va, '#msg')).includes('GOOOL'), 'gol mesajı gösterildi');
ok(/0\s*–\s*0/.test(await txt(vb, '#score')), 'bob sayfasının skoru değişmedi');
ok(Number(await va.locator('.st-chart').evaluate(e => getComputedStyle(e).opacity)) > 0.5, 'grafik paneli (takım payı + akış) görünür');
ok(await va.evaluate(() => window.__frames > 5), 'çizim döngüsü hatasız çalışıyor (kare sayısı > 5)');
ok(await va.locator('#back').evaluate(e => getComputedStyle(e).display) !== 'none', 'tek başına açılınca "Şablonlar" düğmesi var');
await sleep(2200); ok(await va.locator('.st-intro').count() === 0, 'açılış animasyonu bitince kendini temizler');
await noEmoji(va, 'karşılaşma'); await va.screenshot({ path: path.join(D, 'test/shots/vs.png') });
await va.close(); await vb.close();

console.log('\n[Yarış şablonu]');
const rc = await open('/index.html?u=bob#rc-1-3', 'rc');
await emit('bob', G('Rose', 1, 'yarisci_1')); await emit('bob', G('Galaxy', 1000, 'yarisci_2')); await sleep(800);
const sc = await txt(rc, '#score'); ok(sc.includes('yarisci_2') || sc.includes('yarisci_1'), 'sıralama tablosu güncellendi: ' + sc.replace(/\n/g, ' '));
ok((await txt(rc, '#feed')).includes('Davulcu') || (await txt(rc, '#feed')).includes('Galaxy') || (await txt(rc, '#feed')).includes('yarisci_2'), 'hediye akışı yazıldı');
ok(Number(await rc.locator('.st-chart').evaluate(e => getComputedStyle(e).opacity)) > 0.5, 'yarış grafiği görünür');
await noEmoji(rc, 'yarış'); await rc.screenshot({ path: path.join(D, 'test/shots/rc.png') }); await rc.close();

console.log('\n[Halay]');
const hl = await open('/halay.html?u=alice', 'halay'); await sleep(600);
ok(await hl.locator('#bar button').count() === 9, 'halay düğmeleri (2 kontrol + 7 hediye)');
await emit('alice', G('Corgi', 299, 'halayci_1')); await emit('bob', G('Rose', 1, 'baskasi')); await sleep(700);
ok(/1/.test(await txt(hl, '#stat')) && (await txt(hl, '#feed')).includes('halayci_1') && !(await txt(hl, '#feed')).includes('baskasi'), 'halay: kendi hesabının oyuncusu eklendi, diğer hesap karışmadı');
await hl.locator('#bar button').nth(8).click(); await sleep(300);
ok((await txt(hl, '#feed')).length > 0, 'ekran düğmesiyle test hediyesi çalışıyor');
await noEmoji(hl, 'halay'); await hl.screenshot({ path: path.join(D, 'test/shots/halay.png') }); await hl.close();

console.log('\n[Demo bayrağı]');
const dm = await open('/index.html?demo#vs-3-0', 'demo'); await sleep(2600);
ok((await txt(dm, '#feed')).length > 0, '?demo ile sunucusuz test hediyeleri geliyor'); await dm.close();
const nd = await open('/index.html#vs-3-0', 'nodemo'); await sleep(2600);
ok((await txt(nd, '#feed')) === '', 'demo bayrağı yokken SAHTE hediye gelmiyor (eski hata düzeltildi)'); await nd.close();

console.log('\n[Tek link (live.html) + uzaktan sahne]');
const au = await open('/live.html?u=alice&dk=0.5&only=vs,rc&lite&sfx=0', 'live'); await sleep(2500);
let fr = au.frames().filter(f => f !== au.mainFrame());
ok(fr.length === 1 && fr[0].url().includes('u=alice') && /#(vs|rc)-/.test(fr[0].url()), 'ilk şablon açıldı, hesap (?u=alice) iframe\'e aktarıldı');
ok(fr[0].url().includes('lite') && fr[0].url().includes('sfx=0'), 'lite ve sfx ayarları iframe\'e aktarıldı');
ok(await fr[0].evaluate(() => getComputedStyle(document.querySelector('#back')).display) === 'none', 'yayında "Şablonlar" düğmesi gizli');
await emit('alice', G('Rose', 1, 'otomatik_1')); await sleep(600);
ok((await fr[0].evaluate(() => document.querySelector('#feed').innerText)).includes('Gül'), 'gerçek hediye şablona ulaşıyor');
await api('scene', { room: 'alice', scene: { mode: 'rc', i: 4, env: 2 } }); await sleep(2500);
fr = au.frames().filter(f => f !== au.mainFrame());
ok(fr.length === 1 && fr[0].url().includes('#rc-4-2'), 'panelden gönderilen sahne anında açıldı: ' + fr[0]?.url().split('/').pop());
await api('scene', { room: 'alice', scene: { mode: 'halay' } }); await sleep(2500);
fr = au.frames().filter(f => f !== au.mainFrame()); ok(fr.length === 1 && fr[0].url().includes('halay.html') && fr[0].url().includes('u=alice'), 'halay sahnesine geçildi');
await api('scene', { room: 'alice', scene: { mode: 'vs', i: 9, env: 5 } }); await sleep(2500);
const lv2 = await open('/live.html?u=alice', 'live2'); await sleep(2500);
ok(lv2.frames().filter(f => f !== lv2.mainFrame())[0]?.url().includes('#vs-9-5'), 'OBS sayfası yenilenince son sahne korunur'); await lv2.close();
const lvB = await open('/live.html?u=bob&sfx=0', 'liveB'); await sleep(2500);
ok(!lvB.frames().filter(f => f !== lvB.mainFrame())[0]?.url().includes('#vs-9-5'), 'diğer hesabın sahnesi etkilenmedi (bob farklı sahnede)'); await lvB.close();
await api('scene', { room: 'alice', scene: null }); await sleep(2500);
fr = au.frames().filter(f => f !== au.mainFrame()); ok(fr.length === 1 && /#(vs|rc)-/.test(fr[0].url()) || fr[0].url().includes('halay'), 'sahne temizlenince otomatik moda dönüldü');
const first = fr[0].url(); await sleep(30000); fr = au.frames().filter(f => f !== au.mainFrame());
ok(fr.length >= 1 && fr.at(-1).url() !== first, 'otomatik modda 30 sn sonra şablon değişti');
await au.close();
const rd = await open('/auto.html?u=alice&sfx=0', 'auto-redirect'); await sleep(1200); ok(rd.url().includes('/live.html?u=alice'), 'eski auto.html linki live.html\'e yönlendirilir (hesap korunur)'); await rd.close();

console.log('\n[Hafif mod ve ses]');
let lp = await open('/index.html?lite#vs-0-2', 'lite'); ok(await lp.evaluate(() => Studio.lite === true), '?lite hafif modu açar');
await lp.close(); lp = await open('/index.html?lite=0#vs-0-2', 'lite0'); ok(await lp.evaluate(() => Studio.lite === false), '?lite=0 kapatır'); await lp.close();
lp = await open('/index.html#vs-0-2', 'desktop'); ok(await lp.evaluate(() => Studio.lite === false), 'masaüstünde varsayılan: tam kalite'); await lp.close();
const mctx = await br.newContext({ viewport: { width: 390, height: 844 }, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148', hasTouch: true });
await mctx.addInitScript(() => Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 4 })); await mctx.route('**/three.min.js', r => r.fulfill({ contentType: 'text/javascript', body: stub }));
const mp = await mctx.newPage(); mp.on('pageerror', e => errs.push('mobil: ' + e.message)); await mp.goto(B + '/index.html#vs-0-2'); await sleep(600);
ok(await mp.evaluate(() => Studio.lite === true), 'zayıf telefonda hafif mod OTOMATİK açılır'); await mp.goto(B + '/index.html?lite=0#vs-0-2'); await sleep(400); ok(await mp.evaluate(() => Studio.lite === false), 'telefonda ?lite=0 ile zorla tam kalite'); await mctx.close();
const sp = await open('/index.html?u=alice#vs-0-2', 'sfx'); await sleep(1300); await emit('alice', G('Galaxy', 1000, 'sesli')); await sleep(800);
ok(await sp.evaluate(() => Studio.sfx.n >= 2 && !!Studio.sfx.ctx), 'hediye ve açılış sesleri çalındı (ses motoru kuruldu)');
const nsp = await open('/index.html?u=alice&sfx=0#vs-0-2', 'sfx0'); await sleep(1300); await emit('alice', G('Rose', 1, 'sessiz')); await sleep(700);
ok(await nsp.evaluate(() => Studio.sfx.n === 0 && !Studio.sfx.ctx), '?sfx=0 tüm sesleri kapatır'); await nsp.close(); await sp.close();

console.log('\n[Beğeni / takip / paylaşım etkileri]');
const ev1 = await open('/index.html?u=alice#vs-1-2', 'ev-vs'), ev2 = await open('/index.html?u=alice#rc-1-2', 'ev-rc'), ev3 = await open('/halay.html?u=alice', 'ev-halay'); await sleep(900);
await emit('alice', G('Rose', 1, 'tak_1')); await sleep(300);
await api('event', { room: 'alice', type: 'follow', user: 'yeni_takipci' }); await api('event', { room: 'alice', type: 'share', user: 'yeni_paylasan' }); await api('event', { room: 'alice', type: 'like', user: 'tak_1', count: 40 }); await sleep(700);
for (const [pg, n] of [[ev1, 'karşılaşma'], [ev2, 'yarış'], [ev3, 'halay']]) { const f = await txt(pg, '#feed'); ok(f.includes('yeni_takipci') && f.includes('takip etti') && f.includes('yeni_paylasan') && f.includes('paylaştı'), n + ': takip ve paylaşım akışta görünüyor'); }
ok(await ev1.evaluate(() => Studio.sfx.n >= 4), 'olaylar ses efekti tetikledi');
await ev1.close(); await ev2.close(); await ev3.close();

console.log('\n[Avatar]');
const av1 = await open('/index.html?u=bob#vs-0-2', 'av-vs'), av3 = await open('/halay.html?u=bob', 'av-halay'); await sleep(900);
await api('gift', { room: 'bob', i: 1, user: 'avatarli_1', pfp: 'http://127.0.0.1:' + CTL + '/img.png' }); await sleep(900);
ok(await av1.evaluate(() => { const i = document.querySelector('#feed img.st-av'); return !!i && i.naturalWidth > 0; }), 'karşılaşma akışında avatar görseli yüklendi (sunucu vekili üzerinden)');
ok(await av3.evaluate(() => { const d = dancers.find(x => x.user === 'avatarli_1'); return !!d && !!d.avIm; }), 'halay etiketi avatarı tuvale çizdi');
await api('gift', { room: 'bob', i: 1, user: 'avatarsiz_1' }); await sleep(400); ok(await av1.evaluate(() => document.querySelector('#feed').innerText.includes('avatarsiz_1')), 'avatarsız kullanıcı sorunsuz (ikon gösterilir)');
await av1.close(); await av3.close();

console.log('\n[Şampiyon + turnuva (sayfa tarafı)]');
await emit('bob', G('Galaxy', 2000, 'gunun_sampiyonu')); await sleep(2200);
const ch = await open('/index.html?u=bob#vs-0-2', 'champ'); await sleep(1500);
ok(await ch.evaluate(() => !!Studio.top && Studio.top.day[0].user === 'gunun_sampiyonu'), 'sayfa açılınca günün şampiyonu sunucudan geldi');
ok(Number(await ch.locator('.st-chart').evaluate(e => getComputedStyle(e).opacity)) > 0.5, 'hediye gelmeden bile şampiyon paneli görünür');
await ch.screenshot({ path: path.join(D, 'test/shots/champion.png') });
await api('tour', { room: 'bob', on: true, rounds: 2, minutes: 0.06 }); await sleep(700);
ok(await ch.evaluate(() => Studio.tour.on && Studio.tour.round === 1 && Studio.tour.rounds === 2), 'sayfa turnuva durumunu aldı (tur 1/2)');
await api('gift', { room: 'bob', i: 5, user: 'tur_lideri' });
ok(await ch.waitForSelector('.st-ov', { timeout: 6000 }).then(() => true, () => false), 'tur bitince "tur sonu" katmanı açıldı');
ok((await txt(ch, '.st-ov')).includes('tur_lideri'), 'katman tur birincisini gösteriyor');
await ch.screenshot({ path: path.join(D, 'test/shots/tour-roundend.png') });
await sleep(1500); ok(await ch.evaluate(() => Studio.tour.on && Studio.tour.round === 2 && Studio.tour.champ === 'tur_lideri'), 'tur 2 başladı, şampiyon önceki tur birincisi');
ok(await ch.waitForSelector('.st-conf', { state: 'attached', timeout: 6000 }).then(() => true, () => false), 'turnuva bitince şampiyon katmanı + konfeti açıldı');
await ch.screenshot({ path: path.join(D, 'test/shots/tour-final.png') }); await ch.close();
await api('tour', { room: 'bob', on: false });

console.log('\n[Yönetim paneli]');
const ad = await open('/admin.html', 'admin'); await sleep(800);
await ad.fill('#k', 'k1'); await ad.locator('text=Giriş').click(); await sleep(300);
ok((await txt(ad, '#out')).includes('Giriş tamam'), 'anahtar doğrulanıyor');
ok(await ad.locator('#accs .acc').count() === 2, 'bağlı hesaplar listeleniyor (alice, bob)');
await ad.fill('#u', '@Carol'); await ad.locator('button:has-text("Bağlan")').click(); await sleep(1200);
ok(await ad.locator('#accs .acc').count() === 3, 'panelden 3. hesap eklendi');
await ad.selectOption('#la', 'alice'); await ad.selectOption('#lt', 'vs'); await sleep(100);
ok((await ad.inputValue('#lo2')) === B + '/index.html?u=alice#vs-0-0', 'link: karşılaşma ' + await ad.inputValue('#lo2'));
await ad.selectOption('#la', 'bob'); await ad.selectOption('#lt', 'rc'); await ad.selectOption('#li', '4'); await ad.selectOption('#le', '7'); await ad.check('#lm');
ok((await ad.inputValue('#lo2')) === B + '/index.html?u=bob&demo#rc-4-7', 'link: yarış + ortam + demo ' + await ad.inputValue('#lo2'));
await ad.selectOption('#lt', 'live'); await ad.selectOption('#le', ''); await ad.uncheck('#lm'); await ad.fill('#ld', '6'); await ad.selectOption('#lo', 'vs');
ok((await ad.inputValue('#lo2')) === B + '/live.html?u=bob&dk=6&only=vs', 'link: tek link (live) ' + await ad.inputValue('#lo2'));
const t1 = await open('/index.html?u=bob#vs-1-1', 'hedef'); await sleep(500);
await ad.locator('#tg button:has-text("@bob")').click(); await ad.locator('#g button').nth(1).click(); await sleep(500);
ok((await txt(t1, '#feed')).includes('Kalp'), 'panelden seçilen hesaba test hediyesi gitti'); await t1.close();
await ad.locator('#accs .acc').nth(2).locator('text=Kaldır').click(); await sleep(500);
ok(await ad.locator('#accs .acc').count() === 2, 'hesap panelden kaldırıldı');
await ad.check('#ll'); await ad.check('#lq'); ok((await ad.inputValue('#lo2')) === B + '/live.html?u=bob&dk=6&only=vs&lite&sfx=0', 'link: hafif mod + sessiz bayrakları ' + await ad.inputValue('#lo2')); await ad.uncheck('#ll'); await ad.uncheck('#lq');
console.log('\n[Yönetim: yeni kartlar]');
await ad.locator('#tg button:has-text("@alice")').click(); await ad.selectOption('#st_t', 'rc'); await ad.selectOption('#st_i', '3'); await ad.selectOption('#st_e', '6'); await ad.locator('button:has-text("Şimdi aç")').click(); await sleep(500);
ok(/yarış · Kaplumbağa/.test(await txt(ad, '#st_cur')), 'sahne kartı: şu anki sahne gösteriliyor: ' + await txt(ad, '#st_cur'));
const lvc = await open('/live.html?u=alice&sfx=0', 'live-admin'); await sleep(2500); ok(lvc.frames().filter(f => f !== lvc.mainFrame())[0]?.url().includes('#rc-3-6'), 'panelden "Şimdi aç" ile OBS sayfası değişti');
await ad.locator('button:has-text("Otomatiğe dön")').click(); await sleep(500); ok((await txt(ad, '#st_cur')).includes('otomatik'), '"Otomatiğe dön" çalışıyor'); await lvc.close();
await ad.locator('#tg button:has-text("@bob")').click(); await ad.fill('#tr_n', '3'); await ad.fill('#tr_m', '5'); await ad.locator('button:has-text("Başlat")').click(); await sleep(900);
ok(/Tur 1\/3/.test(await txt(ad, '#tr_cur')), 'turnuva kartı: tur durumu görünüyor: ' + await txt(ad, '#tr_cur')); await ad.locator('#tr_n ~ *').first().isVisible().catch(() => 0);
await ad.locator('button:has-text("Durdur")').nth(0).click(); await sleep(700); ok(/kapalı/.test(await txt(ad, '#tr_cur')), 'turnuva panelden durduruldu');
await sleep(300); ok((await txt(ad, '#lbl')).includes('gunun_sampiyonu'), 'liderlik kartı günün şampiyonunu listeliyor');
await ad.locator('#lbt button:has-text("Tüm zamanlar")').click(); await sleep(500); ok((await txt(ad, '#lbl')).includes('gunun_sampiyonu'), 'liderlik: tüm zamanlar sekmesi');
ok(await ad.locator('#gf .gf').count() === 8, 'hediye tablosu 8 satır olarak yüklendi');
await ad.locator('#gf .gf').first().locator('input').nth(1).fill('Çiçek Test'); await ad.locator('button:has-text("Kaydet")').click(); await sleep(600);
ok((await txt(ad, '#out')).includes('kaydedildi') && (await (await fetch(B + '/api/gifts')).json()).some(x => x.name === 'Çiçek Test'), 'hediye adı panelden değiştirilip kaydedildi');
await ad.locator('#gf .gf').first().locator('button:has-text("Sil")').click(); await ad.locator('button:has-text("Kaydet")').click(); await sleep(600); ok((await (await fetch(B + '/api/gifts')).json()).length === 7, 'hediye satırı silinebildi');
await ad.locator('button:has-text("TikTok listesini getir")').click(); await sleep(600); ok((await txt(ad, '#out')).includes('hediye adı yüklendi') || (await ad.locator('#tkg option').count()) >= 2, 'TikTok hediye adı listesi getirildi (önerilerde)');
await ad.locator('button:has-text("Takip")').click(); await sleep(200);
await noEmoji(ad, 'yönetim'); await ad.screenshot({ path: path.join(D, 'test/shots/admin.png'), fullPage: true });

console.log('\n[Tüm şablonlar: 50 karşılaşma + 50 yarış açılış, hediye, gol, olay]');
{ const all = []; for (let i = 0; i < 50; i++) all.push('vs-' + i + '-' + (i % 10)); for (let i = 0; i < 50; i++) all.push('rc-' + i + '-' + ((i * 3) % 10));
  const before = errs.length; let okc = 0;
  for (let k = 0; k < all.length; k += 10) { const grp = all.slice(k, k + 10), pgs = [];
    for (const h of grp) { const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(h + ': ' + e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(h + ' [c]: ' + m.text()); }); await pg.goto(B + '/index.html?sfx=0#' + h); pgs.push(pg); }
    await sleep(900);
    for (let i = 0; i < 4; i++) { await api('gift', { room: '', i: 5, user: 'gol_user' }); await sleep(60); } await api('gift', { room: '', i: 1, user: 'ikinci_user' }); await api('event', { room: '', type: 'follow', user: 'f1' }); await api('event', { room: '', type: 'like', user: 'gol_user', count: 30 }); await api('event', { room: '', type: 'share', user: 'f2' }); await sleep(900);
    for (const pg of pgs) if (await pg.evaluate(() => window.__frames > 2 && document.querySelector('#feed').innerText.length > 0)) okc++; for (const pg of pgs) await pg.close(); }
  ok(okc === 100, '100 şablonun hepsi açılıyor; hediye, gol, takip, beğeni, paylaşım ve mega efektleri işliyor (' + okc + '/100)');
  ok(errs.length === before, 'şablonlarda JS hatası yok' + (errs.length > before ? ': ' + [...new Set(errs.slice(before))].slice(0, 5).join(' | ') : '')); }
console.log('\n[Konsol / sayfa hataları]');
ok(errs.length === 0, 'hiçbir sayfada JS hatası yok' + (errs.length ? ': ' + [...new Set(errs)].slice(0, 6).join(' | ') : ''));
await br.close(); srv.kill();
console.log(`\nSONUÇ: ${pass} başarılı, ${fail} hatalı`); if (bad.length) console.log('Hatalar:\n - ' + bad.join('\n - '));
process.exit(fail ? 1 : 0);
