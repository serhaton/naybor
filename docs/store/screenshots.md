# Naybors — mağaza ekran görüntüleri

Altı sahne, iki dilde. Dosya adları sahne numarasıyla başlar; mağazalara bu sırayla yüklenir. Başlıklar en çok 32 karakter (betikle sayıldı) ve **uygulamanın adını içermez**: ad değişirse görseller yeniden üretilmek zorunda kalmaz.

## Sahneler ve başlıklar

| # | Dosya | Türkçe başlık | English caption | Sahne |
|---|---|---|---|---|
| 1 | `01-board.png` | Tek kural. Her şey sırada. (26) | One rule. Order is everything. (30) | Karışık karakterli bir tahta (Bobo, Kiki, Dürbi, Kaya, Pofu); en az iki Naybor hazır (gülümsüyor), biri kalabalıkta, biri uyuyor. |
| 2 | `02-inspect.png` | Basılı tut, kimi saydığını gör (30) | Hold to see who it counts (25) | Basılı tutarak inceleme: seçili Naybor'un saydıkları kalın kırmızı çerçeveli, kırmızı çizgilerle bağlı (Dürbi ya da Zıpzıp en iyi görünür). |
| 3 | `03-complete.png` | Tahtayı boşalt, 3 yıldız kap (28) | Clear the board, earn 3 stars (29) | Bölüm tamamlandı kartı: 3 yıldız, puan ve seri çarpanı. Fiyat ya da reklam düğmesi görünmez. |
| 4 | `04-map.png` | 9 dünyada 360 bölüm (19) | 360 levels across 9 worlds (26) | Dünya haritası: en az iki dünya ve yıldızlı bölüm düğümleri. Banner alanı boş çekilir. |
| 5 | `05-meet.png` | 7 nazlı komşuyla tanış (22) | Meet 7 picky neighbors (22) | Yeni karakter kartı (Pofu ya da Zıpzıp): adı, nasıl saydığını gösteren küçük şema. |
| 6 | `06-daily.png` | Her gün yeni bir bulmaca (24) | A new puzzle every day (22) | Günlük Bulmaca: günün tahtası, seri sayacı ve emoji paylaşım satırı. |

## Kurallar (önceki incelemelerden)

- **Çalışan uygulamadan alınır (2.3.3).** Hiçbiri yalnızca başlık görseli, ikon ya da açılış ekranı olamaz. Çekimden sonra hepsine tek tek bak: uygulama açılmadan alınan çekim yalnızca açılış ekranını gösterir (Echo Trail'de yaşandı).
- **Fiyat yok (2.3.7).** Satın alma ekranı sete girmez; o ekranın ham görüntüsü yalnızca ürünün inceleme görseli olarak kullanılır. Pengolo'da mağaza ekranı bu yüzden setten çıkarıldı.
- **Reklam yok.** Çekimler reklamsız durumda yapılır (banner alanı boş, "reklam izle" düğmeleri görünmez); gerçek ya da test reklamı içeren görüntü mağazaya konmaz.
- **Saydamlık yok.** PNG ya da JPEG, alfa kanalı olmadan.
- **Durum çubuğu temiz:** saat 9:41, tam şarj, tam sinyal.
- Görsellerde "çocuklar için", "kids", "ücretsiz", "en iyi", "1 numara" gibi ifadeler ve başka platformun adı (Play görselinde "iPhone", App Store görselinde "Android") yer almaz.
- İki dilde aynı sahne, aynı sıra; arayüz o dilde olmalı.

## Klasör düzeni

```
docs/screenshots/
  iphone-6.9/<tr|en>/01-board.png … 06-daily.png    1320 × 2868
  iphone-6.3/<tr|en>/…                                1206 × 2622
  ipad-13/<tr|en>/…                                   2064 × 2752
  play-phone/<tr|en>/…                                1080 × 1920
  play-tablet-7/<tr|en>/…                             1080 × 1920
  play-tablet-10/<tr|en>/…                            1440 × 2560
  play-feature/<tr|en>/feature.png                    1024 × 500
  raw/<set>/<tr|en>/…                                 başlıksız ham çekimler (cihazın kendi çözünürlüğü)
```

Üretim: `scripts/store-shots.py` (dosyanın başındaki adımlar). Önce her cihazda ham çekim alınır, sonra `compose` başlığı ve çerçeveyi ekler.

Site, `docs/screenshots/iphone-6.9/<dil>/` altındaki altı görseli doğrudan kullanır.

## Gerekli boyutlar

4 Aralık 2026'da mağazaların kendi belgelerinden doğrulandı.

### App Store

Kaynak: App Store Connect Help › "Screenshot specifications" (`developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications`).

| Ekran | Dikey boyut (piksel) | Durum | Naybors |
|---|---|---|---|
| iPhone 6.9" | 1320 × 2868, 1290 × 2796 ya da 1260 × 2736 | 6.5" seti yoksa gerekli (ikisinden biri şart) | **1320 × 2868** üretilecek |
| iPhone 6.5" | 1284 × 2778 ya da 1242 × 2688 | 6.9" varsa gerekmez | Üretilmeyecek |
| iPhone 6.3" / 6.1" | 1206 × 2622 ya da 1179 × 2556 | Okunan sayfa bu sınıftan en az bir görsel istiyor; verilmezse büyük setten küçültüldüğü de yazıyor | **1206 × 2622** üretilecek (Pengolo ve Echo Trail de bu boyutu yükledi) |
| iPad 13" | 2064 × 2752 ya da 2048 × 2732 | Uygulama iPad'de çalışıyorsa **gerekli** | **2064 × 2752** üretilecek |
| iPad 12.9" / 11" | 2048 × 2732 / 1668 × 2420 vb. | İsteğe bağlı; 13" setinden küçültülür | Üretilmeyecek |

- Ekran boyutu başına 1–10 görsel; `.png`, `.jpg`, `.jpeg`; alfa kanalı yok.
- Arayüz boyutlar arasında aynıysa en büyük boyut yeter, App Store Connect küçültür.
- Önizleme videosu ilk sürümde yok. Eklenecekse Pengolo ölçüleri: iPhone 886 × 1920, iPad 1200 × 1600, 15–30 saniye, H.264, stereo AAC.

### Google Play

Kaynak: Play Console Help › "Add preview assets to showcase your app" (`support.google.com/googleplay/android-developer/answer/9866151`).

| Görsel | Kural | Naybors |
|---|---|---|
| Uygulama ikonu | 512 × 512, 32 bit PNG (alfa olabilir), en çok 1024 KB | `docs/assets/icon.png` kaynağından |
| Feature graphic | **1024 × 500**, JPEG ya da 24 bit PNG (alfa yok) | Dil başına bir tane |
| Telefon ekran görüntüleri | 2–8 adet; JPEG ya da 24 bit PNG (alfa yok); her kenar 320–3840 piksel; uzun kenar kısa kenarın en çok 2,3 katı; 9:16 dikey ya da 16:9 yatay | 6 adet, **1080 × 1920** (9:16) |
| Oyunlar için öneri koşulu | Önerilerde yer almak için en az **üç** tane 9:16 dikey (en az 1080 × 1920) ya da 16:9 yatay (en az 1920 × 1080) oyun içi görüntü | Altı sahnenin hepsi bu koşulu sağlar |
| 7" tablet | Büyük ekranlar için en az 4 görüntü önerilir; kenarlar 1080–7680 piksel; 9:16 ya da 16:9 | 6 adet, 1080 × 1920 |
| 10" tablet | Aynı kural | 6 adet, 1440 × 2560 |
| Chromebook | İsteğe bağlı; Naybors için yüklenmeyecek | — |

Dikkat: iPhone çekimleri (1320 × 2868) oranı 2,17 olduğu için Play'in 2,3 sınırına sığar ama 9:16 değildir; Play seti ayrıca 1080 × 1920 tuvale yerleştirilerek üretilir.

### Doğrulanamayanlar

- Apple'ın sayfasında iPhone sınıfları inç adıyla değil cihaz adıyla yazılı; 6.3"/6.1" eşlemesi cihaz adlarından çıkarıldı. "Orta boy" setin zorunlu mu yoksa küçültmeyle karşılanabilir mi olduğu sayfada iki ayrı cümleyle geçiyor; güvenli yol ikisini de yüklemek.
- Play'in 7" ve 10" tablet için ayrı piksel şartı yok; yukarıdaki tablet boyutları öneridir.

## App Store "Header and Search Results" görselleri (isteğe bağlı)

Ekim 2026'dan beri App Store Connect'te; iOS 27 ve sonrası gösterir. Boyutlar (Echo Trail'den): başlık 3840 × 1646 (21:9), arama 3840 × 2560 (3:2) ya da ikisi için tek görsel 5244 × 2950 (16:9). Kural 2.3.14: içerik uygulamayla ilgili olmalı, fiyat ve doğrulanamayan iddia içermemeli. İlk sürüm için zorunlu değil.
