# Naybor sesleri

Bu klasördeki bütün ses efektleri ve fon müzikleri `scripts/generate-sounds.mjs`
tarafından üretilir. Hepsi **özgün, yordamsal (procedural) sentezdir**: sinüs
dalgaları, tohumlu gürültü ve zarflarla saf JavaScript içinde hesaplanır.
Üçüncü taraf kayıt ya da örnek (sample) yoktur; sesler oyunla birlikte, oyunun
lisansı altında yayımlanır ve ayrı bir lisans gerektirmez.

## Yeniden üretme

```
node scripts/generate-sounds.mjs
```

Bağımlılık gerekmez. Betik deterministiktir (her çalıştırmada bayt bayt aynı
dosyalar çıkar), her dosyanın adını, süresini ve tepe düzeyini yazar, sonra
dosyaları diskten okuyup doğrular (WAV başlığı, 22050 Hz mono 16 bit, süre,
sessizlik, kırpılma, müzik döngülerinin ek yeri). Sorun varsa çıkış kodu 1 olur.

## Dosyalar

| Dosya | Süre | Ne için |
| --- | --- | --- |
| `tap.wav` | 0,06 sn | Arayüz dokunuşu |
| `pop1.wav` … `pop5.wav` | 0,18–0,26 sn | Bir Naybor evine zıpladı. Kombo ×1…×5: Do–Re–Mi–Sol–La, her basamak biraz daha parlak |
| `nope.wav` | 0,21 sn | "Henüz olmaz": iki yumuşak, alçak "vub" |
| `sulk.wav` | 0,45 sn | Naybor küsüp uyurken çıkan "ııh" |
| `undo.wav` | 0,15 sn | Geri al |
| `hint.wav` | 0,50 sn | İpucu pırıltısı |
| `inspect.wav` | 0,09 sn | Uzun basışla inceleme |
| `card.wav` | 0,90 sn | Yeni karakter kartı açılışı |
| `star.wav`, `star2.wav`, `star3.wav` | 0,30 sn | 1., 2. ve 3. yıldızın konması (Sol–La–Do, sırayla çalınır) |
| `win.wav` | 1,20 sn | Bölüm tamamlandı |
| `bigwin.wav` | 2,20 sn | Dünya tamamlandı / büyük bölüm |
| `stuck.wav` | 0,60 sn | Çıkmaz: sevecen "aaa…" |
| `rescue.wav` | 0,70 sn | Kurtarma / geri sarma pırıltısı |
| `coin.wav` | 0,07 sn | Puan sayımı tıkı (art arda çalınabilir) |
| `music-home.wav` | 42,7 sn | Ana ekran ve menüler: müzik kutusu ninnisi (döngü) |
| `music-play.wav` | 48,0 sn | Oyun içi: seyrek çanlar, uzun akorlar (döngü) |
| `music-daily.wav` | 38,6 sn | Günün bulmacası: meraklı marimba valsi (döngü) |

Müzik dosyaları ek yeri duyulmadan döner: son notaların kuyruğu dosyanın başına
sarılmıştır, bu yüzden kesintisiz döngü olarak çalınmalıdır.

## Ses düzeyi

Sesler arasındaki denge dosyaların içine yazılmıştır (betikteki `GAIN` tablosu);
müzik efektlerin belirgin biçimde altındadır. Oynatıcının `volume` ayarına
güvenmeyin: dengeyi değiştirmek için `GAIN` değerini değiştirip betiği yeniden
çalıştırın.

## Bir sesi değiştirmek

Aynı adlı bir `.wav` dosyasını bu klasöre koymak yeterlidir; kodda değişiklik
gerekmez. Dikkat: betik yeniden çalıştırılırsa elle konan dosyanın üstüne yazar.
Dışarıdan bir ses eklenirse lisansı `docs/CREDITS.md` dosyasına işlenmelidir.
