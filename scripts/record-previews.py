#!/usr/bin/env python3
"""
App Store önizleme videolarını simülatörden kaydeder (geliştirici aracı; ffmpeg gerekir).

Dokunmadan çalışır: uzaktan kumanda ekranları gezer, bölümler geliştirici sürücüsüyle
(`/dev?from=N&to=N`) kendi çözümüyle oynanır. Görüntü oyunun kendi ekranıdır.

Önce (store-shots.py ile aynı düzen):
  1. python3 scripts/store-shots.py serve
  2. EXPO_PUBLIC_DEV_NO_ADS=1 npx expo start --dev-client
  3. Geliştirme sürümünü simülatörde aç.

  python3 scripts/record-previews.py <simülatör-udid> <iphone|ipad> [--langs en,tr] [--only 1,3]

Çıktı: docs/store/previews/<dil>/<cihaz>/preview-N.mp4

Apple'ın ölçüleri (Aralık 2026): iPhone 886×1920, iPad 1200×1600; 15–30 saniye;
H.264 High 4.0, 30 kare/sn; stereo AAC 48 kHz (ses zorunlu).

Ses: simülatör ses kaydetmez. Videoya oyunun kendi fon müziği eklenir; her adımda oyunda
o ekranda çalan ezgi çalar. Efekt sesleri videoda yoktur: görüntüyle tam eşleştirilemezler.
"""
from __future__ import annotations

import argparse
import importlib.util
import json
import os
import signal
import subprocess
import tempfile
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location("shots", ROOT / "scripts" / "store-shots.py")
shots = importlib.util.module_from_spec(spec)
spec.loader.exec_module(shots)

SIZES = {"iphone": (886, 1920), "ipad": (1200, 1600)}
SOUNDS = ROOT / "assets" / "sounds"
OUT = ROOT / "docs" / "store" / "previews"
# Ekran değişimi komuttan biraz sonra görünür (yoklama aralığı + geçiş).
SWITCH_LAG = 0.6


def moves(level: int) -> int:
    world = (level - 1) // 40 + 1
    for packed in json.loads((ROOT / "assets" / "levels" / f"world{world}.json").read_text()):
        if packed["id"] == level:
            return len(packed["s"])
    raise SystemExit(f"{level}. bölüm yok")


def play(level: int, step_ms: int, hold: float = 4.5) -> tuple[str, float]:
    """Bölümü kendi çözümüyle oynatan adım: açılış + hamleler + bitiş kartı."""
    seconds = 1.6 + moves(level) * (step_ms / 1000 + 0.08) + hold
    return (f"/dev?from={level}&to={level}&ms={step_ms}&seed={level - 1}", seconds)


# Her video: (rota, saniye) adımları. Toplam 15–30 saniye olmalı.
VIDEOS = {
    1: [("/", 2.5), play(29, 850), ("/map", 4.0)],
    2: [play(165, 800), ("/album", 4.0)],
    3: [("/daily", 3.0), play(245, 750, 4.0)],
}
LEVELS = (29, 165, 245)


def track_for(route: str) -> str:
    if route.startswith("/dev"):
        return "play"
    return "daily" if route.startswith("/daily") else "home"


def soundtrack(steps: list[tuple[str, float]], duration: float) -> list[list]:
    segments: list[list] = []
    for index, (route, seconds) in enumerate(steps):
        length = seconds + (SWITCH_LAG if index == 0 and len(steps) > 1 else 0)
        track = track_for(route)
        if segments and segments[-1][0] == track:
            segments[-1][1] += length
        else:
            segments.append([track, length])
    segments[-1][1] = max(1.0, duration - sum(length for _, length in segments[:-1]))
    return segments


def encode(raw: str, out: Path, size: tuple[int, int], start: float, duration: float, steps: list[tuple[str, float]]) -> None:
    width, height = size
    out.parent.mkdir(parents=True, exist_ok=True)
    segments = soundtrack(steps, duration)
    inputs: list[str] = []
    chains = []
    for i, (track, length) in enumerate(segments):
        inputs += ["-i", str(SOUNDS / f"music-{track}.wav")]
        chains.append(f"[{i + 1}:a]atrim=0:{length:.2f},afade=t=in:d=0.25,afade=t=out:st={max(0, length - 0.35):.2f}:d=0.35[m{i}]")
    mix = "".join(f"[m{i}]" for i in range(len(segments)))
    audio = (";".join(chains) + f";{mix}concat=n={len(segments)}:v=0:a=1,loudnorm=I=-17:TP=-1.5:LRA=11,"
             f"afade=t=out:st={max(0, duration - 0.9):.2f}:d=0.9,aresample=48000[a]")
    # Oran birkaç piksel farklıdır: çerçeveyi dolduracak kadar ölçekle, fazlasını ortadan kırp.
    video = f"[0:v]scale={width}:{height}:force_original_aspect_ratio=increase:flags=lanczos,crop={width}:{height},fps=30,tpad=stop_mode=clone:stop_duration=5[v]"
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-ss", f"{start:.2f}", "-i", raw, *inputs, "-t", f"{duration:.2f}",
         "-filter_complex", f"{video};{audio}", "-map", "[v]", "-map", "[a]",
         "-c:v", "libx264", "-profile:v", "high", "-level", "4.0", "-pix_fmt", "yuv420p",
         "-b:v", "10M", "-maxrate", "12M", "-bufsize", "20M",
         "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-ac", "2", "-movflags", "+faststart", str(out)],
        check=True,
    )


def go(route: str, seconds: float) -> None:
    shots.send(route)
    time.sleep(seconds)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("udid")
    parser.add_argument("device", choices=list(SIZES))
    parser.add_argument("--langs", default="en,tr")
    parser.add_argument("--only", default="1,2,3")
    args = parser.parse_args()
    only = [int(n) for n in args.only.split(",")]
    # Ham kayıtlar proje dışında durur: proje içine yazmak Metro'yu tetikler.
    work = Path(tempfile.gettempdir()) / "naybors-previews"
    work.mkdir(exist_ok=True)
    shots.run("xcrun", "simctl", "status_bar", args.udid, "override", "--time", "9:41", "--batteryState", "discharging",
              "--batteryLevel", "100", "--cellularBars", "4", "--wifiBars", "3", "--dataNetwork", "wifi")

    pending = []
    for lang in args.langs.split(","):
        # Ön geçiş: tanışma kartları ve ilk kez ipuçları kayda girmesin diye bölümler bir kez hızlıca oynanır.
        for level in LEVELS:
            go(f"/dev?from={level}&to={level}&ms=60&seed={level - 1}&lang={lang}", 3.0 + moves(level) * 0.25 + 4.0)
        for number in only:
            steps = VIDEOS[number]
            total = sum(seconds for _, seconds in steps)
            assert 15 <= total <= 29.5, (number, total)
            first_route, first_seconds = steps[0]
            go("/map" if first_route == "/" else "/", 2.5)
            if not first_route.startswith("/dev"):
                go(first_route, 2.5)
            raw = str(work / f"{args.device}-{lang}-{number}.mov")
            recorder = subprocess.Popen(["xcrun", "simctl", "io", args.udid, "recordVideo", "--codec=h264", "--force", raw],
                                        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            time.sleep(4.0)  # kaydın başlaması (simctl birkaç saniye sonra yazmaya başlar)
            started = time.time()
            if first_route.startswith("/dev"):
                go(first_route, first_seconds)
            else:
                time.sleep(first_seconds)
            for route, seconds in steps[1:]:
                go(route, seconds)
            elapsed = time.time() - started
            recorder.send_signal(signal.SIGINT)
            recorder.wait(timeout=30)
            pending.append((raw, lang, number, elapsed, steps))
    go("/", 1)
    for raw, lang, number, elapsed, steps in pending:
        out = OUT / lang / args.device / f"preview-{number}.mp4"
        # Kayıt komuttan bir süre sonra başlar: baştaki bekleme payı ham sürenin fazlasıdır.
        length = float(shots.run("ffprobe", "-v", "error", "-select_streams", "v", "-show_entries", "stream=duration", "-of", "csv=p=0", raw).strip())
        encode(raw, out, SIZES[args.device], max(0.0, length - elapsed), min(29.5, elapsed, length), steps)
        print(lang, args.device, number, f"{elapsed:.1f}s", flush=True)


if __name__ == "__main__":
    main()
