# Halay Studio v5 (100 şablon)

Hediye atılınca TikTok canlı yayında 3D şablon tepki verir. Birden fazla hesap aynı anda çalışır.

## Kurulum (4 adım)
1. Node.js 18+ olan bir sunucu: VPS, Render veya Railway.
2. `npm install` sonra `node server.js`. Ekranda yazan **yönetici anahtarını** not et.
3. `https://siten/admin.html`: anahtarı gir, @hesabı **Bağlan** (yayın kapalıysa açılınca kendi bağlanır).
4. Panelde **Yayın linki oluştur > Tek link** seç, linki OBS / TikTok LIVE Studio'ya bir kez ekle.

## Mobilden
- **Sunucu:** dosyaları GitHub'a yükle, Render.com'da "New Web Service": Build `npm install`, Start `node server.js`, ortam değişkeni `ADMIN_KEY=sifren`.
- **Yayın:** TikTok'ta Canlı > Mobil Oyun modu ekranı yayınlar. Telefonda linki aç, ekranda bırak; linke `&lite` ekle. Sahneyi başka bir cihazdan panelden yönetebilirsin.

## Özellikler
- **Uzaktan sahne:** Panel > Sahne kartı. Tek link (live.html) açıkken şablonu anında değiştirirsin, OBS'e dokunmazsın. "Otomatiğe dön" ile şablonlar kendi döner. OBS yenilense son sahne korunur.
- **Çoklu hesap:** her hesap için ayrı link (`?u=hesap`). Aynı veya farklı şablon olabilir, hediyeler karışmaz.
- **Hafif mod:** `&lite`. Zayıf telefonda otomatik açılır (`&lite=0` ile kapat). FPS düşerse çözünürlük kendiliğinden azalır.
- **Ses efektleri:** hediye, büyük hediye, gol, kazanma, takip, paylaşım, açılış. Kapatmak için `&sfx=0`, seviye `&vol=0.6`.
- **Liderlik:** günün/haftanın/tüm zamanların en çok hediye atanları (yalnız gerçek hediyeler), sağ üst panelde "günün şampiyonu".
- **Beğeni, takip, paylaşım:** yarışta araba hızlanır, maçta top itilir, halayda oyuncu zıplar, takip/paylaşımda konfeti.
- **Hediye tablosu:** Panel > Hediye tablosu. Ad, ikon, elmas eşiği ve rol düzenlenir, yeniden başlatma gerekmez. "TikTok listesini getir" hediye adlarını önerir.
- **Avatar:** hediye atanın profil fotoğrafı akışta ve 3D etiketlerde.
- **Turnuva:** Panel > Turnuva. N tur, her tur rastgele şablon. Tur birincisi sonraki turda şampiyon (taç + bonus), sonunda şampiyon ekranı.

## Şablonlar: 100 adet (50 karşılaşma + 50 yarış)
- **Karşılaşma (50):** futbol, futsal, plaj futbolu, ragbi, beyzbol, kriket, hentbol, çim hokeyi; basketbol, voleybol, plaj voleybolu, tenis, badminton, masa tenisi; buz hokeyi, curling, hava hokeyi; boks, muay thai, karate, judo, sumo, gladyatör, eskrim, ninja, şövalye, yağlı güreş; halat çekme (normal, çamur, lav); bowling (normal, neon); dart (normal, uzay); kuşatma savaşları: kale, tank, ejderha, uzay, kartopu, yastık, su, pasta, korsan, robot, zombi, büyücü, vahşi batı, havai fişek, dinozor, şeker.
- **Yarış (50, her biri ayrı model):** at, deve, zürafa, aslan, kurt, panda, kanguru, zebra, domuz, koyun, tavuk, tavşan, kedi, köpek, fil, kaplumbağa, salyangoz, penguen, ördek, yunus, timsah, dinozor, koşucu, robot, hayalet, araba, formula 1, polis, kamyon, otobüs, motor, bisiklet, kaykay, scooter, traktör, tren, uçak, jet, helikopter, roket, UFO, balon, ejder, tekne, yelkenli, kano, jet ski, denizaltı, yüzücü, kayakçı. Pistler: toprak, asfalt, ray, gökyüzü, su, kar.
- **Ultra animasyonlar:** gol/kazanma anında ağır çekim + kamera sarsıntısı + FOV vuruşu + şok dalgası halkaları + havai fişek + altın yağmuru + ekran parlaması + sinematik kamera yakın çekimi; 100/300/1000/5000 elmaslık hediyelerde kademeli mega efektler; yarışta hıza göre hız çizgileri ve genişleyen görüş açısı, toz/sprey izleri; topun parlak izi; gece sahnelerinde dönen ışık huzmeleri, havada uçuşan ışıklar; skor ve mesaj için zıplama animasyonları.
- Önizleme: `node test/preview.mjs "vs-0-0,rc-3-2" portrait` (three.js yerine test/mini-three.js ile PNG üretir).

## Test
- Panelden test hediyesi, yorum, beğeni/takip/paylaşım, otomatik demo.
- Linke `?demo` ekle (örnek `index.html?demo#vs-0-2`).
- `npm test` sunucu testleri (84 kontrol, internet gerekmez); tarayıcı testi: `node test/browser.mjs` (100 şablonun hepsini açar).

## Ayarlar (ortam değişkenleri)
`ADMIN_KEY`, `PORT`, `TIKTOK_USER` (virgülle birden fazla hesap), `EULER_KEY` (imza hatasında), `TZ_NAME` (varsayılan Europe/Istanbul, gün sıfırlama), `DEBUG=1`.
Şarkı: `.mp3` dosyalarını `public/music` içine koy, panelden seç.
Not: turnuva ve sahne seçimi sunucu yeniden başlayınca sıfırlanır; sahne saklanır, turnuva saklanmaz.
