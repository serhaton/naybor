/**
 * Fon müziği: sakin ve döngüsel. Menülerde ana tema, oyun ekranında daha yalın
 * bir döngü, Günün Bulmacası'nda kendi ezgisi çalar. Ekranlar expo-audio'yu
 * doğrudan çağırmaz:
 *
 *   music.start()                        // uygulama açılışında bir kez
 *   const release = music.play('play')   // oyun ekranı açılınca
 *   release()                            // ekrandan çıkınca ana temaya dönülür
 *   music.hold(true)                     // reklam süresince sus; hold(false) ile devam
 *
 * Müzik şu durumlarda susar: Ayarlar'da "Müzik" kapalıysa, oyuncu başka bir
 * uygulamadan müzik dinliyorsa, telefon sessizdeyse, reklam gösterilirken ve
 * uygulama arka plandayken (arka planda ses çalınmaz, arka plan modu da
 * bildirilmez: App Review 2.5.4).
 */
import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import { AppState, Platform } from 'react-native';

import { useSettings } from '@/store/settings';

import native from '../../modules/game-center/src/NayborGameCenterModule';
import { configureAudio, lastSoundTime } from './audio';

const TRACKS = {
  home: require('../../assets/sounds/music-home.wav'),
  play: require('../../assets/sounds/music-play.wav'),
  daily: require('../../assets/sounds/music-daily.wav'),
} as const;

export type MusicTrack = keyof typeof TRACKS;

/** Menülerde çalan parça. */
const HOME: MusicTrack = 'home';

/** Yüklü oynatıcılar: ana tema hep durur, diğerlerinden yalnızca sonuncusu. */
const players = new Map<MusicTrack, AudioPlayer>();
/** Şu an çalan (ya da duraklatılmış) parça. */
let current: MusicTrack | null = null;
/** Oyun ekranının istediği parça; `null` = menüdeyiz. */
let level: MusicTrack | null = null;
/** Bölge ezgisini en son isteyen ekranın kimliği: yalnızca o bırakabilir. */
let owner = 0;
/** Bölümden çıkınca ana temaya dönmeden önce beklenen süre (ms). */
const RELEASE_MS = 250;
let started = false;
let held = false;

/**
 * Android "müzik çalıyor mu" sorusunda kendi seslerimizi ayırmaz: fon müziğimiz,
 * bir ses efektimiz ya da az önce kapanan reklam çalarken de "evet" der.
 *  - Kendi parçamız çalıyorken hiç sorulmaz: o an çalabildiğimize göre başka
 *    bir uygulamanın üstüne binmiyoruz demektir.
 *  - Az önce kendi sesimiz ya da reklam çaldıysa "evet" yanıtına güvenilmez;
 *    kısa aralıklarla yeniden bakılır (bkz. apply).
 */
const OWN_SOUND_MS = 3000;
const RECHECK_MS = 800;
/** Bu ana kadar "başka ses çalıyor" yanıtı bizim sesimiz olabilir (ms). */
let unsureUntil = 0;
let recheck: ReturnType<typeof setTimeout> | null = null;

/** Başka bir uygulama ses çalıyor mu? Bilinemiyorsa "hayır" sayılır. */
function otherAudioPlaying(): boolean {
  try {
    if (Platform.OS === 'android' && current && players.get(current)?.playing) return false;
    return native?.isOtherAudioPlaying?.() ?? false;
  } catch {
    return false;
  }
}

/** Android: "başka ses çalıyor" yanıtı kendi sesimiz olabilirse biraz sonra yeniden bakılır. */
function recheckSoon(): void {
  if (Platform.OS !== 'android' || recheck) return;
  if (Date.now() > Math.max(unsureUntil, lastSoundTime() + OWN_SOUND_MS)) return;
  recheck = setTimeout(() => {
    recheck = null;
    apply();
  }, RECHECK_MS);
}

function playerFor(track: MusicTrack): AudioPlayer {
  let player = players.get(track);
  if (!player) {
    // Eski bölge ezgisi bellekten atılır: aynı anda en fazla iki parça yüklü kalır.
    for (const [name, old] of players) {
      if (name !== HOME && name !== track) {
        old.remove();
        players.delete(name);
      }
    }
    configureAudio();
    player = createAudioPlayer(TRACKS[track]);
    player.loop = true;
    players.set(track, player);
  }
  return player;
}

/** İstenen duruma getirir: doğru parça çalıyor ya da susuyor. Asla hata fırlatmaz. */
function apply(): void {
  try {
    const wanted = level ?? HOME;
    const allowed = started && !held && AppState.currentState === 'active' && useSettings.getState().music;
    const should = allowed && !otherAudioPlaying();
    if (current && (!should || current !== wanted)) players.get(current)?.pause();
    if (!should) {
      if (allowed) recheckSoon();
      return;
    }
    current = wanted;
    playerFor(wanted).play();
  } catch {
    // Ses asla oyunu bozmamalı.
  }
}

export const music = {
  /** Uygulama açılışında bir kez çağrılır; ana tema başlar. */
  start(): void {
    if (started) return;
    started = true;
    // Ayar değişince ve uygulama öne ya da arkaya geçince durum yeniden kurulur.
    useSettings.subscribe((now, before) => {
      if (now.music !== before.music) apply();
    });
    AppState.addEventListener('change', apply);
    apply();
  },

  /**
   * Bölüm ekranı açıldı: o bölgenin ezgisi çalar. Dönen fonksiyon ekran
   * kapanırken çağrılır ve ana temaya döndürür.
   *
   * Bir bölümden sonrakine geçerken yeni ekran, eskisi kapanmadan önce ya da
   * sonra açılabilir. Bu yüzden yalnızca ezgiyi en son isteyen ekran onu
   * bırakabilir ve bırakma kısa bir süre bekler: araya ana tema girmez.
   */
  play(track: MusicTrack): () => void {
    const token = ++owner;
    level = track;
    apply();
    return () => {
      if (owner !== token) return;
      setTimeout(() => {
        if (owner !== token) return;
        level = null;
        apply();
      }, RELEASE_MS);
    };
  },

  /** Reklam gibi kendi sesi olan bir şey gösterilirken müziği susturur. */
  hold(on: boolean): void {
    held = on;
    // Reklamın sesi kapanır kapanmaz Android hâlâ "müzik çalıyor" diyebilir.
    if (!on) unsureUntil = Date.now() + OWN_SOUND_MS;
    apply();
  },
};
