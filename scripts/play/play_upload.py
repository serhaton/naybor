"""AAB'yi Play'de bir test kanalına yükler.

  python3 scripts/play/play_upload.py <aab> <internal|alpha|beta> "<en-US notu>" "<tr-TR notu>" [--draft]

alpha = kapalı test, beta = açık test. Uygulama Console'da hâlâ taslaksa (ilk
kurulum bitmediyse) sürüm yalnızca --draft ile kaydedilebilir; Console'dan elle
yayına alınır. Üretim kanalı için service account'un izni yok (bilerek).

DİKKAT: Console'da "Managed publishing" kapalıyken her commit, bekleyen TÜM
değişiklikleri (mağaza girişi, uygulama içeriği…) incelemeye gönderir; --draft
yalnızca bu sürümü taslakta tutar. 6 Aralık 2026'da böyle oldu.
"""
import os
import sys

import play_api as p

args = [a for a in sys.argv[1:] if not a.startswith('--')]
AAB, TRACK, NOTE_EN, NOTE_TR = args[:4]
assert TRACK in ('internal', 'alpha', 'beta'), TRACK
STATUS = 'draft' if '--draft' in sys.argv else 'completed'

edit = p.call('POST', f'{p.API}/edits')['id']
E, EU = f'{p.API}/edits/{edit}', f'{p.UPLOAD}/edits/{edit}'
print('yükleniyor:', os.path.getsize(AAB) // 1_000_000, 'MB', flush=True)
bundle = p.call('POST', f'{EU}/bundles?uploadType=media', open(AAB, 'rb').read(), 'application/octet-stream')
code = str(bundle['versionCode'])
print('versionCode', code)
p.call('PUT', f'{E}/tracks/{TRACK}', {'track': TRACK, 'releases': [{
    'versionCodes': [code],
    'status': STATUS,
    'releaseNotes': [{'language': 'en-US', 'text': NOTE_EN}, {'language': 'tr-TR', 'text': NOTE_TR}],
}]})
print('commit:', p.call('POST', f'{E}:commit'))
