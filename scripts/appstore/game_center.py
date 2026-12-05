"""Game Center liderlik tablolarını ve başarımlarını App Store Connect'te oluşturur.

  python3 -I scripts/appstore/game_center.py

`asc` komut satırı aracını ve onda tanımlı App Store Connect API anahtarını kullanır.
Metinler ve kimlikler docs/store/game-services.md tablolarından okunur; ikonlar
docs/store/achievement-icons/<kimlik>.png. Var olan kayıtlar yeniden oluşturulmaz; metni
belgeden farklıysa güncellenir, eksik dil ya da görsel tamamlanır; betik güvenle yeniden çalıştırılabilir. Hiçbir şeyi incelemeye göndermez.

Apple sınırları: başarım başına en çok 100 puan, toplam 1000; adlar en çok 30 karakter.
"""
import datetime
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
APP = '6842786077'
DOC = os.path.join(ROOT, 'docs', 'store', 'game-services.md')
ICONS = os.path.join(ROOT, 'docs', 'store', 'achievement-icons')
SCORE_MAX = '9999999'


def asc(*args, ok_if=None):
    out = subprocess.run(['asc', *args, '--output', 'json'], capture_output=True, text=True)
    if out.returncode != 0:
        if ok_if and ok_if in (out.stderr + out.stdout):
            return {}
        sys.exit(f'asc {" ".join(args)}\n{out.stderr or out.stdout}')
    return json.loads(out.stdout) if out.stdout.strip() else {}


def items(result):
    data = result.get('data', [])
    return data if isinstance(data, list) else [data]


def by_vendor(kind):
    found = {}
    for item in items(asc('game-center', kind, 'list', '--app', APP, '--paginate')):
        found[item['attributes']['vendorIdentifier']] = item['id']
    return found


def rows(section):
    """Bir başlığın altındaki ilk tablonun satırları (hücre listeleri)."""
    text = open(DOC, encoding='utf8').read()
    body = text.split(section, 1)[1]
    table = []
    for line in body.splitlines()[1:]:
        if line.startswith('|'):
            cells = [c.strip() for c in line.strip().strip('|').split('|')]
            if cells[0].startswith('`'):
                table.append(cells)
        elif table and not line.strip() == '':
            break
    return table


def name(cell):
    return re.sub(r'\s*\(\d+\)$', '', cell)


boards = []
for cells in rows('## Liderlik tabloları'):
    unit_tr, unit_en = [u.strip() for u in cells[3].split('/')]
    boards.append((cells[0].strip('`'), name(cells[2]), unit_en, name(cells[1]), unit_tr))

tr = {c[0].strip('`'): c for c in rows('### Türkçe')}
achievements = []
for cells in rows('### English'):
    key = cells[0].strip('`')
    t = tr[key]
    achievements.append((key, int(cells[4]), name(cells[1]), cells[2], cells[3], name(t[1]), t[2], t[3]))

assert len(boards) == 3 and len(achievements) == 33, (len(boards), len(achievements))
assert sum(a[1] for a in achievements) <= 1000 and all(1 <= a[1] <= 100 for a in achievements)
for a in achievements:
    assert len(a[2]) <= 30 and len(a[5]) <= 30, a
    assert os.path.exists(os.path.join(ICONS, a[0] + '.png')), a[0]

if not items(asc('game-center', 'details', 'list', '--app', APP)):
    asc('game-center', 'details', 'create', '--app', APP)
    print('Game Center açıldı', flush=True)

existing = by_vendor('leaderboards')
for vendor, en_name, en_unit, tr_name, tr_unit in boards:
    board = existing.get(vendor)
    if not board:
        board = asc('game-center', 'leaderboards', 'create', '--app', APP, '--reference-name', en_name,
                    '--vendor-id', vendor, '--formatter', 'INTEGER', '--sort', 'DESC',
                    '--submission-type', 'BEST_SCORE', '--score-range-start', '0',
                    '--score-range-end', SCORE_MAX)['data']['id']
        print('tablo', vendor, board, flush=True)
    have = {l['attributes']['locale'] for l in
            items(asc('game-center', 'leaderboards', 'localizations', 'list', '--leaderboard-id', board))}
    for locale, label, unit in (('en-US', en_name, en_unit), ('tr', tr_name, tr_unit)):
        if locale not in have:
            asc('game-center', 'leaderboards', 'localizations', 'create', '--leaderboard-id', board,
                '--locale', locale, '--name', label, '--formatter-suffix', ' ' + unit)
    print('  ', vendor, 'diller tamam', flush=True)

# Günlük süre tabloları: her gün sıfırlanan (yinelenen) tablolar, süre küçükten büyüğe.
# Apple geçmiş bir başlangıcı kabul etmez: bir sonraki 21:00 UTC (Türkiye'de gece yarısı).
_now = datetime.datetime.now(datetime.timezone.utc)
_start = _now.replace(hour=21, minute=0, second=0, microsecond=0)
if _start <= _now + datetime.timedelta(minutes=10):
    _start += datetime.timedelta(days=1)
DAILY_START = _start.strftime('%Y-%m-%dT%H:%M:%SZ')
existing = by_vendor('leaderboards')
for cells in rows('## Günlük süre tabloları'):
    vendor, tr_name, en_name = cells[0].strip('`'), name(cells[1]), name(cells[2])
    assert len(tr_name) <= 30 and len(en_name) <= 30, cells
    board = existing.get(vendor)
    if not board:
        board = asc('game-center', 'leaderboards', 'create', '--app', APP, '--reference-name', en_name,
                    '--vendor-id', vendor, '--formatter', 'ELAPSED_TIME_CENTISECOND', '--sort', 'ASC',
                    '--submission-type', 'BEST_SCORE', '--recurrence-start-date', DAILY_START,
                    '--recurrence-duration', 'PT24H', '--recurrence-rule', 'FREQ=DAILY;INTERVAL=1')['data']['id']
        print('günlük tablo', vendor, board, flush=True)
    have = {l['attributes']['locale'] for l in
            items(asc('game-center', 'leaderboards', 'localizations', 'list', '--leaderboard-id', board))}
    for locale, label in (('en-US', en_name), ('tr', tr_name)):
        if locale not in have:
            asc('game-center', 'leaderboards', 'localizations', 'create', '--leaderboard-id', board,
                '--locale', locale, '--name', label)
    print('  ', vendor, 'diller tamam', flush=True)

existing = by_vendor('achievements')
for key, points, en_name, en_pre, en_post, tr_name, tr_pre, tr_post in achievements:
    ach = existing.get(key)
    if not ach:
        ach = asc('game-center', 'achievements', 'create', '--app', APP, '--reference-name', en_name,
                  '--vendor-id', key, '--points', str(points), '--show-before-earned=true')['data']['id']
        print('başarım', key, ach, flush=True)
    locs = {l['attributes']['locale']: l for l in
            items(asc('game-center', 'achievements', 'localizations', 'list', '--achievement-id', ach))}
    for locale, label, pre, post in (('en-US', en_name, en_pre, en_post), ('tr', tr_name, tr_pre, tr_post)):
        loc = locs.get(locale)
        if not loc:
            loc = asc('game-center', 'achievements', 'localizations', 'create', '--achievement-id', ach,
                      '--locale', locale, '--name', label,
                      '--before-earned-description', pre, '--after-earned-description', post)['data']
        else:
            # Var olan kayıt: belgedeki metin değiştiyse (ör. bölüm numaraları) günceller.
            have = loc.get('attributes', {})
            if (have.get('name'), have.get('beforeEarnedDescription'), have.get('afterEarnedDescription')) != (label, pre, post):
                asc('game-center', 'achievements', 'localizations', 'update', '--id', loc['id'], '--name', label,
                    '--before-earned-description', pre, '--after-earned-description', post)
                print('  ', key, locale, 'metin güncellendi', flush=True)
        # Liste çıktısı görselin varlığını göstermiyor: yüklemeyi dene, "zaten var" başarıdır.
        asc('game-center', 'achievements', 'images', 'upload', '--localization-id', loc['id'],
            '--file', os.path.join(ICONS, key + '.png'), ok_if='An image already exists')
    print('  ', key, 'tamam', flush=True)
