/**
 * Ses servisi. Ekranlar expo-audio'yu doğrudan çağırmaz: "Ses" ayarı tek yerden
 * uygulanır ve ses dosyaları tek yerde eşlenir. Dosyalar
 * scripts/generate-sounds.mjs ile üretilir (bkz. assets/sounds/README.md).
 *
 * Sesler arasındaki denge dosyaların içindedir: oynatıcının `volume` ayarı
 * cihazda duyulur bir fark yaratmadığı için burada ses düzeyi verilmez.
 */
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

import { useSettings } from '@/store/settings';

const SOURCES = {
  tap: require('../../assets/sounds/tap.wav'),
  pop1: require('../../assets/sounds/pop1.wav'),
  pop2: require('../../assets/sounds/pop2.wav'),
  pop3: require('../../assets/sounds/pop3.wav'),
  pop4: require('../../assets/sounds/pop4.wav'),
  pop5: require('../../assets/sounds/pop5.wav'),
  nope: require('../../assets/sounds/nope.wav'),
  sulk: require('../../assets/sounds/sulk.wav'),
  undo: require('../../assets/sounds/undo.wav'),
  hint: require('../../assets/sounds/hint.wav'),
  inspect: require('../../assets/sounds/inspect.wav'),
  card: require('../../assets/sounds/card.wav'),
  star: require('../../assets/sounds/star.wav'),
  star2: require('../../assets/sounds/star2.wav'),
  star3: require('../../assets/sounds/star3.wav'),
  win: require('../../assets/sounds/win.wav'),
  bigwin: require('../../assets/sounds/bigwin.wav'),
  stuck: require('../../assets/sounds/stuck.wav'),
  rescue: require('../../assets/sounds/rescue.wav'),
  coin: require('../../assets/sounds/coin.wav'),
} as const;

export type SoundName = keyof typeof SOURCES;

const players = new Map<SoundName, AudioPlayer>();
let configured = false;
let lastSoundAt = 0;

/** En son ses efekti ne zaman çalındı? (Fon müziği, Android'de kendi sesimizi ayırt etmek için sorar.) */
export function lastSoundTime(): number {
  return lastSoundAt;
}

/** Ses oturumunu bir kez kurar (efektler ve fon müziği aynı ayarı kullanır). */
export function configureAudio(): void {
  if (configured) return;
  configured = true;
  // Sessiz moddaysa çalma; başka uygulamanın müziğini kesme. Arka planda ses yok (App Review 2.5.4).
  setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch(() => {});
}

function playerFor(name: SoundName): AudioPlayer {
  let player = players.get(name);
  if (!player) {
    player = createAudioPlayer(SOURCES[name]);
    players.set(name, player);
  }
  return player;
}

export const audio = {
  /** Sesleri önceden yükler ki ilk dokunuşta gecikme olmasın. */
  preload(): void {
    try {
      configureAudio();
      (Object.keys(SOURCES) as SoundName[]).forEach(playerFor);
    } catch {
      // Ses asla oyunu bozmamalı.
    }
  },

  play(name: SoundName): void {
    if (!useSettings.getState().sfx) return;
    lastSoundAt = Date.now();
    try {
      configureAudio();
      const player = playerFor(name);
      // Baştan çal. Başa sarma eşzamansızdır: önce sar, sonra çal.
      const start = () => player.play();
      player.seekTo(0).then(start, start);
    } catch {
      // Ses asla oyunu bozmamalı.
    }
  },

  /** Karakter çıkışı: seri çarpanına göre perde yükselir (×1…×5). */
  pop(combo: number): void {
    const step = Math.max(1, Math.min(5, Math.round(combo)));
    audio.play(`pop${step}` as SoundName);
  },

  /** Seviye sonu yıldızı (1–3): her biri bir perde yukarı. */
  star(index: number): void {
    audio.play(index <= 1 ? 'star' : index === 2 ? 'star2' : 'star3');
  },
};
