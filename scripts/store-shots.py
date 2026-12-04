#!/usr/bin/env python3
"""
Mağaza ekran görüntüleri: çalışan uygulamadan çeker, sonra başlıklı sürümleri üretir.

Önce (bir kez):
  1. Uzaktan kumanda sunucusu:   python3 scripts/store-shots.py serve
  2. Metro, ekran görüntüsü kipinde:
       EXPO_PUBLIC_SCREENSHOT_MODE=1 npx expo start --dev-client --clear
  3. Geliştirme sürümünü cihazda aç (uygulama açılırken sunucu çalışıyor olmalı).
     Android'de:  adb reverse tcp:8081 tcp:8081 && adb reverse tcp:8799 tcp:8799

Çekim (her cihaz için bir kez; ham görüntüler docs/screenshots/raw/<set>/<dil>/ altına):
  python3 scripts/store-shots.py ios <udid> iphone-6.9
  python3 scripts/store-shots.py ios <udid> ipad-13
  python3 scripts/store-shots.py android <seri> play-phone
  python3 scripts/store-shots.py android <seri> play-tablet-7  --size 1200x1920 --density 320
  python3 scripts/store-shots.py android <seri> play-tablet-10 --size 1600x2560 --density 320

Başlıklı sürümler (docs/screenshots/<set>/<dil>/NN-ad.png, alfa kanalsız):
  python3 scripts/store-shots.py compose

Gerekenler: Python 3, Pillow (pip install pillow), Xcode komut satırı araçları, adb.
"""
from __future__ import annotations

import argparse
import functools
import http.server
import json
import os
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "docs" / "screenshots"
RAW = OUT / "raw"
REMOTE_DIR = Path(os.environ.get("NAYBOR_REMOTE_DIR", "/tmp/naybor-remote"))
PORT = 8799
BUNDLE = "com.serhatonal.naybor"
LANGS = ("tr", "en")

# (dosya adı, rota, Türkçe başlık, İngilizce başlık)
SCENES = [
    ("01-board", "/shot/board", "Tek kural. Her şey sırada.", "One rule. Order is everything."),
    ("02-inspect", "/shot/inspect", "Basılı tut, kimi saydığını gör", "Hold to see who it counts"),
    ("03-complete", "/shot/complete", "Tahtayı boşalt, 3 yıldız kap", "Clear the board, earn 3 stars"),
    ("04-map", "/shot/map", "9 dünyada 360 bölüm", "360 levels across 9 worlds"),
    ("05-meet", "/shot/meet", "7 nazlı komşuyla tanış", "Meet 7 picky neighbors"),
    ("06-daily", "/shot/daily", "Her gün yeni bir bulmaca", "A new puzzle every day"),
]

# set -> (çıktı boyutu, ham görüntünün alınacağı set)
SETS = {
    "iphone-6.9": ((1320, 2868), "iphone-6.9"),
    "iphone-6.3": ((1206, 2622), "iphone-6.9"),
    "ipad-13": ((2064, 2752), "ipad-13"),
    "play-phone": ((1080, 1920), "play-phone"),
    "play-tablet-7": ((1080, 1920), "play-tablet-7"),
    "play-tablet-10": ((1440, 2560), "play-tablet-10"),
}

# Android ham çekimlerinde durum çubuğunun piksel yüksekliği (46 dp).
STATUS_BAR_PX = {"play-phone": 121, "play-tablet-7": 92, "play-tablet-10": 92}

BACKDROPS = ["#5DB4EE", "#FF7A4D", "#FFC531", "#7C5CE0", "#12A67A", "#EC5E8B"]
TITLE_FONT = ROOT / "node_modules/@expo-google-fonts/baloo-2/800ExtraBold/Baloo2_800ExtraBold.ttf"


def run(*args: str, check: bool = True) -> str:
    return subprocess.run(args, check=check, capture_output=True, text=True).stdout


def send(route: str) -> None:
    """Uygulamaya gidilecek rotayı yazar; uygulama yarım saniyede bir okur."""
    REMOTE_DIR.mkdir(parents=True, exist_ok=True)
    target = REMOTE_DIR / "cmd.json"
    temp = REMOTE_DIR / "cmd.json.tmp"
    temp.write_text(json.dumps({"id": int(time.time() * 1000), "route": route}))
    temp.replace(target)


def serve() -> None:
    REMOTE_DIR.mkdir(parents=True, exist_ok=True)
    if not (REMOTE_DIR / "cmd.json").exists():
        (REMOTE_DIR / "cmd.json").write_text(json.dumps({"id": 0, "route": "/"}))
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(REMOTE_DIR))
    print(f"Uzaktan kumanda: http://localhost:{PORT}/cmd.json  ({REMOTE_DIR})")
    http.server.ThreadingHTTPServer(("127.0.0.1", PORT), handler).serve_forever()


def capture(platform: str, device: str, name: str, size: str | None, density: str | None, wait: float) -> None:
    adb = os.path.join(os.environ.get("ANDROID_HOME", os.path.expanduser("~/Library/Android/sdk")), "platform-tools", "adb")
    if platform == "ios":
        run("xcrun", "simctl", "status_bar", device, "override", "--time", "9:41", "--batteryState", "discharging", "--batteryLevel", "100", "--cellularBars", "4", "--wifiBars", "3", "--dataNetwork", "wifi")
    else:
        if size:
            run(adb, "-s", device, "shell", "wm", "size", size)
        if density:
            run(adb, "-s", device, "shell", "wm", "density", density)
        run(adb, "-s", device, "shell", "settings", "put", "global", "sysui_demo_allowed", "1")
        for extra in (["enter"], ["clock", "-e", "hhmm", "0941"], ["battery", "-e", "level", "100", "-e", "plugged", "false"], ["network", "-e", "wifi", "show", "-e", "level", "4"], ["network", "-e", "mobile", "show", "-e", "level", "4", "-e", "datatype", "none"], ["notifications", "-e", "visible", "false"]):
            run(adb, "-s", device, "shell", "am", "broadcast", "-a", "com.android.systemui.demo", "-e", "command", *extra)
        time.sleep(3)

    try:
        for lang in LANGS:
            folder = RAW / name / lang
            folder.mkdir(parents=True, exist_ok=True)
            for file, route, _, _ in SCENES:
                send(f"{route}?lang={lang}")
                time.sleep(wait)
                target = folder / f"{file}.png"
                if platform == "ios":
                    run("xcrun", "simctl", "io", device, "screenshot", "--type=png", str(target))
                else:
                    with open(target, "wb") as handle:
                        subprocess.run([adb, "-s", device, "exec-out", "screencap", "-p"], check=True, stdout=handle)
                print("çekildi", target.relative_to(ROOT))
    finally:
        send("/")
        if platform == "android":
            run(adb, "-s", device, "shell", "am", "broadcast", "-a", "com.android.systemui.demo", "-e", "command", "exit", check=False)
            if size:
                run(adb, "-s", device, "shell", "wm", "size", "reset", check=False)
            if density:
                run(adb, "-s", device, "shell", "wm", "density", "reset", check=False)


def compose() -> None:
    from PIL import Image, ImageDraw, ImageFont

    def fit_font(draw: ImageDraw.ImageDraw, text: str, width: int, start: int) -> ImageFont.FreeTypeFont:
        size = start
        while size > 20:
            font = ImageFont.truetype(str(TITLE_FONT), size)
            if draw.textlength(text, font=font) <= width:
                return font
            size -= 2
        return ImageFont.truetype(str(TITLE_FONT), size)

    made = 0
    for name, ((width, height), source) in SETS.items():
        for lang in LANGS:
            for index, (file, _, title_tr, title_en) in enumerate(SCENES):
                raw_path = RAW / source / lang / f"{file}.png"
                if not raw_path.exists():
                    print("ham görüntü yok, atlandı:", raw_path.relative_to(ROOT))
                    continue
                shot = Image.open(raw_path).convert("RGB")
                if source in STATUS_BAR_PX:
                    # Android emülatörü bildirim simgelerini gizlemiyor: durum çubuğu şeridi
                    # satır satır kendi zemin rengine boyanır (ham çekim olduğu gibi kalır).
                    strip = ImageDraw.Draw(shot)
                    for row in range(STATUS_BAR_PX[source]):
                        strip.line((0, row, shot.width, row), fill=shot.getpixel((3, row)))
                canvas = Image.new("RGB", (width, height), BACKDROPS[index])
                draw = ImageDraw.Draw(canvas)

                # Başlık: üstteki %15'lik şeritte, tek satır, ortalı.
                band = int(height * 0.15)
                title = title_tr if lang == "tr" else title_en
                font = fit_font(draw, title, int(width * 0.88), int(width * 0.085))
                ink = "#14263A" if BACKDROPS[index] in ("#FFC531",) else "#FFFFFF"
                draw.text((width / 2, band * 0.56), title, font=font, fill=ink, anchor="mm")

                # Ekran görüntüsü: yuvarlak köşeli, altta taşacak kadar büyük değil; tamamı görünür.
                room_w = int(width * 0.86)
                room_h = height - band - int(height * 0.035)
                scale = min(room_w / shot.width, room_h / shot.height)
                size = (round(shot.width * scale), round(shot.height * scale))
                shot = shot.resize(size, Image.LANCZOS)
                radius = round(size[0] * 0.07)
                mask = Image.new("L", size, 0)
                ImageDraw.Draw(mask).rounded_rectangle((0, 0, size[0] - 1, size[1] - 1), radius, fill=255)
                left = (width - size[0]) // 2
                top = band + (room_h - size[1]) // 2
                rim = max(4, round(width * 0.008))
                draw.rounded_rectangle((left - rim, top - rim, left + size[0] + rim - 1, top + size[1] + rim - 1), radius + rim, fill="#14263A")
                canvas.paste(shot, (left, top), mask)

                target = OUT / name / lang / f"{file}.png"
                target.parent.mkdir(parents=True, exist_ok=True)
                canvas.save(target, "PNG", optimize=True)
                made += 1
    print(made, "başlıklı görsel üretildi ->", OUT.relative_to(ROOT))


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("serve")
    sub.add_parser("compose")
    for platform in ("ios", "android"):
        p = sub.add_parser(platform)
        p.add_argument("device")
        p.add_argument("set", choices=[s for s in SETS if s != "iphone-6.3"])
        p.add_argument("--size")
        p.add_argument("--density")
        p.add_argument("--wait", type=float, default=4.0)
    args = parser.parse_args()
    if args.command == "serve":
        serve()
    elif args.command == "compose":
        compose()
    else:
        capture(args.command, args.device, args.set, args.size, args.density, args.wait)


if __name__ == "__main__":
    sys.exit(main())
