#!/usr/bin/env python3
"""
Google Analytics'te özel boyut ve metrikleri tanımlar (GA Admin API).

Oyunun gönderdiği olay parametreleri ve kullanıcı özellikleri (src/services/analytics.ts,
src/services/analytics.firebase.ts) standart raporlarda kırılım olarak görünsün diye GA
mülküne kaydedilmeleri gerekir. Betik tekrar çalıştırılabilir: var olan tanımlar atlanır,
yalnızca eksikler eklenir. Yeni bir olay parametresi eklenince buraya da eklenir.

Mülk: Firebase projesi naybors-977a5'e bağlı GA mülkü.

Giriş: Play Games betiğiyle aynı masaüstü OAuth istemcisi (~/.android-keys/pengolo-cli-oauth.json)
ve Pengolo'nun GA betiğiyle ortak yenileme anahtarı (~/.android-keys/pengolo-ga-token.json;
aynı Google hesabı, analytics.edit kapsamı). Anahtar yoksa ya da geçersizse tarayıcıda
Google girişi açılır.

Çalıştırma:  python3 scripts/analytics/ga_definitions.py [--dry-run]
"""
import http.server
import json
import os
import secrets
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

PROPERTY = "properties/569516799"
KEYS = os.path.expanduser("~/.android-keys")
CLIENT_FILE = os.path.join(KEYS, "pengolo-cli-oauth.json")
TOKEN_FILE = os.path.join(KEYS, "pengolo-ga-token.json")
SCOPES = "https://www.googleapis.com/auth/analytics.edit https://www.googleapis.com/auth/cloud-platform"
API = "https://analyticsadmin.googleapis.com/v1beta"

# (parametre, görünen ad, açıklama) — olay kapsamlı metin boyutları
EVENT_DIMENSIONS = [
    ("mode", "Play mode", "campaign / daily / endless"),
    ("level", "Level", "Kampanya seviye numarası (diğer modlarda 0)"),
    ("world", "World", "Kampanya dünyası 1-9 (diğer modlarda 0)"),
    ("difficulty", "Endless difficulty", "Sonsuz mod zorluğu"),
    ("assist", "Assist mode", "Oyuncunun zorluk kademesi: easy / normal / master"),
    ("practice", "Practice round", "Sonucu sayılmayan tekrar turu mu (1/0)"),
    ("stars", "Stars", "Tahta sonunda alınan yıldız"),
    ("reason", "Stuck reason", "Çıkmaz türü: locked / blocked"),
    ("kind", "Help kind", "hint / undo / hint_refill / undo_refill / rescue"),
    ("method", "Help method", "free / tutorial / video"),
    ("placement", "Rewarded placement", "Ödüllü reklamın yeri: hint / undo / rescue / double"),
    ("result", "Result", "Ödüllü reklam (earned / closed / unavailable / offline) ya da geri yükleme sonucu"),
    ("on", "Reminder on", "Hatırlatma açıldı mı (1/0)"),
    ("from", "Reminder toggled from", "Hatırlatmanın açıldığı yer: offer / settings"),
    ("character", "Character", "Tanışılan karakter türü"),
    ("product", "IAP product", "Gerçek parayla satın alma ürünü"),
    ("status", "IAP status", "Satın alma sonucu: purchased / cancelled / pending / failed"),
    ("trigger", "Review trigger", "Puanlama penceresini tetikleyen: level / streak"),
    ("skipped", "Intro skipped", "Açılış öğreticisi atlandı mı (1/0)"),
    ("content_type", "Share content", "Paylaşılan içerik"),
    ("achievement_id", "Achievement", "Açılan başarım"),
]

# (parametre, görünen ad, açıklama, birim) — olay kapsamlı metrikler
EVENT_METRICS = [
    ("score", "Score", "Tahta sonu puanı", "STANDARD"),
    ("moves", "Moves", "Yapılan çıkarma hamleleri (geri alınanlar ve önceki denemeler dahil)", "STANDARD"),
    ("par", "Par", "Kusursuz çözümün hamle sayısı", "STANDARD"),
    ("hints", "Hints used", "Kullanılan ipucu", "STANDARD"),
    ("undos", "Undos used", "Kullanılan geri alma", "STANDARD"),
    ("rescues", "Rescues used", "Kullanılan kurtarma", "STANDARD"),
    ("attempt", "Attempt", "Kaçıncı deneme (0 ilk)", "STANDARD"),
    ("seconds", "Time on board", "Tahtada geçen süre", "SECONDS"),
    ("max_combo", "Max combo", "En yüksek seri", "STANDARD"),
    ("streak", "Daily streak", "Günün Bulmacası serisi", "STANDARD"),
    ("remaining", "Characters left", "Çıkışta ya da çıkmazda tahtada kalan karakter", "STANDARD"),
    ("step", "Intro step", "Açılış öğreticisinin bırakıldığı sahne", "STANDARD"),
]

# Kullanıcı özellikleri (services/analytics.firebase.ts)
USER_DIMENSIONS = [
    ("max_level", "Max level", "Açılmış en ileri kampanya seviyesi"),
    ("total_stars", "Total stars", "Toplam yıldız"),
    ("best_streak", "Best daily streak", "En uzun Günün Bulmacası serisi"),
    ("assist_mode", "Player assist mode", "Zorluk kademesi ayarı"),
    ("early_warning", "Early warning", "Erken uyarı ayarı: auto / on / off"),
    ("color_blind", "Color blind mode", "Renk körlüğü modu (1/0)"),
    ("no_ads", "No ads owner", "Reklamları kaldır satın alındı mı (1/0)"),
    ("reminders", "Daily reminder on", "Günlük hatırlatma açık mı (1/0)"),
]


def post_form(url: str, fields: dict) -> dict:
    req = urllib.request.Request(url, data=urllib.parse.urlencode(fields).encode(),
                                 headers={"Content-Type": "application/x-www-form-urlencoded"})
    return json.load(urllib.request.urlopen(req))


def login(client: dict) -> str:
    """Yerel adrese dönen tarayıcı girişi; yenileme anahtarını saklar."""
    got: dict = {}
    state = secrets.token_urlsafe(16)

    class Handler(http.server.BaseHTTPRequestHandler):
        def do_GET(self):
            q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
            ok = q.get("state", [""])[0] == state and "code" in q
            if ok:
                got["code"] = q["code"][0]
            elif "error" in q:
                got["error"] = q["error"][0]
            self.send_response(200)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.end_headers()
            self.wfile.write(("Naybors: giris tamam, bu sekmeyi kapatabilirsin." if ok
                              else "Naybors: giris basarisiz").encode())

        def log_message(self, *args):
            pass

    server = http.server.HTTPServer(("127.0.0.1", 0), Handler)
    redirect = f"http://127.0.0.1:{server.server_port}"
    url = client["auth_uri"] + "?" + urllib.parse.urlencode({
        "client_id": client["client_id"], "redirect_uri": redirect, "response_type": "code",
        "scope": SCOPES, "access_type": "offline", "prompt": "consent", "state": state,
    })
    print("Tarayıcıda Google girişi açılıyor. Açılmazsa bu adresi aç:\n" + url, flush=True)
    subprocess.run(["open", url])
    while "code" not in got and "error" not in got:
        server.handle_request()
    if "error" in got:
        sys.exit("Giriş başarısız: " + got["error"])
    tokens = post_form(client["token_uri"], {
        "code": got["code"], "client_id": client["client_id"], "client_secret": client["client_secret"],
        "redirect_uri": redirect, "grant_type": "authorization_code",
    })
    fd = os.open(TOKEN_FILE, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w") as f:
        json.dump({"refresh_token": tokens["refresh_token"]}, f)
    return tokens["access_token"]


def token() -> str:
    client = json.load(open(CLIENT_FILE))["installed"]
    if os.path.exists(TOKEN_FILE):
        try:
            return post_form(client["token_uri"], {
                "refresh_token": json.load(open(TOKEN_FILE))["refresh_token"],
                "client_id": client["client_id"], "client_secret": client["client_secret"],
                "grant_type": "refresh_token",
            })["access_token"]
        except urllib.error.HTTPError:
            pass  # süresi dolmuş ya da geri alınmış: yeniden giriş
    return login(client)


def ensure_api() -> None:
    """Analytics Admin API, OAuth istemcisinin projesinde açık olmalı (kota oraya yazılır)."""
    project = json.load(open(CLIENT_FILE))["installed"]["project_id"]
    name = f"projects/{project}/services/analyticsadmin.googleapis.com"
    base = "https://serviceusage.googleapis.com/v1"
    headers = {"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"}
    state = json.load(urllib.request.urlopen(urllib.request.Request(f"{base}/{name}", headers=headers)))["state"]
    if state == "ENABLED":
        return
    print(f"Analytics Admin API {project} projesinde açılıyor...", flush=True)
    urllib.request.urlopen(urllib.request.Request(f"{base}/{name}:enable", data=b"{}", method="POST", headers=headers))
    time.sleep(20)  # açılması birkaç saniye sürer


def call(method: str, path: str, body=None):
    req = urllib.request.Request(
        f"{API}/{path}",
        method=method,
        data=json.dumps(body).encode() if body is not None else None,
        headers={
            "Authorization": f"Bearer {TOKEN}",
            "Content-Type": "application/json",
        },
    )
    try:
        with urllib.request.urlopen(req) as res:
            return json.load(res)
    except urllib.error.HTTPError as err:
        sys.exit(f"{method} {path} → {err.code}\n{err.read().decode()}")


def list_all(kind: str, key: str):
    items, page = [], ""
    while True:
        data = call("GET", f"{PROPERTY}/{kind}?pageSize=200" + (f"&pageToken={page}" if page else ""))
        items += data.get(key, [])
        page = data.get("nextPageToken", "")
        if not page:
            return items


def main() -> None:
    dry = "--dry-run" in sys.argv
    dims = {(d["parameterName"], d["scope"]) for d in list_all("customDimensions", "customDimensions")}
    mets = {m["parameterName"] for m in list_all("customMetrics", "customMetrics")}

    todo = []
    for param, name, desc in EVENT_DIMENSIONS:
        if (param, "EVENT") not in dims:
            todo.append(("customDimensions", {"parameterName": param, "displayName": name, "description": desc, "scope": "EVENT"}))
    for param, name, desc in USER_DIMENSIONS:
        if (param, "USER") not in dims:
            todo.append(("customDimensions", {"parameterName": param, "displayName": name, "description": desc, "scope": "USER"}))
    for param, name, desc, unit in EVENT_METRICS:
        if param not in mets:
            todo.append(("customMetrics", {"parameterName": param, "displayName": name, "description": desc, "scope": "EVENT", "measurementUnit": unit}))

    print(f"Var olan: {len(dims)} boyut, {len(mets)} metrik. Eklenecek: {len(todo)}")
    failed = 0
    for kind, body in todo:
        print(f"  + {kind[6:-1].lower():9} {body['scope']:5} {body['parameterName']}", flush=True)
        if dry:
            continue
        try:
            call("POST", f"{PROPERTY}/{kind}", body)
        except SystemExit as err:  # tek bir tanımın reddi diğerlerini durdurmasın
            failed += 1
            print(f"    ! {err}")
    print("Deneme: hiçbir şey yazılmadı." if dry else f"Bitti. Hata: {failed}")


if __name__ == "__main__":
    TOKEN = token()
    ensure_api()
    main()
