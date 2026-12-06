# Naybors — Game Center ve Play Games Services kayıtları

3 liderlik tablosu, 3 günlük süre tablosu ve 33 başarım. Kimlikler iki platformda aynı adla tutulur; oyun bunları bu yazımla arar (`src/services/achievementSync.ts`, `src/services/playGames.config.ts`). Play Games kendi kimliklerini (`CgkI…`) üretir; eşleme `playGames.config.ts` içine yazılır.

Sınırlar (betikle denetlendi, 4 Aralık 2026): Game Center başarım adı ≤ 30, açıklamalar ≤ 200 karakter, başarım başına en çok 100 puan, toplam en çok 1000 puan; liderlik tablosu adı ≤ 30. Play Games başarım adı ≤ 100, açıklama ≤ 500, puan 5'in katı ve toplam en çok 1000. Aşağıdaki puanlar iki sınırı da karşılar; **toplam 980/1000** (ileride eklenecek başarımlar için 20 puan boşta).

## Liderlik tabloları

| Kimlik | Türkçe ad | English name | Birim (TR / EN) | Sıralama | Gönderim |
|---|---|---|---|---|---|

| `nb_lb_total_score` | Toplam Puan (11) | Total Score (11) | puan / points | Yüksekten düşüğe | En iyi skor (Best Score) |
| `nb_lb_total_stars` | Toplam Yıldız (13) | Total Stars (11) | yıldız / stars | Yüksekten düşüğe | En iyi skor (Best Score) |
| `nb_lb_daily_streak` | En Uzun Günlük Seri (19) | Longest Daily Streak (20) | gün / days | Yüksekten düşüğe | En iyi skor (Best Score) |

Game Center ayarları: Score Format Type **Integer**, Score Submission Type **Best Score**, Sort Order **High to Low**, aralık 0–9 999 999. Play Games ayarları: Format **Numeric**, 0 ondalık, Ordering **Larger is better**, "Enable tamper protection" açık.

Açıklamalar (Play Games tablo açıklaması ve site için):

| Kimlik | Türkçe | English |
|---|---|---|
| `nb_lb_total_score` | Bütün bölümlerdeki en iyi puanlarının toplamı. | The sum of your best scores on every level. |
| `nb_lb_total_stars` | 360 bölümde topladığın yıldızlar (en çok 1080). | Stars collected across the 360 levels (1080 at most). |
| `nb_lb_daily_streak` | Günlük Bulmaca'yı üst üste çözdüğün en uzun gün sayısı. | Your longest run of Daily Puzzles solved day after day. |

## Günlük süre tabloları

Günün Bulmacası'nı en kısa sürede bitirenler, o gün için sıralanır. Zorluk kademesi (Ayarlar › Zorluk) başına bir tablo vardır; oyuncu bulmacayı hangi kademede bitirdiyse o tabloya girer. Ana ekrandaki rozet oyuncunun o günkü sırasını gösterir.

| Kimlik | Türkçe ad | English name |
|---|---|---|
| `nb_lb_daily_time_easy` | Günün Bulmacası: Kolay (22) | Daily Puzzle: Easy (18) |
| `nb_lb_daily_time_normal` | Günün Bulmacası: Normal (23) | Daily Puzzle: Normal (20) |
| `nb_lb_daily_time_master` | Günün Bulmacası: Usta (21) | Daily Puzzle: Master (20) |

Game Center ayarları: **yinelenen** tablo (Recurring), her gün 21:00 UTC'de (Türkiye'de gece yarısı) başlar, süre 24 saat, kural `FREQ=DAILY;INTERVAL=1`; Score Format Type **Elapsed Time – To the Hundredth of a Second**, Sort Order **Low to High**, Best Score. Skor salise cinsindendir ve bulmacanın ilk açıldığı andan bitişine kadar ölçülür (çıkıp girmek ya da ikinci deneme saati sıfırlamaz).

Bulmacanın günü de aynı anda (21:00 UTC) döner (`dailyKey`), yani bir tablodaki herkes aynı bulmacayı çözmüştür. Tabloya yalnızca ilk çözümün süresi girer; sonraki turlar alıştırmadır. Play Games'te karşılığı tablonun günlük zaman aralığıdır. Play Games ayarları: Format **Time duration**, Ordering **Smaller is better**, aralık 1–86 400 000. Play Games süreyi **milisaniye** bekler (Game Center salise); `dailyRank.ts` platforma göre çevirir.

## Başarımlar

"Önce" = kazanılmadan önce görünen açıklama (Game Center: Pre-earned Description), "Sonra" = kazanıldıktan sonra görünen (Earned Description). Play Games tek açıklama alır: **"Önce" metni** kullanılır. Hiçbiri gizli (Hidden) değil; hepsi bir kez kazanılır (Achievable More Than Once: No).

### Türkçe

| Kimlik | Ad | Önce | Sonra | Puan / XP |
|---|---|---|---|---|
| `nb_ach_first_neighbor` | İlk Komşu (9) | 1. bölümü bitir. | 1. bölümü bitirdin. Mahalleye hoş geldin! | 5 |
| `nb_ach_local` | Mahalleli (9) | 40 bölüm bitir. | 40 bölüm bitirdin. Artık buralısın. | 15 |
| `nb_ach_world_1` | Mahalle tamam (13) | 1. dünyanın (Mahalle) bütün bölümlerini bitir (1–40). | Mahalle dünyasının 40 bölümünü de bitirdin. | 20 |
| `nb_ach_world_2` | Çapraz Sokak tamam (18) | 2. dünyanın (Çapraz Sokak) bütün bölümlerini bitir (41–80). | Çapraz Sokak dünyasının 40 bölümünü de bitirdin. | 20 |
| `nb_ach_world_3` | Seyir Tepesi tamam (18) | 3. dünyanın (Seyir Tepesi) bütün bölümlerini bitir (81–120). | Seyir Tepesi dünyasının 40 bölümünü de bitirdin. | 25 |
| `nb_ach_world_4` | Taş Bahçe tamam (15) | 4. dünyanın (Taş Bahçe) bütün bölümlerini bitir (121–160). | Taş Bahçe dünyasının 40 bölümünü de bitirdin. | 25 |
| `nb_ach_world_5` | Kucak Meydanı tamam (19) | 5. dünyanın (Kucak Meydanı) bütün bölümlerini bitir (161–200). | Kucak Meydanı dünyasının 40 bölümünü de bitirdin. | 30 |
| `nb_ach_world_6` | Sisli Köşe tamam (16) | 6. dünyanın (Sisli Köşe) bütün bölümlerini bitir (201–240). | Sisli Köşe dünyasının 40 bölümünü de bitirdin. | 30 |
| `nb_ach_world_7` | Yaylı Yokuş tamam (17) | 7. dünyanın (Yaylı Yokuş) bütün bölümlerini bitir (241–280). | Yaylı Yokuş dünyasının 40 bölümünü de bitirdin. | 35 |
| `nb_ach_world_8` | Büyük Çarşı tamam (17) | 8. dünyanın (Büyük Çarşı) bütün bölümlerini bitir (281–320). | Büyük Çarşı dünyasının 40 bölümünü de bitirdin. | 40 |
| `nb_ach_world_9` | Ustalar Mahallesi tamam (23) | 9. dünyanın (Ustalar Mahallesi) bütün bölümlerini bitir (321–360). | Ustalar Mahallesi dünyasının 40 bölümünü de bitirdin. | 50 |
| `nb_ach_master` | Usta (4) | 360 bölümün hepsini bitir. | 360 bölümün hepsini bitirdin. Mahallenin ustası sensin. | 100 |
| `nb_ach_spotless` | Tertemiz (8) | Bir bölümü hiç geri almadan bitir. | Bir bölümü hiç geri almadan bitirdin. | 5 |
| `nb_ach_sparkling` | Pırıl Pırıl (11) | Bir dünyanın bütün bölümlerinde 3 yıldız al. | Bir dünyanın bütün bölümlerinde 3 yıldız aldın. | 50 |
| `nb_ach_combo_master` | Seri Ustası (11) | Puan serisini ×5'e çıkar. | Puan serisini ×5'e çıkardın. | 15 |
| `nb_ach_quick_hands` | Hızlı Eller (11) | Bir bölümü 15 saniyeden kısa sürede bitir. | Bir bölümü 15 saniyeden kısa sürede bitirdin. | 15 |
| `nb_ach_stubborn` | İnatçı (6) | Aynı bölümü 10 kez baştan başlat, sonra bitir. | Aynı bölümü 10 kez baştan başlattın ve yine de bitirdin. | 20 |
| `nb_ach_curious` | Meraklı (7) | Basılı tutarak 50 kez incele. | Basılı tutarak 50 kez inceledin. Kim kimi sayıyor, artık biliyorsun. | 10 |
| `nb_ach_hard_first` | Gözü Kara (9) | Usta zorluğunda bir bölüm bitir. | Usta zorluğunda bir bölüm bitirdin: nokta yok, gülümseme yok. | 10 |
| `nb_ach_hard_25` | Kafadan Sayan (13) | Usta zorluğunda 25 farklı bölüm bitir. | Usta zorluğunda 25 farklı bölüm bitirdin. | 15 |
| `nb_ach_hard_100` | Noktasız Usta (13) | Usta zorluğunda 100 farklı bölüm bitir. | Usta zorluğunda 100 farklı bölüm bitirdin. | 35 |
| `nb_ach_hard_flawless` | Kusursuz Sayım (14) | Usta zorluğunda bir bölümü hiç boşa hamle ve ipucu olmadan bitir. | Usta zorluğunda bir bölümü hiç boşa hamle ve ipucu olmadan bitirdin. | 20 |
| `nb_ach_meet_kiki` | Yeni Komşu: Kiki (16) | Kiki ile tanış (7. bölüm). | Kiki ile tanıştın: yalnızca çaprazları sayar. | 10 |
| `nb_ach_meet_durbi` | Yeni Komşu: Dürbi (17) | Dürbi ile tanış (21. bölüm). | Dürbi ile tanıştın: dürbünüyle uzağı görür. | 15 |
| `nb_ach_meet_pofu` | Yeni Komşu: Pofu (16) | Pofu ile tanış (41. bölüm). | Pofu ile tanıştın: çevresindeki sekiz kareyi sayar. | 20 |
| `nb_ach_meet_puf` | Yeni Komşu: Puf (15) | Puf ile tanış (61. bölüm). | Puf ile tanıştın: sayar ama sayılmaz. | 25 |
| `nb_ach_meet_zipzip` | Yeni Komşu: Zıpzıp (18) | Zıpzıp ile tanış (81. bölüm). | Zıpzıp ile tanıştın: at gibi L çizerek sayar. | 30 |
| `nb_ach_daily_7` | Günlük Seri: Bir Hafta (22) | Günlük Bulmaca'yı 7 gün üst üste çöz. | Günlük Bulmaca'yı 7 gün üst üste çözdün. | 20 |
| `nb_ach_daily_30` | Günlük Seri: Bir Ay (19) | Günlük Bulmaca'yı 30 gün üst üste çöz. | Günlük Bulmaca'yı 30 gün üst üste çözdün. | 50 |
| `nb_ach_daily_100` | Günlük Seri: Yüz Gün (20) | Günlük Bulmaca'yı 100 gün üst üste çöz. | Günlük Bulmaca'yı 100 gün üst üste çözdün. | 100 |
| `nb_ach_home_100` | Yolcu Eden (10) | 100 Naybor'u evine gönder. | 100 Naybor'u evine gönderdin. | 10 |
| `nb_ach_home_500` | Kapı Kapı (9) | 500 Naybor'u evine gönder. | 500 Naybor'u evine gönderdin. | 30 |
| `nb_ach_home_2000` | Herkes Evinde (13) | 2000 Naybor'u evine gönder. | 2000 Naybor'u evine gönderdin. | 80 |

### English

| ID | Name | Pre-earned | Earned | Points / XP |
|---|---|---|---|---|
| `nb_ach_first_neighbor` | First Neighbor (14) | Finish level 1. | You finished level 1. Welcome to the neighborhood! | 5 |
| `nb_ach_local` | Local (5) | Finish 40 levels. | You finished 40 levels. You are a local now. | 15 |
| `nb_ach_world_1` | Neighborhood cleared (20) | Finish every level of world 1, Neighborhood (1–40). | You finished all 40 levels of Neighborhood. | 20 |
| `nb_ach_world_2` | Diagonal Street cleared (23) | Finish every level of world 2, Diagonal Street (41–80). | You finished all 40 levels of Diagonal Street. | 20 |
| `nb_ach_world_3` | Lookout Hill cleared (20) | Finish every level of world 3, Lookout Hill (81–120). | You finished all 40 levels of Lookout Hill. | 25 |
| `nb_ach_world_4` | Rock Garden cleared (19) | Finish every level of world 4, Rock Garden (121–160). | You finished all 40 levels of Rock Garden. | 25 |
| `nb_ach_world_5` | Hug Square cleared (18) | Finish every level of world 5, Hug Square (161–200). | You finished all 40 levels of Hug Square. | 30 |
| `nb_ach_world_6` | Foggy Corner cleared (20) | Finish every level of world 6, Foggy Corner (201–240). | You finished all 40 levels of Foggy Corner. | 30 |
| `nb_ach_world_7` | Springy Slope cleared (21) | Finish every level of world 7, Springy Slope (241–280). | You finished all 40 levels of Springy Slope. | 35 |
| `nb_ach_world_8` | Grand Bazaar cleared (20) | Finish every level of world 8, Grand Bazaar (281–320). | You finished all 40 levels of Grand Bazaar. | 40 |
| `nb_ach_world_9` | Masters' Quarter cleared (24) | Finish every level of world 9, Masters' Quarter (321–360). | You finished all 40 levels of Masters' Quarter. | 50 |
| `nb_ach_master` | Master (6) | Finish all 360 levels. | You finished all 360 levels. You are the master of the neighborhood. | 100 |
| `nb_ach_spotless` | Spotless (8) | Finish a level without using undo. | You finished a level without using undo. | 5 |
| `nb_ach_sparkling` | Sparkling (9) | Get 3 stars on every level of one world. | You got 3 stars on every level of one world. | 50 |
| `nb_ach_combo_master` | Combo Master (12) | Reach a ×5 combo. | You reached a ×5 combo. | 15 |
| `nb_ach_quick_hands` | Quick Hands (11) | Finish a level in under 15 seconds. | You finished a level in under 15 seconds. | 15 |
| `nb_ach_stubborn` | Stubborn (8) | Restart the same level 10 times, then finish it. | You restarted the same level 10 times and still finished it. | 20 |
| `nb_ach_curious` | Curious (7) | Inspect with a long press 50 times. | You inspected with a long press 50 times. You know who counts whom. | 10 |
| `nb_ach_hard_first` | Fearless (8) | Finish a level on Master difficulty. | You finished a level on Master difficulty: no dots, no smiles. | 10 |
| `nb_ach_hard_25` | Counting by Heart (17) | Finish 25 different levels on Master difficulty. | You finished 25 different levels on Master difficulty. | 15 |
| `nb_ach_hard_100` | Dotless Master (14) | Finish 100 different levels on Master difficulty. | You finished 100 different levels on Master difficulty. | 35 |
| `nb_ach_hard_flawless` | Flawless Count (14) | Finish a level on Master difficulty with no wasted moves and no hints. | You finished a level on Master difficulty with no wasted moves and no hints. | 20 |
| `nb_ach_meet_kiki` | New Neighbor: Kiki (18) | Meet Kiki (level 7). | You met Kiki: it counts only the diagonals. | 10 |
| `nb_ach_meet_durbi` | New Neighbor: Durbi (19) | Meet Durbi (level 21). | You met Durbi: it sees far with its binoculars. | 15 |
| `nb_ach_meet_pofu` | New Neighbor: Pofu (18) | Meet Pofu (level 41). | You met Pofu: it counts all eight around it. | 20 |
| `nb_ach_meet_puf` | New Neighbor: Puf (17) | Meet Puf (level 61). | You met Puf: it counts but is never counted. | 25 |
| `nb_ach_meet_zipzip` | New Neighbor: Zipzip (20) | Meet Zipzip (level 81). | You met Zipzip: it counts in knight jumps. | 30 |
| `nb_ach_daily_7` | Daily Streak: One Week (22) | Solve the Daily Puzzle 7 days in a row. | You solved the Daily Puzzle 7 days in a row. | 20 |
| `nb_ach_daily_30` | Daily Streak: One Month (23) | Solve the Daily Puzzle 30 days in a row. | You solved the Daily Puzzle 30 days in a row. | 50 |
| `nb_ach_daily_100` | Daily Streak: Hundred Days (26) | Solve the Daily Puzzle 100 days in a row. | You solved the Daily Puzzle 100 days in a row. | 100 |
| `nb_ach_home_100` | Send-Off (8) | Send 100 Naybors home. | You sent 100 Naybors home. | 10 |
| `nb_ach_home_500` | Door to Door (12) | Send 500 Naybors home. | You sent 500 Naybors home. | 30 |
| `nb_ach_home_2000` | Everybody Home (14) | Send 2000 Naybors home. | You sent 2000 Naybors home. | 80 |

Play Games'te başarım puanı oyuncunun XP'sine aynen eklenir (100 puan = 100 XP); ayrı bir XP alanı yoktur.

Aşamalı (incremental) başarımlar: Play Games'te `nb_ach_local` (40 adım), `nb_ach_master` (360), `nb_ach_curious` (50), `nb_ach_home_100/500/2000` ve `nb_ach_daily_7/30/100` aşamalı tanımlanabilir; Game Center'da aynı ilerleme yüzde olarak bildirilir. Günlük seri kırılınca ilerleme geri alınamadığı için seri başarımlarını **aşamasız** tanımlamak daha doğrudur.

## Koşulların kısa özeti (kod için)

| Kimlik | Koşul |
|---|---|
| `nb_ach_first_neighbor` | 1. bölüm bitti |
| `nb_ach_local` | Bitirilen farklı bölüm sayısı ≥ 40 |
| `nb_ach_world_N` | N. dünyanın 40 bölümü de bitti (N = 1…9) |
| `nb_ach_master` | 360 bölüm bitti |
| `nb_ach_spotless` | Bir bölüm 0 geri alma ile bitti |
| `nb_ach_sparkling` | Herhangi bir dünyanın 40 bölümünde de 3 yıldız |
| `nb_ach_combo_master` | Seri çarpanı ×5 oldu |
| `nb_ach_quick_hands` | Bölüm 15 saniyeden kısa sürede bitti |
| `nb_ach_stubborn` | Aynı bölüm 10 kez baştan başlatıldı, sonra bitirildi |
| `nb_ach_curious` | Basılı tutarak inceleme sayısı ≥ 50 |
| `nb_ach_hard_first / 25 / 100` | Usta zorluğunda bitirilen farklı kampanya bölümü sayısı ≥ 1 / 25 / 100 (öğretici 1–6 sayılmaz) |
| `nb_ach_hard_flawless` | Usta zorluğunda bir bölüm hiç geri alma, baştan başlatma ve ipucu olmadan bitti |
| `nb_ach_meet_kiki / durbi / pofu / puf / zipzip` | Karakterin tanışma kartı görüldü (7, 21, 41, 61, 81. bölüm) |
| `nb_ach_daily_7 / 30 / 100` | Günlük seri 7 / 30 / 100 gün |
| `nb_ach_home_100 / 500 / 2000` | Eve gönderilen toplam Naybor sayısı |

Kaya (31. bölüm) için tanışma başarımı yok: Kaya alınamayan bir engel, komşu değil.

## İkon dosyaları

Başarım ikonları başka bir çalışmada üretilecek ve şuraya konacak: `docs/store/achievement-icons/<kimlik>.png` (örnek: `docs/store/achievement-icons/nb_ach_first_neighbor.png`).

| Platform | Boyut | Biçim | Not |
|---|---|---|---|
| Game Center | 1024 × 1024 | PNG, saydamlık yok, köşeler kare (Apple daire içine kendisi alır) | 33 başarım; liderlik tablosu görseli isteğe bağlı |
| Play Games | 512 × 512 | PNG | Aynı görselin küçültülmüşü. Play kilitli hâlini (gri) kendisi üretir. İkon yükleme API'den kaldırıldı; Console'dan elle yüklenir. |

## Kurulum notları

- **Game Center:** kayıtlar `asc` komut satırı aracıyla ya da App Store Connect'ten oluşturulur (`python3 -I scripts/appstore/game_center.py`; 4 Aralık 2026'da çalıştırıldı, 3 tablo ve 29 başarım iki dilde ve ikonlarıyla oluşturuldu). App Store'da görünmeleri için liderlik tabloları ve başarımlar **1.0.0 sürüm sayfasına eklenmeli**. Uygulamada `com.apple.developer.game-center` yetkisi `app.json` → `ios.entitlements` içinde.
- **Play Games:** `python3 -I scripts/play/play_games_config.py` metinleri bu dosyadaki tablolardan okuyup başarımları ve tabloları oluşturur, kimlikleri `playGames.config.ts` ve `app.json` dosyalarına yazar (6 Aralık 2026'da çalıştırıldı: proje `457363208373`). Ayrı bir Google Cloud projesi açılır; proje kimliği `plugins/withPlayGames` eklentisine `projectId` olarak verilir. Yapılandırma API'si service account kabul etmez, sahibinin hesabıyla OAuth gerekir. Türkçe metinler girilmeden önce projeye Türkçe dili eklenmeli. Yapılandırma **yayınlanmalı** ve **Saved Games açılmalı**.
- Giriş hiçbir zaman zorunlu değil; oyun girişsiz tam çalışır.
