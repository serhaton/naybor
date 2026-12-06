"""Google Play Android Publisher API için ortak yardımcılar (service account ile).

Diğer betikler bunu içe aktarır. Anahtar depo dışındadır:
  ~/.android-keys/play-publisher.json
Service account'a Play Console'da Naybors için erişim verilmiş olmalıdır
("Release to testing tracks", "Manage store presence", "Edit and delete draft apps").
"""
import base64
import json
import os
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request

PACKAGE = 'com.serhatonal.naybor'
KEY_FILE = os.path.expanduser('~/.android-keys/play-publisher.json')
API = f'https://androidpublisher.googleapis.com/androidpublisher/v3/applications/{PACKAGE}'
UPLOAD = f'https://androidpublisher.googleapis.com/upload/androidpublisher/v3/applications/{PACKAGE}'


def _b64(data):
    return base64.urlsafe_b64encode(data).rstrip(b'=').decode()


def _token():
    sa = json.load(open(KEY_FILE))
    now = int(time.time())
    header = _b64(json.dumps({'alg': 'RS256', 'typ': 'JWT'}).encode())
    claims = _b64(json.dumps({
        'iss': sa['client_email'], 'scope': 'https://www.googleapis.com/auth/androidpublisher',
        'aud': sa['token_uri'], 'iat': now, 'exp': now + 3600,
    }).encode())
    unsigned = f'{header}.{claims}'.encode()
    fd, path = tempfile.mkstemp()
    try:
        os.write(fd, sa['private_key'].encode())
        os.close(fd)
        sig = subprocess.run(['openssl', 'dgst', '-sha256', '-sign', path], input=unsigned,
                             capture_output=True, check=True).stdout
    finally:
        os.remove(path)
    body = f'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion={unsigned.decode()}.{_b64(sig)}'
    req = urllib.request.Request(sa['token_uri'], data=body.encode(),
                                 headers={'Content-Type': 'application/x-www-form-urlencoded'})
    return json.load(urllib.request.urlopen(req))['access_token']


_TOKEN = None


def call(method, url, body=None, content_type='application/json', fatal=True):
    """API çağrısı. fatal=False ise hata (kod, metin) olarak döner."""
    global _TOKEN
    if _TOKEN is None:
        _TOKEN = _token()
    data = json.dumps(body).encode() if isinstance(body, (dict, list)) else body
    req = urllib.request.Request(url, data=data, method=method,
                                 headers={'Authorization': f'Bearer {_TOKEN}', 'Content-Type': content_type})
    try:
        raw = urllib.request.urlopen(req, timeout=600).read()
        return json.loads(raw) if raw else {}
    except urllib.error.HTTPError as e:
        text = e.read().decode()
        if fatal:
            sys.exit(f'{method} {url}\n{e.code} {text}')
        return (e.code, text)
