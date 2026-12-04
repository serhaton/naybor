# docs/

Naybors'un yazılı belgeleri, mağaza metinleri ve web sitesi. Her şey iki dilde (Türkçe, İngilizce).

## İçinde ne var

| Dosya / klasör | Ne |
|---|---|
| `REVIEW_LESSONS.md` | Önceki oyunlarda mağaza incelemelerinden ve yükleme hatalarından çıkan bütün dersler ve Naybors'ta nasıl uygulanacakları. **Önce bunu oku.** |
| `RELEASE_CHECKLIST.md` | Gönderim öncesi adım adım kontrol listesi; yerel iOS ve Android derleme tarifleri, doğrulama komutları. |
| `CREDITS.md` | Yazı tipleri, sesler, çizimler ve kütüphanelerin lisansları. (Sesler bölümünü `scripts/generate-sounds.mjs` yazarı dolduracak.) |
| `store/app-store.md` | App Store Connect metinleri, kategori, yaş derecelendirmesi, App Privacy yanıtları, inceleme notu, `noads` ürünü. |
| `store/google-play.md` | Play Console metinleri, veri güvenliği formu, içerik derecelendirmesi, hedef kitle, reklam kimliği beyanı. |
| `store/game-services.md` | 3 liderlik tablosu ve 29 başarımın adları, açıklamaları, puanları; ikon dosyası kuralları. |
| `store/screenshots.md` | Altı ekran görüntüsü sahnesi, başlıkları ve mağazaların istediği boyutlar. |
| `index.html` | Dil seçici: tarayıcı dili Türkçeyse `tr/`, değilse `en/`. |
| `tr/`, `en/` | Site sayfaları: `index.html` (tanıtım), `support.html`, `privacy.html`, `terms.html`. |
| `assets/style.css` | Sitenin tek stil dosyası. |
| `app-ads.txt` | AdMob satırının başvuru kopyası (asıl dosya alan adının kökünde). |
| `.nojekyll` | GitHub Pages'in dosyaları Jekyll'den geçirmeden yayınlaması için. |

Başka çalışmalarda üretilecek ve sayfaların beklediği dosyalar (şimdilik yok; sayfalar onlarsız da düzgün açılır):

- `assets/icon.png`, `assets/og-tr.png`, `assets/og-en.png` (1200 × 630)
- `assets/characters/bobo.svg`, `kiki.svg`, `durbi.svg`, `kaya.svg`, `pofu.svg`, `puf.svg`, `zipzip.svg`
- `screenshots/iphone-6.9/<tr|en>/01-board.png` … `06-daily.png`
- `store/achievement-icons/<kimlik>.png`

## Nasıl yayınlanır

Site derleme adımı istemez: düz HTML ve tek CSS dosyası. GitHub deposunda **Settings → Pages → Deploy from a branch → `main` / `docs`** seçilir. Depo `serhaton` hesabında ve adı `naybor` olursa site, hesabın `serhaton.com` özel alan adı altında kendiliğinden şu adreste açılır:

```
https://serhaton.com/naybor/        → dil seçici
https://serhaton.com/naybor/tr/     → Türkçe
https://serhaton.com/naybor/en/     → English
```

`docs/` içine `CNAME` dosyası **konmaz**; alan adı `serhaton.github.io` deposunda tanımlı. `app-ads.txt` de oradan, kökten yayınlanır (`https://serhaton.com/app-ads.txt`); buradaki kopya `serhaton.com/naybor/app-ads.txt` adresine düşer ve AdMob ona bakmaz.

Sayfalardaki adresler ve uygulamadaki gizlilik bağlantısı bu yola göre yazıldı. Depo adı farklı olursa (`serhaton.com/<depo-adı>/`) sayfalardaki `canonical`, `hreflang` ve `og:` adresleri, mağaza metinlerindeki üç adres ve `src/services/links.ts` birlikte değişmeli.

Stil dosyası önemli biçimde değişirse tarayıcı önbelleğini aşmak için sayfalardaki bağlantıya sürüm etiketi ekle (`style.css?v=2`).

## Sahibinin yapması gerekenler

1. **Adı doğrula:** "Naybors: Picky Neighbors" ve "Naybors: Kaç Komşu?" adlarını App Store Connect ve Play Console'da dene (`store/app-store.md` bölüm 1'de yedekler var).
2. **Kimlikleri onayla:** `com.serhatonal.naybor` (bundle kimliği ve Android paket adı), ürün kimlikleri.
3. **AdMob:** Naybors için iki uygulama ve altı reklam birimi oluştur; kimlikleri `app.json` ve `src/services/ads.config.ts` içine yaz. Şu an o dosyada Pengolo'nun birimleri duruyor (REVIEW_LESSONS D-12).
4. **`src/services/links.ts`:** `SITE` değerini `https://serhaton.com/naybor` yap (şu an Pengolo'nun adresi; REVIEW_LESSONS H-13).
5. **GitHub Pages'i aç** ve yukarıdaki üç adresin açıldığını gör.
6. **Mağaza düğmeleri:** yayınlandığında `tr/index.html` ve `en/index.html` içindeki dört `data-store` bağlantısını doldur. Her sayfada iki yerde (üstte ve altta) şu satırlar var:

   ```html
   <a class="store-btn" href="#" data-store="app-store" aria-disabled="true"><small>Yakında</small><span>App Store</span></a>
   <a class="store-btn" href="#" data-store="google-play" aria-disabled="true"><small>Yakında</small><span>Google Play</span></a>
   ```

   `href="#"` yerine mağaza adresini yaz, `aria-disabled="true"` özelliğini sil, `<small>` içindeki "Yakında / Coming soon" yazısını "İndir / Download on the" ve "Get it on" gibi bir ifadeyle değiştir, altındaki `<p class="soon-note">` satırını ve kapanış bölümündeki "yakında" cümlesini güncelle.
7. **İnceleme notu:** `store/app-store.md` bölüm 12'deki `[DEVICES AND OS VERSIONS]` satırını doldur; ekran kaydını çek.
8. **Fiyat:** `noads` ürününün fiyatını belirle.
9. **Panellere gir:** App Privacy, yaş derecelendirmesi, Play "App content" beyanları (`store/` altındaki yanıtlarla).
10. **Hukuki metinler:** `privacy.html` ve `terms.html` gerçeği anlatacak biçimde yazıldı ama bir hukukçu tarafından okunmadı; istersen okut.
