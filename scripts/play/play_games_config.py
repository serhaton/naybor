"""Play Games başarımlarını ve liderlik tablolarını oluşturur, kimlikleri koda yazar.

  python3 -I scripts/play/play_games_config.py [--dry-run]

Metinler ve puanlar docs/store/game-services.md tablolarından okunur (tek kaynak).
Play Games Services Publishing API (gamesconfiguration) service account kabul
etmiyor; Play Console sahibinin hesabıyla OAuth gerekir. Pengolo'da kurulan
masaüstü istemcisi ve yenileme anahtarı kullanılır (aynı geliştirici hesabı):
  ~/.android-keys/pengolo-cli-oauth.json
  ~/.android-keys/pengolo-cli-token.json
Anahtar yoksa ya da geçersizse tarayıcıda Google girişi açılır.

Var olan kayıtlar (aynı İngilizce adla) yeniden oluşturulmaz. Sonunda
src/services/playGames.config.ts ve app.json'daki projectId güncellenir.
İkonlar API'den yüklenemez; Console'dan elle (docs/store/achievement-icons/).
"""
import http.server
import json
import os
import re
import secrets
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
KEYS = os.path.expanduser('~/.android-keys')
CLIENT_FILE = os.path.join(KEYS, 'pengolo-cli-oauth.json')
TOKEN_FILE = os.path.join(KEYS, 'pengolo-cli-token.json')
SCOPE = 'https://www.googleapis.com/auth/androidpublisher'
PROJECT_ID = '457363208373'
API = f'https://gamesconfiguration.googleapis.com/games/v1configuration/applications/{PROJECT_ID}'
DRY = '--dry-run' in sys.argv


# ---------------------------------------------------------------- metinler

def table_rows(section):
    """game-services.md içinde başlığı `section` olan bölümdeki tablo satırları."""
    text = open(os.path.join(ROOT, 'docs', 'store', 'game-services.md'), encoding='utf-8').read()
    start = text.index(section)
    end = text.find('\n#', start + len(section))
    rows = []
    for line in text[start:end if end > 0 else None].splitlines():
        if not line.startswith('| `'):
            continue
        cells = [c.strip() for c in line.strip().strip('|').split('|')]
        cells[0] = cells[0].strip('`')
        rows.append(cells)
    return rows


def clean(name):
    """'Toplam Puan (11)' -> 'Toplam Puan' (karakter sayısı notunu at)."""
    return re.sub(r'\s*\(\d+\)$', '', name)


tr_ach = {r[0]: r for r in table_rows('### Türkçe')}
en_ach = {r[0]: r for r in table_rows('### English')}
ACHIEVEMENTS = []  # (kimlik, puan, en ad, en açıklama, tr ad, tr açıklama)
for key, en in en_ach.items():
    tr = tr_ach[key]
    ACHIEVEMENTS.append((key, int(en[4]), clean(en[1]), en[2], clean(tr[1]), tr[2]))

LEADERBOARDS = []  # (kimlik, en ad, tr ad, süre mi)
for r in table_rows('## Liderlik tabloları'):
    if len(r) < 6:
        continue  # açıklama tablosu
    LEADERBOARDS.append((r[0], clean(r[2]), clean(r[1]), False))
for r in table_rows('## Günlük süre tabloları'):
    LEADERBOARDS.append((r[0], clean(r[2]), clean(r[1]), True))

assert len(ACHIEVEMENTS) == 33 and len(LEADERBOARDS) == 6, (len(ACHIEVEMENTS), len(LEADERBOARDS))
assert sum(a[1] for a in ACHIEVEMENTS) <= 1000 and all(a[1] % 5 == 0 for a in ACHIEVEMENTS)

if DRY:
    for a in ACHIEVEMENTS:
        print(a)
    for lb in LEADERBOARDS:
        print(lb)
    print('toplam puan', sum(a[1] for a in ACHIEVEMENTS))
    sys.exit()


# ---------------------------------------------------------------- OAuth

def post_form(url, fields):
    req = urllib.request.Request(url, data=urllib.parse.urlencode(fields).encode(),
                                 headers={'Content-Type': 'application/x-www-form-urlencoded'})
    return json.load(urllib.request.urlopen(req))


def login(client):
    """Yerel bir adrese dönen tarayıcı girişi (loopback), yenileme anahtarını saklar."""
    code_holder = {}
    state = secrets.token_urlsafe(16)

    class Handler(http.server.BaseHTTPRequestHandler):
        def do_GET(self):
            q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
            ok = q.get('state', [''])[0] == state and 'code' in q
            if ok:
                code_holder['code'] = q['code'][0]
            self.send_response(200)
            self.send_header('Content-Type', 'text/plain; charset=utf-8')
            self.end_headers()
            self.wfile.write(b'Naybors: giris tamam, bu sekmeyi kapatabilirsin.' if ok else b'Naybors: giris basarisiz.')

        def log_message(self, *args):
            pass

    server = http.server.HTTPServer(('127.0.0.1', 0), Handler)
    redirect = f'http://127.0.0.1:{server.server_port}'
    url = client['auth_uri'] + '?' + urllib.parse.urlencode({
        'client_id': client['client_id'], 'redirect_uri': redirect, 'response_type': 'code',
        'scope': SCOPE, 'access_type': 'offline', 'prompt': 'consent', 'state': state,
    })
    print('Tarayıcıda Google girişi açılıyor. Açılmazsa bu adresi aç:\n' + url, flush=True)
    subprocess.run(['open', url])
    while 'code' not in code_holder:
        server.handle_request()
    tokens = post_form(client['token_uri'], {
        'code': code_holder['code'], 'client_id': client['client_id'],
        'client_secret': client['client_secret'], 'redirect_uri': redirect, 'grant_type': 'authorization_code',
    })
    fd = os.open(TOKEN_FILE, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, 'w') as f:
        json.dump({'refresh_token': tokens['refresh_token']}, f)
    return tokens['access_token']


def access_token():
    client = json.load(open(CLIENT_FILE))['installed']
    if os.path.exists(TOKEN_FILE):
        refresh = json.load(open(TOKEN_FILE))['refresh_token']
        try:
            return post_form(client['token_uri'], {
                'refresh_token': refresh, 'client_id': client['client_id'],
                'client_secret': client['client_secret'], 'grant_type': 'refresh_token',
            })['access_token']
        except urllib.error.HTTPError:
            pass  # süresi dolmuş ya da geri alınmış: yeniden giriş
    return login(client)


TOKEN = access_token()


def call(method, url, body=None):
    req = urllib.request.Request(url, data=json.dumps(body).encode() if body is not None else None, method=method,
                                 headers={'Authorization': f'Bearer {TOKEN}', 'Content-Type': 'application/json'})
    try:
        raw = urllib.request.urlopen(req).read()
        return json.loads(raw) if raw else {}
    except urllib.error.HTTPError as e:
        sys.exit(f'{method} {url}\n{e.code} {e.read().decode()}')


def listing(kind):
    items, page = [], None
    while True:
        r = call('GET', f'{API}/{kind}?maxResults=200' + (f'&pageToken={page}' if page else ''))
        items += r.get('items', [])
        page = r.get('nextPageToken')
        if not page:
            return items


def bundle(en, tr):
    return {'kind': 'gamesConfiguration#localizedStringBundle', 'translations': [
        {'kind': 'gamesConfiguration#localizedString', 'locale': 'en-US', 'value': en},
        {'kind': 'gamesConfiguration#localizedString', 'locale': 'tr-TR', 'value': tr},
    ]}


def en_name(item):
    return next(t['value'] for t in item['draft']['name']['translations'] if t['locale'] == 'en-US')


# ---------------------------------------------------------------- kayıtlar

ids = {}

existing = {en_name(a): a['id'] for a in listing('achievements')}
for rank, (key, points, en_t, en_d, tr_t, tr_d) in enumerate(ACHIEVEMENTS, start=1):
    if en_t in existing:
        ids[key] = existing[en_t]
        continue
    made = call('POST', f'{API}/achievements', {
        'kind': 'gamesConfiguration#achievementConfiguration',
        'achievementType': 'STANDARD',
        'initialState': 'REVEALED',
        'draft': {
            'kind': 'gamesConfiguration#achievementConfigurationDetail',
            'name': bundle(en_t, tr_t), 'description': bundle(en_d, tr_d),
            'pointValue': points, 'sortRank': rank,
        },
    })
    ids[key] = made['id']
    print('başarım', key, '→', made['id'], flush=True)

existing = {en_name(lb): lb['id'] for lb in listing('leaderboards')}
for rank, (key, en_t, tr_t, is_time) in enumerate(LEADERBOARDS, start=1):
    if en_t in existing:
        ids[key] = existing[en_t]
        continue
    if is_time:
        # Süre milisaniye; az olan iyi. Günlük sıralama Play Games'in "bugün" aralığından okunur.
        order, low, high, fmt = 'SMALLER_IS_BETTER', '1', str(24 * 3600 * 1000), {'numberFormatType': 'TIME_DURATION'}
    else:
        order, low, high, fmt = 'LARGER_IS_BETTER', '0', '9999999', {'numberFormatType': 'NUMERIC', 'numDecimalPlaces': 0}
    made = call('POST', f'{API}/leaderboards', {
        'kind': 'gamesConfiguration#leaderboardConfiguration',
        'scoreOrder': order, 'scoreMin': low, 'scoreMax': high,
        'draft': {
            'kind': 'gamesConfiguration#leaderboardConfigurationDetail',
            'name': bundle(en_t, tr_t), 'sortRank': rank, 'scoreFormat': fmt,
        },
    })
    ids[key] = made['id']
    print('tablo', key, '→', made['id'], flush=True)

# Kimlikleri koda yaz.
cfg = os.path.join(ROOT, 'src', 'services', 'playGames.config.ts')
text = open(cfg).read()
for key, pgs_id in ids.items():
    text, n = re.subn(rf"(\b{key}: )'[^']*'", rf"\1'{pgs_id}'", text)
    assert n == 1, key
open(cfg, 'w').write(text)

app = os.path.join(ROOT, 'app.json')
text = open(app).read()
text, n = re.subn(r'("\./plugins/withPlayGames",\s*\{\s*"projectId": )"[^"]*"', rf'\1"{PROJECT_ID}"', text)
assert n == 1
open(app, 'w').write(text)
print(f'{len(ids)} kimlik playGames.config.ts dosyasına, proje kimliği app.json dosyasına yazıldı.')
